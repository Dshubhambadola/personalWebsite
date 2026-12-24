// A room of up to six neighbours: who is sitting where, the lobby, and the night they play together. No server or
// browser code here, so the same room runs on Cloudflare, inside the page for a solo night, and in the tests.
import {newNight,tick,act,view as nightView,snapshot,person} from './night.js?v=7f2a83a0';
import {think,hear} from './neighbours.js?v=7f2a83a0';
import {MAPS} from './maps.js?v=7f2a83a0';
export const PROTOCOL=1,SEATS=6,IDLE_MS=60*60_000,AWAY_MS=12_000,TICK_MS=100;
export const CAST=['Asha','Ravi','Meera','Joshi uncle','Farhan','Lata tai'];
export const PHRASES=8;
export const validCode=c=>/^[A-HJ-NP-Z2-9]{6}$/.test(c);
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
export const newRoom=()=>({phase:'lobby',seats:Array(SEATS).fill(null),fill:4,map:'chawl',night:null,games:0,at:0});
export const cleanName=(t,look)=>String(t??'').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'-]/gu,'').replace(/\s+/g,' ').trim().slice(0,14)||CAST[look];
export const host=r=>{const i=r.seats.findIndex(s=>s&&!s.bot&&s.on);return i>=0?i:r.seats.findIndex(s=>s&&!s.bot);};
const people=r=>r.seats.filter(s=>s&&!s.bot),freeLook=(r,want,seat)=>{const used=new Set(r.seats.filter((s,i)=>s&&i!==seat).map(s=>s.look));if(int(want,0,5)&&!used.has(want))return want;for(let i=0;i<6;i++)if(!used.has(i))return i;return 0;};
// In the night everybody goes by the name of the neighbour they play. Their own names are for the lobby and the morning.
export const names=r=>r.seats.map(s=>s?CAST[s.look]:'');
// A browser says which maps it can draw. One that says nothing has a copy from before there was a choice. A night can
// only happen where everybody can go.
const known=m=>{const l=Array.isArray(m.maps)?m.maps.filter(k=>typeof k==='string'&&Object.hasOwn(MAPS,k)):[];return[...new Set(['chawl',...l])];},mapFor=r=>r.map??'chawl';
export const open=r=>Object.keys(MAPS).filter(k=>people(r).every(s=>(s.maps??['chawl']).includes(k)));
// Tokens never leave the server. "vid" changes with every connection, so browsers know when to redial a voice call.
export const roomView=(r,seat)=>({t:'room',phase:r.phase,you:seat,host:host(r),fill:r.fill,map:mapFor(r),maps:open(r),playing:r.night?r.night.people.map(p=>p.seat):[],seats:r.seats.map(s=>s&&{name:s.name,look:s.look,ready:s.ready,on:s.on,bot:!!s.bot,vid:s.vid??null,mic:!!s.mic})});

export function join(r,m,now){
 if(typeof m?.token!=='string'||!/^[\w-]{16,64}$/.test(m.token)||typeof m.vid!=='string'||!/^[\w-]{6,24}$/.test(m.vid))return{error:'bad'};
 if(m.v!==PROTOCOL)return{error:'version'};const maps=known(m);if(!maps.includes(mapFor(r)))return{error:'version'};
 let i=r.seats.findIndex(s=>s?.token===m.token);if(i>=0){Object.assign(r.seats[i],{on:true,vid:m.vid,mic:m.mic===true,bot:false,maps});return{seat:i};}
 const empty=!people(r).length;if(empty&&!m.create)return{error:'missing'};if(!empty&&m.create)return{error:'taken'};
 // A free chair; else a computer neighbour's, preferring one still alive tonight; else that of someone who has gone.
 const playing=r.phase==='play';
 if(playing){i=r.seats.findIndex((s,k)=>s?.bot&&person(r.night,k)?.alive);if(i<0)i=r.seats.findIndex(s=>!s);}else i=r.seats.findIndex(s=>!s);
 if(i<0)i=r.seats.findIndex(s=>s.bot);if(i<0)i=r.seats.findIndex(s=>!s.on);if(i<0)return{error:'full'};
 const old=playing?r.seats[i]:null,look=old?old.look:freeLook(r,m.look,i);
 r.seats[i]={token:m.token,name:cleanName(m.name,look),look,ready:false,on:true,bot:false,vid:m.vid,mic:m.mic===true,gone:0,maps};const p=playing&&person(r.night,i);if(p){p.b=undefined;p.hold=null;}
 return{seat:i,joined:true};
}
function begin(r,now,rnd){
 for(let i=0;i<SEATS;i++)if(r.seats[i]?.bot||r.seats[i]&&!r.seats[i].on)r.seats[i]=null;
 for(let i=0;i<SEATS&&r.seats.filter(Boolean).length<r.fill;i++)if(!r.seats[i]){const look=freeLook(r,Math.floor(rnd()*6),i);r.seats[i]={token:null,name:uniqueName(r,CAST[look]),look,ready:true,on:true,bot:true,vid:null,mic:false};}
 r.games++;r.phase='play';r.night=newNight(r.seats.map((s,seat)=>s&&{seat}).filter(Boolean),now,rnd,mapFor(r));for(const s of r.seats)if(s)s.ready=false;
}
const uniqueName=(r,name)=>r.seats.some(s=>s?.name===name)?name+' (PC)':name;
const everyone=(r,io,fn)=>r.seats.forEach((s,i)=>{if(s&&!s.bot&&s.on)io.send(i,fn(i));});
export const sayer=(r,io)=>(to,m)=>to==='all'?everyone(r,io,()=>m):r.seats[to]&&!r.seats[to].bot&&io.send(to,m);
export function tell(r,io,now){everyone(r,io,i=>roomView(r,i));tellNight(r,io,now);}
export function tellNight(r,io,now){if(r.night)everyone(r,io,i=>nightView(r.night,i,now));}

// Returns {save} when the room should be written to storage, and {left} when the player has gone for good.
export function receive(r,seat,m,now,io,rnd=Math.random){
 const me=r.seats[seat];if(!me||!m||typeof m!=='object')return{};const say=sayer(r,io);
 switch(m.t){
  case'kit':if(r.phase==='play'&&r.night.phase!=='over')return{};me.look=freeLook(r,m.look,seat);me.name=cleanName(m.name,me.look);tell(r,io,now);return{save:true};
  case'mic':me.mic=m.on===true;everyone(r,io,i=>roomView(r,i));return{};
  case'fill':if(r.phase==='play'||seat!==host(r)||!int(m.n,4,6)&&m.n!==0)return{};r.fill=m.n;tell(r,io,now);return{save:true};
  case'map':if(r.phase==='play'||seat!==host(r)||!open(r).includes(m.map))return{};r.map=m.map;tell(r,io,now);return{save:true};
  case'ready':if(r.phase==='play')return{};me.ready=m.on===true;tell(r,io,now);return{save:true};
  case'start':{if(r.phase==='play'||seat!==host(r))return{};const on=people(r).filter(s=>s.on);if(Math.max(on.length,r.fill)<4||on.some(s=>s!==me&&!s.ready))return{};begin(r,now,rnd);tell(r,io,now);return{save:true};}
  case'lobby':if(r.phase!=='play'||r.night.phase!=='over'||seat!==host(r))return{};r.phase='lobby';r.night=null;for(let i=0;i<SEATS;i++)if(r.seats[i]?.bot)r.seats[i]=null;tell(r,io,now);return{save:true};
  case'rtc':{const you=r.seats[m.to];if(!int(m.to,0,SEATS-1)||m.to===seat||!you||you.bot||!you.on||m.vid!==you.vid||!m.d||typeof m.d!=='object')return{};io.send(m.to,{t:'rtc',from:seat,vid:me.vid,d:m.d});return{};}
  case'chat':case'say':return chat(r,seat,m,now,say);
  case'bye':leave(r,seat,now);tell(r,io,now);return{save:true,left:true};
 }
 if(r.phase!=='play'||!r.night)return{};if(act(r.night,seat,m,now,say,rnd)){tellNight(r,io,now);return{save:true};}return{};
}
// The dead talk among themselves. Typed words are only for the lobby and the meeting; in the dark you need a voice.
function chat(r,seat,m,now,say){
 const n=r.night,p=n&&person(n,seat),ghost=p&&!p.alive&&n.phase!=='over';if(n&&!p&&n.phase!=='over')return{};if(n&&!ghost&&n.phase!=='meet'&&n.phase!=='verdict'&&n.phase!=='over')return{};
 let out;if(m.t==='say'){if(!int(m.q,0,PHRASES-1)||m.who!=null&&!int(m.who,0,SEATS-1))return{};out={t:'say',from:seat,q:m.q,who:m.who??-1};if(n&&!ghost&&m.q===0&&m.who!=null)hear(n,seat,m.who);}
 else{const text=String(m.m??'').replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,140);if(!text)return{};out={t:'chat',from:seat,m:text,ghost:!!ghost};}
 for(let i=0;i<SEATS;i++){const s=r.seats[i];if(!s||s.bot)continue;if(ghost){const q=person(n,i);if(!q||q.alive)continue;}say(i,out);}return{};
}
function leave(r,seat,now){const s=r.seats[seat];if(!s)return;if(r.phase==='play'&&r.night&&person(r.night,seat))r.seats[seat]={...s,token:null,on:true,bot:true,vid:null,mic:false,ready:true};else r.seats[seat]=null;if(!people(r).length){r.phase='lobby';r.night=null;r.map='chawl';r.seats.fill(null);}}
export function away(r,seat,now){const s=r.seats[seat];if(!s||s.bot)return;s.on=false;s.ready=false;s.mic=false;s.gone=now;const p=r.night&&person(r.night,seat);if(p){p.f=0;p.hold=null;}}
// One beat of the room. Neighbours without a player think for themselves.
export function beat(r,now,io,rnd=Math.random){
 const n=r.night;if(r.phase!=='play'||!n)return{};const dt=Math.min(400,now-(r.at||now)),say=sayer(r,io);r.at=now;let changed=false;const was=n.phase;
 if(n.phase!=='over'){const who=names(r);for(const p of n.people){const s=r.seats[p.seat];if(!s||s.bot||!s.on&&now-s.gone>AWAY_MS)changed=think(n,p,now,dt,say,rnd,who)||changed;}
  changed=tick(n,now,dt,say,rnd)||changed;}
 for(const p of n.people)if(p.fresh){p.fresh=false;say(p.seat,{t:'fix',x:p.x,z:p.z,r:p.r});}
 if(changed)tellNight(r,io,now);everyone(r,io,i=>snapshot(n,i,now));return{save:n.phase!==was,over:n.phase==='over'};
}
