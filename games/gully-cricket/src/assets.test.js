// Checks on the exported models: sizes, clips, and that the bat really meets the ball.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';
import {AnimationMixer,Box3,GLTFLoader,Quaternion,Vector3} from '../vendor/three.js';
import {CLIP_CONTACT,SHOTS as RULES} from './batting.js';import {readLane} from './assets.js';
const raw=name=>{const b=zlib.inflateSync(fs.readFileSync(new URL('../public/assets/'+name,import.meta.url)));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const players=raw('players.bin'),load=()=>new GLTFLoader().parseAsync(players.slice(0),'');
async function pose(name,time){const g=await load(),clip=g.animations.find(c=>c.name===name);assert.ok(clip,name);g.scene.position.set(-.34,0,0);const mixer=new AnimationMixer(g.scene);mixer.clipAction(clip).play();mixer.setTime(time);g.scene.updateMatrixWorld(true);return{g,mixer,clip,part:n=>g.scene.getObjectByName(n),at:n=>g.scene.getObjectByName(n).getWorldPosition(new Vector3())};}
const blade=p=>{const b=p.part('BatBlade');b.geometry?.computeBoundingBox();b.computeBoundingBox?.();return(b.boundingBox||b.geometry.boundingBox).clone().applyMatrix4(b.matrixWorld).getCenter(new Vector3());};
const CLIPS=[...new Set(Object.values(RULES).map(s=>s.clip))],SHOTS=['Drive','CoverDrive','LegGlance','Pull','Loft'];
test('the lane unpacks at metre scale with finite geometry and its colours',()=>{
 const {groups,materials}=readLane(raw('lane.bin')),box=new Box3();assert.ok(groups.length>30);
 for(const g of groups){const p=g.geometry.attributes.position;assert.ok(p.count>0);assert.ok(p.array.every(Number.isFinite),g.name);const n=p.count;for(const i of g.geometry.index.array)if(i>=n)assert.fail(g.name+' index');if(!g.pivot){g.geometry.computeBoundingBox();box.union(g.geometry.boundingBox);}}
 assert.ok(box.max.x-box.min.x>8&&box.max.z-box.min.z>30);const road=[...materials].find(([n])=>/asphalt/i.test(n));assert.ok(road&&road[1].color.r<.35);
});
test('the player rig is person sized and every clip plays without breaking',async()=>{
 const g=await load(),names=g.animations.map(c=>c.name);for(const n of [...SHOTS,'Ready','Bowl','Field','Run','Walk','Catch','Cheer','Upset','Throw'])assert.ok(names.includes(n),n);assert.equal(new Set(names).size,names.length);
 const mixer=new AnimationMixer(g.scene);for(const clip of g.animations){assert.ok(clip.duration>.3,clip.name);mixer.stopAllAction();mixer.clipAction(clip).play();mixer.setTime(clip.duration*.5);g.scene.updateMatrixWorld(true);g.scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),clip.name));}
});
test('every shot meets the ball with both hands on the grip',async()=>{
 // The cut and the block are played a little later, under the eyes.
 assert.ok(CLIPS.length>=6);for(const name of CLIPS){const p=await pose(name,CLIP_CONTACT),c=blade(p);assert.ok(c.distanceTo(new Vector3(0,.67,-.15))<(SHOTS.includes(name)?.12:.2),`${name} bat at ${c.toArray().map(v=>v.toFixed(2))}`);
  const grip=p.at('Bat'),dir=new Vector3(0,1,0).transformDirection(p.part('Bat').matrixWorld);for(const side of['L','R']){const near=Math.min(...[.055,.15].map(k=>p.at('Hand'+side).distanceTo(grip.clone().addScaledVector(dir,k))));assert.ok(near<.03,`${name} ${side} hand is ${near.toFixed(3)} m off the grip`);}}
});
test('feet stay planted while waiting, and the head faces the bowler',async()=>{
 const p=await pose('Ready',.1),first=['FootL','FootR'].map(p.at);for(const t of[.5,1.1,1.9]){p.mixer.setTime(t);p.g.scene.updateMatrixWorld(true);['FootL','FootR'].forEach((n,i)=>assert.ok(p.at(n).distanceTo(first[i])<.012,n));}
 assert.ok(new Vector3(0,0,-1).applyQuaternion(p.part('Head').getWorldQuaternion(new Quaternion())).z<-.7);
});
test('each shot finishes somewhere different',async()=>{const ends=[];for(const n of SHOTS)ends.push(blade(await pose(n,.65)));for(let i=0;i<ends.length;i++)for(let j=i+1;j<ends.length;j++)assert.ok(ends[i].distanceTo(ends[j])>.12,SHOTS[i]+' / '+SHOTS[j]);});
