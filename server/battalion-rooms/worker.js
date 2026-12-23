import {DurableObject} from 'cloudflare:workers';
import {newRoom,validCode,view,join,receive,away,overdue,IDLE_MS} from './room.js';
const allowed=(origin,env)=>{try{const h=new URL(origin).hostname;return env.ORIGINS.split(',').some(o=>o===h);}catch{return false;}};
export default{async fetch(request,env){
 const url=new URL(request.url),code=/^\/room\/([^/]+)$/.exec(url.pathname)?.[1];
 if(url.pathname==='/')return new Response('Backyard Battalion rooms are open.');
 if(!code||!validCode(code))return new Response('No such room',{status:404});
 if(request.headers.get('Upgrade')!=='websocket')return new Response('Expected a WebSocket',{status:426});
 if(!allowed(request.headers.get('Origin'),env))return new Response('Not from here',{status:403});
 return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
}};
// Hibernation lets Cloudflare unload a quiet room without dropping its players, so waiting is free.
export class Room extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.buckets=new Map();ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));ctx.blockConcurrencyWhile(async()=>{this.room=await ctx.storage.get('room')??newRoom();});}
 async fetch(){if(this.ctx.getWebSockets().length>=6)return new Response('Busy',{status:429});const [client,server]=Object.values(new WebSocketPair());this.ctx.acceptWebSocket(server);server.serializeAttachment({seat:null});return new Response(null,{status:101,webSocket:client});}
 seated(i){return this.ctx.getWebSockets().filter(w=>w.deserializeAttachment()?.seat===i);}
 send(i,m){const text=JSON.stringify(m);for(const w of this.seated(i))try{w.send(text);}catch{}}
 tell(){for(const i of [0,1])if(this.room.seats[i])this.send(i,view(this.room,i));}
 async save(){await this.ctx.storage.put('room',this.room);await this.ctx.storage.setAlarm(this.room.phase==='play'&&this.room.deadline?this.room.deadline:Date.now()+IDLE_MS);}
 // Forty messages at once, then twelve a second: far above real play, low enough to stop a flood.
 flooding(ws){const now=Date.now(),b=this.buckets.get(ws)??{n:40,at:now};b.n=Math.min(40,b.n+(now-b.at)*.012)-1;b.at=now;this.buckets.set(ws,b);return b.n<0;}
 async webSocketMessage(ws,data){
  if(typeof data!=='string'||data.length>600||this.flooding(ws)){ws.close(4008,'slow down');return;}
  let m;try{m=JSON.parse(data);}catch{return;}const {seat}=ws.deserializeAttachment()??{};
  if(seat==null){
   if(m?.t!=='hello')return;const r=join(this.room,m);if(r.error){ws.send(JSON.stringify({t:'error',why:r.error}));ws.close(4000,r.error);return;}
   for(const old of this.seated(r.seat)){old.serializeAttachment({seat:null,gone:true});old.close(4001,'opened elsewhere');}
   ws.serializeAttachment({seat:r.seat});await this.save();ws.send(JSON.stringify(view(this.room,r.seat,true)));this.send(1-r.seat,view(this.room,1-r.seat));return;
  }
  const out=receive(this.room,seat,m,Date.now());if(out.changed||out.saved)await this.save();
  if(out.other)this.send(1-seat,out.other);if(out.all)for(const i of [0,1])this.send(i,out.all);if(out.changed)this.tell();
  if(out.left){this.send(1-seat,{t:'left'});ws.serializeAttachment({seat:null,gone:true});ws.close(1000,'bye');}
 }
 async webSocketClose(ws){this.buckets.delete(ws);const a=ws.deserializeAttachment();if(a?.seat==null||this.seated(a.seat).some(w=>w!==ws&&w.readyState===1))return;away(this.room,a.seat,Date.now());await this.save();this.send(1-a.seat,view(this.room,1-a.seat));}
 async webSocketError(ws){await this.webSocketClose(ws);}
 async alarm(){
  const here=this.ctx.getWebSockets().some(w=>w.deserializeAttachment()?.seat!=null);
  // Both gone, perhaps in a tunnel: hold the match for ten minutes, then clear the room.
  if(!here){if(this.room.empty||this.room.phase!=='play'){await this.ctx.storage.deleteAll();this.room=newRoom();}else{this.room.empty=true;await this.ctx.storage.put('room',this.room);await this.ctx.storage.setAlarm(Date.now()+600_000);}return;}
  this.room.empty=false;const act=overdue(this.room,Date.now());if(act)for(const i of [0,1])this.send(i,act);await this.save();
 }
}
