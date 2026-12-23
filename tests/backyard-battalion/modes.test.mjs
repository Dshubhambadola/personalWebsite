import test from 'node:test';import assert from 'node:assert/strict';
import {Battle,CLASSIC_SHOTS} from '../../games/backyard-battalion/battle.js';
import {Terrain,WEAPONS,AREAS,launch,fly} from '../../games/backyard-battalion/physics.js';
import {createDraft,makePool,generator,daily,dayNumber,recordDaily,shareText,achieve,progressOf,ACHIEVEMENTS,HATS,FLAGS,TRAILS,HARMLESS,WORTH,DAILY_SHOTS} from '../../games/backyard-battalion/modes.js';
import {readSave} from '../../games/backyard-battalion/progress.js';
import {serializeBattle,planAction} from '../../games/backyard-battalion/ai.js';
const run=b=>{const ev=[];let n=0;while(['flight','resolve'].includes(b.phase)&&n++<4000){b.step(1/120);ev.push(...b.drain());}assert.ok(n<4000,'Every shot ends');return ev;};
const drafted=seed=>{const d=createDraft(seed),r=generator(seed);while(!d.done)d.pick(d.suggest('medium',r));return d.hands();};
test('drafts are repeatable, fair and forgiving of bad choices',()=>{const pool=makePool(9);assert.deepEqual(pool,makePool(9));assert.equal(new Set(pool).size,20);assert.ok(!pool.some(w=>HARMLESS.includes(w)));assert.equal(WORTH.length,WEAPONS.length);const d=createDraft(9);assert.equal(d.pick(pool[3]),pool[3]);const w=d.pick(pool[3]);assert.ok(w!==pool[3]&&pool.includes(w),'A taken weapon becomes the best one left');assert.ok(pool.includes(d.pick(-1)));while(!d.done)d.pick(-1);assert.equal(d.pick(1),null);const [a,b]=d.hands();assert.equal(a.length,10);assert.equal(b.length,10);assert.equal(new Set([...a,...b]).size,20);});
test('Classic: ten shots each, points not knockouts, highest score wins',()=>{
 const b=new Battle({classic:drafted(4),tanks:[0,1],extras:true,seed:4});assert.equal(b.players[0].ammo.reduce((x,y)=>x+y),10);let won=null;const fired=[0,0];
 while(b.phase!=='won'){if(b.phase==='handoff')b.ready();const s=serializeBattle(b),p=planAction(s,'easy',b.turn);fired[b.active]++;assert.ok(b.fire(p.angle,p.power,p.weapon));won=run(b).find(e=>e.type==='won')??won;assert.ok(b.turn<=20);}
 assert.deepEqual(fired,[CLASSIC_SHOTS,CLASSIC_SHOTS]);assert.deepEqual(b.players.map(p=>p.hp),b.players.map(p=>p.maxHp));assert.equal(won.winner,b.scores[0]===b.scores[1]?-1:b.scores[0]>b.scores[1]?0:1);assert.ok(b.players.every(p=>p.ammo.every(a=>a===0)));
 const c=new Battle({classic:drafted(5),tanks:[0,1]});c.hurt(0,12,0);assert.deepEqual(c.scores,[0,12],'Hitting yourself scores for your rival');
});
test('solo play keeps the turn and ends after its shots',()=>{const b=new Battle({solo:3,tanks:[0,0],rules:'relaxed'});for(let i=0;i<3;i++){assert.equal(b.active,0);b.fire(50,30,0);run(b);if(b.phase==='handoff')b.ready();}assert.equal(b.phase,'won');});
test('nine new weapons: each does what its card says',()=>{
 const at=(w,offset,area=0)=>{const b=new Battle({area,rules:'relaxed',tanks:[0,0],seed:3}),p=b.players[1];b.phase='flight';b.effectAt(p.x+offset,b.terrain.height(p.x+offset)+.2,w,0);const ev=run(b);return{b,p,ev,lost:p.maxHp-p.hp};};
 assert.ok(at(20,-5).lost>15,'The gnome walks to its target');assert.ok(at(20,-13).lost===0,'but only nine metres');
 const mud=at(21,0).b;mud.active=1;mud.phase='aim';mud.fuel=3;const before=mud.fuel;mud.move(-.5);assert.ok(before-mud.fuel>1,'Mud costs double');
 assert.equal(at(22,-6).lost,36,'Six stings within eight metres');assert.equal(at(22,-10).lost,0);
 assert.equal(at(23,-3).ev.filter(e=>e.type==='projectile').length,8);
 const path=(w,v)=>{const p=launch(0,5,60,50,1,w);let far=0,top=0;for(let i=0;i<900&&p.y>0;i++){fly(p,1/120,v??0,10.5,WEAPONS[w].kind);far=Math.max(far,p.x);top=Math.max(top,p.y);}return{...p,far,top};};
 assert.ok(path(24).x<path(24).far-3,'The boomerang comes back');assert.ok(Math.abs(path(28).x-path(28).far)<.05,'The anvil drops straight down');assert.ok(path(25,1).x-path(25,0).x>3*(path(0,1).x-path(0,0).x),'The balloon rides the wind');
 const three=new Battle({rules:'relaxed'});three.fire(60,40,26);assert.equal(three.bodies.length,3);
 const jelly=new Battle({rules:'relaxed'});jelly.fire(60,30,27);assert.equal(run(jelly).filter(e=>e.type==='bounce').length,4);
});
test('every weapon finishes in all five arenas with their features switched on',()=>{for(let area=0;area<AREAS.length;area++)for(let w=0;w<WEAPONS.length;w++){const b=new Battle({area,rules:'relaxed',tanks:[w%3,1],extras:true,seed:w,terrain:new Terrain(area,w)});assert.ok(b.fire(52,38,w));run(b);assert.equal(b.bodies.length,0);assert.ok(b.players.every(p=>Number.isFinite(p.y)));}});
test('arena features answer back, rest, and return',()=>{
 const jack=new Battle({area:1,extras:true,rules:'relaxed'});jack.phase='flight';jack.explode(0,jack.terrain.height(0),0);assert.equal(jack.bodies.filter(b=>b.jack).length,4);run(jack);assert.ok(jack.features[0].rest>0);for(let i=0;i<4;i++){jack.ready();jack.pass();run(jack);}assert.equal(jack.features[0].rest,0);
 const moon=new Battle({area:2,extras:true}),m=moon.features[0],body={x:m.x,y:moon.terrain.height(m.x)+2.3,vx:3,vy:-8,weapon:0,owner:0,age:1};moon.meet(body,m);assert.ok(body.vy>=9,'Mushrooms bounce shells upwards');
 const tub=new Battle({area:3,extras:true}),q=tub.features[1],ball={x:q.x-1,y:q.y,vx:9,vy:0,weapon:0};tub.meet(ball,q);assert.ok(ball.vx<0&&q.rest>0,'Bubbles deflect once, then pop');
 const snow=new Battle({area:4,extras:true});assert.equal(snow.hazards.filter(h=>h.kind==='snowman').length,2);const s=snow.hazards[0];snow.explode(s.x,snow.terrain.height(s.x)+1,0);assert.ok(s.hp<=0);
});
test('the daily challenge is the same for everyone and counts once',()=>{const d=daily(20500);assert.deepEqual(d,daily(20500));assert.notDeepEqual(d,daily(20501));assert.equal(new Set(d.weapons).size,DAILY_SHOTS);assert.equal(dayNumber(864e5*3+5),3);
 const s=readSave(null);assert.ok(recordDaily(s,10,[40,0,20]));assert.equal(recordDaily(s,10,[99,99,99]),false);assert.ok(recordDaily(s,11,[5,5,5]));assert.equal(s.daily.streak,2);recordDaily(s,14,[1,1,1]);assert.equal(s.daily.streak,1);assert.equal(s.daily.best,60);assert.match(shareText(20500,[40,0,20]),/🟩⬛🟨 60 points/);});
test('achievements are earned once, unlock real things, and survive a reload',()=>{const need=[...HATS,...FLAGS,...TRAILS].map(x=>x.need).filter(Boolean),ids=ACHIEVEMENTS.map(a=>a.id);assert.ok(need.every(n=>ids.includes(n)));assert.equal(new Set(need).size,need.length);
 const s=readSave(null);assert.deepEqual(achieve(s,{did:['win1']}).map(a=>a.id),['win1']);assert.deepEqual(achieve(s,{did:['win1']}),[]);assert.equal(achieve(s,{count:{crates:9}}).length,0);assert.equal(progressOf(s,ACHIEVEMENTS.find(a=>a.id==='crates')),9);assert.equal(achieve(s,{count:{crates:1}})[0].id,'crates');for(let w=0;w<WEAPONS.length-1;w++)achieve(s,{fired:w});assert.ok(!s.earned.includes('all'));assert.equal(achieve(s,{fired:28})[0].id,'all');
 s.wear.hat=1;assert.deepEqual(readSave(JSON.stringify(s)),s);s.earned=[];assert.equal(readSave(JSON.stringify(s)).wear.hat,0,'No wearing what you have not earned');});
