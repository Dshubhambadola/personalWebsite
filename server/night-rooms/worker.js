import {DurableObject} from 'cloudflare:workers';
import {newRoom,validCode,join,receive,away,beat,tell,TICK_MS,IDLE_MS} from '../../games/load-shedding/src/shared/room.js';
import {Guard} from './relay.js';
const allowed=(origin,env)=>{try{const h=new URL(origin).hostname;return env.ORIGINS.split(',').some(o=>o===h);}catch{return false;}};
export default{async fetch(request,env){
 const url=new URL(request.url),code=/^\/room\/([^/]+)$/.exec(url.pathname)?.[1];
 if(url.pathname==='/')return new Response('Shanti Sadan is open.');
 if(!code||!validCode(code))return new Response('No such room',{status:404});
 if(request.headers.get('Upgrade')!=='websocket')return new Response('Expected a WebSocket',{status:426});
 if(!allowed(request.headers.get('Origin'),env))return new Response('Not from here',{status:403});
 return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
}};
// A lobby sleeps between messages, which costs nothing. A night in progress keeps a ten-a-second clock, held in
// memory and saved at every change of phase, so a restarted server carries on from the last one.
export class Room extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.env=env;this.buckets=new Map();this.clock=null;ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
  this.io={send:(seat,m)=>{const text=JSON.stringify(m);for(const w of this.seated(seat))try{w.send(text);}catch{}}};
  ctx.blockConcurrencyWhile(async()=>{this.room=await ctx.storage.get('room')??newRoom();this.run();});}
 async fetch(){if(this.ctx.getWebSockets().length>=14)return new Response('Busy',{status:429});const [client,server]=Object.values(new WebSocketPair());this.ctx.acceptWebSocket(server);server.serializeAttachment({seat:null});return new Response(null,{status:101,webSocket:client});}
 seated(i){return this.ctx.getWebSockets().filter(w=>w.deserializeAttachment()?.seat===i);}
 here(){return this.ctx.getWebSockets().some(w=>w.deserializeAttachment()?.seat!=null);}
 run(){
  const on=this.room.phase==='play'&&this.room.night?.phase!=='over'&&this.here();
  if(on&&!this.clock){this.room.at=Date.now();this.clock=setInterval(()=>{const out=beat(this.room,Date.now(),this.io);if(out.save)this.ctx.waitUntil(this.save());if(out.over)this.run();},TICK_MS);}
  if(!on&&this.clock){clearInterval(this.clock);this.clock=null;}
 }
 async save(){await this.ctx.storage.put('room',this.room);await this.ctx.storage.setAlarm(Date.now()+IDLE_MS);}
 // Voice calls set up in a burst; movement is a steady ten to fifteen messages a second.
 flooding(ws,cost){const now=Date.now(),b=this.buckets.get(ws)??{n:260,at:now};b.n=Math.min(260,b.n+(now-b.at)*.03)-cost;b.at=now;this.buckets.set(ws,b);return b.n<0;}
 async webSocketMessage(ws,data){
  if(typeof data!=='string'||data.length>16_000||this.flooding(ws,data.length>900?4:1)){ws.close(4008,'slow down');return;}
  let m;try{m=JSON.parse(data);}catch{return;}if(m?.t!=='rtc'&&data.length>900)return;const {seat}=ws.deserializeAttachment()??{},now=Date.now();
  if(seat==null){
   if(m?.t!=='hello')return;const r=join(this.room,m,now);if(r.error){ws.send(JSON.stringify({t:'error',why:r.error}));ws.close(4000,r.error);return;}
   for(const old of this.seated(r.seat)){old.serializeAttachment({seat:null,gone:true});old.close(4001,'opened elsewhere');}
   ws.serializeAttachment({seat:r.seat});ws.send(JSON.stringify({t:'ice',servers:await this.relays()}));tell(this.room,this.io,now);this.run();await this.save();return;
  }
  const out=receive(this.room,seat,m,now,this.io);
  if(out.left){ws.serializeAttachment({seat:null,gone:true});ws.close(1000,'bye');}if(out.save||out.left){this.run();await this.save();}
 }
 // Most voice calls connect directly. Strict networks need a relay, and only the guard may offer one. Nobody waits
 // long for it: without an answer in three seconds, the call goes ahead directly.
 async relays(){try{return await Promise.race([this.env.RELAY.get(this.env.RELAY.idFromName('relay')).login(this.ctx.id.toString()),new Promise(r=>setTimeout(r,3000,null))]);}catch{return null;}}
 async webSocketClose(ws){this.buckets.delete(ws);const a=ws.deserializeAttachment();if(a?.seat==null||this.seated(a.seat).some(w=>w!==ws&&w.readyState===1))return;ws.serializeAttachment({seat:null,gone:true});away(this.room,a.seat,Date.now());tell(this.room,this.io,Date.now());this.run();await this.save();}
 async webSocketError(ws){await this.webSocketClose(ws);}
 async alarm(){if(this.here()){await this.ctx.storage.setAlarm(Date.now()+IDLE_MS);return;}await this.ctx.storage.deleteAll();this.room=newRoom();}
}
// One of these for the whole game, so that every relay login is counted in one place. See relay.js.
export class Relay extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.guard=new Guard(env,ctx.storage);}
 login(room){return this.guard.login(room);}
 async alarm(){await this.guard.watch();}
}
