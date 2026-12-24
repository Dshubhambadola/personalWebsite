import test from 'node:test';import assert from 'node:assert/strict';
import {newRoom,join,receive,away,beat,host,roomView,cleanName,validCode,PROTOCOL,AWAY_MS,CAST} from '../../games/load-shedding/src/shared/room.js';
import {person} from '../../games/load-shedding/src/shared/night.js';
const token=i=>'token-number-'+String(i).padStart(6,'0'),hello=(i,o={})=>({token:token(i),vid:'voice'+i+'x',v:PROTOCOL,name:'P'+i,look:i,...o});
function house(k,fill=4){let s=11;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},r=newRoom(),inbox=[[],[],[],[],[],[]],io={send:(i,m)=>inbox[i].push(m)};let now=1000;for(let i=0;i<k;i++)join(r,hello(i,{create:i===0}),now);r.fill=fill;
 return{r,inbox,io,rnd,get now(){return now;},say(i,m){return receive(r,i,m,now,io,rnd);},run(ms){const e=now+ms;while(now<e){now+=100;beat(r,now,io,rnd);}},start(){for(let i=1;i<k;i++)this.say(i,{t:'ready',on:true});return this.say(0,{t:'start'});}};}
test('codes, names and joining',()=>{
 assert.ok(validCode('ABC234'));assert.ok(!validCode('ABCI10'));assert.equal(cleanName('  <b>आशा\u202e</b> ',0),'bआशाb');assert.equal(cleanName('',3),CAST[3]);
 const r=newRoom();assert.deepEqual(join(r,hello(1),0),{error:'missing'});assert.equal(join(r,hello(0,{create:true}),0).seat,0);assert.deepEqual(join(r,hello(1,{create:true}),0),{error:'taken'});assert.deepEqual(join(r,hello(1,{v:0}),0),{error:'version'});assert.deepEqual(join(r,{t:'hello'},0),{error:'bad'});
 for(let i=1;i<6;i++)assert.equal(join(r,hello(i,{look:0}),0).seat,i);assert.equal(new Set(r.seats.map(s=>s.look)).size,6,'everybody looks different');assert.deepEqual(join(r,hello(7),0),{error:'full'});assert.equal(join(r,hello(2),0).seat,2,'a refresh keeps your place');
 away(r,4,0);assert.equal(join(r,hello(8),0).seat,4,'an empty chair is given up when the house is full');assert.ok(!JSON.stringify(roomView(r,1)).includes('token'));
});
test('the host starts when everyone is ready, and neighbours fill the gaps',()=>{
 const h=house(2);assert.equal(host(h.r),0);h.say(1,{t:'start'});h.say(0,{t:'start'});assert.equal(h.r.phase,'lobby');h.start();assert.equal(h.r.phase,'play');assert.equal(h.r.night.people.length,4);assert.equal(h.r.seats.filter(s=>s?.bot).length,2);
 const two=house(2,0);two.start();assert.equal(two.r.phase,'lobby','four people are needed without neighbours');
});
test('messages: positions, night and clean-up',()=>{const h=house(3);h.start();h.run(500);for(const i of [0,1,2]){assert.ok(h.inbox[i].some(m=>m.t==='fix'));assert.ok(h.inbox[i].filter(m=>m.t==='s').length>=5);assert.ok(h.inbox[i].some(m=>m.t==='night'));}assert.equal(h.inbox[3].length,0,'nothing is sent to a computer neighbour');});
test('voice set-up only reaches the right person, on their current connection',()=>{
 const h=house(3);h.inbox.forEach(b=>b.length=0);h.say(0,{t:'rtc',to:1,vid:'voice1x',d:{sdp:'x'}});assert.deepEqual(h.inbox[1],[{t:'rtc',from:0,vid:'voice0x',d:{sdp:'x'}}]);assert.equal(h.inbox[2].length,0);
 h.say(0,{t:'rtc',to:1,vid:'old-one',d:{}});h.say(0,{t:'rtc',to:0,vid:'voice0x',d:{}});h.say(0,{t:'rtc',to:9,vid:'x',d:{}});h.say(0,{t:'rtc',to:2,vid:'voice2x',d:'x'});assert.equal(h.inbox[1].length+h.inbox[2].length+h.inbox[0].length,1);
});
test('typed chat stays out of the dark, and the dead are only heard by the dead',()=>{
 const h=house(4,4);h.say(0,{t:'chat',m:'hello'});assert.ok(h.inbox[1].some(m=>m.t==='chat'&&m.m==='hello'));h.start();h.inbox.forEach(b=>b.length=0);h.say(0,{t:'chat',m:'psst'});assert.ok(!h.inbox.some(b=>b.some(m=>m.t==='chat')));
 person(h.r.night,1).alive=false;person(h.r.night,2).alive=false;h.say(1,{t:'chat',m:'it was him'});assert.ok(h.inbox[2].some(m=>m.m==='it was him'&&m.ghost));assert.ok(!h.inbox[0].some(m=>m.t==='chat'));assert.ok(!h.inbox[3].some(m=>m.t==='chat'));
 h.r.night.phase='meet';h.say(0,{t:'chat',m:'x'.repeat(400)+'\u0000'});assert.equal(h.inbox[3].find(m=>m.t==='chat').m.length,140);
});
test('a neighbour minds you when you drop out, and a friend can take over a neighbour',()=>{
 const h=house(3);h.start();const p=person(h.r.night,1);away(h.r,1,h.now);const x=p.x,z=p.z;h.run(AWAY_MS-1000);assert.ok(Math.hypot(p.x-x,p.z-z)<.01);h.run(9000);assert.ok(Math.hypot(p.x-x,p.z-z)>.5);assert.equal(join(h.r,hello(1),h.now).seat,1);assert.ok(h.r.seats[1].on);
 const got=join(h.r,hello(9),h.now);assert.equal(got.seat,3);assert.equal(h.r.seats[3].bot,false);h.say(2,{t:'bye'});assert.ok(h.r.seats[2].bot);
});
test('leaving empties the room; the host brings everyone back to the lobby',()=>{
 const h=house(2);h.start();h.say(0,{t:'lobby'});assert.equal(h.r.phase,'play');h.r.night.phase='over';h.say(1,{t:'lobby'});assert.equal(h.r.phase,'play');h.say(0,{t:'lobby'});assert.equal(h.r.phase,'lobby');assert.equal(h.r.seats.filter(Boolean).length,2);h.say(0,{t:'bye'});assert.equal(host(h.r),1);h.say(1,{t:'bye'});assert.ok(h.r.seats.every(s=>!s));
});
test('a saved night carries on after the server restarts',()=>{const h=house(2);h.start();h.run(30_000);const copy=JSON.parse(JSON.stringify(h.r));let now=h.now+60_000;for(let i=0;i<600;i++)beat(copy,now+=100,h.io,h.rnd);assert.ok(copy.night.cut>=1);});
test('whole nights with neighbours always finish',()=>{for(let g=0;g<3;g++){const h=house(1,4+g);h.start();h.say(0,{t:'bye'});h.r.phase='play';}
 const h=house(1,5);h.start();away(h.r,0,h.now);let i=0;while(h.r.night.phase!=='over'&&i++<60)h.run(20_000);assert.equal(h.r.night.phase,'over');});
