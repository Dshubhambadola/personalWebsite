import test from 'node:test';import assert from 'node:assert/strict';
import {goal,stakes,outcome,next} from '../../games/load-shedding/src/goals.js';
import {newNight,tick,act,view,person,RULES} from '../../games/load-shedding/src/shared/night.js';
import {think} from '../../games/load-shedding/src/shared/neighbours.js';
const NAMES=['Asha','Ravi','Meera','Joshi','Farhan','Lata'],name=i=>NAMES[i]??'Somebody',say=()=>{};
const night=size=>{let seed=7,now=0;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;},n=newNight(NAMES.slice(0,size).map((_,seat)=>({seat})),0,rnd);return{n,rnd,get now(){return now;},step(ms=100){now+=ms;tick(n,now,ms,say,rnd);},until(p){for(let i=0;i<9000&&n.phase!==p;i++)this.step();assert.equal(n.phase,p);},see(seat,o){const v=view(n,seat,now);return{v,g:goal(v,{name,...o})};},act(seat,m){return act(n,seat,m,now,say,rnd);}};};
const take=g=>{const s=g.n.spirit,v=g.n.people.find(p=>p.alive&&p.seat!==s);g.n.people.forEach((p,i)=>Object.assign(p,{x:2+i*.2,z:20}));Object.assign(v,{x:18.4,z:3,item:0});Object.assign(person(g.n,s),{x:18.4,z:4});assert.ok(g.act(s,{t:'grab',v:v.seat}));return{s,v:v.seat};};

test('everybody has a goal in every part of a night, and the living are never told where the spirit is',()=>{
 const g=night(5);assert.match(g.see(0).g.now,/8 more fuses/);person(g.n,0).item=1;assert.match(g.see(0).g.now,/meter room/);assert.ok(g.see(0).g.to,'an arrow to the meter room');person(g.n,0).item=0;
 g.until('dark');const s=g.n.spirit;for(const p of g.n.people){const {g:o}=g.see(p.seat);assert.equal(o.role,p.seat===s?'spirit':'living');if(p.seat!==s)assert.ok(!JSON.stringify(o).includes(name(s)),'no name given away');}
 assert.match(g.see(s).g.now,/press E/);assert.match(g.see(s,{touch:true}).g.now,/press Use/);assert.match(g.see((s+1)%5,{dread:6}).g.now,/very close/);
});
test('a ghost is told whose side they are on, what a knock does, and how they come back',()=>{
 const g=night(5);g.until('dark');const {s,v}=take(g),{g:o}=g.see(v);assert.equal(o.role,'ghost');assert.ok(o.title.includes(name(s)));assert.equal(o.to,'spirit');const all=o.tell.join(' ');for(const w of[/want the living to win/,/knock/,/you come back to life/])assert.match(all,w);
 assert.equal(g.see(s).g.title,'You took '+name(v));
 g.until('meet');const ghost=view(g.n,v,g.now),host=view(g.n,s,g.now),other=g.n.people.find(p=>p.alive&&p.seat!==s).seat,plain=view(g.n,other,g.now);
 assert.ok(stakes(ghost,name).includes('you come back to life'));assert.ok(stakes(host,name).includes('still in you'));assert.ok(stakes(plain,name).includes(name(v)+' comes back'));assert.ok(!stakes(plain,name).includes(name(s)));
 const promised=next(plain);for(const p of g.n.people.filter(p=>p.alive))g.act(p.seat,{t:'vote',v:p.seat===s?-1:s});g.until('verdict');assert.equal(g.n.verdict.back,promised,'the person we said would come back does');
 assert.match(outcome(view(g.n,v,g.now),name).text,/You come back to life/);assert.match(outcome(view(g.n,s,g.now),name).head,/It was in you/);
});
test('someone wrongly locked up, and someone still possessed, know where they stand',()=>{
 const g=night(5);g.until('dark');const s=g.n.spirit,w=(s+1)%5;g.until('meet');for(const p of g.n.people)g.act(p.seat,{t:'vote',v:p.seat===w?-1:w});g.until('verdict');assert.match(outcome(view(g.n,w,g.now),name).text,/You are locked/);
 g.until('lights');assert.equal(g.see(w).g.role,'locked');const o=g.see(s).g;assert.equal(o.key,'still');assert.equal(o.role,'spirit');
});
test('computer neighbours run from a ghost’s knock',()=>{
 const run=knock=>{const g=night(5);g.until('dark');const {v}=take(g),p=g.n.people.find(q=>q.alive&&q.seat!==g.n.spirit);Object.assign(p,{x:15,z:7});think(g.n,p,g.now,100,say,g.rnd,NAMES);Object.assign(person(g.n,v),{x:16,z:8});if(knock)assert.equal(g.act(v,{t:'knock'}),false);g.step();think(g.n,p,g.now,100,say,()=>.99,NAMES);return p.b.goal?.kind;};
 assert.equal(run(true),'flee');assert.notEqual(run(false),'flee');
});
