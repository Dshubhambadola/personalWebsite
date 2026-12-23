import test from 'node:test';import assert from 'node:assert/strict';
import {Battle,SUDDEN_TURN,FALL_SAFE} from '../../games/backyard-battalion/battle.js';
import {Terrain,WEAPONS,AREAS} from '../../games/backyard-battalion/physics.js';
import {TANKS,PAINTS,RIVALS,WEAPON_GROUPS} from '../../games/backyard-battalion/roster.js';
import {readSave,record,starsFor,unlocked,nextRival,totalStars} from '../../games/backyard-battalion/progress.js';
import {serializeBattle,planAction} from '../../games/backyard-battalion/ai.js';
const run=b=>{const events=[];let i=0;while(['flight','resolve'].includes(b.phase)&&i++<3000){b.step(1/120);events.push(...b.drain());}assert.ok(i<3000);return events;};
const make=(tanks=[0,1],o={})=>new Battle({tanks,seed:5,...o});
test('tanks bring their own health and fuel, and rivals can override health',()=>{const b=make([2,1],{hp:[undefined,140]});assert.equal(b.players[0].hp,TANKS[2].hp);assert.equal(b.players[1].maxHp,140);assert.equal(b.fuel,TANKS[2].fuel);b.pass();run(b);b.ready();assert.equal(b.fuel,TANKS[1].fuel);});
test('each ability works once and never ends the turn',()=>{
 const scout=make([0,1]);assert.ok(scout.useAbility());assert.equal(scout.useAbility(),false);assert.equal(scout.phase,'aim');scout.fire(60,50,7);const shots=run(scout).filter(e=>e.type==='projectile');assert.equal(shots.length,2);assert.equal(shots[1].body.weak,.6);
 const bruiser=make([1,1]),[a]=bruiser.players;bruiser.useAbility();const x=a.x;bruiser.displace(0,3);assert.equal(a.x,x);bruiser.hurt(0,20);assert.equal(a.hp,a.maxHp-12);bruiser.pass();run(bruiser);assert.ok(a.guard,'Still dug in on the rival’s turn');bruiser.ready();bruiser.pass();run(bruiser);assert.equal(a.guard,false);
 const speed=make([2,1]);speed.move(3);assert.ok(speed.fuel<TANKS[2].fuel);speed.useAbility();assert.equal(speed.fuel,TANKS[2].fuel);speed.fire(45,40,0);assert.equal(speed.power,1.2);run(speed);assert.equal(speed.boost,1);
});
test('losing the ground hurts, small bumps do not',()=>{const b=make(),p=b.players[1];p.y=b.terrain.height(p.x)+FALL_SAFE-.1;b.dropPlayers();assert.equal(p.hp,p.maxHp);p.y=b.terrain.height(p.x)+3;b.dropPlayers();assert.ok(p.hp<p.maxHp&&p.hp>=p.maxHp-16);assert.ok(b.drain().some(e=>e.type==='fall'));});
test('crates are collected by driving or by blasting',()=>{
 const b=make([0,1],{extras:true}),[a]=b.players;a.hp=50;b.crates.push({id:900,x:a.x+2,kind:'repair'});b.move(2);assert.equal(a.hp,72);assert.equal(b.crates.length,0);
 b.crates.push({id:901,x:0,kind:'shield'});b.explode(.5,b.terrain.height(.5),0);assert.equal(a.shield,20);b.hurt(0,15);assert.equal(a.hp,72);b.hurt(0,15);assert.equal(a.hp,62);
 b.crates.push({id:902,x:a.x,kind:'ammo',weapon:12});const had=a.ammo[12];b.collect(0);assert.equal(a.ammo[12],had+1);
});
test('crates fall in open ground and the sprinkler always ends a stalemate',()=>{const b=make([0,1],{extras:true});let crates=0,soaked=0,turns=0;while(b.phase!=='won'&&turns++<80){if(b.phase==='handoff')b.ready();b.pass();for(const e of run(b)){if(e.type==='crate'){crates++;assert.ok(b.players.every(p=>Math.abs(p.x-e.x)>=3));}if(e.type==='soak')soaked++;}assert.ok(b.crates.length<=2);}assert.equal(b.phase,'won');assert.ok(crates>0&&soaked>0&&b.turn>SUDDEN_TURN);assert.equal(b.players.filter(p=>p.hp>0).length,1,'The healthier tank outlasts the soaking');});
test('statistics count shots, hits and damage to the rival only',()=>{const b=make(),p=b.players[1];b.fire(45,40,0);b.bodies[0].x=p.x;b.bodies[0].y=p.y+1;b.bodies[0].vx=0;run(b);const s=b.stats[0];assert.equal(s.shots,1);assert.equal(s.hits,1);assert.equal(s.dealt,p.maxHp-p.hp);assert.equal(s.best,s.dealt);b.hurt(0,10,0);assert.equal(s.dealt,p.maxHp-p.hp);});
test('the bathtub is slippery and fair at both ends',()=>{const a=make([0,0],{area:3}),b=make([0,0],{area:0});a.move(1);b.move(1);assert.ok(a.fuel>b.fuel);for(let l=0;l<3;l++){const t=new Terrain(3,l);for(const x of AREAS[3].spawns)assert.ok(t.height(x)>1.9&&Math.abs(t.height(x+.6)-t.height(x-.6))<.2);}});
test('every weapon appears in exactly one group',()=>{const all=WEAPON_GROUPS.flatMap(g=>g.items).sort((a,b)=>a-b);assert.deepEqual(all,WEAPONS.map((_,i)=>i));});
test('campaign rivals are valid, unlock in order and reward stars',()=>{
 assert.equal(RIVALS.length,10);for(const r of RIVALS){assert.ok(TANKS[r.tank]&&AREAS[r.area]&&r.favour.every(w=>WEAPONS[w]));}assert.ok(PAINTS.at(-1).stars<=30);
 const s=readSave(null);assert.equal(nextRival(s),0);assert.ok(unlocked(s,0)&&!unlocked(s,1));assert.equal(starsFor(RIVALS[0],{won:false,health:1,turns:1}),0);
 const r=record(s,0,{won:true,health:.8,turns:5,best:40});assert.equal(r.stars,3);assert.deepEqual(r.paints.map(p=>p.name),['Pool party']);assert.ok(unlocked(s,1));record(s,0,{won:true,health:.1,turns:60});assert.equal(s.stars[0],3,'A worse replay keeps the stars');assert.equal(totalStars(s),3);
});
test('damaged or hostile saves become sensible ones',()=>{for(const t of [null,'','{','[]','"x"','{"tank":9,"stars":"no","paints":[5,-1],"favourites":[99,"a",3,3],"settings":[],"custom":{"mode":"<b>","area":44}}']){const s=readSave(t);assert.equal(s.tank,0);assert.equal(s.stars.length,10);assert.ok(s.paints.every(p=>p===0));assert.ok(s.favourites.every(f=>f>0&&f<29));assert.equal(s.custom.mode,'computer');assert.equal(s.custom.area,0);assert.equal(s.settings.sound,true);assert.equal(s.settings.quality,'auto');}const ok=readSave(null);ok.tank=2;ok.stars[0]=3;ok.paints[2]=1;assert.deepEqual(readSave(JSON.stringify(ok)),ok);});
test('rivals use favourite weapons, heed crates and stay legal with every tank',()=>{const b=make([0,2],{area:1,extras:true});b.active=1;b.fuel=TANKS[2].fuel;b.crates.push({id:9,x:b.players[1].x-4,kind:'repair'});for(const favour of [[],[13],[17]]){const p=planAction(serializeBattle(b),'medium',9,{favour,error:2});assert.ok(Math.abs(p.move)<=TANKS[2].fuel+1e-9);assert.ok(p.angle>=10&&p.angle<=85&&p.power>=15&&p.power<=100);assert.ok(b.players[1].ammo[p.weapon]>0);assert.equal(typeof p.ability,'boolean');}});
