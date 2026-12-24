// The scream that names nobody, and the one trick the spirit has against people who stay together.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {newNight,tick,act,view,snapshot,person,guarded,canBlow,needed,RULES,F_TORCH} from '../../games/load-shedding/src/shared/night.js';
import {ALTAR,CELL} from '../../games/load-shedding/src/shared/house.js';
import {MAPS} from '../../games/load-shedding/src/shared/maps.js';
const seeded=(s=7)=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
function start(size=5,map='chawl'){const rnd=seeded(),said=[],say=(to,m)=>said.push([to,m]),n=newNight(Array.from({length:size},(_,seat)=>({seat})),0,rnd,map);return{n,said,at:0,run(ms){const end=this.at+ms;while(this.at<end){this.at+=100;tick(n,this.at,100,say,rnd);}},until(ph){for(let i=0;n.phase!==ph&&i<9000;i++)this.run(100);assert.equal(n.phase,ph);},act(seat,m){return act(n,seat,m,this.at,say,rnd);},heard(k){return said.filter(([,m])=>m.k===k);}};}
const put=(n,p,x,z)=>Object.assign(person(n,p.seat),{x,z});
// Two friends four metres apart in the open courtyard with the spirit beside one of them, and everybody else far off.
function pair(g){g.until('dark');const s=person(g.n,g.n.spirit),[v,w,...rest]=g.n.people.filter(p=>p!==s);put(g.n,v,13,9);put(g.n,w,17,9);put(g.n,s,13,10);rest.forEach((p,i)=>put(g.n,p,i?26:3,i?19.6:19));for(const p of g.n.people){p.f=F_TORCH;p.item=0;}return{s,v,w,rest};}

test('everybody is sent the same scream, and nothing in it says who or where',()=>{
 const g=start(5),{s,v,w}=pair(g);put(g.n,w,26,9);assert.ok(g.act(s.seat,{t:'grab',v:v.seat}));assert.deepEqual(g.heard('scream'),[['all',{t:'e',k:'scream'}]]);
 for(const [to,m]of g.said)if(to!==v.seat&&m.k!=='found')assert.ok(!('seat'in m)&&!('v'in m),JSON.stringify(m));
 for(const p of g.n.people)if(p!==v&&p!==s){const seen=view(g.n,p.seat,g.at);assert.ok(seen.people.every(q=>q.alive&&!q.died));assert.equal(seen.log.at(-1).taken,-1);assert.equal(seen.log.at(-1).room,null);}
});
test('blowing the torches out lets it take somebody whose friend is not right beside them, for a few seconds',()=>{
 const g=start(5),{s,v,w,rest}=pair(g);assert.equal(g.act(s.seat,{t:'grab',v:v.seat}),false,'four metres is company');assert.equal(guarded(g.n,v,g.at),'company');
 assert.equal(view(g.n,s.seat,g.at).you.blow,true);assert.ok(g.act(s.seat,{t:'blow'}));assert.deepEqual(g.heard('blown').map(([to])=>to).sort(),[v.seat,w.seat].sort(),'only the people near it');assert.ok(rest.every(p=>p.f&F_TORCH));
 assert.equal(guarded(g.n,v,g.at),null);g.run(RULES.out);assert.equal(guarded(g.n,v,g.at),'company','then the usual rule is back');assert.equal(g.act(s.seat,{t:'grab',v:v.seat}),false);
 const h=start(5),q=pair(h);h.act(q.s.seat,{t:'blow'});put(h.n,q.w,13,9-RULES.close+.4);assert.equal(h.act(q.s.seat,{t:'grab',v:q.v.seat}),false,'a friend right beside you still saves you');put(h.n,q.w,17,9);assert.ok(h.act(q.s.seat,{t:'grab',v:q.v.seat}));
});
test('its own torch goes out with the others, and nobody can relight early',()=>{
 const g=start(5),{s,v}=pair(g);g.act(s.seat,{t:'blow'});const lit=()=>snapshot(g.n,v.seat,g.at).p.filter(p=>[s.seat,v.seat].includes(p[0])).map(p=>p[4]&F_TORCH);assert.deepEqual(lit(),[0,0]);
 for(const p of[s,v])g.act(p.seat,{t:'p',x:p.x,z:p.z,r:0,f:F_TORCH});assert.deepEqual(lit(),[0,0]);g.run(RULES.out);for(const p of[s,v])g.act(p.seat,{t:'p',x:p.x,z:p.z,r:0,f:F_TORCH});assert.deepEqual(lit(),[1,1]);
 for(const [to,m]of g.said)if(m.k==='blown')assert.deepEqual(Object.keys(m).sort(),['k','ms','t'],'and they are not told who did it');
});
test('once in each power cut, only by the spirit, only in the dark, and never wasted on nobody',()=>{
 const g=start(5);assert.equal(g.act(0,{t:'blow'}),false,'not while the lights are on');const {s,v,w}=pair(g);assert.equal(g.act(v.seat,{t:'blow'}),false);assert.equal(view(g.n,v.seat,g.at).you.blow,false);
 for(const p of[v,w])put(g.n,p,26,p===v?9:10);assert.equal(g.act(s.seat,{t:'blow'}),false);assert.deepEqual(g.heard('blew').at(-1),[s.seat,{t:'e',k:'blew',hit:[],ms:0}]);assert.ok(canBlow(g.n,s),'still has it');
 put(g.n,v,13,9);assert.ok(g.act(s.seat,{t:'blow'}));assert.equal(g.act(s.seat,{t:'blow'}),false);assert.equal(view(g.n,s.seat,g.at).you.blow,false);g.until('lights');g.until('dark');assert.ok(canBlow(g.n,person(g.n,g.n.spirit)),'back at the next power cut');
 const h=start(5),q=pair(h);put(h.n,q.w,26,9);h.act(q.s.seat,{t:'grab',v:q.v.seat});assert.equal(canBlow(h.n,q.s),false,'not after it has taken somebody');
});
test('the lamp and the lock-up are out of its reach',()=>{
 const g=start(5),{s,v,w}=pair(g);g.n.lamp=g.at+60_000;put(g.n,v,ALTAR.x,ALTAR.z);put(g.n,w,CELL.x,CELL.z);w.locked=true;put(g.n,s,ALTAR.x+.8,ALTAR.z);g.act(s.seat,{t:'blow'});assert.ok(v.f&F_TORCH);assert.ok(w.f&F_TORCH);
});
test('a night saved before the trick existed can go on',()=>{const g=start(5),{s}=pair(g);delete g.n.blew;for(const p of g.n.people)delete p.out;assert.ok(canBlow(g.n,s));assert.ok(g.act(s.seat,{t:'blow'}));});
test('the fuses a night asks for are the ones How to play promises',()=>{
 assert.deepEqual(Object.keys(MAPS).map(id=>[4,5,6].map(k=>needed(id,k))),[[7,8,9],[9,9,11]]);for(const id of Object.keys(MAPS))for(const k of[4,5,6]){assert.equal(start(k,id).n.need,needed(id,k));assert.ok(needed(id,k)>=needed(id,4)&&needed(id,k)<=needed(id,6));}
 const ui=fs.readFileSync(new URL('../../games/load-shedding/src/ui.js',import.meta.url),'utf8');assert.match(ui,/needed\(id,4\)/);assert.ok(!/Seven to nine/.test(ui));
});
