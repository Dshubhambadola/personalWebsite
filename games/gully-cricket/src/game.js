// Runs a match: moves people and the ball to follow the rules, and asks the interface to show what happened.
import {Vector3} from '../vendor/three.js?v=fbdbd1ff';
import {clamp,lerp,smooth,seededRandom} from './rng.js?v=fbdbd1ff';
import {LANE,BRICKS,DRY,WET,STEP,stepBall} from './lane.js?v=fbdbd1ff';
import {CricketMatch} from './match.js?v=fbdbd1ff';
import {makeDelivery,flightTime,deliveryPoint,judgeRelease,computerDelivery,RELEASE_Z,ARRIVE_Z,LENGTHS} from './bowling.js?v=fbdbd1ff';
import {CLIP_CONTACT,CONTACT_DELAY,SHOTS,LEVELS,MAX_ANGLE,playShot,suitability,adviceFor,computerSwing,familiarity} from './batting.js?v=fbdbd1ff';
import {Play,FIELDS,ENDS,computerRuns} from './play.js?v=fbdbd1ff';
import {SQUAD,MOVES,matchSummary} from './league.js?v=fbdbd1ff';
import {RIVAL_LOOKS,headingTo} from './people.js?v=fbdbd1ff';
const RIVAL_NAMES=['Iqbal','Mohit','Tara','Jassi','Kunal','Zoya','Ritu'],WIDE=.93,MARK={bowler:[.25,-25.2],partner:[1.22,-17.35],striker:-.34};
const LINES={
 six:['Over the wall! Who is fetching that?','That one is on the terrace next door.','Aunty’s flowerpots never stood a chance.','Gone! New ball fund starts now.'],
 four:['Off the wall and nobody moved.','Clean as a whistle, all along the ground.','The yellow wall takes another beating.'],
 bowled:['Straight through. The bricks are everywhere!','Beaten all ends up.','That is brick-hitting accuracy.'],
 caught:['Up in the air, and safely taken.','Big swing, safe hands.','He could not resist.'],
 tip:['One bounce, one catch. Lane rules!','One tip, one hand. Gone!'],
 balcony:['Into the balcony. That is out here!','Aunty has kept the ball. Out!'],
 roof:['Lost on the roof. Out, and you fetch it.'],
 runout:['Short of the crease!','A direct hit would do, and it did.'],
 dot:['Straight to the fielder.','No run there.','Good stop.']
};
LINES.caught[2]='Could not resist the big one.';
const pickLine=k=>LINES[k][Math.floor(Math.random()*LINES[k].length)];
export class Game{
 constructor({scene,street,people,fx,cams,audio,replay,ui,save}){
  Object.assign(this,{scene,street,people,fx,cams,audio,replay,ui,save});this.random=Math.random;this.phase='off';this.time=0;this.slow=1;this.wantSlow=1;this.paused=false;this.demo=false;this.v=new Vector3();
  this.you=SQUAD.map((s,i)=>people.create(s.look,{number:[7,18,45,10,99,3][i],name:s.name}));this.them=RIVAL_LOOKS.map((l,i)=>people.create(l,{number:[1,22,11,77,9,33,5][i],name:RIVAL_NAMES[i],trim:'#fff6df'}));
  for(const p of[...this.you,...this.them]){scene.add(p.root);p.root.visible=false;p.x=0;p.z=0;}this.release=new Vector3(0,1.9,RELEASE_Z);
 }
 get humanBat(){return !this.demo&&(this.mode==='nets'||this.match.humanBatting);}
 get humanBowl(){return !this.demo&&this.mode!=='nets'&&!this.match.humanBatting;}
 get surface(){return this.venue==='monsoon'?WET:DRY;}
 get window(){return LEVELS[this.level].window;}
 // ---- setting up ----
 start({mode='quick',rival,rivalIndex=0,level='medium',overs=2,wickets=3,first='you',chase=null,venue='evening',seed=null,demo=false}){
  Object.assign(this,{mode,rival,rivalIndex,level,venue,seed,demo,overs,wickets});this.match=new CricketMatch({first,overs,wickets,chase});this.extra={chai:0,tips:0,perfect:0,lastBall:false,superOver:false};this.josh=0;this.armed=false;this.nets=mode==='nets'?{balls:0,runs:0,perfect:0,sixes:0,streak:0,best:0,shape:'mixed',pace:.4,last:null}:null;
  this.clean();this.street.setMood(venue);this.audio.scene({venue,level:demo?'menu':'play'});const w=this.save.wear,kit=this.ui.kit(w.kit);for(const p of this.you)p.dress(kit.colour,kit.trim);for(const p of this.them)p.dress(rival.colour,rival.trim);this.fx.dress(demo?'tennis':w.ball);
  this.cast=[...this.them.slice(rivalIndex%2),...this.them.slice(0,rivalIndex%2)];this.beginInnings();
 }
 clean(){this.fx.hideGuides();this.fx.showBall(false);this.play=null;this.result=null;this.slow=this.wantSlow=1;this.replaying=null;this.paused=false;}
 stop(){this.clean();this.phase='off';this.match=null;}
 beginInnings(){this.recent=[];this.seen=[];this.field='balanced';this.plan={shape:'pace',pace:.5,line:.05,pitch:LENGTHS.good};this.toBall({tap:true,cut:true});}
 superOver(){this.match=this.match.startSuperOver();this.extra.superOver=true;this.beginInnings();}
 nextInnings(){this.match.nextInnings();this.beginInnings();}
 batterName(i){return this.match.humanBatting?SQUAD[i%6].name:this.cast[i%7].root.name;}
 roles(){
  const nets=this.mode==='nets',c=this.match.current,mine=nets||this.match.humanBatting,bat=mine?this.you:this.cast,bowl=mine?this.cast:this.you,over=nets?0:Math.floor(c.balls/6);
  this.striker=bat[c.striker%bat.length];this.partner=bat[c.partner%bat.length];this.bowler=bowl[over%3];this.fielders=bowl.slice(0,4).filter(p=>p!==this.bowler).slice(0,3);if(this.fielders.length<3)this.fielders.push(bowl[4]);
  for(const p of[...this.you,...this.them]){const on=p===this.striker||p===this.partner||p===this.bowler||this.fielders.includes(p);if(on&&!p.root.visible)p.fresh=true;p.root.visible=on;if(p!==this.striker&&p!==this.partner)p.hideBat();}
  const skin=mine&&!this.demo?this.save.wear.bat:'classic';this.striker.giveBat(skin);this.partner.giveBat(mine?'classic':'tape');
 }
 // ---- the wait before each ball ----
 toBall({tap=false,cut=false}={}){
  this.roles();this.fx.hideGuides();this.fx.stopTrail();this.fx.showBall(false);this.play=null;this.result=null;this.swung=null;this.phase='ready';this.t=0;this.wantSlow=1;this.after=null;this.flash=0;this.delivery=null;this.noball=false;this.replay.begin([this.striker,this.partner,this.bowler,...this.fielders],this.fx.ball,[...this.fx.wickets.striker.items,...this.fx.wickets.bowler.items]);
  for(const w of Object.values(this.fx.wickets)){w.reset();w.down=false;}
  const nets=this.mode==='nets';if(!this.humanBowl)this.field=nets?'balanced':this.rival.fields[Math.floor(this.match.current.balls/3)%this.rival.fields.length]??'balanced';if(this.humanBowl===false&&!this.match.humanBatting)this.field='balanced';
  const s=this.striker;s.root.position.set(MARK.striker,0,0);s.root.rotation.y=0;s.play('Ready',{fade:cut?0:.2,force:true});const p=this.partner;p.root.position.set(MARK.partner[0],0,MARK.partner[1]);p.root.rotation.y=Math.PI;p.play('Idle',{fade:0});
  const spots=FIELDS[this.field].spots;this.fielders.forEach((f,i)=>{f.home=spots[i];if(cut||f.fresh||Math.hypot(f.root.position.x-spots[i][0],f.root.position.z-spots[i][1])>9){f.root.position.set(spots[i][0],0,spots[i][1]);f.root.rotation.y=headingTo(-spots[i][0],-spots[i][1]);f.play('Field',{fade:0});}f.fresh=false;});
  const b=this.bowler;b.home=MARK.bowler;if(cut||b.fresh||b.root.position.z>-20){b.root.position.set(b.home[0],0,b.home[1]);}b.fresh=false;b.root.rotation.y=Math.PI;b.play('Idle',{fade:0});
  this.wait=tap&&!this.demo&&!this.humanBowl?Infinity:this.demo?1:.95;this.jumpCamera(this.humanBowl?'aim':'bat',cut||this.cams.mode!=='bat');this.phaseUi(tap);this.ui.hud(this);
 }
 jumpCamera(mode,cut=false,data={}){if(this.demo){if(this.cams.mode!=='home')this.cams.set('home',{},true);return;}this.cams.set(mode,data,cut);}
 phaseUi(tap=false){if(this.demo)return;this.ui.phase(this.phase==='ready'?(this.humanBowl?'aim':tap||this.wait===Infinity?'tap':'wait'):this.phase,this);}
 begin(){if(this.phase==='ready'&&this.wait===Infinity){this.wait=.35;this.ui.phase('wait',this);return true;}return false;}
 // ---- bowling ----
 setPlan(p){Object.assign(this.plan,p);this.plan.line=clamp(this.plan.line,-.72,.72);this.plan.pitch=clamp(this.plan.pitch,-11.3,-.9);}
 setField(f){this.field=f;this.fielders.forEach((p,i)=>p.home=FIELDS[f].spots[i]);}
 bowl(){if(this.phase!=='ready'||!this.humanBowl)return false;this.settings={...this.plan,josh:this.armed};this.startRun();this.jumpCamera('bowl');return true;}
 startRun(){
  this.phase='runup';this.t=0;this.released=null;const slow=['offspin','legspin','slower'].includes(this.settings.shape);this.runTime=(slow?1.5:1.85)+(this.humanBowl?.35:0);this.runFrom=this.bowler.root.position.z=slow?-23.1:MARK.bowler[1];this.bowler.root.position.x=MARK.bowler[0];this.bowlPlayed=false;this.fx.showBall(true);this.fx.stopTrail();this.phaseUi();
 }
 // Tapping while the bar is in the green gives the best ball.
 letGo(at=this.t){if(this.phase!=='runup'||!this.humanBowl||this.released||this.t<this.runTime-.75)return false;this.released=judgeRelease(at-this.runTime);this.ui.released(this.released);return true;}
 deliver(){
  const b=this.bowler,wet=this.venue==='monsoon';let quality;
  if(this.humanBowl){this.released??=judgeRelease(null);quality=this.released.quality;this.noball=this.released.noball;if(this.settings.josh){this.josh=0;this.armed=false;}}else{quality=this.computer.quality;this.noball=this.computer.noball;}
  const d=this.delivery=makeDelivery(this.settings,quality,this.ballRandom);if(d.kind==='swing')d.amount*=MOVES[this.venue]??1;
  b.hand('L',this.release);this.release.z=clamp(this.release.z,-17.9,-16.4);this.release.y=clamp(this.release.y,1.5,2.4);this.release.x=clamp(this.release.x,-.4,.6);
  this.wet=wet;const pacing=this.humanBat?{easy:1.32,medium:1.16,hard:1.02}[this.level]*(this.save.seen.bat?1:1.2):1.12;this.T=flightTime(d,this.release)*pacing;this.arrival=deliveryPoint(d,1,this.release,wet);this.bounceAt=clamp((d.pitch-this.release.z)/(ARRIVE_Z-this.release.z),.2,.985);
  this.phase='flight';this.t=0;this.swung=null;this.passed=false;this.bounced=false;this.late=null;this.fx.startTrail();this.audio.play('whoosh');this.replay.mark('release');this.phaseUi();if(this.noball&&!this.demo){this.ui.flag('NO BALL','Free hit next');this.audio.play('whistle');}
  if(!this.humanBat){const c=this.match.current,recent=this.recent,context={needed:this.match.needed,ballsLeft:this.match.ballsLeft,wicketsLeft:this.match.wicketLimit-c.wickets},profile=this.match.humanBatting?{timing:.075,aggression:.7,loft:.45}:this.rival.bat;const s=computerSwing({delivery:d,arrival:this.arrival,profile,context,familiar:familiarity(recent,d)},this.random);this.ai=s.leave?null:{...s,at:this.T-CONTACT_DELAY+s.error,power:profile.power??1};}
  this.recent.push({shape:d.shape,length:d.length});
 }
 // ---- batting ----
 // angle in degrees: left is the leg side. at: when the player pressed, on this ball's clock.
 swing({angle=0,loft=false,defend=false,at=this.t,power=1}={}){
  if(this.phase!=='flight'||this.swung||this.passed)return false;const josh=this.humanBat&&this.armed&&!defend,error=at+CONTACT_DELAY-this.T;
  if(this.humanBat&&error<-.55)return false;// far too early to be meant
  const r=playShot({error,window:this.humanBat?this.window:LEVELS.medium.window,angle:clamp(angle,-MAX_ANGLE,MAX_ANGLE),loft,defend,josh,delivery:this.delivery,arrival:this.arrival,power},this.random);
  if(josh){this.josh=0;this.armed=false;}const contact=r.hit?Math.max(this.t+.045,this.T+clamp(error,-.07,.02)):this.t+CONTACT_DELAY;this.swung={...r,error,contact,loft,asked:angle};
  this.striker.play(SHOTS[r.shot].clip,{once:true,fade:.05,speed:clamp(CLIP_CONTACT/Math.max(.05,contact-this.t),1,5),then:r.hit?null:'Ready'});this.audio.play('whoosh');if(this.humanBat){this.ui.swung(this.swung,this);if(r.hit&&r.label==='Perfect timing')this.extra.perfect++;}return true;
 }
 contact(){
  const s=this.swung,b=s.ball,q=s.quality;this.replay.mark('contact');this.phase='play';this.t=0;this.fx.cue(false);this.fx.aim(false);this.fx.pitch(false);
  if(!this.demo){if(s.shot==='defend')this.audio.play('block');else if(s.edge)this.audio.play('edge');else this.audio.play('bat',q);if(q>.8&&!s.edge&&s.shot!=='defend'){this.fx.sparks(b.x,b.y,b.z,q>.93?1.2:.7);this.cams.kick(.3+q*.2);this.ui.buzz(q>.93?35:18);this.hold=q>.93?.055:.03;}}
  this.play=new Play({ball:b,field:this.field,spots:this.fielders.map(f=>[f.root.position.x,f.root.position.z]),bowler:{x:this.bowler.root.position.x,z:this.bowler.root.position.z},skill:this.match.humanBatting||this.mode==='nets'?this.rival.skill:.66,surface:this.surface,random:this.random,humanCatch:this.humanBowl&&!this.save.settings.autoCatch,assist:{easy:1,medium:.55,hard:.2}[this.level]});
  this.runStart={a:this.striker.root.position.x,az:this.striker.root.position.z};this.busy=new Map();this.phaseUi();if(this.humanBowl)this.jumpCamera('hit',true,{ball:this.fx.ball.position});else this.jumpCamera('hit',false,{ball:this.fx.ball.position});
 }
 run(){if(this.phase==='play'&&this.humanBat&&this.mode!=='nets'){const ok=this.play.run();if(ok){this.audio.play('tap');this.save.seen.run=true;}return ok;}return false;}
 back(){return this.phase==='play'&&this.humanBat&&this.play.back();}
 catchBall(){if(this.phase==='play'&&this.humanBowl&&this.play.pressCatch()){this.audio.play('tap');this.ui.catchPrompt(null);return true;}return false;}
 arm(){if(this.josh<1||this.demo)return false;this.armed=!this.armed;this.audio.play(this.armed?'arm':'back');this.ui.hud(this);return true;}
 gain(v){if(this.mode==='nets')return;const full=this.josh>=1;this.josh=clamp(this.josh+v,0,1);if(!full&&this.josh>=1&&!this.demo){this.audio.play('arm');this.ui.joshReady(this);}}
 // The main button does whatever makes sense right now.
 primary(){if(this.replaying){this.replaying.end=0;return true;}if(this.phase==='ready')return this.humanBowl?this.bowl():this.begin();if(this.phase==='runup')return this.letGo();if(this.phase==='play')return this.humanBat?this.run():this.catchBall();if(this.phase==='after'&&this.t>.5){this.skip=true;return true;}return false;}
 // ---- every frame ----
 update(real){
  if(this.phase==='off')return;if(this.hold>0){this.hold-=real;return;}
  this.slow+=(this.wantSlow-this.slow)*(1-Math.exp(-14*real));const dt=Math.min(.05,real)*this.slow;this.time+=dt;
  if(this.replaying){this.updateReplay(real);return;}this.t+=dt;
  if(this.phase==='ready'){this.wait-=dt;this.settle(dt);if(this.humanBowl)this.fx.pitch(true,this.plan.line,this.plan.pitch,this.armed?'#ff4f8b':'#ff7a3c',1.5);else if(this.wait<=0){this.pickBall();this.startRun();}}
  else if(this.phase==='runup')this.updateRun(dt);else if(this.phase==='flight')this.updateFlight(dt);else if(this.phase==='play')this.updatePlay(dt);else if(this.phase==='miss')this.updateMiss(dt);else if(this.phase==='after')this.updateAfter(dt);
  for(const p of[this.striker,this.partner,this.bowler,...this.fielders])p.update(dt);
  if(['runup','flight','play','miss','after'].includes(this.phase))this.replay.capture(dt);
 }
 pickBall(){
  const n=this.mode==='nets'?this.nets.balls:this.match.current.history.length;this.ballRandom=this.seed!==null?seededRandom((this.seed+n*7919)>>>0):this.random;
  if(this.mode==='nets'){const s=this.nets,shapes=['pace','inswing','outswing','offspin','legspin','slower'],shape=s.shape==='mixed'?shapes[Math.floor(this.random()*6)]:s.shape,c=computerDelivery({weights:{[shape]:1},pace:[s.pace,s.pace+.12],accuracy:.88,noball:0},[],this.random);this.computer=c;}
  else this.computer=computerDelivery(this.match.humanBatting?this.rival.bowl:{accuracy:.75},this.match.current.history,this.ballRandom,{death:this.match.ballsLeft<=3});
  this.settings=this.computer.settings;
 }
 settle(dt){// Everyone walks back to their mark.
  for(const f of[...this.fielders,this.bowler]){const p=f.root.position,dx=f.home[0]-p.x,dz=f.home[1]-p.z,d=Math.hypot(dx,dz);if(d>.08){const v=Math.min(d*4,4.2),k=v*dt/d;p.x+=dx*Math.min(1,k);p.z+=dz*Math.min(1,k);f.stride(v);f.face(headingTo(dx,dz),dt);}else{f.play(f===this.bowler?'Idle':'Field',{fade:.25});f.face(f===this.bowler?Math.PI:headingTo(-p.x,-p.z),dt,6);}}
 }
 updateRun(dt){
  this.settleFielders(dt);const b=this.bowler,s=clamp(this.t/this.runTime,0,1),z=lerp(this.runFrom,-17.75,s**1.3),v=(z-b.root.position.z)/Math.max(dt,.001);b.root.position.z=z;b.root.rotation.y=Math.PI;
  if(this.t>=this.runTime-.66){if(!this.bowlPlayed){this.bowlPlayed=true;b.play('Bowl',{once:true,fade:.12,then:'Field'});}}else b.stride(Math.max(1,v));
  b.hand('L',this.v);this.fx.moveBall(this.v.x,this.v.y+.03,this.v.z,0);
  if(this.humanBowl){this.fx.pitch(true,this.plan.line,this.plan.pitch,this.armed?'#ff4f8b':'#ff7a3c',1.5);this.ui.meter((this.t-this.runTime+.75)/1.0);}
  const late=this.humanBowl&&!this.released?.20:0;if(this.t>=this.runTime+late||(this.t>=this.runTime&&this.released))this.deliver();
 }
 settleFielders(dt){for(const f of this.fielders){const p=f.root.position;f.play('Field',{fade:.25});f.face(headingTo(-p.x,-p.z),dt,6);}}
 followThrough(dt){const p=this.bowler.root.position;if(p.z<-15.7){p.z=Math.min(-15.7,p.z+dt*Math.max(.6,(-15.4-p.z)*2.1));p.x+=(.42-p.x)*dt*2;}}
 updateFlight(dt){
  this.settleFielders(dt);this.followThrough(dt);const d=this.delivery,u=this.t/this.T,p=deliveryPoint(d,Math.min(u,1.4),this.release,this.wet),wide=Math.abs(this.arrival.x)>WIDE;
  if(!this.bounced&&u>=this.bounceAt){this.bounced=true;this.fx.pitch(false);this.fx.puff(p.x,p.z,.7,'#c7ab84',this.wet);this.audio.play('bounce',.5,this.wet);}
  this.fx.moveBall(p.x,p.y,p.z,dt);
  // The batter shuffles across to the line of the ball.
  const s=this.striker.root.position,want=clamp(this.arrival.x+MARK.striker,-1.12,.55);if(u>.22)s.x+=clamp(want-s.x,-2.6*dt,2.6*dt);
  if(this.humanBat){const cue=LEVELS[this.level].cue==='full';this.fx.pitch(cue&&u<this.bounceAt,d.pitch>-60?d.line:0,d.pitch,'#ffd34d',1.25);const left=this.T-CONTACT_DELAY-this.t;this.fx.cue(!this.swung&&(cue||u>.45)&&left<.62,clamp(this.arrival.x,-1,1),Math.max(.42,this.arrival.y),-.15,left,this.cams.camera,this.window*.3);}
  if(this.ai&&!this.swung&&this.t>=this.ai.at&&!this.passed)this.swing({...this.ai,at:this.ai.at});
  const w=this.swung;if(w?.hit&&this.t>=w.contact){const at=deliveryPoint(d,Math.min(1,w.contact/this.T),this.release,this.wet);w.ball.y=Math.max(.2,at.y);w.ball.x=clamp(at.x,-.95,.95);return this.contact();}
  if(p.z>=BRICKS.z-.04&&!this.passed&&!w?.hit){this.passed=true;this.fx.cue(false);
   if(Math.abs(p.x)<BRICKS.x+.055&&p.y<BRICKS.top+.05){this.replay.mark('contact');this.fx.wickets.striker.smash(p.x,p.y,(p.x-this.release.x)*2,d.speed/3.6,1.1);this.audio.play('bricks');this.cams.kick(.55);this.ui.buzz(60);const v=d.speed/3.6*.22;this.loose={x:p.x,y:p.y,z:p.z,vx:(this.random()-.5)*2,vy:1.6,vz:v,bounces:1,rolling:false,touched:true};return this.finishBall({out:'bowled'},'miss');}
   const q=deliveryPoint(d,u+.02,this.release,this.wet),k=.02*this.T;this.loose={x:p.x,y:p.y,z:p.z,vx:(q.x-p.x)/k,vy:(q.y-p.y)/k,vz:(q.z-p.z)/k*.8,bounces:1,rolling:false,touched:true};this.finishBall(wide&&!w?{extra:'wide'}:{},'miss');
  }
 }
 moveLoose(dt){const b=this.loose;if(!b)return;for(let k=dt;k>0;k-=STEP)stepBall(b,Math.min(STEP,k),this.surface);if(b.z<=LANE.wallZ+.2||b.z>LANE.backZ-.3){b.vz*=-.3;b.z=clamp(b.z,LANE.wallZ+.2,LANE.backZ-.3);}this.fx.moveBall(b.x,b.y,b.z,dt);}
 updateMiss(dt){this.moveLoose(dt);this.followThrough(dt);this.settleFielders(dt);if(this.t>.55)this.show();}
 // ---- the ball is in play ----
 updatePlay(dt){
  const play=this.play,events=play.advance(dt);if(!this.humanBat&&this.mode!=='nets'&&play.state!=='dead')computerRuns(play,this.demo?.5:this.rival.bat.run,this.random,this.match.needed!==null&&this.match.needed>this.match.ballsLeft*1.6?.6:0);
  const b=play.ball,held=play.holder&&(play.state==='held'||play.state==='dead');
  this.moveFielders(dt);this.moveRunners(dt);
  if(held){const f=this.person(play.holder.id);f.hand('L',this.v);const x=this.v.x,y=this.v.y,z=this.v.z;f.hand('R',this.v);this.fx.moveBall((x+this.v.x)/2,(y+this.v.y)/2+.04,(z+this.v.z)/2,0);}else this.fx.moveBall(b.x,b.y,b.z,dt);
  const c=play.catchCall,wait=c?play.planAt+(play.first?.t??0)-play.time:0;
  if(play.state==='live'&&!b.touched&&b.bounces===0&&b.y>1.4&&!this.demo){const spot=play.path.find(p=>p.bounces>0);if(spot&&play.pathEnd!=='six')this.fx.landing(spot,spot.t-(play.time-play.planAt));}else this.fx.landing(null);
  if(c?.called&&play.humanCatch&&play.state==='live'&&play.first){const p=play.first.p;this.wantSlow=wait>-.1?.42:1;if(play.pressed===null)this.fx.cue(true,p.x,Math.max(1,p.y),p.z,wait,this.cams.camera,.11,1.5);else this.fx.cue(false);}
  for(const e of events)this.onEvent(e);
  if(this.humanBat&&this.mode!=='nets'&&play.state!=='dead'){const m=play.margin(),bound=play.state==='live'&&(play.pathEnd==='four'||play.pathEnd==='six')&&!play.first;this.ui.runHint(bound?null:m,play);}
 }
 person(id){return id===3?this.bowler:this.fielders[id];}
 moveFielders(dt){
  const play=this.play,b=play.ball,left=play.first?play.planAt+play.first.t-play.time:9;
  for(const f of play.fielders){const p=this.person(f.id),r=p.root.position,v=Math.hypot(f.vx||0,f.vz||0),busy=this.busy.get(p)||0;r.x=f.x;r.z=f.z;if(busy>0)this.busy.set(p,busy-dt);
   if(play.state==='live'&&play.first?.f===f){const high=play.first.p.y>.95,lead=f.dive?.30:high?.23:.26;if(left<lead&&left>-.05&&f.set!==play.planAt){f.set=play.planAt;p.play(f.dive?'Dive':high?'Catch':'Gather',{once:true,fade:.07,then:'Field'});this.busy.set(p,f.dive?1.2:.55);}}
   if((this.busy.get(p)||0)>0){p.face(headingTo(b.x-f.x,b.z-f.z),dt,f.dive?16:9);continue;}
   if(v>.35){p.stride(v);p.face(headingTo(f.vx,f.vz),dt);}else{p.play('Field',{fade:.2});p.face(headingTo(b.x-f.x,b.z-f.z),dt,8);}
  }
 }
 moveRunners(dt){
  const r=this.play.runner,a=this.striker,b=this.partner,far=r.runs%2,ease=smooth(this.play.time*2.2);
  const at=far?1-(r.active?r.p:0):(r.active?r.p:0),way=(far?-1:1)*r.dir;
  if(!r.active&&!r.runs){if(this.play.time>.75&&a.current!=='Ready'&&this.play.state!=='dead')a.play('Ready',{fade:.3});b.face(Math.PI,dt);return;}
  a.root.position.set(lerp(this.runStart.a,-1.12,ease),0,lerp(this.runStart.az-.1,-17.3,at));b.root.position.set(MARK.partner[0],0,lerp(-.4,MARK.partner[1],1-at));
  if(r.active&&r.wait<=0){const v=LANE.strikerZ-ENDS.bowler.z;a.stride(v/1.95,true);b.stride(v/1.95,true);a.face(way>0?0:Math.PI,dt,14);b.face(way>0?Math.PI:0,dt,14);if((this.stepT=(this.stepT||0)-dt)<=0){this.stepT=.21;if(!this.demo)this.audio.play('step');}}
  else{a.play('Idle',{fade:.2});b.play('Idle',{fade:.2});const ball=this.play.ball;for(const p of[a,b])p.face(headingTo(ball.x-p.root.position.x,ball.z-p.root.position.z),dt,5);}
 }
 onEvent(e){
  const loud=!this.demo,b=this.play.ball,a=this.audio;
  if(e.type==='bounce'){if(e.speed>.8){this.fx.puff(b.x,b.z,clamp(e.speed*.13,.2,1),'#c7ab84',this.wet);if(loud)a.play('bounce',clamp(e.speed/9,.1,1),this.wet);}}
  else if(e.type==='wall'||e.type==='slab'||e.type==='kerb'){if(loud)a.play(e.target?.id==='shutter'?'shutter':'wall',clamp(e.speed/16,.2,1));this.fx.puff(b.x*.99,b.z,.4,'#d8c9a8');}
  else if(e.type==='bonus'){const t=e.target;this.street.hitTarget(t);this.fx.popup('+'+t.runs,t.side*4.2,2.4,b.z,'#ffd34d');this.fx.sparks(b.x,b.y,b.z,1);if(loud){a.play(t.id==='chai'?'glass':'shutter');a.play('bonus');this.extra.bonusName={chai:'chai counter',tin:'tin sheet',shutter:'shutter'}[t.id];this.ui.flag({chai:'CHAI COUNTER +3',tin:'TIN SHEET +2',shutter:'SHUTTER BONUS +2'}[t.id],'');}if(t.id==='chai')this.extra.chai++;this.street.react('bonus');}
  else if(e.type==='catchcall'){if(loud&&this.play.humanCatch){this.ui.catchPrompt(this);if(loud)a.play('ooh');}else if(loud&&this.humanBat)a.play('ooh');}
  else if(e.type==='caught'){this.fx.landing(null);this.fx.cue(false);this.ui.catchPrompt(null);if(loud)a.play('catch');if(e.kind==='tip'&&!this.humanBat)this.extra.tips++;}
  else if(e.type==='dropped'){this.ui.catchPrompt(null);this.fx.cue(false);this.wantSlow=1;if(loud){a.play('drop');a.play(this.humanBat?'cheer':'groan',.4);this.ui.flag('DROPPED!',this.humanBat?'Keep running':'Get it back in');}}
  else if(e.type==='fumble'){if(loud){a.play('drop');this.ui.flag('Misfield!','');}}
  else if(e.type==='gather'){this.wantSlow=1;this.fx.cue(false);this.ui.catchPrompt(null);if(loud)a.play('catch');}
  else if(e.type==='throw'){const p=this.person(e.fielder),end=ENDS[e.end];p.root.rotation.y=headingTo(end.x-p.root.position.x,end.z-p.root.position.z);p.play('Throw',{once:true,fade:.05,from:.12,then:'Field'});this.busy.set(p,.7);if(loud)a.play('throw');if(this.play.runner.active&&loud)this.wantSlow=.72;}
  else if(e.type==='stumped'){const end=ENDS[e.end],w=this.fx.wickets[e.end];w.smash(0,.3,(this.random()-.5)*6,e.end==='bowler'?-8:7,.75);if(loud){a.play('bricks');this.cams.kick(.35);}this.replay.mark('contact2');this.wantSlow=1;}
  else if(e.type==='missed'){this.wantSlow=1;if(loud){a.play('ooh');this.ui.flag('Missed the bricks!','');}}
  else if(e.type==='completed'){if(loud){a.play('tick');this.fx.popup(String(e.runs),0,1.9,-8.5,'#ffffff',.8);}}
  else if(e.type==='four'||e.type==='six'){this.boundary={x:b.x,y:Math.max(.1,b.y),z:b.z};}
  else if(e.type==='dead'){const x=this.play.result;this.loose=x.boundary||x.out==='balcony'||x.out==='roof'?{...b,vx:b.vx,vy:b.vy,vz:b.vz}:null;this.finishBall({runs:x.runs,out:x.out,boundary:x.boundary,bonus:x.bonus,by:x.by});}
 }
 // ---- the ball is dead ----
 finishBall(r,phase='after'){
  const extra=this.noball?'noball':r.extra??null;this.wantSlow=1;this.fx.landing(null);this.fx.cue(false);this.ui.catchPrompt(null);this.ui.runHint(null,null);this.replay.mark('dead');
  const nets=this.mode==='nets',free=!nets&&this.match.freeHit,out=r.out&&(extra||free)&&r.out!=='runout'?null:r.out??null,who=nets?null:this.match.current.striker,before=nets?null:this.match.current.runs;
  this.result={runs:r.runs||0,out,boundary:r.boundary||0,bonus:r.bonus||0,extra,saved:r.out&&!out?r.out:null,who,free,swung:this.swung,delivery:this.delivery,shown:false};
  if(nets){const n=this.nets,s=this.swung;n.balls++;n.runs+=out?0:this.result.runs+this.result.bonus;if(s?.label==='Perfect timing')n.perfect++;if(r.boundary===6)n.sixes++;n.streak=s?.hit&&!out?n.streak+1:0;n.best=Math.max(n.best,n.streak);n.last=s?{error:s.error,label:s.label}:null;}
  else{this.result.report=this.match.record({runs:r.runs||0,out:r.out??null,extra,boundary:r.boundary||0,bonus:r.bonus||0});this.result.added=this.match.innings[this.match.index].runs-before;if(this.match.state==='ended'&&this.match.result?.winner==='you'&&this.match.index===1&&this.match.humanBatting&&this.match.ballsLeft===0)this.extra.lastBall=true;}
  if(!this.save.seen.bat&&this.humanBat&&(nets||this.match.current.history.length>=3||this.match.state!=='playing')){this.save.seen.bat=true;this.ui.saveSoon();}if(!this.save.seen.bowl&&this.humanBowl&&this.match.current.history.length>=2){this.save.seen.bowl=true;this.ui.saveSoon();}
  this.phase=phase;this.t=0;this.skip=false;if(phase==='after')this.show();
 }
 // Say it, cheer it and point the camera at it.
 show(){
  const r=this.result;this.phase='after';if(r.shown)return;r.shown=true;const mine=this.humanBat,s=r.swung,total=r.runs+r.bonus,fours=r.boundary===4,six=r.boundary===6;let title,detail='',tone='plain',hold=1.25;this.t=0;
  const timing=s&&mine?(s.hit?s.label:s.label):'',advice=mine&&s&&!r.boundary?adviceFor(s.shot,r.delivery.length,s.fit??suitability(s.shot,r.delivery.length,this.arrival.x)):'';
  if(r.out){title={bowled:'BOWLED!',caught:'CAUGHT!',tip:'ONE TIP, OUT!',balcony:'BALCONY. OUT!',roof:'ROOF. OUT!',runout:'RUN OUT!'}[r.out];detail=pickLine(r.out);if(mine&&s&&!s.hit)detail=`${s.label}. ${detail}`;tone=mine?'bad':'good';hold=2.1;this.street.umpireSignal('Out');this.street.react('wicket');}
  else if(six){title='SIX!';detail=pickLine('six');tone=mine?'good':'bad';hold=2.0;this.street.umpireSignal('Six');this.street.react('six');}
  else if(fours){title='FOUR!';detail=pickLine('four');tone=mine?'good':'bad';hold=1.6;this.street.umpireSignal('Four');this.street.react('four');}
  else if(r.extra==='wide'){title='WIDE';detail='One extra run, and bowl it again.';this.street.umpireSignal('Wide');}
  else if(total){title=total===1?'1 run':`${total} runs`;detail=[r.bonus?`${r.bonus} off the ${this.extraName()}`:'',timing].filter(Boolean).join(' · ');tone=mine?'good':'plain';hold=1.0;}
  else{title=s?.hit?(s.shot==='defend'?'Blocked':'No run'):s?'Missed it':'Left alone';detail=s&&mine?[timing,advice].filter(Boolean).join(' · '):s?.hit?pickLine('dot'):'Beaten!';hold=.95;}
  if(r.saved){title='NOT OUT!';detail=r.free?'Free hit saves the wicket.':'No ball saves the wicket.';tone='plain';hold=1.6;}
  if(r.extra==='noball')detail=(detail?detail+' ':'')+'No ball: one extra, and a free hit next.';
  if(this.mode==='nets'&&s)detail=`${s.hit||s.error?(Math.abs(s.error)<.012?'Dead on':`${Math.abs(Math.round(s.error*1000))} ms ${s.error<0?'early':'late'}`):''}${advice?' · '+advice:''}`;
  const swing=v=>this.gain(v);if(mine){if(r.out)swing(-.2);else swing(six?.36:fours?.3:total?.06:0);if(s?.label==='Perfect timing')swing(.14);if(r.bonus)swing(.12);}else if(this.humanBowl){if(r.out)swing(.42);else if(!total&&!r.extra)swing(.16);else if(r.boundary)swing(-.06);}
  this.closing=hold;if(this.demo)return;const a=this.audio;this.ui.say(title,detail,tone,r);this.ui.hud(this);this.ui.phase('after',this);
  if(r.out)a.play(mine?'groan':'wicket');else if(six)a.play(mine?'six':'groan');else if(fours)a.play(mine?'four':'groan');else if(total&&mine)a.play('cheer',.15);if(r.out||r.boundary)a.play('whistle');
  if(six&&this.boundary){const b=this.boundary;this.fx.sparks(b.x,b.y,b.z,1.6);this.cams.kick(.5);}
  if((six||fours)&&mine){this.fx.cheer(this.striker.root.position.x,1.6,this.striker.root.position.z-1.4,six?90:40);}if(six||r.out)this.fireworks(six?3:2,mine===!!six);
  if(r.out&&!mine)this.fielders.concat(this.bowler).forEach(p=>p.play('Cheer',{fade:.2}));if(r.out&&mine){this.striker.play('Upset',{once:true,fade:.25});this.fielders.concat(this.bowler).forEach(p=>p.play('Cheer',{fade:.2}));}if(six)this[mine?'striker':'bowler'].play(mine?'Cheer':'Upset',{fade:.3,once:!mine});
 }
 extraName(){return this.extra.bonusName||'shutter';}
 fireworks(n,happy){if(this.venue!=='diwali'&&!(happy&&this.street.mood.dark))return;for(let i=0;i<n;i++)(this.rockets??=[]).push(.2+i*.38);}
 updateAfter(dt){
  const r=this.result;this.closing-=dt;if(this.loose&&this.play){this.loose.vy-=9.81*dt;const b=this.loose;if(r.boundary===4){if(!b.back){b.back=true;b.vz=Math.abs(b.vz)*.35;b.vx*=.5;b.z=LANE.wallZ+.1;if(!this.demo)this.audio.play('wall',.8);this.fx.puff(b.x,b.z+.1,.8,'#e6bf6a');}this.loose.vy+=9.81*dt;stepBall(b,Math.min(dt,.03),this.surface);b.z=Math.max(b.z,LANE.wallZ+.1);}else{b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<.1)b.y=.1;}this.fx.moveBall(b.x,b.y,b.z,dt);if(r.boundary===6&&this.closing<.9)this.fx.showBall(false);}
  else if(this.play){const p=this.play;if(p.holder){const f=this.person(p.holder.id);f.hand('L',this.v);this.fx.moveBall(this.v.x,this.v.y+.05,this.v.z,0);}else if(!r.boundary)this.moveLoose(dt);if(!r.out&&!r.boundary){for(const q of[this.striker,this.partner])q.play(q===this.striker&&!p.runner.runs?'Ready':'Idle',{fade:.3});for(const q of[...this.fielders,this.bowler])if(!(this.busy.get(q)>0))q.play('Field',{fade:.3});}}else this.moveLoose(dt);
  if(this.rockets?.length){for(let i=this.rockets.length;i--;)if((this.rockets[i]-=dt)<=0){this.rockets.splice(i,1);this.fx.firework((this.random()-.5)*7,9+this.random()*4,-30-this.random()*6);if(!this.demo)this.audio.play('cracker');}}
  if(this.closing>0&&!this.skip)return;
  const big=(r.boundary===6||(r.out&&r.out!=='balcony'&&r.out!=='roof'))&&!this.demo&&this.save.settings.replays&&!this.skip&&this.replay.length>20;if(big&&!r.replayed){r.replayed=true;return this.startReplay();}this.next();
 }
 startReplay(){
  const m=this.replay.marks,r=this.result,hit=m.contact??m.dead,end=Math.min(this.replay.to,(m.dead??hit)+.5),run=r.out==='runout',caught=r.out==='caught'||r.out==='tip',from=run||caught?Math.max(this.replay.from,(m.dead??hit)-1.35):Math.max(this.replay.from,hit-.42);
  const target=run?this.play.throwTo==='striker'?[0,.4,.6]:[0,.4,-18.1]:caught?[this.play.holder.x,1.1,this.play.holder.z]:null;this.replaying={t:from,end,kind:run?'run':caught?'catch':r.out?'bowled':'six',hit:run||caught?m.dead??hit:hit,target};this.ui.phase('replay',this);this.fx.stopTrail();if(r.boundary===6)this.fx.startTrail();this.fx.showBall(true);
  const s=this.striker.root.position.x,k=this.replaying.kind;if(k==='six')this.cams.set('fixed',{pos:new Vector3(s-1.9,.85,-2.9),at:new Vector3(s+.2,1.25,.2),fov:44,wide:38},true);else if(k==='bowled')this.cams.set('fixed',{pos:new Vector3(1.35,.42,2.3),at:new Vector3(0,.55,-.6),fov:46,wide:40},true);else{const[x,y,z]=target,side=x>0?-1:1;this.cams.set('fixed',{pos:new Vector3(clamp(x+side*2.3,-3.3,3.3),1.3,z+(k==='run'&&z>-1?-2.6:2.9)),at:new Vector3(x,y,z),fov:42,wide:38},true);}
 }
 updateReplay(real){
  const r=this.replaying,near=Math.exp(-(((r.t-r.hit)/.16)**2)),speed=lerp(r.kind==='six'&&r.t>r.hit+.35?1.15:.62,.16,near);r.t+=Math.min(.05,real)*speed;const p=this.replay.show(r.t,this.v);if(!p||r.t>=r.end){this.replaying=null;this.fx.stopTrail();return this.next();}
  this.fx.moveBall(p.x,p.y,p.z,.016);this.fx.showBall(p.seen||r.kind==='six');if(r.kind==='six'&&r.t>r.hit+.12){this.cams.set('fixed',{pos:new Vector3(clamp(p.x*.3-1.2,-2.6,2.6),1.1,Math.min(3.4,p.z+6.5)),at:new Vector3(p.x,p.y,p.z),fov:46,wide:40});}
 }
 next(){
  this.fx.showBall(false);if(this.mode==='nets')return this.toBall();const state=this.match.state;
  if(state==='playing'){const over=this.result.report?.overDone;if(over&&!this.demo&&this.match.ballsLeft>0)this.ui.overDone(this);const tense=this.match.needed!==null&&this.match.ballsLeft<=6;this.audio.scene({level:this.demo?'menu':tense?'tense':'play'});return this.toBall({cut:true});}
  this.phase='break';this.fx.hideGuides();if(this.demo){if(state==='interval')return this.nextInnings();return this.start(this.demoSetup);}
  if(state==='interval'){this.cams.set('toss',{},true);this.ui.phase('break',this);return this.ui.interval(this);}
  const won=this.match.result.winner==='you',tie=this.match.result.winner==='tie';this.finale(won);this.ui.phase('break',this);if(tie)return this.ui.tie(this);this.ui.finish(this,matchSummary(this.match,this.extra));
 }
 finale(won){
  const team=won?this.you:this.cast,stars=team.slice(0,4);for(const p of[...this.you,...this.them])p.root.visible=stars.includes(p);stars.forEach((p,i)=>{p.hideBat();p.root.position.set(-1.5+i,0,-6.2-(i%2)*.7);p.root.rotation.y=Math.PI+(i-1.5)*-.14;p.play(i%2?'Cheer':'Clap',{fade:0,force:true,from:i*.21});});if(won)stars[0].giveBat(this.save.wear.bat);this.celebrating=stars;this.cams.set('fixed',{pos:new Vector3(.5,1.55,-1.2),at:new Vector3(0,1.35,-7),fov:44,wide:42},true);this.street.react('win');if(won){this.audio.play('win');this.party=6;}else this.audio.play('lose');this.audio.scene({level:won?'party':'menu'});
 }
 idle(dt){// between innings and after the match
  if(this.phase!=='break'||!this.celebrating)return;for(const p of this.celebrating)p.update(dt);if(this.party>0){this.party-=dt;if(Math.random()<dt*2.2)this.fx.cheer((Math.random()-.5)*3,2.4,-6,26);if(this.street.mood.dark&&Math.random()<dt*1.6){this.fx.firework((Math.random()-.5)*8,9+Math.random()*4,-30);this.audio.play('cracker');}}
 }
}
