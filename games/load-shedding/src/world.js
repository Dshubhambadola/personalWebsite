// The place as you see it: rooms, lamps, weather and neighbours. It only draws; the rules live in shared/. What makes
// one map look different from another is in chawl.js and pit.js.
import {WebGLRenderer,Scene,PerspectiveCamera,Color,Fog,Group,Mesh,InstancedMesh,Points,PointsMaterial,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,MeshBasicMaterial,ShaderMaterial,SpotLight,Sprite,SpriteMaterial,PlaneGeometry,BoxGeometry,SphereGeometry,Object3D,AdditiveBlending,DoubleSide,PCFShadowMap,NoToneMapping,LinearSRGBColorSpace,Vector3,Matrix4,mergeGeometries} from '../vendor/three.js?v=7f2a83a0';
import {CEIL} from './shared/plan.js?v=7f2a83a0';
import {LOOK as CHAWL} from './chawl.js?v=7f2a83a0';
import {LOOK as MINE} from './pit.js?v=7f2a83a0';
import {surfaces,signs,pictures,beam,glow,dice} from './textures.js?v=7f2a83a0';
import {bakePlan,lit,U} from './light.js?v=7f2a83a0';
import {Kit} from './build.js?v=7f2a83a0';
import {furnish,HATCH} from './furniture.js?v=7f2a83a0';
import {Person,itemMesh,eyeMat} from './people.js?v=7f2a83a0';
import {hairMap} from './faces.js?v=7f2a83a0';
import {Woman,Haunting} from './spirit.js?v=7f2a83a0';
import {torchHand,claw} from './hands.js?v=7f2a83a0';
import {ease} from './glide.js?v=7f2a83a0';
import {Lens} from './lens.js?v=7f2a83a0';
export const QUALITY={high:{ratio:1.6,shadow:1024,others:2,samples:4,tex:512,rain:520},medium:{ratio:1.15,shadow:1024,others:1,samples:2,tex:512,rain:360,body:.8},low:{ratio:1,out:1.5,grain:.5,shadow:512,others:0,samples:0,tex:256,rain:200,body:.6}};
const LOOKS={chawl:CHAWL,mine:MINE},pause=()=>new Promise(r=>setTimeout(r));
const ROUGH={plaster:.93,tile:.42,stone:.5,wood:.72,cloth:.97,metal:.48,plain:.62,rock:.96,gravel:.97,tin:.6},BUMP={plaster:1.6,tile:1.2,stone:2.2,wood:1.2,cloth:.8,metal:.5,plain:.2,rock:3,gravel:2.4,tin:1.4};
// A point given from the middle of a piece of furniture: across it, up, and out from its front.
const local=(p,x,y,z)=>new Vector3(p.x+x*p.fz+z*p.fx,y,p.z-x*p.fx+z*p.fz);
export class World{
 constructor(canvas,quality='high',{calm=false}={}){
  this.q=QUALITY[quality];this.calm=calm;const r=this.renderer=new WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});r.toneMapping=NoToneMapping;r.outputColorSpace=LinearSRGBColorSpace;r.shadowMap.enabled=true;r.shadowMap.type=PCFShadowMap;
  this.scene=new Scene();this.scene.background=new Color('#03060a');this.scene.fog=new Fog('#04080b',9,34);this.camera=new PerspectiveCamera(72,1,.05,60);this.scene.add(this.camera);this.lens=new Lens(r,this.q.samples);
  this.scale=1;this.people=new Map();this.time=0;this.power=1;this.powerTo=1;this.bolt=0;this.nextBolt=14;this.kick=new Vector3();this.rattle=[];this.dim=0;
 }
 async build(map,step=()=>{}){
  step(.1);this.mat={};this.surfaces(['plaster','tile','stone','wood','cloth','metal','plain']);U.uGrime.value=this.mat.plaster.map;await pause();step(.35);
  this.mat.hair=lit(new MeshStandardMaterial({map:hairMap(this.q.tex/2),vertexColors:true,roughness:.42}));this.mat.eye=eyeMat();
  this.pics=pictures();this.mat.pic=lit(new MeshStandardMaterial({map:this.pics.map,vertexColors:true,roughness:.7}));this.mat.decal=lit(new MeshStandardMaterial({map:this.pics.map,vertexColors:true,roughness:.9,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));this.mat.sign=lit(new MeshStandardMaterial({vertexColors:true,roughness:.8}));this.glow=glow();
  this.torches();this.extras();await this.visit(map,step);
 }
 surfaces(kinds){
  const tex=surfaces(this.q.tex,kinds.filter(k=>!this.mat[k]));for(const k of Object.keys(tex))this.mat[k]=lit(new MeshStandardMaterial({map:tex[k],vertexColors:true,roughness:ROUGH[k],metalness:k==='metal'||k==='tin'?.25:0,bumpMap:this.q.tex>300?tex[k]:null,bumpScale:BUMP[k]}),{grime:k==='plaster'?.75:k==='stone'||k==='tile'?.4:0});
 }
 // Take down the last place and put up another. The people, the torches and the woman stay.
 async visit(map,step=()=>{}){
  this.leave();this.map=map;const set=this.set=LOOKS[map.id],stage=this.stage=new Group(),fog=this.scene.fog;if(set.surfaces){this.surfaces(set.surfaces);await pause();}
  bakePlan(map);await pause();step(.55);this.board=signs(map.ROOMS);this.mat.sign.map=this.board.map;this.mat.sign.needsUpdate=true;fog.color.set(set.fog[0]);fog.near=set.fog[1];fog.far=set.fog[2];
  const k=new Kit();set.shell(k,map,this);stage.add(k.group(this.mat));await pause();step(.75);furnish(k,map.PROPS);set.decor(k,map,this);stage.add(k.group(this.mat));await pause();step(.88);
  this.doors();this.hatches();this.lamps();set.weather(stage,this);this.grille();this.pips=new Group();stage.add(this.pips);const [x,y,z,r]=set.watcher;this.watcher.position.set(x,y,z);this.watcher.rotation.y=r;this.nextBolt=set.bolts[0]*.8;this.scene.add(stage);step(1);
 }
 leave(){
  if(!this.stage)return;const kept=new Set(Object.values(this.mat));this.scene.remove(this.stage);this.stage.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.material&&!kept.has(o.material))o.material.dispose();});this.board.map.dispose();this.cloths=[];this.rattle=[];this.stage=null;
 }
 doors(){
  const k=new Kit();k.box('wood','#5b3b25',.45,1.05,0,.88,2.08,.045);for(const y of[.5,1.55])k.box('wood','#472c1a',.45,y,.028,.62,.78,.02),k.box('wood','#472c1a',.45,y,-.028,.62,.78,.02);const wood=k.parts.get('wood');this.leafs=this.map.OPENINGS.filter(o=>!o.rooms.includes('L')&&!this.set.doorless?.(o)).map((o,i)=>{const in0=!'hcF'.includes(o.rooms[0]),s=in0?-1:1;const hinge=o.axis==='z'?[o.x,o.z-.44]:[o.x-.44,o.z],shut=o.axis==='z'?-Math.PI/2:0,open=o.axis==='z'?shut+s*2.8:shut-s*2.8;return{x:hinge[0],z:hinge[1],a:open,shut,o};});
  this.leaf=new InstancedMesh(mergeGeometries(wood),this.mat.wood,this.leafs.length);this.leaf.castShadow=this.leaf.receiveShadow=true;this.leaf.frustumCulled=false;const d=new Object3D();this.leafs.forEach((l,i)=>{d.position.set(l.x,0,l.z);d.rotation.set(0,l.a,0);d.updateMatrix();this.leaf.setMatrixAt(i,d.matrix);});this.stage.add(this.leaf);
 }
 swing(i,by){const l=this.leafs[i],d=new Object3D();d.position.set(l.x,0,l.z);d.rotation.set(0,l.a+(l.shut-l.a)*by,0);d.updateMatrix();this.leaf.setMatrixAt(i,d.matrix);this.leaf.instanceMatrix.needsUpdate=true;}
 hatches(){
  const {SPOTS}=this.map;
  const g=new BoxGeometry(.42,.24,.05),c=new Float32Array(g.attributes.position.count*3).fill(1);g.setAttribute('color',new Float32BufferAttribute(c,3));this.hatch=new InstancedMesh(g,this.mat.wood,SPOTS.length);this.hatch.castShadow=true;this.hatch.receiveShadow=true;this.hatch.frustumCulled=false;this.knob=new InstancedMesh(new SphereGeometry(.022,8,6),new MeshStandardMaterial({color:'#e2b75c',roughness:.25,metalness:.7,emissive:'#5a3a10',emissiveIntensity:.35}),SPOTS.length);this.knob.frustumCulled=false;this.slide=SPOTS.map(()=>0);this.want=SPOTS.map(()=>0);
  SPOTS.forEach((s,i)=>{this.hatch.setColorAt(i,new Color(HATCH[s.prop.k][1]).multiplyScalar(1.12));this.place(i);});this.stage.add(this.hatch,this.knob);
  this.bundles=SPOTS.map(()=>null);
 }
 place(i){const s=this.map.SPOTS[i],p=s.prop,o=this.slide[i],d=new Object3D(),out=p.d/2+.012+o*.2,y=HATCH[p.k][0];d.position.set(p.x+p.fx*out,y,p.z+p.fz*out);d.rotation.y=Math.atan2(p.fx,p.fz);d.rotateX(o*.35);d.updateMatrix();this.hatch.setMatrixAt(i,d.matrix);d.position.set(p.x+p.fx*(out+.04),y,p.z+p.fz*(out+.04));d.updateMatrix();this.knob.setMatrixAt(i,d.matrix);this.hatch.instanceMatrix.needsUpdate=this.knob.instanceMatrix.needsUpdate=true;}
 lamps(){
  const {BULBS,ALTAR}=this.map,k=new Kit(),pos=[],col=[];for(const [x,z,,,hue]of BULBS){k.at(x,z);const top=this.set.roof?.(x,z)??CEIL;if(top>CEIL-.4)k.tube('plain','#15181a',0,(CEIL-.4+top)/2,0,.006,.006,top-CEIL+.4,4);if(hue==='tube'){k.box('metal','#a9b0ac',0,CEIL-.36,0,1.2,.05,.09);}else{k.tube('metal','#22282a',0,CEIL-.42,0,.03,.045,.08,8);k.tube('metal','#2f4f49',0,CEIL-.42,0,.05,.19,.1,14,0,0,0,true);}const c=hue==='warm'?[1,.62,.28]:hue==='tube'?[.75,1,.92]:[1,.16,.08];for(const o of hue==='tube'?[-.38,0,.38]:[0]){pos.push(x+o,CEIL-(hue==='tube'?.4:.5),z);col.push(...c);}}
  const g=k.group(this.mat,{cast:false});this.stage.add(g);const hot=new Kit();for(const [x,z,,,hue]of BULBS){hot.at(x,z);hue==='tube'?hot.box(hue,'#fff',0,CEIL-.4,0,1.1,.035,.035):hot.ball(hue,'#fff',0,CEIL-.5,0,.05);}
  this.hot={warm:new MeshBasicMaterial({color:new Color(3,1.9,.8)}),tube:new MeshBasicMaterial({color:new Color(2,2.7,2.4)}),red:new MeshBasicMaterial({color:new Color(3,.4,.2)})};this.hotBase=Object.fromEntries(Object.entries(this.hot).map(([a,m])=>[a,m.color.clone()]));this.stage.add(hot.group(this.hot,{cast:false,receive:false}));
  const b=new BufferGeometry();b.setAttribute('position',new Float32BufferAttribute(pos,3));b.setAttribute('color',new Float32BufferAttribute(col,3));this.halo=new Points(b,new PointsMaterial({map:this.glow,size:1.7,vertexColors:true,transparent:true,opacity:.6,blending:AdditiveBlending,depthWrite:false,fog:false}));this.stage.add(this.halo);
  this.flame=new Sprite(new SpriteMaterial({map:this.glow,blending:AdditiveBlending,depthWrite:false,transparent:true}));const at=local(ALTAR.prop,0,0,.07);this.flame.position.set(at.x,.86,at.z);this.flame.visible=false;const d=new Kit();d.at(at.x,at.z).tube('metal','#c9a24d',0,.73,0,.1,.05,.06,14);d.tube('metal','#c9a24d',0,.69,0,.06,.08,.03,14);this.stage.add(this.flame,d.group(this.mat));
 }
 torches(){
  const make=(shadow,size)=>{const l=new SpotLight('#ffdcae',0,20,.74,.6,1.15);l.castShadow=shadow;if(shadow){l.shadow.mapSize.set(size,size);l.shadow.bias=-.0025;l.shadow.normalBias=.02;l.shadow.camera.near=.12;l.shadow.camera.far=17;l.map=this.beamMap;}this.scene.add(l,l.target);return l;};
  this.beamMap=beam();this.mine=make(true,this.q.shadow);this.theirs=[];for(let i=0;i<2;i++)this.theirs.push(make(i<this.q.others,512));this.hand=new Vector3(0,0,-1);
 }
 grille(){const k=new Kit();for(let i=0;i<7;i++)k.tube('metal','#4a3a30',0,1.05,-.42+i*.14,.013,.013,2.1,6);for(const y of[.12,1.05,2.02])k.box('metal','#4a3a30',0,y,0,.035,.05,.92);k.box('metal','#8a6d35',.02,1.05,.36,.07,.14,.09);this.gate=k.group(this.mat);const q=this.map.GRILLE,z=q.axis==='z';this.gateAlong=z?'z':'x';this.gateFrom=(z?q.z0:q.x0)-.45;this.gate.position.set(z?(q.x0+q.x1)/2:this.gateFrom,0,z?this.gateFrom:(q.z0+q.z1)/2);this.gate.rotation.y=z?0:Math.PI/2;this.gateAt=0;this.gateTo=0;this.stage.add(this.gate);}
 setFuses(done,need){if(this.pips.children.length!==need){this.pips.clear();for(let i=0;i<need;i++){const m=new Mesh(new SphereGeometry(.022,10,8),new MeshBasicMaterial());m.position.copy(local(this.map.METER.prop,.92-(i%4)*.13,1.72-Math.floor(i/4)*.16,.33));this.pips.add(m);}}this.pips.children.forEach((m,i)=>i<done?m.material.color.setRGB(2.6,1.3,.25):m.material.color.setRGB(.12,.03,.02));}
 extras(){
  const k=new Kit();for(const x of[-.06,.06]){k.box('plain','#7a4a2a',x,.02,0,.08,.03,.23,0,x*3);k.box('plain','#a3271b',x,.045,.04,.085,.02,.04,0,x*3);}this.slippers=Array.from({length:6},()=>{const kk=new Kit();for(const x of[-.06,.06]){kk.box('plain','#7a4a2a',x,.02,0,.08,.03,.23,0,x*3);kk.box('plain','#a3271b',x,.045,.04,.085,.02,.04,0,x*3);}const g=kk.group(this.mat);g.visible=false;this.scene.add(g);return g;});k.parts.clear();
  const d=this.q.body??1;this.woman=new Woman(this.mat,d);this.haunting=new Haunting(this.woman);this.scene.add(this.woman.root);
  // Somebody upstairs, seen only by lightning.
  this.watcher=new Woman(this.mat,.4,{shadow:true}).root;this.scene.add(this.watcher);
  this.near={};for(const k of['metal','plain','cloth','wood'])this.near[k]=new MeshBasicMaterial({map:this.mat[k].map,vertexColors:true,fog:false});this.fist=new Group();this.fist.position.set(.21,-.2,-.4);this.camera.add(this.fist);this.dress(0);
  this.grim=Object.fromEntries(['plain','cloth'].map(k=>[k,new MeshBasicMaterial({map:this.mat[k].map,vertexColors:true,fog:false,color:new Color(.3,.31,.33)})]));this.claws=[-1,1].map(s=>{const g=claw(s,this.grim);g.visible=false;this.camera.add(g);return g;});this.reach=0;this.carry=new Group();this.carry.position.set(-.22,-.2,-.45);this.camera.add(this.carry);
 }
 // The scene may be drawn small on a slow machine, but the last step, with its grain, is always drawn sharp.
 resize(w,h){this.w=w;this.h=h;const dpr=Math.min(devicePixelRatio||1,2),p=Math.min(dpr,this.q.ratio)*this.scale,o=Math.min(dpr,this.q.out??this.q.ratio),px=(v,k)=>Math.max(2,Math.round(v*k)),c=this.renderer.domElement;this.renderer.setPixelRatio(1);if(c.width!==px(w,o)||c.height!==px(h,o))this.renderer.setSize(px(w,o),px(h,o),false);this.lens.size(px(w,p),px(h,p));this.camera.aspect=w/h;this.camera.fov=w<h?84:72;this.camera.updateProjectionMatrix();}
 // Drop the picture size a little when frames are slow, and win it back when they are not.
 pacing(ms){this.slow=(this.slow??16)*.96+ms*.04;this.sinceScale=(this.sinceScale??0)+ms;if(this.sinceScale<2500||document.hidden)return;if(this.slow>24&&this.scale>.5){if(this.raised===this.scale)this.best=this.scale-.06;this.scale=Math.max(.5,this.scale-.12);this.sinceScale=0;this.resize(this.w,this.h);}else if(this.slow<18&&this.scale<(this.best??1)){this.scale=Math.min(this.best??1,this.scale+.06);this.sinceScale=-5000;this.raised=this.scale;this.resize(this.w,this.h);}}
 setPeople(list){for(const [seat,p]of this.people)if(!list.some(q=>q.seat===seat&&q.look===p.look&&q.name===p.name)){p.dispose();this.people.delete(seat);}for(const q of list)if(!this.people.has(q.seat)){const p=new Person(q.look,q.name,this.mat,this.glow,{detail:this.q.body??1});p.root.visible=false;this.scene.add(p.root);this.people.set(q.seat,p);}}
 setItem(holder,kind){if(holder.kind===kind)return;holder.kind=kind;const mesh=kind?itemMesh(kind,holder.hold?this.mat:this.near):null;if(holder.hold)holder.hold(mesh);else{holder.clear();if(mesh)holder.add(mesh);}}
 setSpots(list){list.forEach((s,i)=>{this.want[i]=s?1:0;const b=this.bundles[i];if(s===2&&!b){const k=new Kit();k.ball('cloth','#b0843c',0,0,0,.07,1.2,.7,1);const g=k.group(this.mat),p=this.map.SPOTS[i].prop;g.position.set(p.x+p.fx*(p.d/2+.16),HATCH[p.k][0]+.12,p.z+p.fz*(p.d/2+.16));this.stage.add(g);this.bundles[i]=g;}else if(s!==2&&b){this.stage.remove(b);this.bundles[i]=null;}});}
 strike(){this.bolt=1;this.nextBolt=this.set.bolts[0]+Math.random()*this.set.bolts[1];this.watcher.visible=Math.random()<.4;return 600+Math.random()*2200;}
 knock(x,z){this.dim=1;U.uDim.value.set(x,z,0,1);let best=-1,far=5;this.leafs.forEach((l,i)=>{const d=Math.hypot(l.x-x,l.z-z);if(d<far){far=d;best=i;}});if(best>=0)this.rattle.push({i:best,t:0});}
 // Your own sleeve, and your own skin.
 dress(look){if(this.dressed===look)return;this.dressed=look;for(const o of this.fist.children)for(const m of o.children)m.geometry.dispose();this.fist.clear();this.fist.add(torchHand(look,this.near));}
 scare(on){const w=this.woman;this.haunting.hide();w.mode=on?'scare':'none';w.opacity(on?1:0);w.glow(.8);this.scareT=0;}
 update(dt,s){
  this.time+=dt;const t=this.time;U.uTime.value=t;U.uCam.value.copy(this.camera.position);
  // Power: it dies with a stutter and comes back with one.
  const to=s.lights?1:0;if(to!==this.powerTo){this.powerTo=to;this.powerT=0;}this.powerT=(this.powerT??9)+dt;const f=this.powerT,st=this.calm?Math.min(1,f*1.6):f<.9?+(Math.sin(f*47)+Math.sin(f*31+1)>.1)*(.35+f*.7):1;this.power=to?st*(1-.03*Math.sin(t*50)*0):Math.max(0,(1-f*2.4))*(this.calm?1:Math.sin(f*70)>0?1:.25);let hum=this.power;if(to&&f>1&&!this.calm&&Math.sin(t*.7)+Math.sin(t*1.93)>1.86)hum*=.72+.28*Math.random();U.uPower.value=hum;
  for(const k in this.hot)this.hot[k].color.copy(this.hotBase[k]).multiplyScalar(hum).addScalar(.02);this.halo.material.opacity=.55*hum;
  this.dim=Math.max(0,this.dim-dt*.75);U.uDim.value.w=this.dim*(this.calm?.6:Math.random()<.5?1:.35);
  this.nextBolt-=dt;let strike=0;if(this.nextBolt<0)strike=this.strike();this.bolt=Math.max(0,this.bolt-dt*1.7);const b=this.calm?this.bolt*.35:this.bolt*(this.bolt>.72||this.bolt<.5?1:.2);if(this.bolt<=0)this.watcher.visible=false;U.uMoon.value=.34+b*5.5;this.set.air(this,b,dt,s);
  const lamp=s.lamp?(.86+.14*Math.sin(t*11)*Math.sin(t*6.7)):0;s.lampBlue?U.uLamp.value.setRGB(.16*lamp,.45*lamp,1.5*lamp):U.uLamp.value.setRGB(1.3*lamp,.62*lamp,.2*lamp);this.flame.visible=!!s.lamp;if(s.lamp){this.flame.material.color.setRGB(...(s.lampBlue?[.35,.8,2.4]:[2.2,1.1,.35]));this.flame.scale.set(.34+.03*Math.sin(t*13),.5+.08*Math.sin(t*9.3),1);}
  U.uAmb.value.setRGB(...(s.ghost?[1.02,1.32,1.48]:[.026,.036,.05]));U.uEye.value.setRGB(...(s.haunt?[.85,.5,.44]:s.ghost?[1.05,1.32,1.45]:[.085*(this.bounce??0),.066*(this.bounce??0),.046*(this.bounce??0)]));
  for(let i=0;i<this.slide.length;i++)if(Math.abs(this.slide[i]-this.want[i])>.004){this.slide[i]+=(this.want[i]-this.slide[i])*Math.min(1,dt*7);this.place(i);}
  this.gateTo=s.shut?1:0;if(this.gateAt!==this.gateTo){this.gateAt+=Math.sign(this.gateTo-this.gateAt)*Math.min(Math.abs(this.gateTo-this.gateAt),dt*2.6);this.gate.position[this.gateAlong]=this.gateFrom+.95*this.gateAt;}
  this.rattle=this.rattle.filter(r=>{r.t+=dt;this.swing(r.i,r.t<1.1?Math.abs(Math.sin(r.t*26))*.13*(1.1-r.t):0);return r.t<1.1;});
  for(const m of this.cloths??[]){if(Math.hypot(m.position.x-this.camera.position.x,m.position.z-this.camera.position.z)>11)continue;const a=m.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){const y=-m.base[i+1],x=m.base[i];a[i+2]=(Math.sin(t*1.1+x*2.4+m.position.x*3)*.05+Math.sin(t*.53+m.position.z*5)*.08)*y;}m.geometry.attributes.position.needsUpdate=true;}
  const w=this.woman;if(w.mode==='scare'){this.scareT+=dt;const q=this.scareT;w.pose(dt,'lunge',Math.min(1,q*4));w.lunge(this.camera.position,this.camera.rotation.y,q*4.6,q>.16?.02:.004);}
  // Your hands, when they are not yours.
  this.reach+=((s.grab?1:0)-this.reach)*ease(9,dt);const on=!!s.claws;this.claws.forEach((g,i)=>{const e=i?1:-1;g.visible=on;if(on){const r=this.reach,b=Math.sin(t*1.7+i)*.008,j=Math.sin(t*13+i*2)*.004*(.3+r);g.position.set(e*(.27-r*.1)+j,-.27+b+r*.1,-.4-r*.16);g.rotation.set(.22+r*.32+b,e*(.2+r*.08),e*(-.28-r*.3));}});
  return strike;
 }
 // Your own torch lags a little behind your eyes, like a hand would.
 light(on,level,wobble,scare){
  const c=this.camera,to=new Vector3(0,0,-1).applyQuaternion(c.quaternion);this.hand.lerp(to,.22).normalize();// Pulled back from walls, and softened up close, so it never burns white against one.
  const h=this.hand,flat=Math.hypot(h.x,h.z)||1;let ahead=0;while(ahead<3.6&&this.map.free(c.position.x+h.x/flat*(ahead+.2),c.position.z+h.z/flat*(ahead+.2),.02))ahead+=.2;const o=new Vector3(.23,-.2,-Math.max(.06,Math.min(.62,ahead-.15))).applyQuaternion(c.quaternion);this.soft=(this.soft??1)+(Math.max(.13,Math.min(1,ahead/3.4))-(this.soft??1))*.12;level*=this.soft;this.mine.position.copy(c.position).add(o);this.mine.target.position.copy(c.position).addScaledVector(this.hand,6);if(scare){const f=new Vector3(0,0,-1).applyQuaternion(c.quaternion);this.hand.copy(f);this.mine.position.copy(c.position).addScaledVector(f,.05);this.mine.position.y-=.42;this.mine.target.position.copy(c.position).addScaledVector(f,.55);this.mine.target.position.y+=.06;}this.mine.intensity=scare?5.5:on?level*(wobble||1)*40:0;this.bounce=on||scare?level*(wobble||1):0;this.fist.visible=on&&!scare;const lum=.03+.42*U.uPower.value+.16*(on?1:0);for(const k in this.near)this.near[k].color.setRGB(lum,lum*.95,lum*.86);this.fist.position.y=-.2+Math.sin(this.time*1.6)*.003;
 }
 // Two of the nearest visible torches carried by others are real lights; the rest are only seen.
 borrow(list){list.sort((a,b)=>a.d-b.d);this.theirs.forEach((l,i)=>{const p=list[i];if(!p){l.intensity=0;return;}const dir=new Vector3(-Math.sin(p.yaw),-.1,-Math.cos(p.yaw));l.position.set(p.x+dir.x*.35,1.2,p.z+dir.z*.35);l.target.position.set(p.x+dir.x*6,.75,p.z+dir.z*6);l.intensity=26*p.flick;});}
 draw(){this.lens.u.time.value=this.time%1000;this.lens.render(this.scene,this.camera);}
}
