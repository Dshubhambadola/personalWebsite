import test from 'node:test';import assert from 'node:assert/strict';
import * as exact from '../../games/backyard-battalion/exact.js';
import {readFileSync} from 'node:fs';
import {Battle} from '../../games/backyard-battalion/battle.js';import {Terrain} from '../../games/backyard-battalion/physics.js';
import {newRoom,join,receive,view,away,overdue,validCode,TURN_MS,GRACE_MS} from '../../server/battalion-rooms/room.js';
const A='a'.repeat(20),B='b'.repeat(20),C='c'.repeat(20);
const pair=()=>{const r=newRoom();join(r,{v:2,token:A,create:true,tank:0,paint:0});join(r,{v:2,token:B,tank:2,paint:1});return r;};
const started=(now=0)=>{const r=pair();receive(r,0,{t:'ready',on:true},now);receive(r,1,{t:'ready',on:true},now);return r;};
test('exact maths matches the built-in functions and the rules use nothing else',()=>{
 for(let i=0;i<4000;i++){const x=(i-2000)*.0371;assert.ok(Math.abs(exact.sin(x)-Math.sin(x))<1e-12);assert.ok(Math.abs(exact.cos(x)-Math.cos(x))<1e-12);const e=-i*.02;assert.ok(Math.abs(exact.exp(e)-Math.exp(e))<=1e-13*Math.exp(e)+1e-300);assert.ok(Math.abs(exact.hypot(x,e)-Math.hypot(x,e))<1e-11);}
 for(const f of ['battle','physics']){const code=readFileSync(new URL(`../../games/backyard-battalion/${f}.js`,import.meta.url),'utf8');assert.ok(!/Math\.(sin|cos|tan|exp|log|pow|hypot|atan2?|random)|\*\*/.test(code),f);}
});
test('two chairs, a private pass each, and clear reasons when you cannot sit',()=>{
 const r=newRoom();assert.equal(join(r,{v:2,token:A}).error,'missing');assert.equal(join(r,{v:2,token:'x',create:true}).error,'bad');assert.equal(join(r,{v:2,token:A,create:true,tank:1,paint:2}).seat,0);assert.equal(join(r,{v:2,token:C,create:true}).error,'taken');assert.equal(join(r,{v:2,token:B,tank:99}).seat,1);assert.equal(r.seats[1].tank,0);assert.equal(join(r,{v:2,token:C}).error,'full');assert.equal(join(r,{v:2,token:A}).seat,0,'A refresh keeps the chair');
 assert.ok(!JSON.stringify([view(r,0,true),view(r,1,true)]).includes(A),'Passes never leave the server');away(r,1,0);assert.equal(join(r,{v:2,token:C}).seat,1,'A friend can come back through the link');assert.ok(validCode('ABC234')&&!validCode('ABC10O')&&!validCode('../../'));
});
test('only the host sets the rules, and both must be ready',()=>{const r=pair();assert.deepEqual(receive(r,1,{t:'config',area:2,rules:'expert',game:'knockout'},0),{});receive(r,0,{t:'config',area:2,rules:'expert',game:'knockout'},0);receive(r,0,{t:'ready',on:true},0);assert.equal(r.phase,'lobby');receive(r,0,{t:'config',area:1,rules:'tactical',game:'knockout'},0);assert.equal(r.seats[0].ready,false);receive(r,0,{t:'ready',on:true},0);receive(r,1,{t:'ready',on:true},0);assert.equal(r.phase,'play');assert.equal(r.start.area,1);assert.deepEqual(r.start.tanks,[0,2]);});
test('moves count only from the right player, on the right turn, in the right shape',()=>{
 const r=started(),fire={k:'fire',angle:50,power:60,weapon:0},send=(s,a,turn=r.turn)=>receive(r,s,{t:'act',turn,a},0);
 for(const bad of [null,{},{k:'win'},{k:'move',d:9},{...fire,angle:NaN},{...fire,power:900},{...fire,weapon:-1},{...fire,weapon:1.5}])assert.deepEqual(send(0,bad),{});
 assert.deepEqual(send(1,fire),{});assert.deepEqual(send(0,fire,7),{});assert.equal(send(0,{...fire,extra:'<b>'}).all.a.extra,undefined);assert.equal(r.turn,2);assert.deepEqual(send(0,fire),{});assert.ok(send(1,fire).all);assert.equal(r.log.length,2);
});
test('overdue turns pass, sooner when that player has dropped out',()=>{const r=started(1000);assert.equal(overdue(r,1000+TURN_MS),null);assert.equal(overdue(r,1000+TURN_MS+GRACE_MS).a.k,'pass');assert.equal(r.active,1);const due=r.deadline;away(r,1,90000);assert.ok(r.deadline<=due);assert.ok(overdue(r,130000));assert.equal(r.active,0);});
test('rematches swap sides; leaving frees the chair',()=>{const r=started();receive(r,0,{t:'over',id:'wrong'},0);assert.equal(r.phase,'play');receive(r,1,{t:'over',id:r.start.id},0);assert.equal(r.phase,'over');const first=r.start.id;for(const i of [0,1])receive(r,i,{t:'ready',on:true},0);assert.deepEqual(r.start.order,[1,0]);assert.notEqual(r.start.id,first);assert.deepEqual(r.log,[]);receive(r,0,{t:'bye'},0);assert.equal(r.phase,'lobby');assert.equal(view(r,1).host,1);assert.equal(join(r,{v:2,token:C}).seat,0);});
test('two browsers, and one that rejoins late, reach the identical battlefield',()=>{
 const r=started(),make=()=>new Battle({area:r.start.area,rules:r.start.rules,seed:r.start.seed,terrain:new Terrain(r.start.area,r.start.layout),tanks:r.start.tanks,extras:true});
 const perform=(b,a,chunk)=>{if(a.k==='move')b.move(a.d*.3);else if(a.k==='ability')b.useAbility();else if(a.k==='pass')b.pass();else b.fire(a.angle,a.power,a.weapon)||b.pass();let n=0;while(['flight','resolve'].includes(b.phase)&&n++<4000){for(let i=0;i<chunk&&['flight','resolve'].includes(b.phase);i++)b.step(1/120);}if(b.phase==='handoff')b.ready();};
 const one=make(),two=make();let x=7;const rnd=n=>(x=(x*48271)%2147483647)%n;
 for(let t=0;t<40&&one.phase!=='won';t++){const seat=r.start.order[r.active],plan=[...Array(rnd(5)).fill({k:'move',d:rnd(2)?1:-1}),...(rnd(6)?[]:[{k:'ability'}]),{k:'fire',angle:40+rnd(3500)/100,power:35+rnd(5000)/100,weapon:rnd(29)}];for(const a of plan){const out=receive(r,seat,{t:'act',turn:r.turn,a:JSON.parse(JSON.stringify(a))},0);assert.ok(out.all);const wire=JSON.parse(JSON.stringify(out.all)).a;perform(one,wire,1);perform(two,wire,8);}}
 const late=make();for(const a of view(r,0,true).log)perform(late,a,50);
 for(const b of [two,late]){assert.deepEqual(b.players,one.players);assert.deepEqual([...b.terrain.heights],[...one.terrain.heights]);assert.deepEqual(b.crates,one.crates);assert.equal(b.phase,one.phase);assert.equal(b.turn,one.turn);}
});

test('an older copy of the game is asked to refresh, not matched',()=>{assert.equal(join(newRoom(),{token:A,create:true}).error,'version');});
test('a Classic match drafts twenty weapons first, and slow pickers get one chosen',()=>{
 const r=pair();receive(r,0,{t:'config',area:0,rules:'tactical',game:'classic'},0);for(const i of [0,1])receive(r,i,{t:'ready',on:true},0);assert.equal(r.turn,0);
 const send=(s,a)=>receive(r,s,{t:'act',turn:r.turn,a},0);assert.deepEqual(send(0,{k:'fire',angle:45,power:45,weapon:0}),{},'No shooting during the draft');assert.deepEqual(send(1,{k:'pick',w:3}),{});
 const order=[];while(r.picks){order.push(r.active);if(r.picks===7)assert.equal(overdue(r,1e9).a.w,-1);else assert.ok(send(r.start.order[r.active],{k:'pick',w:order.length}).all);}
 assert.deepEqual(order.slice(0,8),[0,1,1,0,0,1,1,0]);assert.equal(order.filter(x=>x===0).length,10);assert.equal(r.turn,1);assert.equal(r.active,0);assert.deepEqual(send(0,{k:'pick',w:1}),{});assert.ok(send(0,{k:'fire',angle:45,power:45,weapon:0}).all);
});
