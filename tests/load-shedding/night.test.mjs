import test from 'node:test';import assert from 'node:assert/strict';
import {newNight,tick,act,view,snapshot,person,guarded,dread,lampBlue,RULES,NEED,HOLDS} from '../../games/load-shedding/src/shared/night.js';
import {SPOTS,METER,ALTAR,CELL,roomAt} from '../../games/load-shedding/src/shared/house.js';
const seeded=(s=7)=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
function start(size=5,seed=7){const rnd=seeded(seed),said=[],say=(to,m)=>said.push([to,m]),n=newNight(Array.from({length:size},(_,seat)=>({seat})),0,rnd);return{n,rnd,said,say,at:0,
 run(ms){const end=this.at+ms;while(this.at<end){this.at+=100;tick(n,this.at,100,say,rnd);}},until(ph){let i=0;while(n.phase!==ph&&i++<9000)this.run(100);assert.equal(n.phase,ph);},act(seat,m){return act(n,seat,m,this.at,say,rnd);}};}
const put=(n,seat,p)=>Object.assign(person(n,seat),{x:p.x,z:p.z});
const scatter=n=>{const far=[{x:3,z:19},{x:26,z:19.6},{x:3,z:4.4},{x:12,z:3},{x:19,z:19},{x:26.6,z:9}];n.people.forEach((p,i)=>put(n,p.seat,far[i]));};

test('the spirit is in nobody before the first power cut, and never in the same person twice running',()=>{
 for(let s=1;s<25;s++){const g=start(6,s);assert.equal(g.n.spirit,-1);let last=-1;for(let c=0;c<4;c++){g.until('dark');assert.notEqual(g.n.spirit,last);last=g.n.spirit;scatter(g.n);g.until('meet');g.until('verdict');g.until('lights');}}
});
test('only the host, the dead and a finished night are told where the spirit is',()=>{
 const g=start(5);g.until('dark');scatter(g.n);const s=g.n.spirit;
 for(const p of g.n.people){const v=view(g.n,p.seat,g.at);assert.equal(v.spirit,p.seat===s?s:-1);assert.equal(v.you.possessed,p.seat===s);if(p.seat!==s){assert.ok(!v.log.some(l=>'host'in l));assert.ok(!v.people.some(q=>q.hosted!=null||q.score));}}
 assert.equal(view(g.n,99,g.at).spirit,-1,'someone waiting for the next night');
 const victim=g.n.people.find(p=>p.seat!==s);put(g.n,s,{x:victim.x+.8,z:victim.z});assert.ok(g.act(s,{t:'grab',v:victim.seat}));assert.equal(view(g.n,victim.seat,g.at).spirit,s,'the dead can see it');
 for(const p of g.n.people)if(p.alive&&p.seat!==s){const v=view(g.n,p.seat,g.at);assert.equal(v.log.at(-1).taken,-1,'nobody learns who is gone until the lights return');assert.ok(v.people.every(q=>q.alive&&q.died==null),'not even in the list of people');}
 assert.equal(view(g.n,victim.seat,g.at).people.find(p=>p.seat===victim.seat).alive,false);g.until('meet');for(const p of g.n.people)assert.equal(view(g.n,p.seat,g.at).people.find(q=>q.seat===victim.seat).alive,false);
});
test('the living are never sent the positions of the dead',()=>{const g=start(5);g.until('dark');scatter(g.n);const s=g.n.spirit,v=g.n.people.find(p=>p.seat!==s);put(g.n,s,{x:v.x+.8,z:v.z});g.act(s,{t:'grab',v:v.seat});assert.ok(!snapshot(g.n,s).p.some(p=>p[0]===v.seat));assert.ok(snapshot(g.n,v.seat).p.some(p=>p[0]===v.seat));});
test('company, the lamp and the lights all protect you',()=>{
 const g=start(5);const [a,b]=[0,1];assert.equal(g.act(a,{t:'grab',v:b}),false,'not while the lights are on');g.until('dark');scatter(g.n);const s=g.n.spirit,[v,w]=g.n.people.filter(p=>p.seat!==s);
 put(g.n,s,{x:v.x+.8,z:v.z});put(g.n,w.seat,{x:v.x,z:v.z+1});assert.equal(guarded(g.n,v),'company');assert.equal(g.act(s,{t:'grab',v:v.seat}),false);assert.ok(person(g.n,v.seat).alive);
 put(g.n,w.seat,{x:26,z:19.6});put(g.n,v.seat,ALTAR);put(g.n,s,{x:ALTAR.x+.8,z:ALTAR.z});g.n.lamp=g.at+5000;assert.equal(guarded(g.n,v),'lamp');assert.equal(g.act(s,{t:'grab',v:v.seat}),false);assert.ok(lampBlue(g.n,v),'the flame turns blue');
 g.n.lamp=0;assert.equal(g.act(v.seat,{t:'grab',v:s}),false,'only the spirit can');assert.equal(g.act(s,{t:'grab',v:v.seat}),true);assert.equal(g.act(s,{t:'grab',v:w.seat}),false,'one a night cut');
});
test('it must be close, with no wall between',()=>{const g=start(5);g.until('dark');scatter(g.n);const s=g.n.spirit,v=g.n.people.find(p=>p.seat!==s);put(g.n,v.seat,{x:7.5,z:4.4});put(g.n,s,{x:8.4,z:4.4});assert.equal(g.act(s,{t:'grab',v:v.seat}),false);put(g.n,s,{x:4.4,z:4.4});assert.equal(g.act(s,{t:'grab',v:v.seat}),false);});
test('a charm saves you once and tells you who it was',()=>{const g=start(5);g.until('dark');scatter(g.n);const s=g.n.spirit,v=g.n.people.find(p=>p.seat!==s);v.item=3;put(g.n,s,{x:v.x+.8,z:v.z});g.act(s,{t:'grab',v:v.seat});assert.ok(v.alive);assert.equal(v.item,0);assert.deepEqual(g.said.find(([to,m])=>m.k==='saved'),[v.seat,{t:'e',k:'saved',by:s}]);assert.ok(!g.said.some(([to,m])=>to==='all'&&('by'in m)));});
test('fuses: search, carry one, fit it, and the job ends the night',()=>{
 const g=start(4);const i=SPOTS.findIndex(s=>s.name==='rice sacks');g.n.spots[i]={item:1,open:false};put(g.n,0,SPOTS[i]);g.act(0,{t:'hold',k:'spot',i});g.run(HOLDS.spot+200);assert.equal(person(g.n,0).item,1);
 put(g.n,0,METER);g.act(0,{t:'hold',k:'fit'});g.run(1000);assert.equal(g.n.fuses,0,'takes time');g.run(HOLDS.fit);assert.equal(g.n.fuses,1);assert.equal(person(g.n,0).item,0);assert.equal(g.act(0,{t:'hold',k:'fit'}),false,'needs a fuse');
 g.n.fuses=NEED[4]-1;person(g.n,0).item=1;g.act(0,{t:'hold',k:'fit'});g.run(HOLDS.fit+200);assert.equal(g.n.winner,'living');assert.equal(g.n.why,'power');
});
test('walking away stops a search',()=>{const g=start(4);put(g.n,0,SPOTS[0]);const item=g.n.spots[0].item;g.act(0,{t:'hold',k:'spot',i:0});put(g.n,0,{x:SPOTS[0].x,z:SPOTS[0].z+1});g.run(HOLDS.spot+300);assert.equal(g.n.spots[0].open,false);assert.equal(g.n.spots[0].item,item);});
test('a full hand swaps instead of losing anything',()=>{const g=start(4);g.n.spots[0]={item:3,open:false};put(g.n,0,SPOTS[0]);person(g.n,0).item=1;g.act(0,{t:'hold',k:'spot',i:0});g.run(HOLDS.spot+200);assert.equal(person(g.n,0).item,3);assert.equal(g.n.spots[0].item,1);assert.equal(view(g.n,0,0).spots[0],2);});
test('nobody can jump, walk through walls, or leave the lock-up',()=>{
 const g=start(5);const p=person(g.n,0);put(g.n,0,{x:7.5,z:4.4});p.at=g.at;assert.equal(g.act(0,{t:'p',x:20,z:4.4,r:0,f:0}),false);assert.equal(p.x,7.5);g.run(1000);g.act(0,{t:'p',x:8.6,z:4.4,r:0,f:0});assert.equal(p.x,7.5,'the wall holds');assert.ok(g.said.some(([to,m])=>to===0&&m.t==='fix'));
 g.act(0,{t:'p',x:7.2,z:4.4,r:1,f:1});assert.equal(p.x,7.2);for(const bad of [{x:NaN,z:1,r:0},{x:'1',z:1,r:0},{x:1,z:1},{x:-4,z:1,r:0}])g.act(0,{t:'p',f:0,...bad});assert.equal(p.x,7.2);
});
test('a right vote traps it and brings the last person back; a wrong one locks up a neighbour',()=>{
 const g=start(5);g.until('dark');scatter(g.n);const s=g.n.spirit,v=g.n.people.find(p=>p.seat!==s);put(g.n,s,{x:v.x+.8,z:v.z});g.act(s,{t:'grab',v:v.seat});g.until('meet');assert.equal(g.act(v.seat,{t:'vote',v:s}),false,'the dead have no vote');
 for(const p of g.n.people.filter(p=>p.alive))g.act(p.seat,{t:'vote',v:p.seat===s?-1:s});g.run(1700);assert.equal(g.n.phase,'verdict');assert.equal(g.n.traps,1);assert.ok(v.alive,'given back');assert.equal(g.n.verdict.back,v.seat);
 g.until('dark');scatter(g.n);const t=g.n.spirit;g.until('meet');const w=g.n.people.find(p=>p.seat!==t);for(const p of g.n.people)g.act(p.seat,{t:'vote',v:p===w?-1:w.seat});g.run(1700);assert.ok(w.locked);assert.equal(roomAt(w.x,w.z),'L');assert.equal(g.n.traps,1);
 g.until('dark');assert.notEqual(g.n.spirit,w.seat,'it cannot reach the lock-up');scatter(g.n);put(g.n,w.seat,CELL);put(g.n,g.n.spirit,{x:CELL.x+.7,z:CELL.z});assert.equal(g.act(g.n.spirit,{t:'grab',v:w.seat}),false);g.until('meet');assert.equal(w.locked,false);
});
test('a tie, or silence, locks up nobody',()=>{const g=start(4);g.until('dark');scatter(g.n);g.until('meet');g.act(0,{t:'vote',v:1});g.act(1,{t:'vote',v:0});g.until('verdict');assert.equal(g.n.verdict.who,-1);});
test('the night ends when two are left, or at the last power cut',()=>{
 const g=start(4);for(let i=0;i<2;i++){g.until('dark');scatter(g.n);const s=g.n.spirit,v=g.n.people.find(p=>p.alive&&p.seat!==s);put(g.n,s,{x:v.x+.8,z:v.z});g.act(s,{t:'grab',v:v.seat});if(!i)g.until('meet');}assert.equal(g.n.winner,'spirit');assert.equal(g.n.why,'taken');
 const h=start(4,3);for(let i=0;i<RULES.cuts;i++){h.until('dark');scatter(h.n);h.until('meet');h.until('lights');}h.until('over');assert.equal(h.n.why,'endless');assert.equal(view(h.n,0,0).log.length,RULES.cuts);assert.ok(view(h.n,0,0).log[0].host>=0);
});
test('torches stutter near it, but only in the dark',()=>{const g=start(5);g.until('dark');scatter(g.n);const s=g.n.spirit,v=g.n.people.find(p=>p.seat!==s);assert.equal(dread(g.n,v),0);put(g.n,s,{x:v.x+1.2,z:v.z});assert.ok(dread(g.n,v)>=8);assert.ok(dread(g.n,person(g.n,s))>=8,'its host stutters too');g.until('meet');assert.equal(dread(g.n,v),0);});
