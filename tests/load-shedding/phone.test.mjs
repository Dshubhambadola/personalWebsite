// The parts of a phone's life that can be checked without a phone: relays, broken calls, and controls that hold.
import {test,mock} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Voice,usable,patience,SLOW} from '../../games/load-shedding/src/voice.js';
const read=f=>fs.readFileSync(new URL('../../games/load-shedding/'+f,import.meta.url),'utf8');
class Call{constructor(c){this.config=c;this.connectionState='new';this.offers=[];Call.all.push(this);}addTransceiver(){return{sender:{replaceTrack:async()=>{}}};}async createOffer(o){this.offers.push(!!o.iceRestart);return{type:'offer',sdp:'x'};}async setLocalDescription(d){this.localDescription=d;}close(){this.connectionState='closed';}go(s){this.connectionState=s;this.onconnectionstatechange?.();}}
Call.all=[];
function table(you){
 Call.all=[];globalThis.RTCPeerConnection=Call;globalThis.window=globalThis;Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia(){}}}});
 const sent=[],v=new Voice({ctx:null,pan:'equalpower'},m=>sent.push(m),()=>{}),seat=(vid,bot=false)=>({name:vid,vid,on:true,bot});v.room({you,seats:[seat('aaa'),seat('bbb'),seat('pc',true)]});return{v,sent,call:Call.all[0]};
}
const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
test('relay addresses that browsers refuse are left out, and an empty list changes nothing',()=>{
 const cloudflare=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.cloudflare.com:53']},{urls:['turn:turn.cloudflare.com:3478?transport=udp','turn:turn.cloudflare.com:53?transport=udp','turns:turn.cloudflare.com:5349?transport=tcp','turns:turn.cloudflare.com:443?transport=tcp'],username:'u',credential:'c'}],list=usable(cloudflare);
 assert.deepEqual(list[0].urls,['stun:stun.cloudflare.com:3478']);assert.equal(list[1].urls.length,3);assert.ok(list[1].urls.some(u=>u.includes(':5349')));assert.equal(list[1].credential,'c');
 assert.deepEqual(usable({urls:'turn:x:3478'}),[{urls:['turn:x:3478']}]);for(const none of[null,undefined,[],[{}]])assert.deepEqual(usable(none),[]);
 const {v}=table(0),before=v.ice;v.relays(null);assert.equal(v.ice,before);v.relays(cloudflare);assert.equal(v.ice.length,2);
});
test('a broken call is tried again and again, more and more slowly, until it connects',async()=>{
 mock.timers.enable({apis:['setTimeout']});try{const {v,call}=table(0);await settle();assert.deepEqual(call.offers,[false]);
  for(let i=0;i<12;i++){call.go('failed');mock.timers.tick(patience(i));await settle();}assert.equal(call.offers.length,13,'still trying after a dozen failures');assert.ok(call.offers.slice(1).every(Boolean));assert.ok(patience(40)<=8000);
  call.go('connected');call.go('failed');mock.timers.tick(patience(0));await settle();assert.equal(call.offers.length,14,'a fresh break is mended quickly');
  call.go('failed');call.go('connected');mock.timers.tick(9000);await settle();assert.equal(call.offers.length,14,'a call that mends itself is left alone');v.drop(1);call.go('failed');mock.timers.tick(9000);assert.equal(call.offers.length,14);
 }finally{mock.timers.reset();}
});
test('whoever answers the call asks the caller to try again, once at a time',async()=>{
 mock.timers.enable({apis:['setTimeout']});try{const {call,sent}=table(1);await settle();assert.equal(call.offers.length,0);call.go('failed');call.go('failed');mock.timers.tick(400);assert.equal(sent.filter(m=>m.d?.again).length,1);}finally{mock.timers.reset();}
});
test('a call is only reported as blocked after it has had a fair chance',()=>{
 const {v,call}=table(0),real=performance.now;let t=real.call(performance);performance.now=()=>t;try{const p=v.peers.get(1);p.since=t;assert.equal(v.trouble(1),false);t+=SLOW+1;assert.equal(v.trouble(1),true);call.go('connected');assert.equal(v.trouble(1),false);call.go('disconnected');assert.equal(v.trouble(1),false,'a short gap is not a blocked network');t+=SLOW+1;assert.equal(v.trouble(1),true);assert.equal(v.trouble(2),false,'computer neighbours have no call');v.drop(1);}finally{performance.now=real;}
});
test('no touch control can be mistaken for a scroll, and none opens a screen under a finger that is still down',()=>{
 const css=read('src/style.css'),controls=read('src/controls.js');assert.match(css,/#touch,#touch \*,#map\{touch-action:none\}/);
 for(const id of['tMenu','tMap']){assert.ok(!controls.includes(`press('${id}'`),id);assert.ok(controls.includes(`getElementById('${id}').addEventListener('click'`),id);}
});
