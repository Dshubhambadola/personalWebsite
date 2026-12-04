import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {createAtmosphere} from '../dist/atmosphere.js';
const scene=new THREE.Scene(),boat=new THREE.Group();
const islands=[{x:0,z:-4,rx:21,rz:16},{x:25,z:-1,rx:9,rz:8},{x:-28,z:-15,rx:8,rz:7},{x:-36,z:21,rx:12,rz:9}];
const atmosphere=createAtmosphere({THREE,scene,islands,boat});
const batches=atmosphere.root.children.filter(o=>o.isInstancedMesh);
assert.equal(batches.length,4);
for(const night of [0,.5,1])for(let frame=0;frame<180;frame++){
 boat.position.set(frame*.04,0,30);
 atmosphere.update(frame/60,1/60,night,true);
 for(const batch of batches)assert.ok([...batch.instanceMatrix.array].every(Number.isFinite),'Non-finite instance transform');
}
const reflections=batches[1],trails=batches[2],butterflies=batches[3];
assert.ok(reflections.visible);assert.equal(butterflies.visible,false);
for(let i=0;i<300;i++)atmosphere.update(3+i/60,1/60,1,false);
const matrix=new THREE.Matrix4(),scale=new THREE.Vector3();
for(let i=0;i<trails.count;i++){trails.getMatrixAt(i,matrix);scale.setFromMatrixScale(matrix);assert.equal(scale.x,0,'Trail must disappear after movement stops');}
atmosphere.update(20,1/60,0,false);
assert.equal(reflections.visible,false);assert.equal(butterflies.visible,true);
assert.equal(atmosphere.root.children.filter(o=>o.isLight).length,0);
console.log('Atmosphere passed: finite day/night transforms, four shared batches, trail expiry, no extra lights.');
