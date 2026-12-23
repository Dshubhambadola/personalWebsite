// One online match between two people. No Cloudflare code here, so Node can test it directly.
// The server keeps the order of moves; each browser works out what those moves do.
export const TURN_MS=45_000,GRACE_MS=35_000,AWAY_MS=30_000,IDLE_MS=60*60_000,EMOTES=6;
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,num=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b;
export const validCode=c=>/^[A-HJ-NP-Z2-9]{6}$/.test(c);
export const newRoom=()=>({phase:'lobby',seats:[null,null],config:{area:-1,rules:'tactical'},start:null,log:[],turn:1,active:0,games:0,deadline:0});
const host=r=>r.seats[0]?0:1;
// Tokens stay on the server. Everything else about a seat is visible to both players.
export function view(r,seat,full=false){return{t:'room',phase:r.phase,you:seat,host:host(r),config:r.config,seats:r.seats.map(s=>s&&{tank:s.tank,paint:s.paint,ready:s.ready,on:s.on}),start:r.start,...(full?{log:r.log}:{}),turnMs:TURN_MS};}
const kit=m=>({tank:int(m.tank,0,2)?m.tank:0,paint:int(m.paint,0,5)?m.paint:0});
export function join(r,m){
 if(typeof m.token!=='string'||!/^[\w-]{16,64}$/.test(m.token))return{error:'bad'};
 let i=r.seats.findIndex(s=>s?.token===m.token);if(i>=0){r.seats[i].on=true;return{seat:i};}
 const empty=!r.seats[0]&&!r.seats[1];if(empty&&!m.create)return{error:'missing'};if(!empty&&m.create)return{error:'taken'};
 // A free chair first; otherwise one whose player has dropped out, so a friend can come back through the link.
 i=r.seats.findIndex(s=>!s);if(i<0){i=r.seats.findIndex(s=>!s.on);if(i<0)return{error:'full'};r.seats[i]={...r.seats[i],token:m.token,on:true};return{seat:i};}
 r.seats[i]={...kit(m),token:m.token,ready:false,on:true};return{seat:i};
}
function begin(r,now,random){
 r.games++;const order=r.games%2?[0,1]:[1,0];
 r.start={id:`${r.games}-${Math.floor(random()*1e9)}`,seed:Math.floor(random()*4294967295),layout:Math.floor(random()*900),area:r.config.area<0?Math.floor(random()*4):r.config.area,rules:r.config.rules,order,tanks:order.map(i=>r.seats[i].tank),paints:order.map(i=>r.seats[i].paint)};
 Object.assign(r,{phase:'play',log:[],turn:1,active:0,deadline:now+TURN_MS+GRACE_MS});for(const s of r.seats)s.ready=false;
}
function action(a){
 if(!a||typeof a!=='object')return null;
 if(a.k==='move')return a.d===1||a.d===-1?{k:'move',d:a.d}:null;
 if(a.k==='ability'||a.k==='pass')return{k:a.k};
 if(a.k==='fire')return num(a.angle,10,85)&&num(a.power,15,100)&&int(a.weapon,0,19)?{k:'fire',angle:a.angle,power:a.power,weapon:a.weapon}:null;
 return null;
}
function commit(r,a,now){r.log.push(a);if(a.k==='fire'||a.k==='pass'){r.turn++;r.active=1-r.active;const next=r.seats[r.start.order[r.active]];r.deadline=now+(next?.on===false?AWAY_MS:TURN_MS+GRACE_MS);}return{t:'act',n:r.log.length-1,a};}
// Returns {all, other, changed}: a message for everyone, one for the other player, or "tell both the new room".
export function receive(r,seat,m,now,random=Math.random){
 const me=r.seats[seat];if(!me||!m||typeof m!=='object')return{};
 switch(m.t){
  case'kit':if(r.phase==='play')return{};Object.assign(me,kit(m),{ready:false});return{changed:true};
  case'config':if(r.phase==='play'||seat!==host(r)||!int(m.area,-1,3)||!['relaxed','tactical','expert'].includes(m.rules))return{};r.config={area:m.area,rules:m.rules};for(const s of r.seats)if(s)s.ready=false;return{changed:true};
  case'ready':if(r.phase==='play')return{};me.ready=m.on===true;if(r.seats.every(s=>s?.ready&&s.on))begin(r,now,random);return{changed:true};
  case'act':{if(r.phase!=='play'||m.turn!==r.turn||r.start.order[r.active]!==seat||r.log.length>=3000)return{};const a=action(m.a);return a?{all:commit(r,a,now),saved:true}:{};}
  case'aim':return r.phase==='play'&&r.start.order[r.active]===seat&&num(m.angle,10,85)&&num(m.power,15,100)?{other:{t:'aim',turn:r.turn,angle:m.angle,power:m.power}}:{};
  case'emote':return int(m.e,0,EMOTES-1)?{all:{t:'emote',seat,e:m.e}}:{};
  case'over':if(r.phase!=='play'||m.id!==r.start.id)return{};r.phase='over';r.deadline=0;return{changed:true};
  case'bye':r.seats[seat]=null;r.phase='lobby';r.start=null;r.log=[];r.deadline=0;for(const s of r.seats)if(s)s.ready=false;return{changed:true,left:true};
 }return{};
}
export function away(r,seat,now){const s=r.seats[seat];if(!s)return;s.on=false;s.ready=false;if(r.phase==='play'&&r.start.order[r.active]===seat)r.deadline=Math.min(r.deadline,now+AWAY_MS);}
// Nobody has to wait for ever: an overdue turn is passed.
export function overdue(r,now){return r.phase==='play'&&r.deadline&&now>=r.deadline?commit(r,{k:'pass'},now):null;}
