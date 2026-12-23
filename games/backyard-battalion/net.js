// The line to a friend's browser. It reconnects by itself and never decides anything about the game.
const LOCAL=['localhost','127.0.0.1'].includes(location.hostname);
export const ROOMS=LOCAL?`ws://${location.hostname}:8787`:'wss://rooms.shubhambadola.com';
const LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',random=n=>crypto.getRandomValues(new Uint8Array(n));
export const makeCode=()=>[...random(6)].map(b=>LETTERS[b%32]).join('');
export const tidyCode=t=>String(t).toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,'').slice(0,6);
export const inviteLink=code=>{const u=new URL(location.href);u.search='?room='+code;u.hash='';return u.href;};
// A private pass for one chair in one room. It lives as long as the tab, so a refresh keeps your place.
function pass(code){const key='bb-room-'+code;let t=null;try{t=sessionStorage.getItem(key);}catch{}if(!t){t=[...random(18)].map(b=>b.toString(36).padStart(2,'0')).join('').slice(0,36);try{sessionStorage.setItem(key,t);}catch{}}return t;}
export function connect(code,{create,kit,onMessage,onState}){
 let ws=null,tries=0,done=false,timer=null,beat=null,heard=0,seated=false;
 const state=(s,why)=>onState(s,why),finish=why=>{done=true;clearTimeout(timer);clearInterval(beat);state('closed',why);};
 function open(){
  state(seated?'reconnecting':'connecting');try{ws=new WebSocket(`${ROOMS}/room/${code}`);}catch{finish('offline');return;}const mine=ws;
  const slow=setTimeout(()=>mine.close(),9000);
  ws.onopen=()=>{clearTimeout(slow);heard=Date.now();mine.send(JSON.stringify({t:'hello',token:pass(code),create:create&&!seated,...kit()}));clearInterval(beat);beat=setInterval(()=>{if(Date.now()-heard>40000)mine.close();else if(mine.readyState===1)mine.send('ping');},15000);};
  ws.onmessage=e=>{heard=Date.now();if(e.data==='pong')return;let m;try{m=JSON.parse(e.data);}catch{return;}if(m.t==='error'){finish(m.why);return;}if(m.t==='room'&&!seated||tries){seated=true;tries=0;state('open');}onMessage(m);};
  ws.onclose=e=>{clearTimeout(slow);clearInterval(beat);if(done||mine!==ws)return;if(e.code===4001){finish('elsewhere');return;}if(!seated&&tries>=1){finish('offline');return;}if(++tries>14){finish('lost');return;}state(seated?'reconnecting':'connecting');timer=setTimeout(open,Math.min(8000,400*1.6**tries));};
 }
 const wake=()=>{if(!done&&!document.hidden&&ws?.readyState>1){clearTimeout(timer);open();}};addEventListener('online',wake);document.addEventListener('visibilitychange',wake);open();
 return{code,send(m){if(ws?.readyState===1)ws.send(JSON.stringify(m));},close(){if(done)return;done=true;clearTimeout(timer);clearInterval(beat);removeEventListener('online',wake);document.removeEventListener('visibilitychange',wake);try{if(ws?.readyState===1)ws.send('{"t":"bye"}');ws?.close(1000);}catch{}}};
}
