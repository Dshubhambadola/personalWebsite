import test from 'node:test';import assert from 'node:assert/strict';
import {SPOTS,METER,ALTAR,CELL,GRILLE,PROPS,OPENINGS,W,D,circle,free,slide,sees,sweep,route,roomAt,wallsBetween} from '../../games/load-shedding/src/shared/house.js';
test('every hiding place, the meter, the lamp and the lock-up can be walked to',()=>{
 for(const p of [...SPOTS,METER,ALTAR,CELL]){assert.ok(free(p.x,p.z),`${p.name??'place'} is clear`);const r=route(15,8.8,p.x,p.z),e=r?.at(-1);assert.ok(r,`${p.name} has a route`);assert.ok(Math.hypot(e.x-p.x,e.z-p.z)<.7&&sees(p.x,p.z,e.x,e.z));}
});
test('routes never pass through a wall',()=>{for(const s of SPOTS.filter((_,i)=>i%4===0)){let at={x:15,z:8.8};for(const p of route(15,8.8,s.x,s.z)){assert.ok(sweep(at.x,at.z,p.x,p.z,false,.2)||at.z===8.8);at=p;}}});
test('furniture stays inside its room and never blocks a door',()=>{
 for(const p of PROPS){assert.ok(p.x0>=-.01&&p.z0>=-.01&&p.x1<=W+.01&&p.z1<=D+.01,p.k);}
 for(const o of OPENINGS)assert.ok(free(o.x,o.z),`doorway at ${o.x},${o.z}`);
});
test('the grille shuts the storeroom and nothing else',()=>{
 assert.ok(route(22,13.5,CELL.x,CELL.z));assert.equal(route(22,13.5,CELL.x,CELL.z,true),null);assert.ok(route(22,13.5,METER.x,METER.z,true));
 const out=slide(CELL.x,CELL.z,-5,.1,true);assert.equal(roomAt(out.x,out.z),'L');assert.ok(GRILLE.x0<GRILLE.x1);
});
test('walls block sight and running through them',()=>{assert.equal(sees(4,3,11,3),false);assert.ok(wallsBetween(4,3,18,3)>=1);assert.ok(sees(10,11,20,11));const p=slide(4,3,8,0);assert.equal(roomAt(p.x,p.z),'T');});
test('the circle has room for everyone',()=>{for(let n=3;n<=6;n++)for(let i=0;i<n;i++){const c=circle(i,n);assert.ok(free(c.x,c.z));}});
