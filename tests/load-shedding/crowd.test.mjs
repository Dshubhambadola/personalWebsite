// Standing in a huddle used to be perfectly safe. Now it kills the torches, and then it is not safe at all.
import test from 'node:test';import assert from 'node:assert/strict';
import {newNight,tick,act,snapshot,person,guarded,RULES,F_TORCH,F_CHOKED} from '../../games/load-shedding/src/shared/night.js';
import {ALTAR} from '../../games/load-shedding/src/shared/house.js';
import {goal} from '../../games/load-shedding/src/goals.js';
import {newRoom,names,CAST,join,receive,PROTOCOL} from '../../games/load-shedding/src/shared/room.js';
import {LOOKS} from '../../games/load-shedding/src/people.js';
import fs from 'node:fs';
const seeded=(s=7)=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
function start(size=5){const rnd=seeded(),said=[],say=(to,m)=>said.push([to,m]),n=newNight(Array.from({length:size},(_,seat)=>({seat})),0,rnd);return{n,said,at:0,run(ms){const end=this.at+ms;while(this.at<end){this.at+=100;tick(n,this.at,100,say,rnd);}},until(ph){for(let i=0;n.phase!==ph&&i<9000;i++)this.run(100);assert.equal(n.phase,ph);},act(seat,m){return act(n,seat,m,this.at,say,rnd);}};}
const put=(n,p,x,z)=>Object.assign(person(n,p.seat),{x,z}),lit=(g,p)=>snapshot(g.n,p.seat,g.at).p.find(q=>q[0]===p.seat)[4],press=(g,p)=>snapshot(g.n,p.seat,g.at).h;
// Two friends together in the open courtyard, the spirit across it, everybody else far away.
function two(gap=1,size=5){const g=start(size);g.until('dark');const s=person(g.n,g.n.spirit),[v,w,...rest]=g.n.people.filter(p=>p!==s);put(g.n,v,13,9);put(g.n,w,13+gap,9);put(g.n,s,18,12);rest.forEach((p,i)=>put(g.n,p,i?26:3,i?19.6:19));for(const p of g.n.people){p.f=F_TORCH;p.item=0;p.crowd=0;}return{g,s,v,w,rest};}

test('a huddle loses its torches, and with them its protection',()=>{
 const {g,s,v,w,rest}=two();g.run(RULES.huddle-500);assert.ok(lit(g,v)&F_TORCH);assert.equal(guarded(g.n,v,g.at),'company','safe until the torches die');assert.ok(press(g,v)>=8,'and warned before they do');
 g.run(600);for(const p of[v,w]){assert.equal(lit(g,p)&F_TORCH,0);assert.ok(lit(g,p)&F_CHOKED);assert.equal(press(g,p),10);assert.equal(guarded(g.n,p,g.at),null);}for(const p of rest)assert.ok(lit(g,p)&F_TORCH,'nobody else is touched');
 g.act(v.seat,{t:'p',x:v.x,z:v.z,r:0,f:F_TORCH});assert.equal(lit(g,v)&F_TORCH,0,'and it won’t light again while they stand there');
 put(g.n,s,13,10);assert.ok(g.act(s.seat,{t:'grab',v:v.seat}),'with a friend right beside them');
});
test('a few steps apart is still company, for as long as you like',()=>{const {g,s,v}=two(3.4);g.run(30_000);assert.equal(press(g,v),0);assert.ok(lit(g,v)&F_TORCH);assert.equal(guarded(g.n,v,g.at),'company');put(g.n,s,13,10);assert.equal(g.act(s.seat,{t:'grab',v:v.seat}),false);});
test('stepping apart brings the torch and the protection back within a few seconds',()=>{
 const {g,v,w}=two();g.run(RULES.huddle+200);put(g.n,w,17,9);g.run(2000);assert.equal(lit(g,v)&F_CHOKED,0);g.act(v.seat,{t:'p',x:v.x,z:v.z,r:0,f:F_TORCH});assert.ok(lit(g,v)&F_TORCH);assert.equal(guarded(g.n,v,g.at),'company');
 put(g.n,w,14,9);g.run(4000);assert.ok(lit(g,v)&F_CHOKED,'huddling again straight away costs them sooner');
});
test('it treats the host like anybody else, so it is no clue',()=>{const {g,s,v,w}=two();put(g.n,w,26,9);put(g.n,s,14,9);g.run(RULES.huddle+100);assert.ok(lit(g,s)&F_CHOKED);assert.ok(lit(g,v)&F_CHOKED);assert.ok(!g.said.some(([,m])=>m.k==='choked'),'nobody is sent word of who did it');});
test('a wall between two people is not a huddle, and the lamp keeps every torch alive',()=>{
 const a=two();put(a.g.n,a.v,7.7,3);put(a.g.n,a.w,8.6,4);a.g.run(RULES.huddle+500);assert.equal(press(a.g,a.v),0);
 const b=two();b.g.n.lamp=b.g.at+60_000;put(b.g.n,b.v,ALTAR.x,ALTAR.z);put(b.g.n,b.w,ALTAR.x+.8,ALTAR.z);b.g.run(RULES.huddle+500);assert.equal(press(b.g,b.v),0);assert.equal(guarded(b.g.n,b.v,b.g.at),'lamp');
});
test('it only happens in the dark, and every power cut starts fresh',()=>{const g=start();g.run(20_000);assert.equal(g.n.phase,'lights');for(const p of g.n.people)assert.equal(press(g,p),0);g.until('dark');const [v,w]=g.n.people;put(g.n,v,13,9);put(g.n,w,14,9);g.run(RULES.huddle+300);assert.ok(v.choked);g.until('meet');for(const p of g.n.people)assert.ok(!p.choked&&!p.crowd);});
test('a night saved before this rule can go on',()=>{const {g,v}=two();for(const p of g.n.people){delete p.crowd;delete p.choked;}g.run(1000);assert.ok(v.crowd>0);assert.equal(press(g,v),1);});
test('the line at the top warns you first, then says what to do',()=>{
 const n={map:'chawl',phase:'dark',cut:1,cuts:5,fuses:0,need:8,spirit:-1,log:[{taken:-1}],people:[{seat:0,alive:true}],you:{seat:0,alive:true,locked:false,item:0,possessed:false}},at=press=>goal(n,{name:String,press});
 assert.equal(at(0).urgent,undefined);assert.match(at(6).now,/apart/);assert.ok(at(6).urgent);assert.match(at(10).title,/torch has died/);assert.equal(at(10).key,at(0).key,'so the long version isn’t shown all over again');
});
test('a charm holds the spirit still for three seconds',()=>{
 assert.equal(RULES.stun,3000);const {g,s,v,w}=two();put(g.n,w,26,9);v.item=3;put(g.n,s,13,10);g.act(s.seat,{t:'grab',v:v.seat});assert.ok(v.alive);const step=()=>{g.act(s.seat,{t:'p',x:13,z:s.z+.3,r:0,f:0});return s.z;};g.run(2800);assert.equal(step(),10,'held where it stands');g.run(300);assert.ok(step()>10,'then free again');
});
test('a full battery does not quite last a power cut, and the lights in between do not fill it again',()=>{
 const {g,v}=two(3.4);for(const p of g.n.people)p.batt=100;g.n.ends=g.at+RULES.dark;g.run(RULES.battery-1000);assert.ok(lit(g,v)&F_TORCH);g.run(1200);assert.equal(v.batt,0);assert.equal(lit(g,v)&F_TORCH,0);assert.ok(RULES.battery<RULES.dark);assert.equal(guarded(g.n,v,g.at),'company','a flat torch is dark, but friends still count');
 g.until('lights');g.until('dark');assert.ok(v.batt>30&&v.batt<60,'came back to '+v.batt);const off=g.n.people.find(p=>p.seat!==g.n.spirit&&p!==v);off.f=0;const was=off.batt;g.run(5000);assert.equal(off.batt,was,'switched off, it costs nothing');
 const n={map:'chawl',phase:'dark',cut:1,cuts:5,fuses:0,need:8,spirit:-1,log:[{taken:-1}],people:[{seat:0,alive:true}],you:{seat:0,alive:true,locked:false,item:0,possessed:false}};assert.match(goal(n,{name:String,batt:0}).title,/flat/);assert.match(goal(n,{name:String,batt:0,press:10}).title,/torch has died/);assert.match(goal(n,{name:String,batt:0,dread:6}).now,/very close/);assert.doesNotMatch(goal(n,{name:String,batt:1}).title,/flat/);
});
test('at night everybody goes by the neighbour they play',()=>{
 assert.deepEqual(LOOKS.map(l=>l.name),CAST);const r=newRoom(),io={send(){}};join(r,{token:'a'.repeat(20),vid:'visitor',v:PROTOCOL,create:true,name:'Somebody Real',look:4},0);r.fill=4;receive(r,0,{t:'start'},0,io,seeded());assert.equal(r.seats[0].name,'Somebody Real');assert.equal(names(r)[0],'Farhan');assert.equal(new Set(names(r).filter(Boolean)).size,4);
 const main=fs.readFileSync(new URL('../../games/load-shedding/src/main.js',import.meta.url),'utf8');assert.match(main,/if\(first&&p==='dark'\)\{torch=alive\(\);/,'and every torch comes on, the host’s too');
});
