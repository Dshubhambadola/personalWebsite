// The rules of one night. Whoever hosts it (the room server, or the page on a solo night) is the only one who
// knows where the spirit is. Everything here is plain data, so a night can be saved and picked up again.
import {mapOf} from './maps.js?v=7f2a83a0';
export const RULES={first:60_000,lights:62_000,dark:42_000,meet:45_000,verdict:7_500,cuts:5,grab:1.55,alone:6,knock:9_000,lamp:40_000,hidden:5,more:0,need:0,blow:8,out:5_000,close:3,stun:3_000,crowd:2.5,huddle:8_000,battery:40_000};
// A big place may change some of these numbers, to give people the time to walk it.
const rule=(map,k,people)=>{const v=mapOf(map).rules?.[k]??RULES[k];return typeof v==='function'?v(people):v;};
export const NEED={3:6,4:7,5:8,6:9},FLOW={3:2,4:3,5:3,6:3}; // fuses to fit, and new ones that turn up at each power cut
// How many fuses a night on this map asks for. How to play reads it too, so the words can't drift from the rules.
export const needed=(map,people)=>NEED[Math.max(3,Math.min(6,people))]+rule(map,'need',people);
export const ITEMS=['','fuse','battery','charm','matches'];
export const HOLDS={spot:1500,fit:3000,pull:3000,lamp:1400};
export const F_TORCH=1,F_RUN=2,F_CHOKED=4;
const PACE={walk:3.1,run:5.1,haunt:5.5,ghost:6.4};export {PACE};
const pick=(a,rnd)=>a[Math.floor(rnd()*a.length)],near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<=r;
const living=n=>n.people.filter(p=>p.alive);

// The map a night happens on is kept as its name. Nights saved before there was a choice have none: that is the chawl.
export function newNight(cast,now,rnd=Math.random,map='chawl'){
 const {SPOTS,circle}=mapOf(map),n={map,cut:0,phase:'lights',ends:now+rule(map,'first'),began:now,need:needed(map,cast.length),fuses:0,traps:0,trapsNeeded:cast.length>5?3:2,spirit:-1,last:-1,taken:-1,lamp:0,winner:null,why:null,verdict:null,log:[],spots:SPOTS.map(()=>({item:0,open:false})),
  people:cast.map((c,i)=>({seat:c.seat,...circle(i,cast.length),f:0,alive:true,locked:false,item:0,batt:100,hold:null,stun:0,vote:null,rang:0,hosted:0,at:now,fresh:true,score:{fitted:0,taken:0,right:0,hidden:0,pulled:0,searched:0}}))};
 stock(n,rnd);return n;
}
export const person=(n,seat)=>n.people.find(p=>p.seat===seat);
// Things move when the lights go out, and a few more fuses come to light. Never enough to finish early.
function stock(n,rnd){
 const {SPOTS}=mapOf(n.map),flow=FLOW[Math.max(3,Math.min(6,n.people.length))];
 for(const s of n.spots)if(s.open&&!s.item)s.open=false;
 const have=k=>n.spots.filter(s=>s.item===k).length+n.people.filter(p=>p.alive&&p.item===k).length;
 const fill=(k,want)=>{for(let c=have(k);c<want;c++){const empty=n.spots.filter((s,i)=>!s.item&&!s.open&&(SPOTS[i].room!=='L'||k!==1));if(!empty.length)return;pick(empty,rnd).item=k;}};
 fill(1,Math.min(rule(n.map,'hidden'),have(1)+flow+rule(n.map,'more',n.people.length)));fill(2,4);fill(3,n.cut<4?2:1);fill(4,n.cut?2:1);
}
export const dark=n=>n.phase==='dark';
// Is somebody within this many metres who can see them?
export const kept=(n,v,far)=>{const {sees}=mapOf(n.map);return n.people.some(p=>p!==v&&p.alive&&!p.locked&&p.seat!==n.spirit&&near(p,v.x,v.z,far)&&sees(p.x,p.z,v.x,v.z));};
// The spirit cannot take somebody who has company, or who stands by the burning lamp. While your torch is blown out,
// only a friend right beside you counts as company. If it died because you all stood too close, nobody does.
export function guarded(n,v,now=Infinity){
 const {roomAt}=mapOf(n.map);if(n.lamp&&roomAt(v.x,v.z)==='P')return'lamp';
 if(v.choked)return null;return kept(n,v,now<(v.out??0)?RULES.close:RULES.alone)?'company':null;
}
// The dark feeds on crowds. Whoever stands right beside somebody for too long loses their torch until they have been
// apart for a moment. It counts everybody alike, the host included, so it never says who the spirit is in.
function crowd(n,dt){
 const {sees,roomAt}=mapOf(n.map),here=living(n).filter(p=>!p.locked);
 for(const p of here){
  const packed=!(n.lamp&&roomAt(p.x,p.z)==='P')&&here.some(q=>q!==p&&near(p,q.x,q.z,RULES.crowd)&&sees(p.x,p.z,q.x,q.z));
  p.crowd=Math.max(0,Math.min(RULES.huddle,(p.crowd??0)+(packed?dt:-2*dt)));p.choked=p.crowd>=RULES.huddle||!!p.choked&&p.crowd>RULES.huddle*.6;if(p.choked)p.f&=~F_TORCH;
 }
}
// Once in each power cut, until it has taken somebody, the spirit can blow out the torches around it.
export const canBlow=(n,p)=>dark(n)&&p.seat===n.spirit&&active(n,p)&&n.taken===-1&&n.blew!==n.cut;
function cutPower(n,now,rnd,say){
 n.cut++;n.verdict=null;if(n.cut>RULES.cuts)return finish(n,'spirit','endless',now,say);
 const from=living(n).filter(p=>!p.locked&&p.seat!==n.last),weight=p=>1/(1+1.6*p.hosted);let r=rnd()*from.reduce((s,p)=>s+weight(p),0),host=from[0];for(const p of from){r-=weight(p);if(r<=0){host=p;break;}}
 n.spirit=n.last=host.seat;host.hosted++;n.taken=-1;n.phase='dark';n.ends=now+RULES.dark;for(const p of n.people)Object.assign(p,{hold:null,crowd:0,choked:false});
 let blown=false;if(n.cut>1&&n.fuses>0){n.fuses--;blown=true;}
 stock(n,rnd);n.log.push({cut:n.cut,host:host.seat,taken:-1,room:null,saved:-1,locked:-1,right:false,votes:{}});say('all',{t:'e',k:'cut',blown});
}
function lightsOn(n,now,say){
 const {circle,wall,HEART}=mapOf(n.map),here=living(n);here.forEach((p,i)=>{Object.assign(p,circle(i,here.length),{hold:null,locked:false,vote:null,f:0,crowd:0,choked:false,at:now,fresh:true});});
 // The dead come and stand by the wall to listen.
 n.people.filter(p=>!p.alive).forEach((p,i)=>{Object.assign(p,wall(i));p.r=Math.atan2(p.x-HEART.x,p.z-HEART.z);p.at=now;p.fresh=true;});
 n.phase='meet';n.ends=now+RULES.meet;say('all',{t:'e',k:'lights'});
}
function count(n,now,say){
 const here=living(n),votes=new Map(),log=n.log.at(-1);for(const p of here){const v=p.vote??-1;votes.set(v,(votes.get(v)??0)+1);log.votes[p.seat]=v;}
 const top=[...votes].sort((a,b)=>b[1]-a[1]),tie=top.length>1&&top[0][1]===top[1][1],who=tie?-1:top[0][0];
 const right=who>=0&&who===n.spirit;for(const p of here){if(p.vote===n.spirit&&p.seat!==n.spirit)p.score.right++;if(p.seat===n.spirit&&!right&&n.taken>=0)p.score.hidden++;}
 n.verdict={who,right,tie,votes:log.votes};Object.assign(log,{locked:who,right});
 if(who>=0){const p=person(n,who);if(right){n.traps++;n.spirit=-1;n.verdict.back=giveBack(n,now);log.back=n.verdict.back;}else{Object.assign(p,{locked:true,...mapOf(n.map).CELL,fresh:true});}}
 n.phase='verdict';n.ends=now+RULES.verdict;say('all',{t:'e',k:'verdict'});
}
// Catch it, and it lets go of the last neighbour it took.
function giveBack(n,now){
 const l=[...n.log].reverse().find(l=>l.taken>=0&&!person(n,l.taken).alive),p=l&&person(n,l.taken);if(!p)return-1;
 Object.assign(p,mapOf(n.map).circle(p.seat,n.people.length),{alive:true,item:0,batt:Math.max(40,p.batt),hold:null,vote:null,diedAt:null,f:0,at:now,fresh:true});return p.seat;
}
function finish(n,winner,why,now,say){n.phase='over';n.winner=winner;n.why=why;n.ends=0;for(const p of n.people)p.hold=null;say('all',{t:'e',k:'over'});}

// One step of the clock. Returns true when everybody should be told the new state.
export function tick(n,now,dt,say,rnd=Math.random){
 if(n.phase==='over')return false;let changed=false;
 if(n.lamp&&now>=n.lamp){n.lamp=0;changed=true;}
 if(n.phase==='dark')crowd(n,dt);
 for(const p of n.people){
  if(!p.alive)continue;
  if(n.phase==='dark'&&p.f&F_TORCH)p.batt=Math.max(0,p.batt-100*dt/RULES.battery);else if(n.phase!=='dark')p.batt=Math.min(100,p.batt+dt/2600);
  if(!p.batt)p.f&=~F_TORCH;
  const h=p.hold;if(!h)continue;if(Math.hypot(p.x-h.x,p.z-h.z)>.6||!able(n,p,h)){p.hold=null;changed=true;continue;}
  if(now>=h.ends){p.hold=null;complete(n,p,h,now,say,rnd);changed=true;if(n.phase==='over')return true;}
 }
 if(now>=n.ends||n.phase==='meet'&&living(n).every(p=>p.vote!=null)&&n.ends-now>1500){
  if(n.phase==='meet'&&now<n.ends){n.ends=now+1500;return true;}
  if(n.phase==='lights')cutPower(n,now,rnd,say);else if(n.phase==='dark')lightsOn(n,now,say);else if(n.phase==='meet')count(n,now,say);
  else if(n.phase==='verdict'){if(n.traps>=n.trapsNeeded)finish(n,'living','trapped',now,say);else{n.phase='lights';n.ends=now+rule(n.map,'lights');}}
  changed=true;
 }
 return changed;
}
const active=(n,p)=>p?.alive&&!p.locked&&(n.phase==='lights'||n.phase==='dark');
function able(n,p,h){
 if(!active(n,p))return false;const {SPOTS,METER,ALTAR,sees}=mapOf(n.map),at=h.k==='spot'?SPOTS[h.i]:h.k==='lamp'?ALTAR:METER;if(!at||!near(p,at.x,at.z,1.25)||!sees(p.x,p.z,at.x,at.z))return false;
 return h.k==='spot'?!n.spots[h.i].open||n.spots[h.i].item>0:h.k==='fit'?p.item===1:h.k==='lamp'?p.item===4&&!n.lamp:p.seat===n.spirit&&n.fuses>0;
}
function complete(n,p,h,now,say,rnd){
 const {SPOTS,METER,ALTAR}=mapOf(n.map);
 if(h.k==='spot'){
  const s=n.spots[h.i],found=s.item;s.open=true;p.score.searched++;
  if(found===2){s.item=0;p.batt=100;}else if(found){s.item=p.item;p.item=found;}
  say(p.seat,{t:'e',k:'found',item:found});say('all',{t:'e',k:'search',x:SPOTS[h.i].x,z:SPOTS[h.i].z});
 }else if(h.k==='fit'){p.item=0;n.fuses++;p.score.fitted++;say('all',{t:'e',k:'fuse',x:METER.x,z:METER.z});if(n.fuses>=n.need)finish(n,'living','power',now,say);}
 else if(h.k==='pull'){n.fuses--;p.score.pulled++;say('all',{t:'e',k:'pulled',x:METER.x,z:METER.z});}
 else if(h.k==='lamp'){p.item=0;n.lamp=now+RULES.lamp;say('all',{t:'e',k:'lamp',x:ALTAR.x,z:ALTAR.z});}
}
function take(n,p,v,now,say,rnd){
 const log=n.log.at(-1),{roomAt}=mapOf(n.map);
 if(v.item===3){v.item=0;p.stun=now+RULES.stun;v.stun=0;n.taken=-2;log.saved=v.seat;log.room=roomAt(v.x,v.z);say(v.seat,{t:'e',k:'saved',by:p.seat});say(p.seat,{t:'e',k:'burned'});say('all',{t:'e',k:'charm',x:v.x,z:v.z});return;}
 const room=roomAt(v.x,v.z);n.taken=v.seat;Object.assign(log,{taken:v.seat,room});p.score.taken++;
 if(v.item){const free=n.spots.filter(s=>!s.item);if(free.length){const s=pick(free,rnd);s.item=v.item;s.open=false;}}
 Object.assign(v,{alive:false,item:0,hold:null,f:0,diedAt:{x:v.x,z:v.z,room}});
 say(v.seat,{t:'e',k:'taken',by:p.seat});say('all',{t:'e',k:'scream'}); // never who, nor where: that waits for the lights
 if(living(n).length<=2)finish(n,'spirit','taken',now,say);
}
const num=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b;
// A player's message. Returns true when the state changed for everybody.
export function act(n,seat,m,now,say,rnd=Math.random){
 const p=person(n,seat);if(!p||n.phase==='over')return false;const {W,D,SPOTS,free,sees,sweep}=mapOf(n.map);
 switch(m.t){
  case'p':{
   if(!num(m.x,0,W)||!num(m.z,0,D)||!num(m.r,-1e5,1e5))return false;p.r=m.r;
   if(p.alive){p.f=(m.f&F_RUN)|(m.f&F_TORCH&&p.batt>0&&!(now<p.out)&&!p.choked?F_TORCH:0);}
   const move=!p.alive||p.locked||active(n,p);if(!move||now<p.stun){if(Math.hypot(m.x-p.x,m.z-p.z)>.8)say(seat,{t:'fix',x:p.x,z:p.z});p.at=now;return false;}
   // A step may be as long as the time since the last one allows, with some slack for a stuttering line.
   const d=Math.hypot(m.x-p.x,m.z-p.z),fast=p.alive?PACE.haunt:PACE.ghost,room=Math.min(6,.7+fast*1.25*(now-p.at)/1000),shut=n.people.some(q=>q.locked);
   if(d>room||p.alive&&(!free(m.x,m.z,.2,shut)||!sweep(p.x,p.z,m.x,m.z,shut,.05))){say(seat,{t:'fix',x:p.x,z:p.z});return false;}
   p.x=m.x;p.z=m.z;p.at=now;return false;}
  case'hold':{const h={k:m.k,i:m.i|0,x:p.x,z:p.z};if(!Object.hasOwn(HOLDS,m.k)||now<p.stun||h.k==='spot'&&!SPOTS[h.i]||!able(n,p,h))return false;h.ends=now+HOLDS[m.k];p.hold=h;say(seat,{t:'e',k:'hold',ms:HOLDS[m.k]});return false;}
  case'stop':p.hold=null;return false;
  case'grab':{
   if(!dark(n)||seat!==n.spirit||!active(n,p)||now<p.stun||n.taken!==-1)return false;const v=person(n,m.v);if(!v||v===p||!v.alive||v.locked||!near(p,v.x,v.z,RULES.grab+.35)||!sees(p.x,p.z,v.x,v.z))return false;
   const why=guarded(n,v,now);if(why){say(seat,{t:'e',k:'guarded',why});return false;}take(n,p,v,now,say,rnd);return true;}
  case'blow':{
   if(!canBlow(n,p)||now<p.stun)return false;const hit=living(n).filter(q=>q!==p&&!q.locked&&guarded(n,q)!=='lamp'&&Math.hypot(q.x-p.x,q.z-p.z)+(sees(q.x,q.z,p.x,p.z)?0:4)<=RULES.blow);
   if(!hit.length){say(seat,{t:'e',k:'blew',hit:[],ms:0});return false;}
   // The host's own torch goes out with the rest, or the one still burning would give it away.
   n.blew=n.cut;for(const q of[p,...hit]){q.out=now+RULES.out;q.f&=~F_TORCH;if(q!==p)say(q.seat,{t:'e',k:'blown',ms:RULES.out});}say(seat,{t:'e',k:'blew',hit:hit.map(q=>q.seat),ms:RULES.out});return true;}
  case'knock':if(p.alive||n.phase!=='lights'&&n.phase!=='dark'||now-p.rang<RULES.knock)return false;p.rang=now;say('all',{t:'e',k:'knock',x:p.x,z:p.z});return false;
  case'vote':if(n.phase!=='meet'||!p.alive||p.vote!=null||!(m.v===-1||person(n,m.v)?.alive&&m.v!==seat))return false;p.vote=m.v;return true;
 }return false;
}
// How close it is, from 0 to 9. Torches stutter and hearts race for everyone near, the host included.
export function dread(n,p){
 if(!dark(n)||!p.alive||p.locked)return 0;const s=person(n,n.spirit),{sees}=mapOf(n.map);if(!s||n.taken>=0)return 0;let far=99;
 if(p===s){for(const q of n.people)if(q!==p&&q.alive&&!q.locked)far=Math.min(far,Math.hypot(q.x-p.x,q.z-p.z)+(sees(q.x,q.z,p.x,p.z)?0:4));}else far=Math.hypot(s.x-p.x,s.z-p.z)+(sees(s.x,s.z,p.x,p.z)?0:4);
 return Math.max(0,Math.min(9,Math.round((8.5-far)*1.35)));
}
export const lampBlue=(n,p)=>{if(!n.lamp)return false;const {roomAt}=mapOf(n.map);return roomAt(p.x,p.z)==='P'&&n.people.some(q=>q.seat===n.spirit&&q.alive&&roomAt(q.x,q.z)==='P');};
// What one player may know. Only the host of the spirit, the dead, and a finished night are told where it is.
export function view(n,seat,now){
 const me=person(n,seat),over=n.phase==='over',told=over||!me?.alive&&!!me||seat===n.spirit;
 const log=over?n.log:n.log.map((l,i)=>i<n.log.length-1||n.phase!=='dark'||told?{cut:l.cut,taken:l.taken,room:l.room,locked:l.locked,right:l.right,votes:n.phase==='meet'&&i===n.log.length-1?{}:l.votes}:{cut:l.cut,taken:-1,room:null,locked:-1,right:false,votes:{}});
 return{t:'night',map:n.map??'chawl',now,cut:n.cut,cuts:RULES.cuts,phase:n.phase,ends:n.ends,need:n.need,fuses:n.fuses,traps:n.traps,trapsNeeded:n.trapsNeeded,lamp:n.lamp,verdict:n.verdict,winner:n.winner,why:n.why,log,
  spirit:told?n.spirit:-1,done:seat===n.spirit&&n.taken!==-1,
  spots:n.spots.map(s=>s.open?s.item?2:1:0),
  people:n.people.map(p=>({seat:p.seat,alive:p.alive||!told&&n.phase==='dark'&&p.seat===n.taken,locked:p.locked,item:p.item,voted:p.vote!=null,died:!p.alive&&(n.phase!=='dark'||told)?p.diedAt:null,score:over?p.score:null,hosted:over?p.hosted:null})),
  you:me?{seat,alive:me.alive,locked:me.locked,item:me.item,batt:Math.round(me.batt),vote:me.vote,possessed:me.alive&&seat===n.spirit,blow:canBlow(n,me)}:null};
}
// Positions go out ten times a second. The living are never sent the dead.
// "h" is how nearly your own torch has been choked by a crowd, from 0 to 9, and 10 once it is out.
// The last number is how old, in milliseconds, the position is, so that browsers can draw it where it belongs.
export function snapshot(n,seat,now=0){
 const me=person(n,seat),ghost=!!me&&!me.alive;
 return{t:'s',c:n.phase,p:n.people.filter(p=>p.alive||ghost||n.phase==='over').map(p=>[p.seat,+p.x.toFixed(2),+p.z.toFixed(2),+(((p.r%(2*Math.PI))+2*Math.PI)%(2*Math.PI)).toFixed(2),p.f|(p.choked?F_CHOKED:0)|(p.hold?8:0),Math.max(0,Math.min(999,Math.round(now-p.at)))]),d:me?dread(n,me):0,b:me&&lampBlue(n,me)?1:0,e:me?Math.round(me.batt):0,h:!me?.alive?0:me.choked?10:Math.min(9,Math.floor(10*(me.crowd??0)/RULES.huddle))};
}
