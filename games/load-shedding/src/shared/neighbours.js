// Computer neighbours. They fill empty places, play the solo night, and mind the body of anyone who loses their
// connection. They only use what a person in their shoes could see, and act through the same rules as everyone else.
import {mapOf} from './maps.js?v=7f2a83a0';
import {RULES,PACE,F_TORCH,F_RUN,act,person,guarded,kept,canBlow,dread,dark} from './night.js?v=7f2a83a0';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pick=(a,rnd)=>a[Math.floor(rnd()*a.length)];
const LINES={was:(map,room)=>`I was ${map.inside(room)}.`,saw:(map,name,room)=>`I saw ${name} near ${map.say(room)}.`,alone:()=>'I was alone. I saw nobody.',saved:name=>`It was ${name}. The charm burned in my hand!`};
// Set from hundreds of simulated nights: how long a possessed neighbour waits, and how many seek company.
export const TUNE={wait:9000,spread:17000,social:.55,huddle:.6};
const fresh=()=>({seen:{},trail:null,goal:null,wait:0,lines:[],mood:0,cut:-1,phase:''});

export function think(n,p,now,dt,say,rnd,names){
 const b=p.b??=fresh(),{HEART,METER,ALTAR,refuge}=mapOf(n.map);
 if(b.phase!==n.phase||b.cut!==n.cut){enter(n,p,b,now,rnd,names);b.phase=n.phase;b.cut=n.cut;}
 if(p.alive&&(n.phase==='lights'||n.phase==='dark'))watch(n,p,b,now);
 if(n.phase==='meet'){if(b.lines.length&&now>=b.lines[0].at){const l=b.lines.shift();say('all',{t:'chat',from:p.seat,m:l.m});}if(p.alive&&p.vote==null&&now>=b.voteAt)act(n,p.seat,{t:'vote',v:choose(n,p,b,rnd)},now,say,rnd)&&(b.told=true);return b.told?(b.told=false,true):false;}
 if(!p.alive)return drift(n,p,b,now,dt,rnd,say);
 if(p.locked||n.phase!=='lights'&&n.phase!=='dark'||now<p.stun)return false;
 const haunting=dark(n)&&p.seat===n.spirit&&n.taken===-1;
 // On the hunt it keeps its torch lit, like everybody else, until the last few steps.
 const prey=haunting&&now>b.hunt&&b.prey!=null?person(n,b.prey):null;p.f=dark(n)&&p.batt>0&&!(now<p.out)&&!p.choked&&!(prey&&dist(p,prey)<5)?F_TORCH:0;
 if(haunting&&now>b.hunt)return hunt(n,p,b,now,dt,say,rnd);
 // Something is close, or a ghost is knocking to say so: run.
 const knock=dark(n)&&p.seat!==n.spirit&&n.people.find(q=>!q.alive&&q.rang&&now-q.rang<900&&dist(q,p)<11);
 if(dark(n)&&p.seat!==n.spirit&&now>(b.fled??0)&&(knock||dread(n,p)>=5&&rnd()<.35)){b.fled=now+6000;b.run=now+4200;b.goal={kind:'flee',...pick([HEART,METER,ALTAR,...refuge].filter(q=>dist(q,p)>5&&(!knock||dist(q,knock)>5)),rnd)};b.trail=null;p.hold=null;}
 // The torches have just been blown out: most people run to whoever they saw last.
 if(dark(n)&&p.seat!==n.spirit&&now<p.out&&b.hid!==n.cut){b.hid=n.cut;const q=Object.values(b.seen).filter(s=>s.at>now-5000).sort((x,y)=>dist(p,x)-dist(p,y))[0];if(q&&rnd()<TUNE.huddle){b.run=now+RULES.out;b.wait=0;b.goal={kind:'join',x:q.x,z:q.z};b.trail=null;p.hold=null;}}
 if(p.hold)return false;
 // Its torch is dying because somebody is too close: step away, but stay where they can see each other.
 if(dark(n)&&p.crowd>RULES.huddle*.5&&b.goal?.kind!=='part'&&b.goal?.kind!=='flee'&&rnd()<.12){b.goal=part(n,p,rnd);b.trail=null;b.wait=0;}
 if(now<b.wait)return false;
 if(!b.goal||!still(n,p,b))b.goal=plan(n,p,b,now,rnd),b.trail=null;
 if(!walk(n,p,b,b.goal,now<(b.run??0)?PACE.run*.94:PACE.walk*(dark(n)?.92:1),now,dt))return false;
 const g=b.goal;b.goal=null;b.wait=now+250+rnd()*900;
 if(g.kind==='spot')act(n,p.seat,{t:'hold',k:'spot',i:g.i},now,say,rnd);else if(g.kind==='fit')act(n,p.seat,{t:'hold',k:'fit'},now,say,rnd);else if(g.kind==='lamp')act(n,p.seat,{t:'hold',k:'lamp'},now,say,rnd);else if(g.kind==='pull')act(n,p.seat,{t:'hold',k:'pull'},now,say,rnd);
 else if(g.kind==='join')b.wait=now+800+rnd()*1500;
 return false;
}
function enter(n,p,b,now,rnd,names){
 const M=mapOf(n.map);b.goal=b.trail=null;b.wait=now+rnd()*1600;
 if(n.phase==='dark'){b.hunt=now+TUNE.wait+rnd()*TUNE.spread;b.social=rnd()<TUNE.social;b.seen={};b.prey=null;b.where={};}
 if(n.phase==='meet'){
  b.voteAt=now+13_000+rnd()*15_000;b.lines=[];if(!p.alive)return;const add=(m,t)=>b.lines.push({m,at:now+t}),spirit=p.seat===n.spirit,log=n.log.at(-1);
  if(log.saved===p.seat){add(LINES.saved(names[n.spirit]),1800+rnd()*1500);for(let i=0;i<4;i++)hear(n,p.seat,n.spirit);return;}
  let mine=Object.entries(b.where??{}).map(([r,c])=>[r,M.passage.includes(r)?c*.4:c]).sort((x,y)=>y[1]-x[1])[0]?.[0]??'h';if(spirit)mine=pick(M.alibis.split('').filter(r=>r!==log.room),rnd);
  add(LINES.was(M,mine),2500+rnd()*6000);
  const seen=Object.entries(b.seen).filter(([s])=>person(n,+s)?.alive).sort((x,y)=>y[1].at-x[1].at)[0];
  // The spirit's host points at somebody else.
  if(spirit){const others=n.people.filter(q=>q.alive&&q!==p);if(rnd()<.65&&others.length)add(LINES.saw(M,names[pick(others,rnd).seat],log.room??'h'),9500+rnd()*5000);}
  else if(seen)add(LINES.saw(M,names[+seen[0]],seen[1].room),9000+rnd()*5000);else add(LINES.alone(),9000+rnd()*4000);
 }
}
function watch(n,p,b,now){
 const {roomAt,sees}=mapOf(n.map),r=roomAt(p.x,p.z);if(dark(n))(b.where??={})[r]=(b.where[r]??0)+1;
 for(const q of n.people){if(q===p||!q.alive||q.locked)continue;const d=dist(p,q);if(d<(dark(n)?q.f&F_TORCH?10:4:12)&&sees(p.x,p.z,q.x,q.z)){const s=b.seen[q.seat]??={};s.at=now;s.room=roomAt(q.x,q.z);s.x=q.x;s.z=q.z;(s.path??=[]).push([now,q.x,q.z]);if(s.path.length>420)s.path.shift();}}
 if(n.taken>=0&&!b.heard)b.heard=now;if(n.taken<0)b.heard=0;
}
// Weigh up who could have been there when the scream came.
function choose(n,p,b,rnd){
 const log=n.log.at(-1),others=n.people.filter(q=>q.alive&&q!==p);if(log.saved===p.seat)return n.spirit;
 if(p.seat===n.spirit)return rnd()<.75?pick(others,rnd).seat:-1;if(log.taken<0&&log.saved<0&&rnd()<.75)return-1;
 const spot=person(n,log.taken)?.diedAt,score=others.map(q=>{let s=rnd()*.75;const seen=b.seen[q.seat];if(spot&&b.heard&&seen?.path){let best=null;for(const e of seen.path)if(!best||Math.abs(e[0]-b.heard)<Math.abs(best[0]-b.heard))best=e;const gap=Math.abs(best[0]-b.heard)/1000,far=Math.hypot(best[1]-spot.x,best[2]-spot.z)-gap*4.5;if(far>2.5)s-=2;else if(gap<9)s+=.55;}s+=(b.accused?.[q.seat]??0)*.3;return[q.seat,s];}).sort((x,y)=>y[1]-x[1]);
 b.accused={};return score[0]&&score[0][1]>.42?score[0][0]:-1;
}
export function hear(n,seat,who){for(const p of n.people)if(p.b&&p.seat!==seat&&p.seat!==who)(p.b.accused??={})[who]=(p.b.accused[who]??0)+1;}
function still(n,p,b){const g=b.goal;return g.kind==='spot'?!n.spots[g.i].open&&p.item!==1:g.kind==='fit'?p.item===1:g.kind==='lamp'?p.item===4&&!n.lamp:g.kind==='pull'?p.seat===n.spirit&&n.fuses>0:true;}
function plan(n,p,b,now,rnd){
 const {SPOTS,METER,ALTAR,HEART}=mapOf(n.map);
 if(p.item===1&&!(p.seat===n.spirit&&rnd()<.3))return{kind:'fit',x:METER.x,z:METER.z};
 if(p.item===4&&dark(n)&&!n.lamp)return{kind:'lamp',x:ALTAR.x,z:ALTAR.z};
 if(p.seat===n.spirit&&n.phase==='lights'&&n.fuses>0&&rnd()<.16)return{kind:'pull',x:METER.x,z:METER.z};
 if(dark(n)&&b.social&&p.seat!==n.spirit){const q=n.people.filter(q=>q!==p&&q.alive&&!q.locked&&b.seen[q.seat]?.at>now-5000).sort((x,y)=>dist(p,x)-dist(p,y))[0];if(q&&dist(p,q)>4.2)return{kind:'join',...beside(n,p,b.seen[q.seat],rnd)};}
 const free=SPOTS.filter(s=>!n.spots[s.i].open&&s.room!=='L').map(s=>[s,dist(p,s)*(1+rnd()*.9)+(n.people.some(q=>q!==p&&q.alive&&dist(q,s)<2)?6:0)]).sort((x,y)=>x[1]-y[1])[0];
 return free?{kind:'spot',i:free[0].i,x:free[0].x,z:free[0].z}:{kind:'join',x:HEART.x+rnd()*4-2,z:HEART.z-2};
}
// Near enough to be company, not so near that it chokes both torches.
function beside(n,p,q,rnd){const {free,sees}=mapOf(n.map),a=Math.atan2(p.x-q.x,p.z-q.z)+rnd()-.5,x=q.x+Math.sin(a)*3.4,z=q.z+Math.cos(a)*3.4;return free(x,z,.25)&&sees(x,z,q.x,q.z)?{x,z}:{x:q.x+rnd()-.5,z:q.z+rnd()-.5};}
function part(n,p,rnd){
 const {free,sees,HEART,METER,refuge}=mapOf(n.map),others=n.people.filter(q=>q!==p&&q.alive&&!q.locked&&dist(p,q)<9),q=[...others].sort((x,y)=>dist(p,x)-dist(p,y))[0];let best=null,far=1e9;
 if(q)for(let i=0;i<14;i++){const a=rnd()*Math.PI*2,r=3.1+rnd()*1.8,x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r;if(free(x,z,.25)&&sees(x,z,q.x,q.z)&&others.every(o=>Math.hypot(o.x-x,o.z-z)>RULES.crowd+.4)&&dist(p,{x,z})<far){best={x,z};far=dist(p,best);}}
 return{kind:'part',...(best??pick([HEART,METER,...refuge].filter(o=>dist(o,p)>4),rnd)??HEART)};
}
function walk(n,p,b,goal,pace,now,dt){
 const {route,slide,SPOTS}=mapOf(n.map),shut=n.people.some(q=>q.locked);if(!b.trail||b.trailFor!==goal){b.trail=route(p.x,p.z,goal.x,goal.z,shut)??[];b.trailFor=goal;b.stuck=0;}
 let left=pace*dt/1000;while(left>0&&b.trail.length){const t=b.trail[0],d=dist(p,t);if(d<.12){b.trail.shift();continue;}const step=Math.min(left,d),q=slide(p.x,p.z,(t.x-p.x)/d*step,(t.z-p.z)/d*step,shut);const moved=dist(p,q);p.r=turn(p.r,Math.atan2(-(t.x-p.x),-(t.z-p.z)),dt/140);p.x=q.x;p.z=q.z;left-=step;if(moved<step*.3){if(++b.stuck>12){b.trail=null;b.goal=null;return false;}break;}}
 if(pace>PACE.walk)p.f|=F_RUN;p.at=now;if(b.trail.length)return false;p.r=goal.i!=null?Math.atan2(SPOTS[goal.i].prop.fx,SPOTS[goal.i].prop.fz):p.r;return true;
}
const turn=(a,b,k)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*Math.min(1,k);};
function hunt(n,p,b,now,dt,say,rnd){
 // It senses the living, but still has to reach one who is alone.
 if(!b.prey||now>b.rethink){b.rethink=now+1300;const c=n.people.filter(q=>q!==p&&q.alive&&!q.locked&&!guarded(n,q,now)).sort((x,y)=>dist(p,x)-dist(p,y))[0];b.prey=c?c.seat:null;b.goal=b.trail=null;}
 const v=b.prey==null?null:person(n,b.prey);
 // Nobody is alone, but some only just have company: go near them and blow the torches out.
 if(!v&&canBlow(n,p)){const q=n.people.filter(q=>q!==p&&q.alive&&!q.locked&&guarded(n,q)==='company'&&!kept(n,q,RULES.close)).sort((x,y)=>dist(p,x)-dist(p,y))[0];if(q){if(dist(p,q)<4&&mapOf(n.map).sees(p.x,p.z,q.x,q.z)){b.rethink=0;return act(n,p.seat,{t:'blow'},now,say,rnd);}walk(n,p,b,{x:q.x,z:q.z,kind:'hunt'},PACE.walk*1.15,now,dt);return false;}}
 if(!v){if(!b.goal)b.goal=plan(n,p,b,now,rnd);if(walk(n,p,b,b.goal,PACE.walk,now,dt))b.goal=null;return false;}
 if(dist(p,v)<RULES.grab&&mapOf(n.map).sees(p.x,p.z,v.x,v.z))return act(n,p.seat,{t:'grab',v:v.seat},now,say,rnd);
 if(!b.goal||dist(b.goal,v)>1)b.goal={x:v.x,z:v.z,kind:'hunt'},b.trail=null;walk(n,p,b,b.goal,dist(p,v)<7?PACE.haunt*.93:PACE.walk*1.15,now,dt);return false;
}
function drift(n,p,b,now,dt,rnd,say){
 if(n.phase!=='lights'&&n.phase!=='dark')return false;const {W,D}=mapOf(n.map);if(!b.goal||dist(p,b.goal)<.5)b.goal={x:2+rnd()*(W-4),z:2+rnd()*(D-4)};const d=dist(p,b.goal);p.x+=(b.goal.x-p.x)/d*1.5*dt/1000;p.z+=(b.goal.z-p.z)/d*1.5*dt/1000;p.r=Math.atan2(-(b.goal.x-p.x),-(b.goal.z-p.z));p.at=now;
 if(dark(n)&&rnd()<dt/16000){const s=person(n,n.spirit);if(s&&dist(s,p)<7)act(n,p.seat,{t:'knock'},now,say,rnd);}return false;
}
