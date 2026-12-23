// The battlefield you can see: light, sand, sky, scenery and the small lives around it.
import * as THREE from './vendor/three.module.js';
import {Terrain,WORLD,AREAS,baseHeight} from './physics.js';
import {createAreas} from './areas.js';
const mats={};function mat(color,roughness=.75,metalness=0){const key=`${color}-${roughness}-${metalness}`;return mats[key]??=(new THREE.MeshStandardMaterial({color,roughness,metalness}));}
function mesh(geo,material,parent=scene,x=0,y=0,z=0){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function box(p,x,y,z,w,h,d,c){return mesh(new THREE.BoxGeometry(w,h,d),typeof c==='number'?mat(c):c,p,x,y,z);}
function cyl(p,x,y,z,rt,rb,h,c,n=20){return mesh(new THREE.CylinderGeometry(rt,rb,h,n),typeof c==='number'?mat(c):c,p,x,y,z);}
function sphere(p,x,y,z,r,c,n=12){return mesh(new THREE.SphereGeometry(r,n,8),typeof c==='number'?mat(c):c,p,x,y,z);}
function labelTexture(text,bg,fg){const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,128,128);ctx.fillStyle=fg;ctx.font='bold 78px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,64,70);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:t,roughness:.8});}

const SKY=[['#7fb6c4','#cfe3d2'],['#d99a72','#f3dcb8'],['#131f38','#41587a'],['#8fc9d6','#e3f3ee']];
export function createStage(canvas){
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(41,1,.1,220);scene.fog=new THREE.Fog(0xbdd4c4,60,150);
const skies=SKY.map(([top,low])=>{const c=document.createElement('canvas');c.width=4;c.height=256;const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,256);g.addColorStop(0,top);g.addColorStop(.62,low);g.addColorStop(1,low);ctx.fillStyle=g;ctx.fillRect(0,0,4,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;});
const hemi=new THREE.HemisphereLight(0xe5f5ee,0x8b754c,2);const sun=new THREE.DirectionalLight(0xffe7bb,3.4);sun.position.set(-16,24,17);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-32,right:32,top:20,bottom:-18,near:.5,far:80});sun.shadow.bias=-.0003;sun.shadow.normalBias=.04;sun.shadow.radius=3;scene.add(hemi,sun,sun.target);
let seed=7823;function rng(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
let currentArea=0;const terrain=new Terrain();const arena=new THREE.Group();scene.add(arena);const environment=new THREE.Group();scene.add(environment);
box(environment,0,-.36,0,170,.6,170,0x83a56d);
// A timber-edged sandpit, with a world built at toy scale.
for(const z of [-7.8,7.8]){box(environment,0,.1,z,40,1.4,.45,0x9b7046);box(environment,0,.82,z,40,.12,.54,0xba925d);for(let x=-18;x<20;x+=5){let b=cyl(environment,x,.3,z+.24,.055,.055,.035,0x5c5241,8);b.rotation.x=Math.PI/2;}}
for(const x of [-20,20]){box(environment,x,.1,0,.45,1.4,16,0xa47a4d);box(environment,x,.82,0,.55,.12,16,0xc29a67);}
for(let i=-8;i<=8;i++){const x=i*3.5;const h=6.5+rng()*.35;box(environment,x,h/2-1,-15,3.3,h,.3,i%2?0x82977a:0x8b9e7d);const cap=mesh(new THREE.ConeGeometry(2.32,.6,4),mat(0x879b7b),environment,x,h-.7,-15);cap.rotation.y=Math.PI/4;}
box(environment,0,1.3,-14.7,60,.3,.25,0x71896c);box(environment,0,4,-14.7,60,.3,.25,0x71896c);

// Grass: one mesh, two thousand blades, and a breeze.
const windTime={value:0},bladeGeo=new THREE.ConeGeometry(.11,1,3);bladeGeo.translate(0,.5,0);
const grassMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});grassMat.onBeforeCompile=s=>{s.uniforms.uTime=windTime;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(uTime*1.6+instanceMatrix[3].x*.6+instanceMatrix[3].z)*.16*position.y;');};
const grass=new THREE.InstancedMesh(bladeGeo,grassMat,2400),dummy=new THREE.Object3D(),tint=new THREE.Color();for(let i=0;i<2400;i++){const front=i%3===0,x=(rng()-.5)*76,z=front?9+rng()*13:-8.6-rng()*5.6,tall=front?.35+rng()*.75:.6+rng()*1.7;dummy.position.set(x,-.08,z);dummy.rotation.set((rng()-.5)*.35,rng()*3,(rng()-.5)*.4);dummy.scale.set(.8+rng()*.9,tall,.8+rng()*.9);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);grass.setColorAt(i,tint.setHex([0x7fa352,0x6b9147,0x93b45e,0x5d8343][i%4]));}grass.receiveShadow=true;grass.frustumCulled=false;environment.add(grass);
for(let i=0;i<34;i++){const x=(rng()-.5)*60,z=i%2?10+rng()*8:-9-rng()*4,h=.7+rng()*.7;const stem=cyl(environment,x,h/2,z,.025,.03,h,0x5d8343,5);stem.castShadow=false;const petal=sphere(environment,x,h,z,.17,[0xf6e7b8,0xe9836b,0xf3c14e,0xd8a5c9][i%4],7);petal.scale.y=.55;}
function flowerpot(x,z,scale=1){const g=new THREE.Group();environment.add(g);g.position.set(x,.5,z);g.scale.setScalar(scale);cyl(g,0,1,0,.95,.65,2,0xb86d46,24);cyl(g,0,2,0,1.04,1.04,.22,0xcd8052,24);cyl(g,0,2.13,0,.86,.86,.03,0x655040,24);const stem=cyl(g,0,3,0,.05,.06,1.8,0x4d7f43,8);for(let k=0;k<4;k++){const leaf=sphere(g,Math.sin(k*2)*.36,2.5+k*.22,Math.cos(k*2)*.3,.3,0x6b984b);leaf.scale.set(1.8,.4,.8);}sphere(g,0,3.85,0,.22,0xf5be45);for(let i=0;i<6;i++)sphere(g,Math.sin(i/6*Math.PI*2)*.29,3.85,Math.cos(i/6*Math.PI*2)*.29,.23,0xffebbc);}
flowerpot(-19,-10,1.5);flowerpot(19,-10,2);flowerpot(25,-3,1.2);

// Height-field terrain. Its mesh and projectile collisions share the same data.
const terrainGeo=new THREE.PlaneGeometry(54,14,WORLD.nx,WORLD.nz);terrainGeo.rotateX(-Math.PI/2);
// Grain, wind ripples and buried layers are drawn per pixel, so craters cut through them.
function sandy(material,side){material.onBeforeCompile=s=>{s.uniforms.uGrain=grain;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSand;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSand=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vSand;uniform float uGrain;
float sandHash(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}
float sandNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sandHash(i),sandHash(i+vec2(1,0)),f.x),mix(sandHash(i+vec2(0,1)),sandHash(i+1.),f.x),f.y);}`).replace('#include <color_fragment>',`#include <color_fragment>
${side?`float band=vSand.y*2.1+sandNoise(vSand.xz*.35)*1.3;diffuseColor.rgb*=mix(.74,1.04,smoothstep(.35,.65,fract(band)))*(.94+.12*sandNoise(vec2(vSand.x*4.,vSand.y*9.)));`
 :`float ripple=sin(vSand.x*7.+sandNoise(vSand.xz*.8)*5.+vSand.z*1.5);diffuseColor.rgb*=1.+uGrain*(ripple*.035+(sandNoise(vSand.xz*26.)-.5)*.13+(sandNoise(vSand.xz*.7)-.5)*.14);`}`);};}
const grain={value:1},sandMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});sandy(sandMat,false);const groundMesh=mesh(terrainGeo,sandMat,arena);groundMesh.receiveShadow=true;
const edgePoints=[];for(let x=0;x<=WORLD.nx;x++)edgePoints.push([-27+x/4,-7]);for(let z=1;z<=WORLD.nz;z++)edgePoints.push([27,-7+z*14/WORLD.nz]);for(let x=WORLD.nx-1;x>=0;x--)edgePoints.push([-27+x/4,7]);for(let z=WORLD.nz-1;z>0;z--)edgePoints.push([-27,-7+z*14/WORLD.nz]);
const sideGeo=new THREE.BufferGeometry(),sidePositions=new Float32Array((edgePoints.length+1)*6),sideIndices=[];for(let i=0;i<edgePoints.length;i++){const j=i*2;sideIndices.push(j,j+1,j+2,j+1,j+3,j+2);}sideGeo.setAttribute('position',new THREE.BufferAttribute(sidePositions,3));sideGeo.setIndex(sideIndices);const sideMat=new THREE.MeshStandardMaterial({color:0xb68b5b,roughness:1,side:THREE.DoubleSide});sandy(sideMat,true);const terrainSides=mesh(sideGeo,sideMat,arena);terrainSides.castShadow=false;

const colors=new Float32Array(terrainGeo.attributes.position.count*3),scorch=new Float32Array(terrainGeo.attributes.position.count);terrainGeo.setAttribute('color',new THREE.BufferAttribute(colors,3));
const environments=[environment,...createAreas({box,cyl,sphere,mesh,mat})];environments.forEach((g,i)=>{g.visible=!i;if(i)scene.add(g);if(i<3)g.scale.x=54/38;});
const base=new THREE.Color(),pale=new THREE.Color(),foamC=new THREE.Color(0x9ed8b7),soot=new THREE.Color(0x4a4038),c=new THREE.Color();
function updateGround(){const pos=terrainGeo.attributes.position,area=AREAS[currentArea];base.setHex(area.color);pale.copy(base).lerp(new THREE.Color(0xfff4dc),.35);
 for(let i=0;i<pos.count;i++){const h=terrain.heights[i],x=pos.getX(i),z=pos.getZ(i);pos.setY(i,h);c.copy(base).lerp(pale,Math.min(1,h/7));if(h>baseHeight(x,z,currentArea,terrain.layout)+.12)c.lerp(foamC,.85);if(scorch[i]>0)c.lerp(soot,scorch[i]);colors[i*3]=c.r;colors[i*3+1]=c.g;colors[i*3+2]=c.b;}
 pos.needsUpdate=true;terrainGeo.attributes.color.needsUpdate=true;terrainGeo.computeVertexNormals();terrainGeo.computeBoundingSphere();for(let i=0;i<=edgePoints.length;i++){const [x,z]=edgePoints[i%edgePoints.length];sidePositions.set([x,terrain.height(x,z),z,x,-.1,z],i*6);}sideGeo.attributes.position.needsUpdate=true;sideGeo.computeVertexNormals();sideGeo.computeBoundingSphere();sideMat.color.setHex(area.color).multiplyScalar(.9);}
function burn(x,radius,amount=.62){const pos=terrainGeo.attributes.position;for(let i=0;i<pos.count;i++){const d=Math.hypot(pos.getX(i)-x,pos.getZ(i))/radius;if(d<1.15)scorch[i]=Math.min(.72,scorch[i]+amount*(1-d/1.15)*(.7+.3*Math.sin(i*7.3)));}}
const props=[];
function makeProps(){for(const p of props){arena.remove(p.g);p.g.traverse(o=>o.geometry?.dispose());}props.length=0;seed=772+currentArea*312;for(let i=0;i<35;i++){const x=(rng()-.5)*50,z=(rng()-.5)*12;if(Math.abs(z)<1.5)continue;const g=new THREE.Group();arena.add(g);const rock=mesh(new THREE.DodecahedronGeometry(.13+rng()*.3),mat(currentArea===2?0x69788f:i%3===0?0x90958a:0xb6a087),g);rock.scale.y=.65;g.position.set(x,terrain.height(x,z)+.12,z);props.push({g,x,z,fall:0});}
 // A tower of colourful wooden blocks; blasts can knock it down.
 for(let i=0;i<5;i++){const x=4+(i%2)*.55,z=-2.7;const g=new THREE.Group();arena.add(g);box(g,0,0,0,1.2,.65,1,[0xddaa5b,0x5c9294,0xc97862,0x7fa279,0xe3c27d][i]);g.position.set(x,terrain.height(x,z)+.38+i*.65,z);props.push({g,x,z,fall:0,tower:true,base:i*.65});}
 for(const [x,z] of [[-5,-3],[8,3]]){const g=new THREE.Group();arena.add(g);cyl(g,0,.65,0,.5,.5,1.3,0xd76e47,16);for(const y of [.15,1.1])cyl(g,0,y,0,.52,.52,.09,0x675d4b,16);box(g,0,.65,.51,.44,.45,.03,labelTexture('✦','#eecf86','#604732'));g.position.set(x,terrain.height(x,z),z);props.push({g,x,z,barrel:true,fall:0,dead:false});}
}

// ---- Small moving things, one set per arena ----
const ambient=environments.map(()=>[]);const add=(i,o)=>{environments[i].add(o);ambient[i].push(o);return o;};
for(let i=0;i<5;i++){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:[0xf3c14e,0xf6efe0,0xe9836b,0x8fb7d9,0xf3c14e][i],side:THREE.DoubleSide,roughness:1});g.userData.wings=[-1,1].map(s=>{const p=new THREE.Group();g.add(p);const w=mesh(new THREE.CircleGeometry(.26,8),m,p,0,0,s*.24);w.rotation.x=-Math.PI/2;w.castShadow=false;p.userData.s=s;return p;});g.scale.x=38/54;add(0,g);}
for(let i=0;i<4;i++){const g=new THREE.Group();for(let k=0;k<4;k++){const s=sphere(g,(k-1.5)*1.7,Math.sin(k*2+i)*.35,0,1.5-Math.abs(k-1.5)*.4,new THREE.MeshBasicMaterial({color:0xf4f3e4,fog:false}),14);s.castShadow=s.receiveShadow=false;s.scale.set(1.15,.6,.6);}g.position.set(-34+i*21,15.5+i%2*3,-34);add(0,g).userData.cloud=true;}
function motes(area,count,color,size,opacity){const p=new Float32Array(count*3);for(let i=0;i<count;i++)p.set([(rng()-.5)*54,rng()*13,(rng()-.5)*18],i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const o=new THREE.Points(g,new THREE.PointsMaterial({color,size,transparent:true,opacity,depthWrite:false}));o.userData.motes=true;return add(area,o);}
motes(2,120,0xcfe0ff,.12,.7);motes(1,60,0xfff0cf,.08,.6);
const bubbleMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.05,metalness:.1,transparent:true,opacity:.34});for(let i=0;i<26;i++){const b=sphere(environments[3],0,0,0,.14+rng()*.4,bubbleMat,14);b.castShadow=b.receiveShadow=false;Object.assign(b.userData,{bubble:true,x:(rng()-.5)*58,z:-9+rng()*17,speed:.4+rng()*.8,phase:rng()*20});ambient[3].push(b);}
// Rain for the sprinkler finale.
const rainGeo=new THREE.BufferGeometry(),rainP=new Float32Array(420*6),drops=[...Array(420)].map(()=>[(rng()-.5)*56,rng()*20,(rng()-.5)*14]);rainGeo.setAttribute('position',new THREE.BufferAttribute(rainP,3));const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xe5f6ff,transparent:true,opacity:.5}));rain.visible=false;rain.frustumCulled=false;scene.add(rain);
function update(t,dt){windTime.value=t;
 for(const [i,o] of ambient[currentArea].entries()){const u=o.userData;
  if(u.wings){const a=t*.32+i*1.7;o.position.set(Math.sin(a)*13+Math.sin(a*2.7)*3,3.2+Math.sin(t*1.3+i*2)*1.1,-7.6+Math.cos(a*1.3)*1.6);o.rotation.y=Math.atan2(-Math.sin(a*1.3),Math.cos(a));u.wings.forEach(w=>w.rotation.x=w.userData.s*Math.sin(t*15+i)*.95);}
  else if(u.cloud){o.position.x+=dt*.35;if(o.position.x>46)o.position.x=-46;}
  else if(u.motes){o.position.y=Math.sin(t*.25)*.7;o.position.x=Math.sin(t*.11)*1.6;}
  else if(u.bubble){const k=(t*u.speed+u.phase)%16;o.position.set(u.x+Math.sin(t+u.phase)*.6,.4+k,u.z);o.scale.setScalar(k>15.6?.01:Math.min(1,k));}}
 if(currentArea===1){const train=environments[1].userData.train;train.position.x=(t*3.2)%92-42;}
 if(currentArea===3){const {duck,boat}=environments[3].userData;duck.position.y=.65+Math.sin(t*1.2)*.14;duck.rotation.z=Math.sin(t*.9)*.05;boat.position.y=.55+Math.sin(t*1.1+2)*.12;boat.rotation.z=Math.sin(t*.8)*.06;}
 if(rain.visible){drops.forEach((d,i)=>{d[1]-=dt*22;if(d[1]<0)d[1]+=20;rainP.set([d[0],d[1],d[2],d[0]+.06,d[1]+.7,d[2]],i*6);});rainGeo.attributes.position.needsUpdate=true;}
 for(const p of props)if(p.fall){p.vy-=10.5*dt;p.g.position.x+=p.vx*dt;p.g.position.z+=p.vz*dt;p.g.position.y+=p.vy*dt;p.g.rotation.x+=dt*1.2;p.g.rotation.z+=dt*1.8;const floor=terrain.height(p.g.position.x,p.g.position.z)+.2;if(p.g.position.y<floor){p.g.position.y=floor;p.fall=0;}}
}
// Things left standing over a new crater drop into it.
function settleProps(){for(const p of props)if(!p.fall&&p.g.visible){const floor=terrain.height(p.g.position.x,p.g.position.z);if(p.g.position.y>floor+(p.base??0)+1){p.fall=1;p.vx=0;p.vz=0;p.vy=0;}}}
function toss(x,radius){for(const p of props)if(Math.hypot(p.g.position.x-x,p.g.position.z)<radius+1){p.fall=1;p.vx=(p.g.position.x-x)*1.2;p.vz=p.g.position.z*1.2;p.vy=3+Math.random()*3;}}
function applyArea(index,layout=0,display=false){currentArea=index;environments.forEach((g,i)=>g.visible=i===index);terrain.reset(index,layout);if(display)terrain.heights.fill(.65);scorch.fill(0);rain.visible=false;const a=AREAS[index],moon=index===2;scene.background=skies[index];scene.fog.color.set(SKY[index][1]);sun.color.setHex(a.light);sun.intensity=moon?2.3:3.4;hemi.color.setHex(moon?0xadc5e5:0xe5f5ee);hemi.groundColor.setHex(moon?0x5f6778:index===3?0xb99aa6:0x8b754c);hemi.intensity=moon?1.7:2;grain.value=index===3?.35:1;updateGround();makeProps();for(const p of props)p.g.visible=!display;}
return{THREE,renderer,scene,camera,arena,terrain,props,rain,update,updateGround,burn,toss,settleProps,applyArea,kit:{THREE,mat,mesh,box,cyl,sphere,labelTexture},get area(){return currentArea}};
}
