import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {ease,stroll,Pulse,Track,turnTo} from '../../games/load-shedding/src/glide.js';
import {TRACKS,mix} from '../../games/load-shedding/src/music.js';
import {lurk} from '../../games/load-shedding/src/spirit.js';
import {free,sees} from '../../games/load-shedding/src/shared/house.js';
import {newNight,snapshot,person,PACE} from '../../games/load-shedding/src/shared/night.js';
const dice=(s=7)=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
test('movement feels the same at any frame rate',()=>{
 const after=(fps,t=.2)=>{let v=0;for(let i=0;i<fps*t;i++)v+=(1-v)*ease(13,1/fps);return v;};assert.ok(Math.abs(after(30)-after(120))<1e-9);assert.ok(after(60)>.9,'up to speed within a fifth of a second');
 assert.ok(PACE.walk<PACE.run&&PACE.run<PACE.haunt&&PACE.haunt<PACE.ghost,'the possessed can catch a runner');
});
test('a doorway taken off centre lets you through, and walls still stop you',()=>{
 for(const off of[-.38,-.3,0,.3,.38]){let x=11.5+off,z=7.2;for(let i=0;i<60;i++){const q=stroll(x,z,0,-PACE.walk/60);assert.ok(free(q.x,q.z),'never inside a wall');x=q.x;z=q.z;}assert.ok(z<5.4,`${off} m off centre stops at ${z.toFixed(2)}`);}
 let x=9,z=7.2;for(let i=0;i<120;i++){const q=stroll(x,z,0,-PACE.run/60);x=q.x;z=q.z;}assert.ok(z>6,'a plain wall is still a wall');
});
test('others move evenly although their updates arrive early and late',()=>{
 const rnd=dice(),pulse=new Pulse(),track=new Track(),post=[];for(let i=0;i<60;i++)post.push({at:1000+i*100+rnd()*55,x:5+i*.31});let next=0;const speeds=[];
 for(let t=1000;t<6600;t+=1000/60){while(post[next]?.at<=t)track.push(pulse.hear(post[next].at),post[next++].x,7,0);track.at(t-pulse.delay,1/60);if(t>2200)speeds.push(track.speed);}
 assert.ok(Math.min(...speeds)>2.5&&Math.max(...speeds)<3.8,`speeds ran from ${Math.min(...speeds).toFixed(2)} to ${Math.max(...speeds).toFixed(2)}`);assert.ok(pulse.delay<=330);
});
test('somebody who stops does not slide on, and a jump across the house is not drawn as a run',()=>{
 const t=new Track();for(let i=0;i<6;i++)t.push(i*100,5+i*.3,7,0);for(let i=6;i<12;i++)t.push(i*100,6.5,7,0);let far=0;for(let k=0;k<1200;k+=16){t.at(k,.016);far=Math.max(far,t.x);}assert.ok(far<6.53,`slid to ${far}`);
 t.push(1300,20,7,0);t.at(1300,.016);assert.equal(t.x,20);assert.equal(t.speed,0);assert.ok(Math.abs(turnTo(3.1,-3.1))<.1,'turns the short way round');
});
test('the music follows the danger, and never tells you more than your torch does',()=>{
 assert.deepEqual(mix(),{still:.8,dark:0,close:0});const calm=mix({night:true,lights:false,dread:0}),near=mix({night:true,lights:false,dread:9});assert.equal(calm.close,0);assert.ok(near.close>.8&&near.dark<calm.dark);assert.equal(mix({night:true,lights:true,dread:9}).close,0);
 let last=-1;for(let d=0;d<=10;d++){const v=mix({night:true,lights:false,dread:d}).close;assert.ok(v>=last&&v<=1);last=v;}
 const credits=fs.readFileSync(new URL('../../games/load-shedding/music/CREDITS.txt',import.meta.url),'utf8');for(const n in TRACKS){assert.ok(TRACKS[n].fade<TRACKS[n].every/2);assert.ok(credits.includes(n+'.mp3'));}
});
test('the woman in white stands in sight on open floor, away from everyone, and knows nothing',()=>{
 const rnd=dice(3),me={x:9,z:7},others=[{x:15,z:7}];let seen=0;for(let i=0;i<200;i++){const q=lurk(me,-Math.PI/2,others,rnd);if(!q)continue;seen++;assert.ok(free(q.x,q.z,.34)&&sees(me.x,me.z,q.x,q.z));assert.ok(Math.hypot(q.x-15,q.z-7)>=3.5);assert.ok(Math.hypot(q.x-me.x,q.z-me.z)>=5.9);}assert.ok(seen>50);
 assert.ok(!/spirit|possess|host/i.test(lurk.toString()),'where she stands must not depend on who has the spirit');
});
test('a snapshot says how old each position is',()=>{
 const n=newNight([0,1,2,3].map(seat=>({seat})),1000,dice());person(n,1).at=1040;const row=snapshot(n,0,1100).p.find(q=>q[0]===1);assert.equal(row.length,6);assert.equal(row[5],60);assert.equal(snapshot(n,0,99999).p[0][5],999,'kept small');
});
