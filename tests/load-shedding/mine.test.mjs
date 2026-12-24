import test from 'node:test';import assert from 'node:assert/strict';
import {MAPS,mapOf} from '../../games/load-shedding/src/shared/maps.js';
import {newNight,tick,view,RULES,NEED} from '../../games/load-shedding/src/shared/night.js';
import {think} from '../../games/load-shedding/src/shared/neighbours.js';
import {newRoom,join,receive,beat,open,roomView} from '../../games/load-shedding/src/shared/room.js';
const {mine,chawl}=MAPS,dice=(s=11)=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},cast=k=>Array.from({length:k},(_,seat)=>({seat}));
const hello=(i,o={})=>({token:'token-number-'+String(i).padStart(6,'0'),vid:'voice'+i+'x',v:1,name:'P'+i,look:i,maps:['chawl','mine'],...o});
const area=m=>{let a=0;for(let z=.125;z<m.D;z+=.25)for(let x=.125;x<m.W;x+=.25)if(m.free(x,z))a+=.0625;return a;};
test('everything in the mine can be walked to, and no door is blocked',()=>{
 const from=[mine.HEART.x,mine.HEART.z+2.2];for(const p of [...mine.SPOTS,mine.METER,mine.ALTAR,mine.CELL,...mine.refuge]){assert.ok(mine.free(p.x,p.z),`${p.name??'place'} at ${p.x},${p.z} is clear`);const e=mine.route(...from,p.x,p.z)?.at(-1);assert.ok(e,`there is a way to ${p.name??'place'} at ${p.x},${p.z}`);assert.ok(Math.hypot(e.x-p.x,e.z-p.z)<.7&&mine.sees(p.x,p.z,e.x,e.z));}
 for(const o of mine.OPENINGS)assert.ok(mine.free(o.x,o.z,.35),`doorway at ${o.x},${o.z}`);for(const p of mine.PROPS)assert.ok(p.x0>=-.01&&p.z0>=-.01&&p.x1<=mine.W+.01&&p.z1<=mine.D+.01,p.k);
});
test('the tunnels have a way out at each end, and no walls to hide behind at their mouths',()=>{
 const mouth=(from,to)=>{let a=from;for(const b of mine.route(from.x,from.z,to.x,to.z)){if((a.z-14)*(b.z-14)<=0&&a.z!==b.z)return a.x+(b.x-a.x)*(14-a.z)/(b.z-a.z);a=b;}},cavern=mine.SPOTS.find(s=>s.room==='V');
 const west=mouth(cavern,{x:mine.HEART.x,z:mine.HEART.z+2.2}),east=mouth(cavern,mine.ALTAR);assert.ok(west>24&&west<26,`towards the yard at ${west}`);assert.ok(east>34&&east<36,`towards the temple at ${east}`);
 for(const x of [25,35]){assert.ok(mine.free(x,14,.6));assert.ok(mine.sees(x,12.6,x,15));assert.equal(mine.outside(x,14.5),0);}for(const s of mine.SPOTS.filter(s=>'UVE'.includes(s.room))){assert.ok(mine.under(s.x,s.z));assert.equal(mine.skylight(s.x,s.z),99,'no daylight through solid rock');}
});
test('the strong room shuts, and shuts nobody else in',()=>{const f=[mine.HEART.x,mine.HEART.z+2.2];assert.ok(mine.route(...f,mine.CELL.x,mine.CELL.z));assert.equal(mine.route(...f,mine.CELL.x,mine.CELL.z,true),null);for(const p of [mine.METER,mine.ALTAR,...mine.SPOTS.filter(s=>s.room!=='L')])assert.ok(mine.route(...f,p.x,p.z,true));});
test('the mine is sized for eight: more ground, more to search, and room for eight round the fire',()=>{assert.ok(area(mine)>area(chawl)*1.45);assert.ok(mine.SPOTS.length>chawl.SPOTS.length*1.3);for(let n=3;n<=8;n++)for(let i=0;i<n;i++){const c=mine.circle(i,n);assert.ok(mine.free(c.x,c.z));}for(let i=0;i<7;i++){const c=mine.wall(i);assert.ok(mine.free(c.x,c.z),'the dead have somewhere to stand');}});
test('rooms mean the same on every map',()=>{for(const m of Object.values(MAPS)){for(const k of 'MPLhc')assert.ok(m.ROOMS[k],`${m.id} has ${k}`);assert.equal(m.roomAt(m.METER.x,m.METER.z),'M');assert.equal(m.roomAt(m.ALTAR.x,m.ALTAR.z),'P');assert.equal(m.roomAt(m.CELL.x,m.CELL.z),'L');for(const k of Object.keys(m.ROOMS))assert.ok(m.say(k));for(const k of ['title','about','size','look','itself','echo','weather'])assert.ok(m[k],`${m.id} says its ${k}`);}});
test('a map nobody has heard of is the chawl',()=>{for(const k of [undefined,null,'moon','constructor','__proto__'])assert.equal(mapOf(k),chawl);});
test('the mine gives more time and hides more, but never enough to finish before the first power cut',()=>{
 for(const k of [4,5,6]){const n=newNight(cast(k),0,dice(k),'mine'),c=newNight(cast(k),0,dice(k));assert.equal(c.ends,RULES.first);assert.equal(c.need,NEED[k]);assert.ok(n.ends>c.ends);assert.equal(n.need,NEED[k]+(k===5?1:2));assert.ok(n.spots.filter(s=>s.item===1).length<n.need);assert.equal(view(n,0,0).map,'mine');assert.equal(view(c,0,0).map,'chawl');}
 const old=newNight(cast(4),0,dice());delete old.map;assert.equal(view(old,0,0).map,'chawl','a night saved before there was a choice');
});
test('whole nights in the mine finish, beside one in the chawl',()=>{const go=[['mine',4,1],['chawl',4,2],['mine',6,3]].map(([m,k,s])=>({n:newNight(cast(k),1000,dice(s),m),rnd:dice(s+9),k}));let now=1000;for(let t=0;t<12000&&go.some(g=>g.n.phase!=='over');t++){now+=100;for(const {n,rnd,k}of go){if(n.phase==='over')continue;const m=mapOf(n.map);for(const p of n.people){think(n,p,now,100,()=>{},rnd,cast(k).map(c=>'N'+c.seat));if(t%50===0)assert.ok(p.x>0&&p.z>0&&p.x<m.W&&p.z<m.D);}tick(n,now,100,()=>{},rnd);}}for(const g of go)assert.equal(g.n.phase,'over');});
const room=(...who)=>{const r=newRoom(),box=[[],[],[],[],[],[]],io={send:(i,m)=>box[i].push(m)};who.forEach((o,i)=>assert.equal(join(r,hello(i,{create:i===0,...o}),0).seat,i));return{r,box,say:(i,m,now=1000)=>receive(r,i,m,now,io,dice()),beat:now=>beat(r,now,io,dice())};};
test('only the host picks the place, and only in the lobby',()=>{
 const h=room({},{});assert.equal(roomView(h.r,0).map,'chawl');assert.deepEqual(roomView(h.r,0).maps,['chawl','mine']);h.say(1,{t:'map',map:'mine'});assert.equal(h.r.map,'chawl');for(const bad of ['moon','constructor',7,null,['mine']]){h.say(0,{t:'map',map:bad});assert.equal(h.r.map,'chawl');}
 h.say(0,{t:'map',map:'mine'});assert.equal(h.box[1].at(-1).map,'mine');h.say(1,{t:'ready',on:true});h.say(0,{t:'start'});assert.equal(h.r.night.map,'mine');h.say(0,{t:'map',map:'chawl'});assert.equal(h.r.map,'mine');h.say(0,{t:'bye'});h.say(1,{t:'bye'});assert.equal(h.r.map,'chawl','an empty room goes back to the chawl');
});
test('a page from before the mine keeps the room in the chawl, and cannot walk into the mine',()=>{
 const h=room({},{maps:undefined});assert.deepEqual(open(h.r),['chawl']);h.say(0,{t:'map',map:'mine'});assert.equal(h.r.map,'chawl');h.say(1,{t:'bye'});h.say(0,{t:'map',map:'mine'});assert.equal(h.r.map,'mine');assert.deepEqual(join(h.r,hello(2,{maps:undefined}),0),{error:'version'});assert.deepEqual(join(h.r,hello(2,{maps:'mine'}),0),{error:'version'});assert.equal(join(h.r,hello(2,{maps:['mine','moon',4]}),0).seat,1);
});
test('a room saved by the server before the mine still opens',()=>{const h=room({},{});delete h.r.map;for(const s of h.r.seats)if(s)delete s.maps;assert.equal(roomView(h.r,0).map,'chawl');assert.deepEqual(roomView(h.r,0).maps,['chawl']);assert.equal(join(h.r,hello(0),0).seat,0);h.say(1,{t:'ready',on:true});h.say(0,{t:'start'});assert.equal(h.r.night.map,'chawl');});
