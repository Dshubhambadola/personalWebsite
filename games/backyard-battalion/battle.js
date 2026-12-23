import {sin,exp,hypot} from './exact.js?v=5a7e5bf1';
import {TANKS} from './roster.js?v=5a7e5bf1';
import {Terrain,WORLD,WEAPONS,AREAS,CHALLENGES,clamp,launch,fly,windForRound,consumeAmmo,blastDamage} from './physics.js?v=5a7e5bf1';
export const HITBOX={halfWidth:1.08,bottom:.1,top:1.65};
export function collision(p,players,terrain,barriers=[],features=[]){
 for(const f of features){if(f.rest>0||f.id===p.last)continue;if(f.kind==='bubble'&&hypot(p.x-f.x,p.y-f.y)<f.r)return{kind:'bubble',feature:f};if(f.kind==='mushroom'){const top=terrain.height(f.x)+2.3;if(Math.abs(p.x-f.x)<1.5&&p.y>top-.9&&p.y<top+.5)return{kind:'mushroom',feature:f};}}
 for(let i=0;i<players.length;i++){if(i===p.owner&&p.age<.3)continue;const t=players[i];if(Math.abs(p.x-t.x)<HITBOX.halfWidth&&p.y>t.y+HITBOX.bottom&&p.y<t.y+HITBOX.top)return {kind:'tank',index:i};}
 for(const h of barriers)if(COVER.has(h.kind)&&h.hp>0&&Math.abs(p.x-h.x)<(h.width??.65)&&p.y>terrain.height(h.x)&&p.y<terrain.height(h.x)+(h.height??3.1))return {kind:'barrier',id:h.id};
 if(p.y<=terrain.height(p.x)+.16)return {kind:'ground'};
 return null;
}
export function bounceProjectile(p,hit,terrain){
 const kind=WEAPONS[p.weapon].kind;
 if(hit.kind!=='ground'||!['bounce','duck','disc','jelly'].includes(kind))return false;
 if(kind==='jelly'){if(p.bounces>=4)return false;p.bounces++;p.pop=true;p.vy=Math.max(5.5,Math.abs(p.vy)*.72);p.vx*=.9;return true;}
 if(kind==='disc'){if(p.bounces>=3||hypot(p.vx,p.vy)<3)return false;const slope=clamp((terrain.height(p.x+.2)-terrain.height(p.x-.2))/.4,-2,2),length=hypot(slope,1),nx=-slope/length,ny=1/length,dot=p.vx*nx+p.vy*ny;p.vx=(p.vx-2*dot*nx)*.86;p.vy=Math.max(3,(p.vy-2*dot*ny)*.86);p.bounces++;return true;}
 const limit=kind==='duck'?1:2;if(p.bounces>=limit||Math.abs(p.vx)<1.2)return false;
 p.bounces++;p.vy=Math.max(kind==='duck'?9:3,Math.abs(p.vy)*(kind==='duck'?1.05:.62));p.vx*=kind==='duck'?.88:.82;return true;
}
export const SUDDEN_TURN=21,FALL_SAFE=1.4;
const CRATES=['repair','shield','ammo'],FEATURE_REST=4,SECOND_SHIELD=20; // going first is worth about this much
export const COVER=new Set(['plant','fortress','snowman']),CLASSIC_SHOTS=10;
const REPEATS=new Set(['bounce','mole','cluster','rocket','duck','firefly','drill','disc','boomerang','balloon','triple','jelly','anvil','gnome','quake']);
const breaks=k=>({fortress:'fortress-break',snowman:'snowman-break'}[k]??'plant-break');
const FEATURES=[[],[['jack',0]],[['mushroom',-6.5],['mushroom',6.5]],[['bubble',-8],['bubble',0],['bubble',8]],[]];
export class Battle{
 constructor({area=0,rules='tactical',seed=1,terrain=new Terrain(area,seed),tanks=null,hp=[],calm=false,extras=false,classic=null,solo=null}={}){this.area=area;this.rules=rules;this.seed=seed;this.terrain=terrain;this.active=0;this.turn=1;this.phase='aim';this.elapsed=0;this.timer=CHALLENGES[rules].time;this.extras=extras;this.classic=!!classic;this.solo=solo;this.scores=[0,0];this.calm=calm;this.crates=[];this.power=1;this.boost=1;this.encore=null;this.events=[];this.bodies=[];this.hazards=[];this.serial=0;this.resolveTimer=0;this.actionDone=false;// Without a choice of tanks both sides get the plain 100-health, 3-metre kit.
  this.players=AREAS[area].spawns.map((x,i)=>{const kit=tanks?TANKS[tanks[i]]:{hp:100,fuel:3},max=hp[i]??kit.hp;return{x,y:terrain.height(x),hp:max,maxHp:max,fuelMax:kit.fuel,type:tanks?.[i]??null,ability:tanks?1:0,guard:false,shield:0,direction:i===0?1:-1,ammo:[...CHALLENGES[rules].ammo]};});this.fuel=this.players[0].fuelMax;if(extras&&!classic&&!solo)this.players[1].shield=SECOND_SHIELD;this.stats=[0,1].map(()=>({shots:0,hits:0,dealt:0,best:0,turn:0}));this.barrels=[];this.features=extras?FEATURES[area].map(([kind,x],i)=>({id:'f'+i,kind,x,rest:0,r:1.35})):[];if(classic)this.players.forEach((p,i)=>{p.ammo=WEAPONS.map(()=>0);for(const w of classic[i])p.ammo[w]++;});this.wind=this.windNow();if(extras&&area===4)for(const x of [-6,6])this.hazards.push({id:++this.serial,kind:'snowman',x,hp:30,height:2.7,width:.85});this.moveBubbles();}
 moveBubbles(){for(const [i,f] of this.features.entries())if(f.kind==='bubble'){const n=windForRound(this.seed+i*977,this.turn,'expert',0)/2.8;f.x=[-8,0,8][i]+n*3;f.y=11.2+sin(this.turn*1.7+i*2.1)*1.8;}}
 windNow(){return this.calm?0:windForRound(this.seed,this.turn,this.rules,this.area);}
 emit(type,fields={}){this.events.push({type,...fields});}
 drain(){return this.events.splice(0);}
 get gravity(){return AREAS[this.area].gravity;}
 get bounds(){return [WORLD.minX+1.5,WORLD.maxX-1.5];}
 move(delta){if(this.phase!=='aim'||!Number.isFinite(delta))return 0;const p=this.players[this.active],paint=this.hazards.some(h=>h.kind==='paint'&&Math.abs(h.x-p.x)<h.radius),cost=(this.hazards.some(h=>h.kind==='mud'&&Math.abs(h.x-p.x)<h.radius)?2.2:paint?1.65:1)/(AREAS[this.area].slide??1);let amount=clamp(delta,-this.fuel/cost,this.fuel/cost);if(paint)amount=clamp(amount*1.15,-this.fuel/cost,this.fuel/cost);const next=clamp(p.x+amount,...this.bounds);if(Math.abs(next-this.players[1-this.active].x)<2.7)return 0;const dist=Math.abs(next-p.x);p.x=next;p.y=this.terrain.height(next);this.fuel=Math.max(0,this.fuel-dist*cost);this.emit('move',{player:this.active,paint});this.collect(this.active);return dist;}
 useAbility(){const p=this.players[this.active];if(this.phase!=='aim'||!p.ability)return false;p.ability=0;if(p.type===0)this.encoreReady=true;else if(p.type===1)p.guard=true;else{this.fuel=p.fuelMax;this.boost=1.2;}this.emit('ability',{player:this.active,kind:p.type,x:p.x,y:p.y});return true;}
 // Every point of harm passes through here, so guards, shields and statistics always agree.
 hurt(i,d,by=this.active){const p=this.players[i];if(p.guard)d=Math.round(d*.6);if(p.shield>0&&d>0){const held=Math.min(p.shield,d);p.shield-=held;d-=held;this.emit('shield',{player:i,held,x:p.x,y:p.y+1});}
  if(d<=0)return 0;const scored=this.classic||this.solo,lost=scored?d:Math.min(p.hp,d);if(scored)this.scores[by==null||by===i?1-i:by]+=d;else p.hp-=lost;if(by!=null&&by!==i){this.stats[by].dealt+=lost;this.stats[by].turn+=lost;}this.emit('damage',{player:i,damage:d,x:p.x,y:p.y+2});return d;}
 heal(i,n){const p=this.players[i];p.hp=Math.min(p.maxHp,p.hp+n);}
 openCrate(c,i){this.crates.splice(this.crates.indexOf(c),1);const p=this.players[i];let text;if(c.kind==='points'){this.scores[i]+=15;text='+15 POINTS';}else if(c.kind==='repair'){this.heal(i,22);text='+22 HEALTH';}else if(c.kind==='shield'){p.shield=20;text='SHIELD 20';}else{const w=c.weapon;p.ammo[w]++;text=`+1 ${WEAPONS[w].name.toUpperCase()}`;}this.emit('crate-open',{id:c.id,kind:c.kind,player:i,x:c.x,y:this.terrain.height(c.x),text});}
 collect(i){for(const c of [...this.crates])if(Math.abs(c.x-this.players[i].x)<1.35)this.openCrate(c,i);}
 dropCrate(){let n=(this.seed^Math.imul(this.turn,2654435761))>>>0;const next=()=>{n=(Math.imul(n^(n>>>15),2246822519)+0x6d2b79f5)>>>0;return n/4294967296;};
  for(let tries=0;tries<12;tries++){const x=-20+next()*40;if(this.players.some(p=>Math.abs(p.x-x)<3)||this.crates.some(c=>Math.abs(c.x-x)<2))continue;let kind=CRATES[Math.floor(next()*3)];if(kind==='ammo'&&this.rules==='relaxed')kind='repair';if(this.classic&&kind!=='shield')kind='points';const c={id:++this.serial,x,kind,weapon:1+Math.floor(next()*(WEAPONS.length-1))};this.crates.push(c);this.emit('crate',{...c,y:this.terrain.height(x)});return c;}}
 displace(index,delta){if(this.players[index].guard)return;const p=this.players[index],other=this.players[1-index],start=p.x;let next=clamp(start+delta,...this.bounds);if(Math.abs(next-other.x)<2.7)next=other.x+(start<other.x?-2.7:2.7);p.x=clamp(next,...this.bounds);p.y=this.terrain.height(p.x);this.emit('displace',{player:index,from:start,to:p.x});this.collect(index);}
 spawn(weapon,x,y,vx,vy,owner,extra={}){const b={id:++this.serial,weapon,x,y,z:0,vx,vy,age:0,bounces:0,owner,...extra};this.bodies.push(b);this.emit('projectile',{body:b});return b;}
 fire(angle,power,weapon){if(this.phase!=='aim'||!WEAPONS[weapon]||!Number.isFinite(angle)||!Number.isFinite(power)||!consumeAmmo(this.players[this.active].ammo,weapon))return false;const p=this.players[this.active],b=launch(p.x,p.y,clamp(angle,10,85),clamp(power,15,100),p.direction,weapon);this.phase='flight';this.actionDone=false;if(WEAPONS[weapon].kind==='triple')for(const d of [-4.5,0,4.5]){const t=launch(p.x,p.y,clamp(angle,10,85)+d,clamp(power,15,100),p.direction,weapon);this.spawn(weapon,t.x,t.y,t.vx,t.vy,this.active,{dir:p.direction});}else this.spawn(weapon,b.x,b.y,b.vx,b.vy,this.active,{dir:p.direction});this.stats[this.active].shots++;this.power=this.boost;this.boost=1;if(this.encoreReady){this.encoreReady=false;const again=REPEATS.has(WEAPONS[weapon].kind)?weapon:0;this.encore={delay:.55,weapon:again,shot:launch(p.x,p.y,clamp(angle,10,85),clamp(power,15,100),p.direction,again)};}this.emit('fire',{weapon,owner:this.active});return true;}
 hitDamage(x,y,z,config,{ground=false}={}){let total=0;for(let i=0;i<2;i++){const p=this.players[i],distance=ground?Math.abs(p.x-x):hypot(p.x-x,p.y+.65-y,z);total+=this.hurt(i,Math.round(blastDamage(distance,config)*this.power),this.source);}return total;}
 settlePlayers(){for(const p of this.players)p.y=this.terrain.height(p.x);}
 // Losing the ground beneath you hurts once the drop is big enough.
 fall(i,from){const p=this.players[i],drop=from-p.y;if(drop<=FALL_SAFE)return;this.emit('fall',{player:i,drop,x:p.x,y:p.y});this.hurt(i,Math.min(16,Math.round((drop-FALL_SAFE)*9)),this.source);}
 dropPlayers(){this.players.forEach((p,i)=>{const from=p.y;p.y=this.terrain.height(p.x);this.fall(i,from);});}
 explode(x,y,w,config=WEAPONS[w]){this.terrain.deform(x,0,config.radius);const damage=this.hitDamage(x,y,0,config);this.dropPlayers();for(const c of [...this.crates])if(Math.abs(c.x-x)<config.radius)this.openCrate(c,this.source??this.active);if(this.phase==='flight')this.springJack(x,config.radius);for(const h of this.hazards)if(COVER.has(h.kind)&&h.hp>0){h.hp-=blastDamage(Math.abs(h.x-x),config);if(h.hp<=0)this.emit(breaks(h.kind),{x:h.x,y:this.terrain.height(h.x),weapon:h.kind==='fortress'?18:11});}
 this.emit('blast',{x,y,weapon:w,radius:config.radius,damage});this.emit('terrain');
 for(const barrel of this.barrels)if(!barrel.dead&&hypot(barrel.x-x,barrel.z)<config.radius+.6){barrel.dead=true;this.emit('barrel',{x:barrel.x,z:barrel.z});this.explode(barrel.x,this.terrain.height(barrel.x),0,{radius:2.6,damage:20});}
 }
 effectAt(x,y,w,owner){const def=WEAPONS[w],kind=def.kind;x=clamp(x,WORLD.minX+.2,WORLD.maxX-.2);const dir=this.players[owner].direction;
 if(kind==='foam'){this.terrain.deform(x,0,def.radius,true);this.settlePlayers();this.emit('terrain');this.emit('foam',{x,y:this.terrain.height(x),weapon:w});}
 else if(kind==='mole'){this.hazards.push({id:++this.serial,kind:'burrow',x,startX:x,owner,age:0,turn:this.turn});this.emit('burrow',{x,y,weapon:w});}
 else if(kind==='drill'){this.hazards.push({id:++this.serial,kind:'drill',x,startX:x,owner,age:0,dug:0,turn:this.turn,weapon:w});this.emit('drill',{x,y,weapon:w,direction:dir});}
 else if(kind==='beacon'){this.hazards.push({id:++this.serial,kind:'beacon',x,owner,age:0,fired:0,weapon:w});this.emit('beacon',{x,y,weapon:w,targets:[-1,0,1].map(i=>{const px=clamp(x+i*2.7,...this.bounds);return {x:px,y:this.terrain.height(px)};})});}
 else if(kind==='firefly'){const h={id:++this.serial,kind:'firefly-fuse',x,y,age:0,delay:.2+this.serial%5*.16,weapon:w};this.hazards.push(h);this.emit('firefly-armed',{...h,weapon:w});}
 else if(kind==='gravity'){this.hazards.push({id:++this.serial,kind:'gravity',x,owner,age:0,weapon:w});this.emit('gravity',{x,y,weapon:w,radius:def.radius});}
 else if(kind==='fortress'){let center=x;for(const p of this.players)if(Math.abs(center-p.x)<3)center=p.x+dir*4;center=clamp(center,this.bounds[0]+2,this.bounds[1]-2);for(let i=-1;i<=1;i++){const px=center+i*1.35;if(this.players.some(p=>Math.abs(px-p.x)<1.8))continue;this.hazards.push({id:++this.serial,kind:'fortress',x:px,owner,hp:28,height:i===0?3.8:2.9,width:.72,expires:this.turn+3});}this.emit('fortress',{x:center,y:this.terrain.height(center),weapon:w});}
 else if(kind==='thunder'){const targets=this.players.map((p,i)=>({p,i,d:hypot(p.x-x,p.y+.7-y)})).sort((a,b)=>a.d-b.d);const arcs=[];const first=targets[0];if(first.d<def.radius+1){this.hurt(first.i,Math.round(blastDamage(first.d,def)*this.power));arcs.push({x:first.p.x,y:first.p.y+1});const second=targets[1];if(hypot(first.p.x-second.p.x,first.p.y-second.p.y)<=7){this.hurt(second.i,12);arcs.push({x:second.p.x,y:second.p.y+1});}}for(const h of this.hazards)if(COVER.has(h.kind)&&Math.abs(h.x-x)<3.5)h.hp=Math.max(0,h.hp-25);this.emit('thunder',{x,y,weapon:w,arcs});}
 else if(kind==='sticky'){const h={id:++this.serial,kind:'sticky',x,owner,due:this.turn+1};this.hazards.push(h);this.emit('sticky',{...h,y:this.terrain.height(x)});}
 else if(kind==='marbles'){for(let i=0;i<5;i++)this.spawn(w,clamp(x+(i-2)*.25,...this.bounds),this.terrain.height(x)+.25,dir*(2+i*.8)+(i-2)*1.1,1.4,owner,{rolling:true});this.emit('marble-scatter',{x,y,weapon:w});}
 else if(kind==='punch'){const damage=this.hitDamage(x,y,0,def);for(let i=0;i<2;i++){const d=this.players[i].x-x;if(Math.abs(d)<def.radius+1){const from=this.players[i].y;this.displace(i,(Math.sign(d)||dir)*3.8*(1-Math.abs(d)/(def.radius+1)));this.fall(i,from);}}this.emit('punch',{x,y,weapon:w,direction:dir,damage});}
 else if(kind==='magnet'){this.hazards.push({id:++this.serial,kind:'magnet',x,owner,age:0});this.emit('magnet',{x,y,weapon:w});}
 else if(kind==='paint'){const damage=this.hitDamage(x,y,0,def);this.hazards.push({id:++this.serial,kind:'paint',x,owner,radius:def.radius,expires:this.turn+3});this.emit('paint',{x,y:this.terrain.height(x),weapon:w,damage});}
 else if(kind==='plant'){for(const p of this.players)if(Math.abs(x-p.x)<1.8)x=clamp(p.x+(dir)*2.1,...this.bounds);const h={id:++this.serial,kind:'plant',x,owner,hp:30,expires:this.turn+4};this.hazards.push(h);this.emit('plant',{...h,y:this.terrain.height(x),weapon:w});}
 else if(kind==='quake'){const h=this.terrain.height(x);for(let k=-5;k<=5;k++){const px=x+k*.9;if(px>WORLD.minX&&px<WORLD.maxX)this.terrain.deform(px,0,.9);}const damage=this.hitDamage(x,h,0,def,{ground:true});this.dropPlayers();this.emit('terrain');this.emit('quake',{x,y:h,weapon:w,damage,radius:def.radius});}
 else if(kind==='gnome'){this.spawn(w,x,this.terrain.height(x)+.4,dir*4.4,0,owner,{walking:true,from:x});this.emit('gnome',{x,y:this.terrain.height(x),weapon:w});}
 else if(kind==='mud'){const damage=this.hitDamage(x,y,0,def);this.hazards.push({id:++this.serial,kind:'mud',x,owner,radius:def.radius,expires:this.turn+4});this.emit('mud',{x,y:this.terrain.height(x),weapon:w,damage});}
 else if(kind==='wasps'){this.hazards.push({id:++this.serial,kind:'wasps',x,y:y+1,owner,age:0,stung:0,weapon:w});this.emit('wasps',{x,y,weapon:w});}
 else if(kind==='sprinkler'){this.hazards.push({id:++this.serial,kind:'sprinkler',x,owner,age:0,sent:0,weapon:w});this.emit('sprinkler',{x,y:this.terrain.height(x),weapon:w});}
 else this.explode(x,y,w);
 }
 // Parts of the arena that answer back.
 meet(b,f){b.last=f.id;b.touched=(b.touched??0)+1;if(f.kind==='bubble'){const dx=b.x-f.x,dy=b.y-f.y,d=hypot(dx,dy)||1,nx=dx/d,ny=dy/d,dot=b.vx*nx+b.vy*ny;if(dot<0){b.vx-=1.8*dot*nx;b.vy-=1.8*dot*ny;}f.rest=FEATURE_REST;}else b.vy=Math.max(9,Math.abs(b.vy)*.95);this.emit('feature',{kind:f.kind,id:f.id,x:b.x,y:b.y});}
 springJack(x,radius){for(const f of this.features)if(f.kind==='jack'&&!f.rest&&Math.abs(f.x-x)<radius+1){f.rest=FEATURE_REST;const y=this.terrain.height(f.x)+1.4;for(const v of [-9.5,-6,6,9.5])this.spawn(6,f.x,y,v,11,this.source??this.active,{jack:true});this.emit('feature',{kind:'jack',id:f.id,x:f.x,y});}}
 removeBody(b){const i=this.bodies.indexOf(b);if(i>=0)this.bodies.splice(i,1);this.emit('remove-projectile',{id:b.id});}
 step(dt){if(!Number.isFinite(dt)||dt<=0)return;this.elapsed+=dt;
 if(this.phase==='flight'){
  if(this.encore&&(this.encore.delay-=dt)<=0){const {shot,weapon}=this.encore;this.encore=null;this.spawn(weapon,shot.x,shot.y,shot.vx,shot.vy,this.active,{weak:.6,dir:shot.dir});this.emit('encore',{owner:this.active});}
  const strength=this.power;
  for(const b of [...this.bodies]){this.power=strength*(b.weak??1);
   const def=WEAPONS[b.weapon];if(b.rolling){b.age+=dt;const slope=(this.terrain.height(b.x+.25)-this.terrain.height(b.x-.25))/.5;b.vx=clamp((b.vx-slope*this.gravity*dt)*exp(-dt*.32),-9,9);b.x+=b.vx*dt;b.y=this.terrain.height(b.x)+.23;const tankHit=this.players.some((p,i)=>(i!==b.owner||b.age>.4)&&Math.abs(p.x-b.x)<1.15);const barrierHit=this.hazards.some(h=>COVER.has(h.kind)&&h.hp>0&&Math.abs(h.x-b.x)<.75);if(tankHit||barrierHit||b.age>3.3||Math.abs(b.x)>26.5){this.explode(b.x,b.y,b.weapon);this.removeBody(b);}continue;}
   if(b.walking){b.age+=dt;b.x+=b.vx*dt;const slope=(this.terrain.height(b.x+Math.sign(b.vx)*.5)-this.terrain.height(b.x))/.5;b.x-=b.vx*dt*clamp(slope*.3,0,.75);b.y=this.terrain.height(b.x)+.4;const met=this.players.some((p,i)=>(i!==b.owner||b.age>.8)&&Math.abs(p.x-b.x)<1.35),wall=this.hazards.some(h=>COVER.has(h.kind)&&h.hp>0&&Math.abs(h.x-b.x)<.9);if(met||wall||Math.abs(b.x-b.from)>9||b.age>4||Math.abs(b.x)>26.3){this.explode(b.x,b.y,b.weapon);this.removeBody(b);}continue;}
   if(b.jack){b.vy-=this.gravity*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.age+=dt;}else fly(b,dt,this.wind,this.gravity,def.kind);
   if(['cluster','firefly'].includes(def.kind)&&!b.child&&b.vy<=0){for(let i=0;i<5;i++)this.spawn(b.weapon,b.x,b.y,b.vx+(i-2)*(def.kind==='firefly'?3.1:2.2),-1-Math.abs(i-2)*.3,b.owner,{child:true,weak:b.weak});this.emit('split',{x:b.x,y:b.y,weapon:b.weapon});this.removeBody(b);continue;}
   if(Math.abs(b.x)>WORLD.maxX+1||b.y<-.6||b.age>14){this.emit('miss',{weapon:b.weapon});this.removeBody(b);continue;}
   const hit=collision(b,this.players,this.terrain,this.hazards,b.strike?[]:this.features);if(hit){if(hit.feature){this.meet(b,hit.feature);continue;}if(b.jack){this.explode(b.x,b.y,b.weapon,{radius:1.7,damage:14});this.removeBody(b);continue;}if(bounceProjectile(b,hit,this.terrain)){b.y=this.terrain.height(b.x)+.2;if(b.pop){b.pop=false;this.explode(b.x,b.y,b.weapon);b.y=this.terrain.height(b.x)+.3;}this.emit('bounce',{x:b.x,y:b.y,weapon:b.weapon,count:b.bounces});}else{if(hit.kind==='barrier'){const h=this.hazards.find(h=>h.id===hit.id);h.hp=0;this.emit(breaks(h.kind),{x:h.x,y:this.terrain.height(h.x),weapon:h.kind==='fortress'?18:11});}if(b.strike||b.drop)this.explode(b.x,hit.kind==='ground'?this.terrain.height(b.x):b.y,b.weapon);else this.effectAt(b.x,hit.kind==='ground'?this.terrain.height(b.x):b.y,b.weapon,b.owner);this.removeBody(b);}}
  }
  this.power=strength;
  for(const h of this.hazards){if(h.kind==='burrow'&&h.turn===this.turn){h.age+=dt;h.x=clamp(h.startX+this.players[h.owner].direction*4*Math.min(h.age/1.25,1),...this.bounds);this.emit('dig',{x:h.x,y:this.terrain.height(h.x),weapon:1});if(h.age>=1.25){h.kind='spent';this.explode(h.x,this.terrain.height(h.x),1);}}
   if(h.kind==='magnet'){h.age+=dt;for(let i=0;i<2;i++){const delta=h.x-this.players[i].x;if(Math.abs(delta)<WEAPONS[8].radius+1&&Math.abs(delta)>.6)this.displace(i,Math.sign(delta)*Math.min(Math.abs(delta)-.6,dt*2.7));}if(h.age>=1.4){h.kind='spent';const damage=this.hitDamage(h.x,this.terrain.height(h.x),0,WEAPONS[8]);this.emit('magnet-end',{x:h.x,y:this.terrain.height(h.x),damage});}}}
  for(const h of this.hazards){
   if(h.kind==='drill'){h.age+=dt;const distance=8*Math.min(h.age/1.6,1);h.x=clamp(h.startX+this.players[h.owner].direction*distance,...this.bounds);if(distance-h.dug>.65){h.dug=distance;this.terrain.deform(h.x,0,.7);this.emit('terrain');this.emit('drill-dig',{x:h.x,y:this.terrain.height(h.x),weapon:h.weapon});}if(h.age>=1.6){h.kind='spent';this.emit('eruption',{x:h.x,y:this.terrain.height(h.x),weapon:h.weapon});this.explode(h.x,this.terrain.height(h.x),h.weapon);}}
   if(h.kind==='beacon'){h.age+=dt;if(h.fired<3&&h.age>=.55+h.fired*.32){const x=clamp(h.x+(h.fired-1)*2.7,...this.bounds);this.spawn(h.weapon,x,this.terrain.height(x)+18,0,-23,h.owner,{strike:true});h.fired++;}if(h.fired===3)h.kind='spent';}
   if(h.kind==='firefly-fuse'){h.age+=dt;if(h.age>=h.delay){h.kind='spent';this.explode(h.x,h.y,h.weapon);}}
   if(h.kind==='gravity'){h.age+=dt;for(let i=0;i<2;i++){const delta=h.x-this.players[i].x;if(Math.abs(delta)<WEAPONS[h.weapon].radius+1&&Math.abs(delta)>.7)this.displace(i,Math.sign(delta)*Math.min(Math.abs(delta)-.7,dt*3.8));}if(h.age>=1.6){h.kind='spent';this.emit('gravity-collapse',{x:h.x,y:this.terrain.height(h.x),weapon:h.weapon});this.explode(h.x,this.terrain.height(h.x),h.weapon,{...WEAPONS[h.weapon],radius:3.2});}}
  }
  for(const h of this.hazards){
   if(h.kind==='wasps'){h.age+=dt;const near=this.players.map((p,i)=>({p,i,d:Math.abs(p.x-h.x)})).sort((a,b)=>a.d-b.d||a.i-b.i)[0];h.target=near.d<=8?near.i:-1;if(h.target>=0&&h.age>.5+h.stung*.3&&h.stung<6){h.stung++;this.hurt(near.i,Math.round(6*this.power),h.owner);this.emit('sting',{player:near.i,x:near.p.x,y:near.p.y+1});}if(h.age>(h.target<0?1.2:2.5))h.kind='spent';}
   if(h.kind==='sprinkler'){h.age+=dt;if(h.sent<8&&h.age>.35+h.sent*.13){const k=h.sent++,side=k%2?1:-1;this.spawn(h.weapon,h.x,this.terrain.height(h.x)+1.1,side*(2.2+Math.floor(k/2)*1.55),9.4,h.owner,{drop:true});}if(h.sent===8)h.kind='spent';}
  }
  if(this.bodies.length===0&&!this.encore&&!this.hazards.some(h=>['magnet','drill','beacon','firefly-fuse','gravity','wasps','sprinkler'].includes(h.kind)||(h.kind==='burrow'&&h.turn===this.turn)))this.beginResolve();
 }else if(this.phase==='resolve'){this.resolveTimer-=dt;if(this.resolveTimer<=0)this.finishTurn();}
 }
 beginResolve(){this.phase='resolve';this.resolveTimer=1.3;this.power=1;const s=this.stats[this.active];if(s.turn>0)s.hits++;s.best=Math.max(s.best,s.turn);s.turn=0;for(const h of this.hazards)if(h.kind==='sticky'&&h.due<=this.turn){h.kind='spent';this.emit('sticky-detonate',{x:h.x,y:this.terrain.height(h.x)});this.source=h.owner;this.explode(h.x,this.terrain.height(h.x),5);this.source=undefined;const mine=this.stats[h.owner];mine.best=Math.max(mine.best,mine.turn);mine.turn=0;this.resolveTimer=2;}}
 pass(){if(this.phase!=='aim')return false;this.emit('timeout');this.beginResolve();return true;}
 checkWinner(){if(!this.players.some(p=>p.hp<=0))return false;this.phase='won';this.emit('won',{winner:this.players.every(p=>p.hp===0)?-1:this.players[0].hp>0?0:1});return true;}
 // From SUDDEN_TURN the sprinkler comes on and wears both tanks down. The healthier one outlasts it.
 soak(){const [a,b]=this.players,n=4+2*Math.floor((this.turn-SUDDEN_TURN)/2),lead=Math.sign(a.hp-b.hp);for(const p of this.players)p.hp=Math.max(0,p.hp-n);if(a.hp===0&&b.hp===0&&lead)this.players[lead>0?0:1].hp=1;this.emit('soak',{damage:n,first:this.turn===SUDDEN_TURN});}
 finishTurn(){if(!this.classic&&!this.solo&&this.checkWinner())return;
  if(this.solo?this.stats[0].shots>=this.solo:this.classic&&this.turn>=CLASSIC_SHOTS*2){const [a,b]=this.scores;this.phase='won';this.emit('won',{winner:this.solo?0:a===b?-1:a>b?0:1,points:true});return;}
  if(!this.solo)this.active=1-this.active;this.turn++;for(const f of this.features)if(f.rest>0)f.rest--;this.moveBubbles();const p=this.players[this.active];p.guard=false;this.fuel=p.fuelMax;this.boost=1;this.encoreReady=false;this.wind=this.windNow();this.timer=CHALLENGES[this.rules].time;this.hazards=this.hazards.filter(h=>h.kind!=='spent'&&!(COVER.has(h.kind)&&h.hp<=0)&&!(h.expires&&h.expires<=this.turn));if(this.extras){if(this.turn>=SUDDEN_TURN&&!this.classic&&!this.solo){this.soak();if(this.checkWinner())return;}else if(!this.solo&&this.turn%4===3&&this.crates.length<2)this.dropCrate();}this.phase='handoff';this.emit('turn',{active:this.active,turn:this.turn});}
 ready(){if(this.phase!=='handoff')return false;this.phase='aim';return true;}
}
