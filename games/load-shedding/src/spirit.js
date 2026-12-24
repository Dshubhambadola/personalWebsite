// The woman. The neighbours glimpse her in the dark, where she is only the house playing with them; the dead see her
// hanging on whoever she is in; and she is the last thing you see when it takes you.
import {Group,MeshStandardMaterial,Vector3} from '../vendor/three.js?v=7f2a83a0';
import {dress} from './body.js?v=7f2a83a0';
import {faceMap} from './faces.js?v=7f2a83a0';
import {lit} from './light.js?v=7f2a83a0';
import {ease,turnTo} from './glide.js?v=7f2a83a0';
import {here} from './here.js?v=7f2a83a0';
export const HER={skin:'#8d9992',hair:'#07070a',skirt:'#a9aba3',drape:'#b3b4ab',trim:'#4d1216',top:'#7d2229',lady:true,dead:true,old:.5,wide:.93,girth:.84};
// Somewhere she could stand: in sight, near the edge of your view, on open floor, and not beside a friend.
export function lurk(me,yaw,others,rnd=Math.random){
 const {cell,free,sees}=here;for(let i=0;i<60;i++){const a=yaw+(rnd()<.5?-1:1)*(.12+rnd()*.72),d=6+rnd()*7,x=me.x-Math.sin(a)*d,z=me.z-Math.cos(a)*d;if(!free(x,z,.34)||!sees(me.x,me.z,x,z)||others.some(o=>Math.hypot(o.x-x,o.z-z)<3.5))continue;return{x,z};}return null;
}
export class Woman{
 constructor(materials,detail=1,{shadow=false}={}){
  const own=(o,grime)=>lit(new MeshStandardMaterial({vertexColors:true,transparent:true,emissive:'#05080a',...o}),{grime});this.root=new Group();this.root.visible=false;this.map=shadow?null:faceMap(HER,detail<.8?384:512,91);
  const black=()=>new MeshStandardMaterial({color:'#050506',roughness:1});this.mats=shadow?Object.fromEntries(['face','cloth','hair','plain','eye','metal'].map(k=>[k,black()])):{face:own({map:this.map,roughness:.42}),cloth:own({map:materials.cloth.map,roughness:.9}),hair:own({map:materials.hair.map,roughness:.36}),plain:own({roughness:.6}),eye:own({roughness:.05,emissive:'#0b0c0a'}),metal:own({roughness:.4})};
  const made=dress(HER,this.mats,detail);this.b=made.bones;this.root.add(made.group);this.meshes=made.group.children.filter(o=>o.isSkinnedMesh);for(const o of this.meshes)o.frustumCulled=false;this.jawAt=this.b.jaw.position.y;this.t=0;this.alpha=0;this.mode='none';this.v=new Vector3();this.pose(0,'stand');
 }
 opacity(a){this.alpha=a;this.root.visible=a>.01;for(const k in this.mats){const m=this.mats[k];if(m.transparent)m.opacity=a;}}
 glow(v){for(const [k,q]of[['face',1],['cloth',.8],['plain',.5],['hair',.3]])this.mats[k].emissive.setRGB(.005*v*q,.008*v*q,.0098*v*q);}
 // Three ways of holding herself: waiting, leaning over somebody's shoulder, and coming for you.
 pose(dt,how,open=0){
  this.t+=dt;const t=this.t,b=this.b,j=Math.sin(t*23)*Math.sin(t*7.7),R=(k,x,y=0,z=0)=>b[k].rotation.set(x,y,z);
  if(how==='stand'){R('spine',.07,0,.03);R('chest',.1,0,-.04);R('neck',.16,0,.16);R('head',.2,Math.sin(t*.5)*.1,.36+(j>.82?.13:0));for(const [k,s]of[['L',1],['R',-1]]){R('arm'+k,-.05+Math.sin(t*.8+s)*.02,0,s*.05);R('fore'+k,-.13,0,0);R('knu'+k,0,0,-s*(.22+Math.max(0,Math.sin(t*3+s))*.25));R('tip'+k,0,0,-s*.3);}R('jaw',.05);R('mane',.05,0,Math.sin(t*.7)*.04);}
  else if(how==='cling'){R('spine',.2,0,.05);R('chest',.26,0,-.06);R('neck',-.05,0,.2);R('head',.02,-.3+Math.sin(t*.6)*.14,.3+j*.05);R('armL',-1.38,0,-.16);R('armR',-1.3,0,.16);R('foreL',-.42,0,-.3);R('foreR',-.5,0,.3);for(const [k,s]of[['L',1],['R',-1]]){R('hand'+k,.5,0,0);R('knu'+k,0,0,-s*(.35+Math.sin(t*2+s)*.12));R('tip'+k,0,0,-s*.5);}R('jaw',.16+Math.abs(Math.sin(t*2.1))*.08);R('mane',.1,0,Math.sin(t)*.06);}
  else{R('spine',.16,0,j*.07);R('chest',.16,0,-j*.05);R('neck',-.2,j*.1,.08);R('head',-.2+j*.08,Math.sin(t*41)*.06,.16+Math.sin(t*37)*.11);for(const [k,s]of[['L',1],['R',-1]]){R('arm'+k,.62-open*.42+j*.05*s,0,s*.16);R('fore'+k,-1.5-open*.98+j*.05,0,-s*.05);R('hand'+k,-.38+Math.sin(t*17+s)*.05,0,s*.1);R('knu'+k,.18+Math.sin(t*19+s)*.1,0,-s*.42);R('tip'+k,.2,0,-s*(.62+Math.sin(t*23+s*2)*.15));}R('jaw',.1+open*.16+j*.04);R('mane',.22+j*.1,0,j*.16);}
  // Her jaw does not swing open. It slides down, further than it should.
  b.jaw.position.y=this.jawAt-(how==='lunge'?open*.056+j*.004:how==='cling'?.006:0);
 }
 at(x,y,z,yaw){this.root.position.set(x,y,z);this.root.rotation.y=yaw+Math.PI;}
 // Coming for you: her face ends up right in front of yours, wherever the pose has put it.
 lunge(cam,yaw,q,shake){const f=1-Math.pow(1-Math.min(1,q),3),d=2-f*1.72,fx=-Math.sin(yaw),fz=-Math.cos(yaw);this.at(0,0,0,yaw+Math.PI);this.root.updateMatrixWorld(true);this.b.head.getWorldPosition(this.v);this.root.position.set(cam.x+fx*d-this.v.x+(Math.random()-.5)*shake,cam.y-.1-this.v.y+(Math.random()-.5)*shake,cam.z+fz*d-this.v.z+(Math.random()-.5)*shake);}
}
// When she is there and when she is not. "s" says what you are and what is around you; what comes back is what
// should be heard, and how much your torch should stutter.
export class Haunting{
 constructor(woman){this.w=woman;this.wait=9;this.seen=0;this.life=0;this.near=0;}
 hide(){this.w.mode='none';this.w.opacity(0);}
 update(dt,s){
  const w=this.w;let heard=null;if(w.mode==='scare')return{heard};
  // The dead see where she really is: on the back of the one she is in.
  if(s.host){const h=s.host,fx=-Math.sin(h.r),fz=-Math.cos(h.r);if(w.mode!=='cling'){w.mode='cling';w.opacity(0);w.at(h.x-fx*.5,.1,h.z-fz*.5,h.r);}const p=w.root.position,k=ease(7,dt);p.x+=(h.x-fx*.36-p.x)*k;p.z+=(h.z-fz*.36-p.z)*k;p.y=.15+Math.sin(w.t*1.3)*.035;w.root.rotation.y+=turnTo(w.root.rotation.y,h.r+Math.PI)*ease(8,dt);w.pose(dt,'cling');w.glow(7);w.opacity(Math.min(.8,w.alpha+dt*.9));return{heard};}
  if(w.mode==='cling')this.hide();
  if(!s.on){if(w.mode==='stand')this.hide();this.wait=s.first<1?s.first:Math.max(this.wait,s.first??7);return{heard};}
  if(w.mode==='none'){if((this.wait-=dt)>0)return{heard};const at=s.spot??lurk(s.me,s.yaw,s.others);this.wait=at?11+Math.random()*13:1.5;if(!at)return{heard};
   w.mode='stand';this.life=s.stay??3.4+Math.random()*2.6;this.seen=0;this.leave=0;w.glow(s.glow??4);w.opacity(0);w.at(at.x,0,at.z,Math.atan2(-(s.me.x-at.x),-(s.me.z-at.z)));const a=Math.random()*6.28,d=Math.random()<.4?.55+Math.random()*.5:0;this.go=[Math.sin(a)*d,Math.cos(a)*d];}
  const p=w.root.position,dx=p.x-s.me.x,dz=p.z-s.me.z,d=Math.hypot(dx,dz),off=Math.abs(turnTo(s.yaw,Math.atan2(-dx,-dz)));this.life-=dt;w.pose(dt,'stand');
  // Sometimes she is gliding, with her feet not quite on the floor.
  const nx=p.x+this.go[0]*dt,nz=p.z+this.go[1]*dt;if(here.free(nx,nz,.34)){p.x=nx;p.z=nz;}w.root.rotation.y+=turnTo(w.root.rotation.y,Math.atan2(-(s.me.x-p.x),-(s.me.z-p.z))+Math.PI)*ease(3,dt);
  if(s.torch&&off<.2&&d<11)this.seen+=dt;const gone=this.life<=0||d<4||this.seen>.42||off>1.6||!here.sees(s.me.x,s.me.z,p.x,p.z)||s.others.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<2.4);
  if(gone&&!this.leave){this.leave=1;if(s.torch&&off<.6||d<4.2)heard='gone';}
  w.opacity(this.leave?Math.max(0,w.alpha-dt*7):Math.min(1,w.alpha+dt*2.2));if(this.leave&&w.alpha<=0)this.hide();return{heard};
 }
}
