import test from 'node:test';
import assert from 'node:assert/strict';
import {Battle,collision,bounceProjectile} from '../../games/backyard-battalion/battle.js';
import {Terrain,AREAS,WEAPONS} from '../../games/backyard-battalion/physics.js';
import {serializeBattle,planAction,evaluateAction} from '../../games/backyard-battalion/ai.js';
function flight(b){b.phase='flight';const events=[];let steps=0;while(['flight','resolve'].includes(b.phase)&&steps++<2400){b.step(1/120);events.push(...b.drain());}assert.ok(steps<2400);return events;}
function pass(b){assert.ok(b.pass());flight(b);if(b.phase==='handoff')b.ready();}

test('nine terrain silhouettes have several peaks, tall relief and safe spawn shelves',()=>{
 for(let area=0;area<3;area++){
  const signatures=[];
  for(let layout=0;layout<3;layout++){
   const t=new Terrain(area,layout),hs=[];let peaks=0;
   for(let x=-14;x<=14;x+=.25)hs.push(t.height(x));
   for(let i=1;i<hs.length-1;i++)if(hs[i]>hs[i-1]&&hs[i]>hs[i+1])peaks++;
   assert.ok(peaks>=3,`${area}/${layout}: ${peaks} peaks`);
   assert.ok(Math.max(...hs)>4.8);assert.ok(Math.max(...hs)-Math.min(...hs)>2.5);
   for(const x of AREAS[area].spawns){assert.ok(t.height(x)>2);assert.ok(Math.abs(t.height(x+.6)-t.height(x-.6))<.15);}
   signatures.push(hs.join(','));
   const original=[...t.heights];t.deform(0,0,3);t.reset();assert.deepEqual([...t.heights],original);
  }
  assert.equal(new Set(signatures).size,3);
 }
});
test('all seven new weapons finish on each terrain layout with legal health and ammo',()=>{
 for(let area=0;area<3;area++)for(let layout=0;layout<3;layout++)for(let w=13;w<20;w++){
  const b=new Battle({area,terrain:new Terrain(area,layout),rules:'relaxed'});assert.ok(b.fire(65,55,w));flight(b);
  assert.ok(['handoff','won'].includes(b.phase));assert.equal(b.bodies.length,0);
  assert.ok(b.players.every(p=>Number.isFinite(p.y)&&p.hp>=0&&p.hp<=100));
 }
});
test('fireflies split into five children and armed fuses finish before the turn changes',()=>{
 const b=new Battle({rules:'relaxed'});b.fire(75,30,13);let split=false,fuse=false,blasts=0;
 for(let i=0;i<2400&&['flight','resolve'].includes(b.phase);i++){
  b.step(1/120);for(const e of b.drain()){if(e.type==='split')split=true;if(e.type==='firefly-armed'){fuse=true;assert.equal(b.phase,'flight');}if(e.type==='blast')blasts++;}
 }
 assert.ok(split&&fuse);assert.ok(blasts>=1&&blasts<=5);assert.equal(b.phase,'handoff');
});
test('burrow rocket erupts eight metres beyond entry and cuts terrain on its route',()=>{
 const b=new Battle(),target=b.players[1],entry=target.x-8,h=b.terrain.height(entry+3);b.effectAt(entry,b.terrain.height(entry),14,0);
 const events=flight(b),eruption=events.find(e=>e.type==='eruption');assert.ok(eruption);assert.ok(Math.abs(eruption.x-target.x)<.01);assert.ok(target.hp<100);assert.ok(b.terrain.height(entry+3)<h);assert.ok(events.some(e=>e.type==='drill-dig'));
});
test('skyfall beacon sends three real vertical projectiles, then resolves',()=>{
 const b=new Battle();b.effectAt(b.players[1].x,b.players[1].y,15,0);const marker=b.events.find(e=>e.type==='beacon');assert.ok(marker.targets.every(t=>t.y===b.terrain.height(t.x)));const events=flight(b),strikes=events.filter(e=>e.type==='projectile'&&e.body.strike);
 assert.equal(strikes.length,3);assert.equal(new Set(strikes.map(e=>e.body.x)).size,3);assert.equal(events.filter(e=>e.type==='blast'&&e.weapon===15).length,3);assert.ok(b.players[1].hp<100);
});
test('disc reflects off a slope, limits itself to three skips and does not bounce off a tank',()=>{
 const t=new Terrain(),p={x:-6,vx:13,vy:-9,bounces:0,weapon:16};
 for(let i=0;i<3;i++)assert.equal(bounceProjectile(p,{kind:'ground'},t),true);
 assert.equal(bounceProjectile(p,{kind:'ground'},t),false);assert.equal(bounceProjectile({...p,bounces:0},{kind:'tank'},t),false);assert.ok(Number.isFinite(p.vx)&&p.vy>=3);
});
test('gravity marble pulls tanks inward, collapses and never leaves a stuck turn',()=>{
 const b=new Battle(),p=b.players[1],start=p.x;b.effectAt(start-3,p.y,17,0);const events=flight(b);assert.ok(p.x<start-1);assert.ok(p.hp<100);assert.ok(events.some(e=>e.type==='gravity-collapse'));assert.ok(Math.abs(b.players[0].x-p.x)>=2.7);
});
test('fortress walls intercept shots, take damage and expire after three turns',()=>{
 const b=new Battle();b.effectAt(0,b.terrain.height(0),18,0);const walls=b.hazards.filter(h=>h.kind==='fortress');assert.equal(walls.length,3);
 const wall=walls[1];assert.equal(collision({x:wall.x,y:b.terrain.height(wall.x)+2,age:1,owner:0},b.players,b.terrain,b.hazards).kind,'barrier');
 b.explode(wall.x,b.terrain.height(wall.x)+1,0);assert.ok(walls.some(h=>h.hp<=0));
 pass(b);pass(b);pass(b);assert.ok(!b.hazards.some(h=>h.kind==='fortress'));
});
test('thunder chains only to a tank within seven metres and can harm its owner',()=>{
 for(const distance of [6,8]){
  const b=new Battle();b.players[0].x=-3;b.players[1].x=-3+distance;b.settlePlayers();
  // Level both tanks to isolate range from height differences.
  b.players[1].y=b.players[0].y;
  b.effectAt(-3,b.players[0].y+.7,19,1);assert.ok(b.players[0].hp<100);
  assert.equal(b.players[1].hp,distance===6?88:100);
  assert.equal(b.drain().find(e=>e.type==='thunder').arcs.length,distance===6?2:1);
 }
});
test('computer uses the exact selected layout and can clear every ridge with ordinary ammo',()=>{
 for(let area=0;area<3;area++)for(let layout=0;layout<3;layout++){
  const b=new Battle({area,seed:layout,rules:'relaxed',terrain:new Terrain(area,layout)});b.active=1;b.players[1].ammo=b.players[1].ammo.map((_,i)=>i===0?Infinity:0);
  const snapshot=serializeBattle(b);assert.equal(snapshot.layout,layout);const action=planAction(snapshot,'medium',128);
  assert.ok(action.damage>0,`${area}/${layout}: computer must clear cover`);
 }
});
