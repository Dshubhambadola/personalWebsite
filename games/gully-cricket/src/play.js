// Everything between bat on ball and the ball going dead: fielders, catches, runs, throws and run outs.
// The picture on screen follows this; it never decides anything itself.
import {LANE,BRICKS,DRY,STEP,stepBall,predict} from './lane.js?v=fbdbd1ff';
import {clamp,lerp} from './rng.js?v=fbdbd1ff';
export const FIELDS={
 balanced:{label:'Balanced',note:'Cover both sides',spots:[[-2.4,-11.4],[2.5,-14.6],[-.7,-24.4]]},
 attack:{label:'Close in',note:'Catches and dots, open behind',spots:[[-2.1,-6.6],[2.2,-7.8],[.9,-23.6]]},
 deep:{label:'Deep',note:'Stop fours, give singles',spots:[[-2.4,-21.8],[2.4,-20.8],[.1,-26.6]]}
};
export const RUN_TIME=1.9,THROW=15.5,ENDS={bowler:{x:0,z:-18.1},striker:{x:0,z:BRICKS.z}};
const FIELDER_SPEED=3.75,SAMPLE=4;
const away=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export class Play{
 constructor({ball,field='balanced',spots=null,bowler={x:.3,z:-15.6},skill=.6,surface=DRY,random=Math.random,humanCatch=false,assist=0,tipRule=true}){
  this.ball={bounces:0,rolling:false,touched:false,...ball};this.surface=surface;this.random=random;this.skill=skill;this.humanCatch=humanCatch;this.assist=assist;this.tipRule=tipRule;
  this.time=0;this.carry=0;this.state='live';this.result=null;this.events=[];this.bonus=0;this.overthrows=0;this.farthest=0;
  this.fielders=[...(spots||FIELDS[field].spots).map(([x,z],i)=>({id:i,role:'fielder',x,z})),{id:3,role:'bowler',...bowler}].map(f=>({...f,delay:.30+random()*.14+(f.role==='bowler'?.32:0),goal:null,arrive:0,mode:'ready',dive:false}));
  this.runner={active:false,p:0,dir:1,queued:false,runs:0,wait:0};this.catchCall=null;this.pressed=null;this.plan();
 }
 emit(type,data={}){this.events.push({type,time:this.time,...data});}
 take(){const e=this.events;this.events=[];return e;}
 speedOf(f){return FIELDER_SPEED*(.84+this.skill*.26)*(f.role==='bowler'?.94:1);}
 // Work out who gets to the ball first, and where.
 plan(){
  const{path,end,time}=predict(this.ball,this.surface);this.path=path;this.pathEnd=end;this.pathTime=time;this.planAt=this.time;
  let best=null;const options=[];
  for(const f of this.fielders){
   let mine=null;const v=this.speedOf(f);
   for(let i=SAMPLE;i<path.length;i+=SAMPLE){
    const p=path[i],free=p.t-Math.max(0,f.delay);if(free<=0||p.y>2.2||(Math.abs(p.x)>LANE.kerb&&p.y>1.4))continue;
    const catchable=!p.touched&&p.bounces===0,tip=!p.touched&&p.bounces===1&&p.y>.32&&p.y<1.7,reach=p.y>.95?.5:.42;
    const gap=Math.max(0,away(f,p)-reach),quick=clamp((p.speed-10)*.034,0,.62),need=gap/v+(gap>.05?.10:0)+quick;
    if(need<=free){mine={f,t:p.t,p,dive:false,margin:free-need,kind:catchable?'catch':tip?'tip':'stop'};break;}
    const diveNeed=Math.max(0,gap-.85)/v+.14+quick;
    if(p.y<1.25&&diveNeed<=free&&!mine){mine={f,t:p.t,p,dive:true,margin:free-diveNeed,kind:catchable?'catch':tip?'tip':'stop'};break;}
   }
   if(mine){options.push(mine);if(!best||mine.t<best.t)best=mine;}
  }
  this.first=best;for(const f of this.fielders){f.goal=null;f.dive=false;f.mode='ready';}
  if(best){best.f.goal={x:lerp(best.f.x,best.p.x,clamp(1-.32/Math.max(.33,away(best.f,best.p)),0,1)),z:lerp(best.f.z,best.p.z,clamp(1-.32/Math.max(.33,away(best.f,best.p)),0,1))};best.f.arrive=this.time+best.t;best.f.mode='chase';best.f.dive=best.dive;
   this.catchCall=best.kind==='catch'?{at:this.time+best.t,fielder:best.f.id,dive:best.dive,called:false}:null;}
  else this.catchCall=null;
  // The next closest backs up. The bowler, or whoever is nearest, covers the bowler's stumps.
  const rest=this.fielders.filter(f=>f!==best?.f),behind=best?.p??path.at(-1);
  const cover=rest.find(f=>f.role==='bowler')??rest.sort((a,b)=>away(a,ENDS.bowler)-away(b,ENDS.bowler))[0];
  if(cover){cover.goal={x:.75,z:ENDS.bowler.z+.35};cover.arrive=0;cover.mode='cover';}
  const back=rest.filter(f=>f!==cover).sort((a,b)=>away(a,behind)-away(b,behind))[0];
  if(back){back.goal={x:clamp(behind.x*.8,-3.2,3.2),z:clamp(behind.z-3.2,-27.6,-4)};back.arrive=0;back.mode='backup';}
 }
 // ---- running ----
 run(){
  if(this.state==='dead')return false;const r=this.runner;
  if(!r.active){r.active=true;r.p=0;r.dir=1;r.wait=.06;r.queued=false;this.emit('run');return true;}
  if(r.dir===-1){r.dir=1;return true;}
  if(r.p>.35&&!r.queued){r.queued=true;this.emit('again');return true;}return false;
 }
 back(){const r=this.runner;if(r.queued){r.queued=false;return true;}if(r.active&&r.dir===1&&r.p<.55){r.dir=-1;this.emit('back');return true;}return false;}
 // Seconds to spare if the batters set off now (or go again). Negative means danger.
 margin(){
  const r=this.runner,need=(r.active?(1-r.p)*RUN_TIME+.10:.06)+RUN_TIME;
  if(this.state==='live'&&!this.first)return this.pathEnd==='four'||this.pathEnd==='six'?9:9-need;
  let left,from;
  if(this.state==='live'){left=Math.max(0,this.planAt+this.first.t-this.time)+this.gatherTime(this.first.dive);from=this.first.p;}
  else if(this.state==='held'){left=Math.max(0,this.readyAt-this.time);from=this.holder;}
  else if(this.state==='thrown'){left=Math.max(0,this.throwEnds-this.time);return left-need+.05;}
  else return 9;
  const near=Math.min(away(from,ENDS.bowler)/THROW+.36,away(from,ENDS.striker)/THROW+.22);return left+near-need;
 }
 gatherTime(dive){return(dive?.85:.52)*(1.2-this.skill*.34);}
 pressCatch(){if(this.catchCall?.called&&this.pressed===null&&this.state!=='dead'){this.pressed=this.time;return true;}return false;}
 finish(result){
  if(this.state==='dead')return;this.state='dead';const r=this.runner;
  this.result={runs:r.runs,out:null,boundary:0,bonus:this.bonus,...result};if(this.result.boundary){this.result.runs=this.result.boundary;this.result.bonus=0;}
  if(this.result.out&&this.result.out!=='runout'){this.result.runs=0;this.result.bonus=0;}
  this.emit('dead',{result:this.result});
 }
 advance(dt){this.carry+=dt;while(this.carry>=STEP&&this.state!=='dead'){this.carry-=STEP;this.step();}return this.take();}
 step(){
  this.time+=STEP;const r=this.runner;
  // Batters running between the wickets.
  if(r.active){
   if(r.wait>0)r.wait-=STEP;else{const ease=r.p<.12?.62:1;r.p+=r.dir*STEP/RUN_TIME*ease*1.04;}
   if(r.dir===-1&&r.p<=0){r.active=false;r.p=0;r.dir=1;this.emit('home');}
   else if(r.p>=1){r.runs++;this.emit('completed',{runs:r.runs});if(r.queued){r.queued=false;r.p=0;r.wait=.10;}else{r.active=false;r.p=0;}}
  }
  for(const f of this.fielders)this.move(f);
  if(this.state==='live')this.liveBall();else if(this.state==='held')this.heldBall();else if(this.state==='thrown')this.thrownBall();
  if(this.time>14)this.finish({});
 }
 move(f){
  if(f.down>0){f.down-=STEP;f.vx=f.vz=0;return;}
  if(!f.goal){f.vx=f.vz=0;return;}
  if(f.mode==='chase'&&this.time<this.planAt+f.delay){f.vx=f.vz=0;return;}
  const dx=f.goal.x-f.x,dz=f.goal.z-f.z,d=Math.hypot(dx,dz);if(d<.02){f.vx=f.vz=0;return;}
  const left=f.arrive-this.time,max=this.speedOf(f)*1.12*(f.dive&&left<.3?2.2:1),v=f.arrive?clamp(d/Math.max(STEP,left),0,max):Math.min(max*.82,d*3),k=Math.min(1,v*STEP/d);
  f.vx=dx/d*v;f.vz=dz/d*v;f.x+=dx*k;f.z+=dz*k;
 }
 liveBall(){
  const b=this.ball;
  for(const e of stepBall(b,STEP,this.surface)){
   this.emit(e.type,e);
   if(e.type==='four'||e.type==='six')return this.finish({boundary:e.type==='six'?6:4});
   if(e.type==='balcony'||e.type==='roof')return this.finish({out:e.type});
   if(e.type==='behind')return this.finish({});
   if(e.target&&!this.bonus){this.bonus=e.target.runs;this.emit('bonus',{target:e.target});}
  }
  this.farthest=Math.max(this.farthest,-b.z);
  const c=this.catchCall;if(c&&!c.called&&this.time>=c.at-.95){c.called=true;this.emit('catchcall',{at:c.at,fielder:c.fielder});}
  if(this.first&&this.time>=this.planAt+this.first.t)this.attempt();
  else if(!this.first&&b.rolling&&Math.hypot(b.vx,b.vz)<.25)this.finish({});
 }
 attempt(){
  const{f,p,dive,margin,kind}=this.first,roll=this.random();
  if(kind==='catch'||(kind==='tip'&&this.tipRule&&!dive)){
   let chance=clamp(.40+this.skill*.46+Math.min(.22,margin*.4)-Math.max(0,p.speed-13)*.03-(dive?.26:0)-(kind==='tip'?.34:0),.08,.97);
   if(this.humanCatch&&kind==='catch'){
    // Wait a moment for a late press, then judge the timing.
    if(this.pressed===null&&this.time<this.planAt+this.first.t+.10){Object.assign(this.ball,{vx:this.ball.vx*.2,vy:0,vz:this.ball.vz*.2});return;}
    const miss=this.pressed===null?null:Math.abs(this.pressed-(this.planAt+this.first.t));
    chance=miss===null?.10+this.assist*.7:miss<.11+this.assist*.06?.985:miss<.24+this.assist*.1?chance*.72:.10;
   }
   if(roll<chance){this.holder=f;this.state='held';this.emit('caught',{fielder:f.id,dive,kind});return this.finish({out:kind==='tip'?'tip':'caught',by:f.id});}
   this.emit('dropped',{fielder:f.id,dive});return this.spill(f,.36);
  }
  const fumble=clamp((p.speed-9)*.017+(dive?.16:0)-this.skill*.10,.02,.42);
  if(roll<fumble){this.emit('fumble',{fielder:f.id,dive});return this.spill(f,.30);}
  this.state='held';this.holder=f;f.goal=null;if(dive)f.down=.35;this.readyAt=this.time+this.gatherTime(dive);this.emit('gather',{fielder:f.id,dive});this.pressed=null;this.catchCall=null;
 }
 spill(f,keep){
  const b=this.ball,a=this.random()*2.4-1.2;const vx=b.vx*keep+Math.sin(a)*1.6,vz=b.vz*keep-Math.cos(a)*.8;Object.assign(b,{vx,vz,vy:1.2+this.random()*1.4,rolling:false,touched:true,bounces:Math.max(1,b.bounces)});
  for(const x of this.fielders)x.delay=x===f?.62:.12;this.pressed=null;this.plan();
 }
 heldBall(){
  const f=this.holder,b=this.ball;Object.assign(b,{x:f.x+.12,y:lerp(b.y,1.0,.05),z:f.z+.18,vx:0,vy:0,vz:0});
  if(this.time<this.readyAt)return;
  if(!this.runner.active){if(this.time>this.readyAt+.42)this.finish({});return;}
  const free=e=>this.fielders.some(o=>o!==f&&away(o,ENDS[e])<1.8);
  const cost=e=>away(f,ENDS[e])/THROW+(e==='bowler'?0:.42)+(free(e)||away(f,ENDS[e])<1.4?0:.35);
  const end=cost('bowler')<=cost('striker')?'bowler':'striker',d=away(f,ENDS[end]);
  this.state='thrown';this.throwTo=end;this.throwFrom={x:b.x,y:1.5,z:b.z};this.throwStart=this.time;this.throwEnds=this.time+.14+d/THROW;
  this.receiver=this.fielders.find(o=>o!==f&&away(o,ENDS[end])<1.8)||null;
  this.throwHit=d<1.4?1:this.receiver?.93:clamp(.56-d*.013+this.skill*.26,.12,.8);this.emit('throw',{fielder:f.id,end,seconds:this.throwEnds-this.time});
 }
 thrownBall(){
  const b=this.ball,to=ENDS[this.throwTo],t=clamp((this.time-this.throwStart)/(this.throwEnds-this.throwStart),0,1);
  b.x=lerp(this.throwFrom.x,to.x,t);b.z=lerp(this.throwFrom.z,to.z,t);b.y=lerp(this.throwFrom.y,.5,t)+Math.sin(t*Math.PI)*.045*away(this.throwFrom,to);
  if(this.time<this.throwEnds+(this.receiver?.18:0))return;
  const r=this.runner,hit=this.random()<this.throwHit,running=r.active&&(r.dir===1?r.p<.965:r.p>.035);
  if(hit){this.emit('stumped',{end:this.throwTo,out:running,close:r.active&&r.p>.8});return running?this.finish({out:'runout'}):this.finish({});}
  this.emit('missed',{end:this.throwTo});
  if(this.overthrows++||!r.active&&!running)return this.finish({});
  // A wild throw runs on, and the batters may steal another.
  const dx=to.x-this.throwFrom.x,dz=to.z-this.throwFrom.z,d=Math.hypot(dx,dz)||1,v=this.throwTo==='striker'?3.1:5;
  Object.assign(b,{vx:dx/d*v,vz:dz/d*v,vy:1,rolling:false,touched:true,bounces:1});this.state='live';for(const f of this.fielders)f.delay=.18;this.plan();
 }
}
// The computer decides whether to run, and changes its mind if a throw is coming.
export function computerRuns(play,judgement=.5,random=Math.random,urgent=0){
 if(play.time<.34||play.state==='dead')return;const r=play.runner,noise=(random()-.5)*(1-judgement)*.10,m=play.margin()+noise;
 if(!r.active){if(!play.decided&&m>.16-urgent*.25&&play.pathEnd!=='six'&&!(play.first?.kind==='catch'&&play.ball.bounces===0&&!play.ball.touched)){play.run();}}
 else if(r.p>.5&&r.p<.9&&!r.queued&&m>.20-urgent*.25)play.run();
}
