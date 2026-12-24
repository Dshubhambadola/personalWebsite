// The line to the room server. It reconnects by itself and keeps your place through a refresh.
import {PROTOCOL} from './shared/room.js?v=7f2a83a0';
import {MAPS} from './shared/maps.js?v=7f2a83a0';
const LOCAL=['localhost','127.0.0.1'].includes(location.hostname);
export const ROOMS=LOCAL?`ws://${location.hostname}:8788`:'wss://nights.shubhambadola.com';
const LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',random=n=>crypto.getRandomValues(new Uint8Array(n));
export const makeCode=()=>[...random(6)].map(b=>LETTERS[b%32]).join('');
export const tidyCode=t=>String(t).toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,'').slice(0,6);
export const inviteLink=code=>{const u=new URL(location.href);u.search='?room='+code;u.hash='';return u.href;};
const word=n=>[...random(n)].map(b=>b.toString(36).padStart(2,'0')).join('').slice(0,n);
function pass(code){const key='ls-room-'+code;let t=null;try{t=sessionStorage.getItem(key);}catch{}if(!t){t=word(32);try{sessionStorage.setItem(key,t);}catch{}}return t;}
export function connect(code,{create,kit,onMessage,onState}){
 // A line can look open long after a phone has changed networks. Stop waiting for it and dial again.
 const abandon=w=>{const end=w.onclose;w.onclose=w.onmessage=null;end?.({code:1006});try{w.close();}catch{}};
 let ws=null,tries=0,done=false,timer=null,beat=null,heard=0,seated=false;
 const finish=why=>{done=true;clearTimeout(timer);clearInterval(beat);quit();onState('closed',why);};
 function open(){
  onState(seated?'reconnecting':'connecting');try{ws=new WebSocket(`${ROOMS}/room/${code}`);}catch{finish('offline');return;}const mine=ws,slow=setTimeout(()=>mine.close(),9000);
  ws.onopen=()=>{clearTimeout(slow);heard=Date.now();mine.send(JSON.stringify({t:'hello',v:PROTOCOL,token:pass(code),vid:word(10),create:!!create&&!seated,maps:Object.keys(MAPS),...kit()}));clearInterval(beat);beat=setInterval(()=>{if(Date.now()-heard>25000)abandon(mine);else if(mine.readyState===1)mine.send('ping');},10000);};
  ws.onmessage=e=>{heard=Date.now();if(mine!==ws||e.data==='pong')return;let m;try{m=JSON.parse(e.data);}catch{return;}if(m.t==='error'){finish(m.why);return;}if(m.t==='room'&&(!seated||tries)){seated=true;tries=0;onState('open');}onMessage(m);};
  ws.onclose=e=>{clearTimeout(slow);clearInterval(beat);if(done||mine!==ws)return;if(e.code===4001){finish('elsewhere');return;}if(!seated&&tries>=1){finish('offline');return;}if(++tries>12){finish('lost');return;}onState(seated?'reconnecting':'connecting');timer=setTimeout(open,Math.min(6000,350*1.6**tries));};
 }
 const wake=()=>{if(done||document.hidden||!ws)return;if(ws.readyState>1){clearTimeout(timer);open();}else if(ws.readyState===1){const mine=ws,at=Date.now();mine.send('ping');setTimeout(()=>{if(!done&&mine===ws&&heard<at)abandon(mine);},4000);}},quit=()=>{removeEventListener('online',wake);document.removeEventListener('visibilitychange',wake);};addEventListener('online',wake);document.addEventListener('visibilitychange',wake);open();
 return{code,solo:false,send(m){if(ws?.readyState===1)ws.send(JSON.stringify(m));},pause(){},close(){if(done)return;done=true;clearTimeout(timer);clearInterval(beat);quit();try{if(ws?.readyState===1)ws.send('{"t":"bye"}');ws?.close(1000);}catch{}}};
}
