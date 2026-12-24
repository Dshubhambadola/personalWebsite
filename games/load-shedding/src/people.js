// The six neighbours: how they look, how they walk, and where they are looking.
import {Group,Sprite,SpriteMaterial,CanvasTexture,SRGBColorSpace,Mesh,CylinderGeometry,ShaderMaterial,AdditiveBlending,DoubleSide,Color,MeshBasicMaterial,MeshStandardMaterial,SphereGeometry} from '../vendor/three.js?v=00f91a65';
import {Kit} from './build.js?v=00f91a65';
import {dress} from './body.js?v=00f91a65';
import {faceMap} from './faces.js?v=00f91a65';
import {lit} from './light.js?v=00f91a65';
import {ease,stride,turnTo} from './glide.js?v=00f91a65';
export const LOOKS=[
 {name:'Asha',job:'Tailor',skin:'#a87c5a',hair:'#14100e',skirt:'#7d1b33',drape:'#7d1b33',trim:'#d9aa45',top:'#b9842a',bun:true,flowers:true,bindi:'#a3121b',sindoor:true,bangles:'#8a1f38',beads:true,studs:true,tape:true,lips:'#8a3038',wide:.985,tall:.965,colour:'#d8586f'},
 {name:'Ravi',job:'Night watchman',skin:'#8c674a',hair:'#120e0c',top:'#8a7748',collar:'#7d6b3f',buttons:'#3a2f1c',legs:'#73633b',cap:'#6b5b36',belt:'#22150d',pockets:'#7f6d41',epaulet:'#6b5b36',whistle:true,moustache:true,stubble:true,shoe:'#17100c',girth:1.07,jaw:.7,wide:1.07,nose:1.18,old:.35,tall:1.02,colour:'#d3b25a'},
 {name:'Meera',job:'Student',skin:'#b98c68',hair:'#17110e',lady:true,top:'#2c5a8a',hem:'#d9c27a',long:true,sleeve:.905,cuff:'#d9c27a',legs:'#d9d4c5',slim:true,braids:true,scarf:'#e4dfd0',trim:'#2c5a8a',bindi:'#1b1410',studs:true,lips:'#8c4340',wide:.95,nose:.88,tall:.95,colour:'#63a0dc'},
 {name:'Joshi uncle',job:'Retired clerk',skin:'#ae825c',hair:'#c9c5bb',brow:.8,top:'#ddd6c2',collar:'#ddd6c2',long:true,sleeve:.9,placket:.98,trim:'#bdb59d',legs:'#ddd6c2',vest:'#5e2327',bald:true,glasses:true,old:.85,girth:1.05,nose:1.25,wide:.99,tall:.975,colour:'#e3dcc7'},
 {name:'Farhan',job:'Mechanic',skin:'#977252',hair:'#0f0c0b',top:'#5f656c',collar:'#565c63',sleeve:1.12,legs:'#23384f',bib:'#23384f',bibPocket:'#1c2e42',beard:true,brow:1.3,browbone:1,jaw:1,wide:1.04,nose:1.08,shoe:'#1a1310',girth:1.05,tall:1.045,colour:'#8d9bb0'},
 {name:'Lata tai',job:'Grandmother',skin:'#98724f',hair:'#b9b4aa',skirt:'#5f8066',drape:'#5f8066',trim:'#d8d0b4',top:'#4d6b56',hood:true,bindi:'#a3121b',bangles:'#4e8a4a',beads:true,brow:.7,old:1,nose:1.1,lips:'#6d3a34',tall:.9,colour:'#8fc79a'}];
function part(materials,draw,x=0,y=0,z=0){const k=new Kit();draw(k);const g=k.group(materials);g.position.set(x,y,z);return g;}
const cone=new CylinderGeometry(1.05,.035,3.4,20,6,true);cone.rotateX(-Math.PI/2);cone.translate(0,0,-1.7);
const coneMat=new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,uniforms:{},vertexShader:'varying float d;varying vec3 n,v;void main(){d=-position.z/3.4;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying float d;varying vec3 n,v;void main(){float e=pow(abs(dot(n,v)),1.6);gl_FragColor=vec4(vec3(1.,.83,.58)*.085*e*pow(1.-d,1.7),1.);}'});
// What the dead look like to each other.
let pale=null;const ghostly=()=>pale??=lit(new MeshStandardMaterial({vertexColors:true,color:'#9fc0cc',emissive:'#1d3038',roughness:.8,transparent:true,opacity:.42}));
export const eyeMat=()=>lit(new MeshStandardMaterial({vertexColors:true,roughness:.07,metalness:0,emissive:'#0a0806'}));
export class Person{
 constructor(look,name,materials,glow,{detail=1}={}){
  const L=LOOKS[look],m=materials;Object.assign(this,{look,name,item:null,tall:L.tall??1,robe:!!L.skirt});this.root=new Group();this.body=new Group();this.body.scale.setScalar(this.tall);this.root.add(this.body);
  this.skinMap=faceMap(L,detail<.8?384:512,look+1);this.face=lit(new MeshStandardMaterial({map:this.skinMap,vertexColors:true,roughness:.56}));
  const made=dress(L,{...m,face:this.face},detail);this.made=made;this.b=made.bones;this.body.add(made.group);this.meshes=made.group.children.filter(o=>o.isSkinnedMesh);this.mats=this.meshes.map(o=>o.material);
  this.t=Math.random()*9;this.phase=Math.random()*6;this.pace=0;this.way=0;this.landed=0;this.lookX=this.lookY=0;this.blink=2+Math.random()*4;this.drop=0;this.lift=0;this.grip=0;this.work=0;
  this.torch=part(m,k=>{k.tube('metal','#9aa29d',0,0,0,.017,.017,.17,10,Math.PI/2);k.tube('metal','#22282a',0,0,-.03,.0185,.0185,.05,10,Math.PI/2);k.tube('metal','#b8beb9',0,0,.1,.031,.02,.05,14,Math.PI/2);},.018,-.052,.004);this.b.handR.add(this.torch);
  this.lens=new Sprite(new SpriteMaterial({map:glow,color:new Color(1,.86,.62),blending:AdditiveBlending,depthWrite:false,transparent:true}));this.lens.position.set(0,0,.14);this.lens.scale.setScalar(.34);this.torch.add(this.lens);
  this.cone=new Mesh(cone,coneMat);this.cone.rotation.y=Math.PI;this.cone.position.z=.13;this.torch.add(this.cone);
  this.eyes={visible:false,list:[]};const em=new MeshBasicMaterial({color:new Color(3,.16,.05)});for(const k of['eyeL','eyeR']){const e=new Mesh(new SphereGeometry(.0062,8,6),em);e.position.z=.0125;e.visible=false;this.b[k].add(e);this.eyes.list.push(e);}
  this.tag=tag(name,L.colour);this.tag.position.y=1.93*this.tall+.02;this.root.add(this.tag);
 }
 hold(mesh){if(this.item){this.b.handL.remove(this.item);this.item=null;}if(mesh){mesh.position.set(-.024,-.075,.004);this.b.handL.add(mesh);this.item=mesh;}}
 passed(on){if(this.gone===on)return;this.gone=on;this.meshes.forEach((o,i)=>{o.material=on?ghostly():this.mats[i];o.castShadow=!on&&o.material!==this.eye;});}
 // Moving is {vx, vz, yaw} in the building. Returns true at the moment a foot comes down.
 animate(dt,{vx=0,vz=0,yaw=0}={},{torch=false,busy=false,talk=0,gaze=null}={}){
  const b=this.b,sy=Math.sin(yaw),cy=Math.cos(yaw),ahead=-vx*sy-vz*cy,side=-(vx*cy-vz*sy),v0=Math.hypot(vx,vz);this.pace+=(v0-this.pace)*ease(10,dt);const v=this.pace,go=Math.min(1,v/1.1),run=Math.max(0,Math.min(1,(v-3.3)/1.5));this.t+=dt;const t=this.t;
  // Legs go the way the body is really moving, and backwards when it backs away.
  const back=ahead<-.3*v0-.05,to=v0>.25?Math.max(-1,Math.min(1,Math.atan2(back?-side:side,Math.abs(ahead)+.001))):0;this.way+=(to-this.way)*ease(8,dt);
  this.phase+=dt*v/stride(v)*Math.PI*(back?-1:1);const p=this.phase,s=Math.sin(p),c=Math.cos(p),A=Math.min(.6,.13+.105*v)*go*(this.robe?.74:1),K=(.55+.16*v)*go*(this.robe?.7:1),swing=x=>Math.pow(Math.max(0,x),1.4);
  const hL=-s*A-run*.12,hR=s*A-run*.12,kL=.05+.1*run+swing(back?-c:c)*K,kR=.05+.1*run+swing(back?c:-c)*K;b.legL.rotation.set(hL,0,.012);b.legR.rotation.set(hR,0,-.012);b.shinL.rotation.x=kL;b.shinR.rotation.x=kR;b.footL.rotation.x=-(hL+kL)*.62;b.footR.rotation.x=-(hR+kR)*.62;
  // The body sinks until the lower foot is on the floor, so nobody floats or wades.
  const low=(h,k)=>.9-.415*Math.cos(h)-.485*Math.cos(h+k),sink=Math.min(low(hL,kL),low(hR,kR));b.hips.position.y=.92-sink+run*.05*Math.abs(c);
  const air=Math.sin(t*1.55),shift=Math.sin(t*.43)*(1-go);b.hips.position.x=shift*.016;b.hips.rotation.set(0,this.way+s*.1*go,shift*.02-c*.03*go);
  const lean=.03+run*.17+go*.035+(busy?.16:0);b.spine.rotation.set(lean*.5,-this.way*.45-s*.09*go,-shift*.015);b.chest.rotation.set(lean*.5+air*.012*(1-go*.7),-this.way*.5-s*.12*go,c*.02*go);
  // Heads turn to follow you, and the eyes get there first.
  let gx=Math.sin(t*.31+this.look)*.3*(1-go)*(Math.sin(t*.13+this.look*2)>0?1:.2),gy=Math.sin(t*.23)*.05;if(gaze){const dx=gaze.x-this.root.position.x,dz=gaze.z-this.root.position.z,far=Math.hypot(dx,dz)||1;gx=turnTo(yaw,Math.atan2(-dx,-dz));gy=Math.atan2(1.55*this.tall-(gaze.y??1.54),far);if(Math.abs(gx)>1.9)gx=gx>0?.5:-.5;}
  gx=Math.max(-1.15,Math.min(1.15,gx));this.lookX+=(gx-this.lookX)*ease(5.5,dt);this.lookY+=(Math.max(-.4,Math.min(.45,gy))-this.lookY)*ease(5.5,dt);const ex=Math.max(-.5,Math.min(.5,gx-this.lookX*.82));
  b.neck.rotation.set(-lean*.35,this.lookX*.3,0);b.head.rotation.set(this.lookY*.8-lean*.45+(busy?.3:0)+talk*.03*Math.sin(t*8),this.lookX*.52,Math.sin(t*.37+this.look)*.03);for(const e of[b.eyeL,b.eyeR])e.rotation.set(this.lookY*.25,ex,0);
  this.blink-=dt;if(this.blink<-.13)this.blink=1.8+Math.random()*4.5;b.lid.rotation.x=this.blink<0?.95*Math.sin(Math.PI*Math.min(1,-this.blink/.13)):busy?.22:0;b.jaw.rotation.x=talk*(.05+.085*Math.abs(Math.sin(t*11)*Math.sin(t*6.3)));b.mane.rotation.set(-go*.05-run*.16+Math.sin(p*2)*.03*go,0,s*.05*go);
  // Arms: swinging, carrying, searching, or holding the torch out in front.
  const k=ease(9,dt);this.lift+=((this.item||busy?1:0)-this.lift)*k;this.grip+=((torch||busy?1:0)-this.grip)*k;this.work+=((busy?1:0)-this.work)*k;const L=this.lift,G=this.grip,w=this.work,dig=Math.sin(t*9)*.16*w,mix=(a,z,q)=>a+(z-a)*q,sw=A*.95;
  b.armL.rotation.set(mix(s*sw+air*.012,-.34-w*.55+dig,L),0,mix(.055+run*.05,.02-w*.12,L));b.foreL.rotation.set(mix(-.2-run*1.15-go*.12,-1.18+w*.45,L),0,mix(-.05,-.16,L));
  b.armR.rotation.set(mix(-s*sw+air*.012,-.16-w*.75-dig+s*.03*go,G),0,mix(-.055-run*.05,-.03+w*.14,G));b.foreR.rotation.set(mix(-.2-run*1.15-go*.12,-1.1+w*.35+Math.sin(p*2)*.03*go,G),0,mix(.05,.1,G));b.handR.rotation.x=mix(-.05,-.12,G);b.handL.rotation.x=-.05-.1*L;
  const curl=(n,q,sg)=>{b['knu'+n].rotation.z=sg*q;b['tip'+n].rotation.z=sg*q*1.15;};curl('R',mix(.28,torch?1.12:.6,G),1);curl('L',mix(.28,.95,L),-1);
  this.torch.visible=torch;if(torch)this.torch.rotation.x=-(lean+b.armR.rotation.x+b.foreR.rotation.x+b.handR.rotation.x)+.03;if(this.item)this.item.rotation.x=-(lean+b.armL.rotation.x+b.foreL.rotation.x+b.handL.rotation.x);for(const e of this.eyes.list)e.visible=this.eyes.visible;
  const foot=Math.floor(p/Math.PI+.5),step=foot!==this.landed&&v>.6;this.landed=foot;return step;
 }
 dispose(){this.root.removeFromParent();for(const o of this.meshes)o.geometry.dispose();this.made.skeleton.dispose();this.skinMap.dispose();this.face.dispose();this.tag.material.map.dispose();}
}
export function tag(text,colour='#f2e6c8'){
 const c=document.createElement('canvas');c.width=320;c.height=72;const g=c.getContext('2d');g.font='38px "Mukta","Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='rgba(5,8,9,.85)';g.lineJoin='round';g.strokeText(text,160,38,300);g.fillStyle=colour;g.fillText(text,160,38,300);
 const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;const s=new Sprite(new SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(.96,.216,1);return s;
}
export function itemMesh(kind,materials){
 return part(materials,k=>{if(kind===1){k.box('plain','#d9d2bf',0,0,0,.05,.12,.045);k.box('metal','#b87333',0,.068,0,.03,.03,.03);k.box('metal','#b87333',0,-.068,0,.03,.03,.03);}
  else if(kind===3){k.ball('plain','#d9c93a',0,-.07,0,.034,1,1.15,1);for(let i=0;i<4;i++)k.tube('plain','#4e8a34',(i%2?1:-1)*.022,-.015+i*.026,0,.007,.003,.07,6,0,0,(i%2?1:-1)*1.1);k.tube('cloth','#1a1512',0,.03,0,.003,.003,.24,4);}
  else if(kind===4){k.box('plain','#a3271b',0,0,0,.055,.085,.024);k.box('plain','#e3c04a',0,.005,.013,.036,.036,.002);k.box('wood','#c9b48c',0,.055,0,.044,.03,.014);}});
}
