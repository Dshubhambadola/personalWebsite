import * as THREE from './vendor/three.module.js';
import {WEAPONS} from './physics.js?v=3';
export class WeaponFX{
 constructor(scene){this.scene=scene;this.projectiles=new Map();this.items=[];this.markers=new Map();this.time=0;}
 material(color,glow=false){return new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.12,emissive:color,emissiveIntensity:glow?.55:.06});}
 mesh(g,geo,color,x=0,y=0,z=0){const m=new THREE.Mesh(geo,this.material(color));m.position.set(x,y,z);g.add(m);return m;}
 ball(g,color,r,x=0,y=0,z=0){return this.mesh(g,new THREE.SphereGeometry(r,14,10),color,x,y,z);}
 box(g,color,w,h,d,x=0,y=0,z=0){return this.mesh(g,new THREE.BoxGeometry(w,h,d),color,x,y,z);}
 ring(g,color,r,x=0,y=0,z=0){const m=this.mesh(g,new THREE.TorusGeometry(r,.045,6,32),color,x,y,z);m.rotation.x=-Math.PI/2;return m;}
 group(x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);this.scene.add(g);return g;}
 dispose(g){if(g.userData.trail){const t=g.userData.trail;this.scene.remove(t);t.geometry.dispose();t.material.dispose();}this.scene.remove(g);g.traverse(m=>{m.geometry?.dispose();if(m.material){for(const material of Array.isArray(m.material)?m.material:[m.material]){material.map?.dispose();material.dispose();}}});}
 clear(){for(const g of this.projectiles.values())this.dispose(g);this.projectiles.clear();for(const e of this.items)this.dispose(e.g);this.items=[];for(const g of this.markers.values())this.dispose(g);this.markers.clear();}
 label(text,x,y,color=0xffffff,life=1.7){const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#203a35ed';ctx.beginPath();ctx.roundRect(3,3,506,90,35);ctx.fill();ctx.fillStyle='#'+new THREE.Color(color).getHexString();ctx.font='bold 38px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,50,475);const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));sprite.scale.set(5,.94,1);const g=this.group(x,y,0);g.add(sprite);this.items.push({g,age:0,life,update:(t)=>{g.position.y=y+t*.9;sprite.material.opacity=Math.min(1,(life-t)*3);}});}
 particle(x,y,color,count=18,force=1){for(let i=0;i<count;i++){const g=this.group(x,y,(Math.random()-.5)*.4),m=this.ball(g,color,.05+Math.random()*.13);const vx=(Math.random()-.5)*8*force,vy=(2+Math.random()*7)*force,vz=(Math.random()-.5)*6*force;this.items.push({g,age:0,life:.55+Math.random()*.6,update:(t,e)=>{g.position.set(x+vx*t,y+vy*t-4*t*t,vz*t);g.scale.setScalar(Math.max(0,1-t/e.life));}});}}
 addProjectile(b){const w=WEAPONS[b.weapon],g=this.group(b.x,b.y);const c=w.color,kind=w.kind;
 if(kind==='duck'){this.ball(g,c,.36);this.ball(g,c,.23,.22,.32);this.box(g,0xef8c36,.28,.1,.17,.44,.31);this.ball(g,0x253d37,.045,.28,.39,.17);this.ball(g,0xffffff,.055,-.18,.08,.24);}
 else if(kind==='mole'){const m=this.mesh(g,new THREE.ConeGeometry(.27,.7,16),0xc4b7d8,.3,0);m.rotation.z=-Math.PI/2;this.box(g,c,.75,.34,.34,-.2);for(const z of [-.25,.25])this.box(g,c,.35,.12,.25,-.35,0,z);}
 else if(kind==='punch'){this.ball(g,c,.35,.1);this.box(g,c,.5,.45,.45,.2);this.box(g,0xfff0cc,.25,.3,.3,-.23);}
 else if(kind==='rocket'){const body=this.mesh(g,new THREE.CylinderGeometry(.16,.22,.9,12),0xffe9bf);body.rotation.z=Math.PI/2;const tip=this.mesh(g,new THREE.ConeGeometry(.23,.4,12),c,.58);tip.rotation.z=-Math.PI/2;this.box(g,c,.3,.1,.6,-.4);}
 else if(kind==='magnet'){const m=this.mesh(g,new THREE.TorusGeometry(.28,.12,8,20,Math.PI*1.5),c);m.rotation.y=Math.PI/2;this.box(g,0xe76e66,.2,.2,.2,.2,.22);this.box(g,0x88c8ff,.2,.2,.2,.2,-.22);}
 else if(kind==='plant'){this.ball(g,0xa98250,.27);const leaf=this.ball(g,c,.2,0,.3);leaf.scale.set(.5,1.5,.4);}
 else if(kind==='sticky'){const m=this.box(g,c,.53,.4,.42);m.rotation.z=.4;this.box(g,0xffdf8b,.13,.42,.44);}
 else if(kind==='quake'){this.box(g,c,.5,.44,.44);this.box(g,0x626d62,.15,.55,.5);}
 else if(kind==='cluster'){this.ball(g,c,.32);for(let i=0;i<3;i++)this.ball(g,0xfff0bc,.14,(i-1)*.2,.22,.12);}
 else if(kind==='foam'){for(let i=0;i<4;i++)this.ball(g,c,.21,(i%2)*.22-.1,Math.floor(i/2)*.18-.1,0);}
 else{this.ball(g,c,kind==='marbles'?.2:.3);this.ring(g,0xfff2c8,kind==='marbles'?.19:.29).rotation.x=0;if(kind==='paint'){this.mesh(g,new THREE.ConeGeometry(.12,.2,8),c,0,-.35);}}
 g.scale.setScalar(1.55);const trailGeo=new THREE.BufferGeometry();trailGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(32*3),3));const trail=new THREE.Line(trailGeo,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.7,depthTest:false}));this.scene.add(trail);g.userData.trail=trail;g.userData.history=[];this.projectiles.set(b.id,g);}
 pulse(x,y,color,radius,life=1,type='ring'){const g=this.group(x,y+.12);for(let i=0;i<3;i++)this.ring(g,color,.4+i*.15,0,i*.035);this.items.push({g,age:0,life,update:(t)=>{const s=1+t/life*radius*1.3;g.scale.setScalar(s);g.traverse(m=>{if(m.material){m.material.transparent=true;m.material.opacity=Math.max(0,1-t/life);}});}});}
 event(e){const c=WEAPONS[e.weapon??0]?.color??0xffffff;
 if(e.type==='projectile'){this.addProjectile(e.body);return;}
 if(e.type==='remove-projectile'){const g=this.projectiles.get(e.id);if(g)this.dispose(g);this.projectiles.delete(e.id);return;}
 if(e.type==='damage'){this.label(`−${e.damage} HEALTH`,e.x,e.y+.6,0xffe4ac);return;}
 if(e.type==='bounce'){this.pulse(e.x,e.y,c,1.2,.4);this.particle(e.x,e.y,c,7,.35);this.label(e.weapon===10?'QUACK! BIG BOUNCE':`BOUNCE ${e.count}`,e.x,e.y+1.4,c,.9);return;}
 if(e.type==='split'){this.particle(e.x,e.y,c,25,.6);this.label('5 BOMBLETS',e.x,e.y+1,c,1.1);return;}
 if(e.type==='blast'){this.pulse(e.x,e.y,c,e.radius,.65);this.particle(e.x,e.y,c,30);const g=this.group(e.x,e.y);const flash=this.ball(g,0xfff3bf,.3);this.items.push({g,age:0,life:.28,update:(t)=>{g.scale.setScalar(1+Math.sin(t/.28*Math.PI)*e.radius*2);flash.material.transparent=true;flash.material.opacity=1-t/.28;}});return;}
 if(e.type==='foam'){const g=this.group(e.x,e.y-.6);for(let i=0;i<12;i++)this.ball(g,c,.2+Math.random()*.3,(Math.random()-.5)*3,Math.random()*.5,(Math.random()-.5)*2);this.items.push({g,age:0,life:1.6,update:t=>g.scale.setScalar(Math.min(1,t*3))});this.label('FOAM COVER',e.x,e.y+2,c);return;}
 if(e.type==='dig'){if(Math.random()<.12)this.particle(e.x,e.y,0xc6a078,2,.3);return;}
 if(e.type==='burrow'){this.label('BURROWING 4m',e.x,e.y+1.5,c,1.3);return;}
 if(e.type==='punch'){const g=this.group(e.x,e.y+.7);const glove=this.ball(g,c,.7,.9);this.box(g,c,1,.65,.7,1);const coil=this.mesh(g,new THREE.TorusGeometry(.23,.06,6,12),0xffe6b6);coil.rotation.y=Math.PI/2;for(let i=0;i<7;i++){const r=this.ring(g,0xffe6b6,.22,-i*.22,0);r.rotation.y=Math.PI/2;}g.rotation.y=e.direction===1?0:Math.PI;this.items.push({g,age:0,life:.7,update:t=>g.scale.x=1+Math.sin(t/.7*Math.PI)*2});this.label('SPRING PUNCH',e.x,e.y+2.5,c);return;}
 if(e.type==='marble-scatter'){this.particle(e.x,e.y,c,12,.4);this.label('ROLLING MARBLES',e.x,e.y+1.5,c);return;}
 if(e.type==='paint'){this.particle(e.x,e.y,c,35,.6);this.label('SLIPPERY PAINT',e.x,e.y+2,c);return;}
 if(e.type==='plant'){this.particle(e.x,e.y,c,15,.6);this.label('PLANT COVER',e.x,e.y+4,c);return;}
 if(e.type==='plant-break'){this.particle(e.x,e.y+1.5,0x81b95e,22,.7);return;}
 if(e.type==='magnet'){this.pulse(e.x,e.y,c,5,1.5);const g=this.group(e.x,e.y+1);const magnet=this.mesh(g,new THREE.TorusGeometry(.5,.17,8,24,Math.PI*1.5),c);this.items.push({g,age:0,life:1.5,update:t=>{g.rotation.y=t*5;g.scale.setScalar(1+Math.sin(t*8)*.1);}});this.label('MAGNETIC PULL',e.x,e.y+2.3,c);return;}
 if(e.type==='quake'){for(let i=0;i<11;i++){const x=e.x+(i-5);const g=this.group(x,e.y);this.box(g,c,.45,.7,.6);this.items.push({g,age:0,life:1.2,update:t=>g.position.y=e.y+Math.max(0,Math.sin(t*8-Math.abs(i-5)*.5))*.9});}this.pulse(e.x,e.y,c,6,1.2);this.label('SCRAPQUAKE',e.x,e.y+2.5,c);return;}
 if(e.type==='sticky'){this.label('TOFFEE ARMED',e.x,e.y+2,c);return;}
 if(e.type==='sticky-detonate'){this.label('TOFFEE DETONATES!',e.x,e.y+2,0xffcd75);return;}
 }
 update(dt,battle){this.time+=dt;for(const b of battle?.bodies??[]){const g=this.projectiles.get(b.id);if(!g)continue;g.position.set(b.x,b.y,0);const history=g.userData.history;history.push([b.x,b.y,0]);if(history.length>32)history.shift();const points=g.userData.trail.geometry.attributes.position;history.forEach((p,i)=>points.setXYZ(i,...p));points.needsUpdate=true;g.userData.trail.geometry.setDrawRange(0,history.length);g.userData.trail.geometry.computeBoundingSphere();g.rotation.z=WEAPONS[b.weapon].kind==='duck'?Math.sin(this.time*12)*.2:Math.atan2(b.vy,b.vx);if(Math.random()<dt*26)this.particle(b.x,b.y,WEAPONS[b.weapon].color,1,.035);}
 for(let i=this.items.length-1;i>=0;i--){const e=this.items[i];e.age+=dt;e.update?.(e.age,e);if(e.age>=e.life){this.dispose(e.g);this.items.splice(i,1);}}
 const alive=new Set();for(const h of battle?.hazards??[]){if(!['sticky','plant','paint'].includes(h.kind)||h.hp<=0)continue;alive.add(h.id);let g=this.markers.get(h.id);if(!g){g=this.group(h.x,battle.terrain.height(h.x));if(h.kind==='sticky'){this.ball(g,0xc58a49,.35,0,.28);this.ring(g,0xffc568,1.2);this.box(g,0xffd36d,.15,.55,.15,0,.7);}if(h.kind==='paint'){for(let i=0;i<7;i++){const splat=this.ball(g,0xe877c6,.6,(i-3)*.65,.04,Math.sin(i*2)*.7);splat.scale.set(1.2,.08,1);}this.ring(g,0xf29ada,3.3,0,.06);}if(h.kind==='plant'){this.mesh(g,new THREE.CylinderGeometry(.12,.2,3,10),0x6f9148,0,1.5);for(let i=0;i<5;i++){const leaf=this.ball(g,0x8abf5f,.55,(i%2?1:-1)*.45,.7+i*.44);leaf.scale.set(1.1,.5,.65);}this.ball(g,0xd5d873,.38,0,3.1);}g.userData.born=this.time;this.markers.set(h.id,g);}g.position.y=battle.terrain.height(h.x);if(h.kind==='plant')g.scale.y=Math.min(1,(this.time-g.userData.born)*2.5);if(h.kind==='sticky')g.scale.setScalar(1+Math.sin(this.time*9)*.08);}
 for(const [id,g]of this.markers)if(!alive.has(id)){this.dispose(g);this.markers.delete(id);}}
}
