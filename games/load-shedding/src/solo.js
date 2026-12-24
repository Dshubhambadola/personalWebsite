// A solo night: the same room and rules as online, hosted by the page itself, with computer neighbours.
import {newRoom,join,receive,beat,tell,TICK_MS,PROTOCOL} from './shared/room.js?v=00f91a65';
export function solo(kit,count,onMessage,map='chawl'){
 const r=newRoom();let clock=1000,last=performance.now(),paused=false,done=false;const io={send:(seat,m)=>{if(seat===0)queueMicrotask(()=>done||onMessage(structuredClone(m)));}};
 join(r,{token:'solo-night-player-1',vid:'solo-player',v:PROTOCOL,create:true,maps:[map],...kit},clock);r.fill=count;r.map=map;
 const timer=setInterval(()=>{const t=performance.now(),dt=Math.min(400,t-last);last=t;if(paused)return;clock+=dt;beat(r,clock,io);},TICK_MS);
 const s={code:null,solo:true,room:r,send(m){if(!done&&!paused)receive(r,0,m,clock,io);},pause(on){paused=on;last=performance.now();},close(){done=true;clearInterval(timer);},clock:()=>clock};
 receive(r,0,{t:'start'},clock,io);tell(r,io,clock);return s;
}
