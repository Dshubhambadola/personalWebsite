// Everyone in the lane. Each person is one merged, soft-skinned mesh built from the parts their look asks for.
import {AnimationMixer,BufferAttribute,CanvasTexture,Color,DoubleSide,Group,LoopOnce,LoopRepeat,Matrix4,Mesh,MeshStandardMaterial,PlaneGeometry,Skeleton,SkinnedMesh,SRGBColorSpace,mergeGeometries} from '../vendor/three.js?v=fbdbd1ff';
import {clamp} from './rng.js?v=fbdbd1ff';
const SKIN={fair:'#c98d63',wheat:'#b07248',tan:'#99603b',brown:'#7d4a2c',deep:'#5e3520'};
// parts: hair and extras by name prefix. legs: Shorts or Pants. top: jersey or kurta.
export const LOOKS={
 raju:{skin:'tan',hair:'Hair_Short',legs:'Shorts',extra:['Band_WristR'],height:1},meena:{skin:'wheat',hair:'Hair_Long',legs:'Pants',extra:[],height:.96},guddu:{skin:'brown',hair:'Hair_Curly',legs:'Shorts',extra:[],height:1.02},
 pinky:{skin:'fair',hair:'Hair_Bun',legs:'Pants',extra:['Face_Specs'],height:.95},babloo:{skin:'deep',hair:'Hair_Side',legs:'Pants',extra:['Hat_Cap'],height:1.04},chhotu:{skin:'wheat',hair:'Hair_Side',legs:'Shorts',extra:[],height:.88},
 r1:{skin:'wheat',hair:'Hair_Side',legs:'Pants',extra:[],height:1.02},r2:{skin:'brown',hair:'Hair_Short',legs:'Shorts',extra:['Face_Moustache'],height:1.03},r3:{skin:'fair',hair:'Hair_Long',legs:'Shorts',extra:['Band_WristL','Band_WristR'],height:.97},
 r4:{skin:'tan',hair:null,legs:'Pants',extra:['Hat_Turban','Face_Beard','Face_Moustache'],height:1.05},r5:{skin:'deep',hair:'Hair_Curly',legs:'Pants',extra:['Band_WristL'],height:1},r6:{skin:'wheat',hair:'Hair_Short',legs:'Shorts',extra:['Hat_Cap'],height:.98},r7:{skin:'brown',hair:'Hair_Bun',legs:'Pants',extra:[],height:.96},
 umpire:{skin:'tan',hair:'Hair_Side',hairColour:'#b9b4aa',legs:'Pants',top:'kurta',extra:['Face_Specs','Face_Moustache'],height:1.02},
 dadi:{skin:'wheat',hair:'Hair_Bun',hairColour:'#d6d2c8',legs:'Pants',top:'kurta',extra:['Shawl_','Face_Specs'],height:.9},aunty:{skin:'tan',hair:'Hair_Long',legs:'Pants',top:'kurta',extra:['Shawl_'],height:.96},uncle:{skin:'brown',hair:'Hair_Short',legs:'Pants',top:'kurta',extra:['Face_Moustache'],height:1},
 chaiwala:{skin:'deep',hair:'Hair_Short',legs:'Pants',extra:['Face_Moustache','Shawl_'],height:1},kid:{skin:'tan',hair:'Hair_Curly',legs:'Shorts',extra:[],height:.72},kid2:{skin:'fair',hair:'Hair_Long',legs:'Shorts',extra:[],height:.70},kid3:{skin:'brown',hair:'Hair_Side',legs:'Shorts',extra:['Hat_Cap'],height:.75},papa:{skin:'wheat',hair:'Hair_Side',legs:'Pants',extra:['Face_Specs'],height:1.03}
};
export const RIVAL_LOOKS=['r1','r2','r3','r4','r5','r6','r7'];
const darker=(hex,k)=>'#'+new Color(hex).multiplyScalar(k).getHexString();
export function createPeople(gltf){
 gltf.scene.updateMatrixWorld(true);const meshes=[];let source=null;
 gltf.scene.traverse(o=>{if(o.isSkinnedMesh){meshes.push(o);source??=o.skeleton;}});
 const inverses=source.boneInverses,order=source.bones.map(b=>b.name),bones=new Group();
 for(const b of source.bones)if(!b.parent?.isBone)bones.add(b.clone(true));
 const part=o=>{let p=o;while(p&&!/^(Body|Kurta|Shawl|Band|Shorts|Pants|Head|Hair|Hat|Face|Bat)/.test(p.name))p=p.parent;return p?.name??o.name;};
 const pieces=meshes.map(m=>({name:part(m),mesh:m,role:m.material.name})),built=new Map(),clips=new Map(gltf.animations.map(a=>[a.name,a]));
 const wanted=(name,look)=>{
  if(name.startsWith('Bat'))return false;
  if(name.startsWith('Head_'))return true;
  if(look.hair&&name.startsWith(look.hair))return !(name.startsWith('Hair_SideQuiff')&&look.extra.includes('Hat_Cap'))&&!(look.hair==='Hair_Side'&&name.startsWith('Hair_Side')&&false);
  if(look.top==='kurta'){if(/^Body_(Shirt|Stripe|Cuff)/.test(name))return false;if(name.startsWith('Kurta_'))return true;}
  if(name.startsWith('Body_')||name.startsWith(look.legs+'_')||name==='Shorts_Seat')return true;
  return look.extra.some(e=>name.startsWith(e));
 };
 function shape(key,list){
  if(built.has(key))return built.get(key);
  const geos=[],ranges=[];let at=0;
  for(const p of list){const g=p.mesh.geometry.clone();for(const k of Object.keys(g.attributes))if(!['position','normal','skinIndex','skinWeight'].includes(k))g.deleteAttribute(k);
   for(const[k,Type]of[['skinIndex',Uint16Array],['skinWeight',Float32Array]]){const a=g.attributes[k],out=new Type(a.count*4);for(let i=0;i<a.count;i++)for(let j=0;j<4;j++)out[i*4+j]=a.getComponent(i,j);g.setAttribute(k,new BufferAttribute(out,4));}
   const n=g.attributes.position.count;ranges.push({role:p.role,from:at,to:at+n});at+=n;geos.push(g);}
  const geometry=mergeGeometries(geos,false);geometry.computeBoundingSphere();built.set(key,{geometry,ranges});return built.get(key);
 }
 const paint=(geometry,ranges,colours)=>{const c=new Color(),n=geometry.attributes.position.count,a=geometry.attributes.color?.array??new Float32Array(n*3);for(const r of ranges){c.set(colours[r.role]??'#888');for(let i=r.from;i<r.to;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}}if(geometry.attributes.color)geometry.attributes.color.needsUpdate=true;else geometry.setAttribute('color',new BufferAttribute(a,3));};
 const cloth=new MeshStandardMaterial({vertexColors:true,roughness:.78,name:'People'}),bats=pieces.filter(p=>p.name.startsWith('Bat'));
 class Person{
  constructor(lookId,{colour='#2b72b8',trim='#ffd36b',number=null,name='',shadow=true}={}){
   this.look=LOOKS[lookId];this.lookId=lookId;this.root=new Group();this.root.name=name||lookId;const armature=bones.clone(true);this.root.add(armature);
   const named={};armature.traverse(o=>{if(o.isBone)named[o.name]=o;});this.bones=named;this.skeleton=new Skeleton(order.map(n=>named[n]),inverses.map(m=>m.clone()));
   const base=shape(lookId,pieces.filter(p=>wanted(p.name,this.look)));this.ranges=base.ranges;const geometry=base.geometry.clone();
   this.mesh=new SkinnedMesh(geometry,cloth);this.mesh.castShadow=shadow;this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.root.add(this.mesh);this.mesh.bind(this.skeleton,new Matrix4());
   this.root.scale.setScalar(this.look.height);this.number=number;this.dress(colour,trim);
   this.mixer=new AnimationMixer(armature);this.actions={};this.current=null;this.after=null;this.mixer.addEventListener('finished',e=>{if(e.action===this.actions[this.current]&&this.after){const next=this.after;this.after=null;this.play(next,{fade:.25});}});
   if(number!==null)this.addNumber(number,name,trim);
  }
  dress(colour,trim){
   this.colour=colour;this.trim=trim;const l=this.look,shirt=l.top==='kurta'?colour:colour;
   paint(this.mesh.geometry,this.ranges,{Skin:SKIN[l.skin],Jersey:shirt,Trim:trim,Trousers:l.top==='kurta'?'#d9cfb8':darker(colour,.34),Shoes:'#e9e4d8',Sole:'#5a5750',Hair:l.hairColour??'#1b1410',EyeWhite:'#f4efe4',EyeDark:'#1a100c',Mouth:darker(SKIN[l.skin],.42),Accent:l.accent??trim});
  }
  addNumber(number,name,trim){
   const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');x.textAlign='center';x.fillStyle=trim;x.font='700 54px Fredoka, sans-serif';x.fillText(name.toUpperCase().slice(0,8),128,56);x.font='700 178px Fredoka, sans-serif';x.fillText(String(number),128,216);
   const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;map.anisotropy=4;const g=new PlaneGeometry(.29,.29,8,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i)/.20;p.setXYZ(i,Math.sin(a)*.2,p.getY(i)+1.268,Math.cos(a)*.1335-.009);}
   g.computeVertexNormals();const spine=order.indexOf('Spine');g.applyMatrix4(inverses[spine]);const decal=new Mesh(g,new MeshStandardMaterial({map,transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));this.bones.Spine.add(decal);this.decal=decal;
  }
  giveBat(skin){
   if(!this.bat){this.bat=new Group();for(const p of bats){const s=shape('bat-'+p.role,[p]),m=new SkinnedMesh(s.geometry,new MeshStandardMaterial({roughness:.55}));m.userData.role=p.role;m.castShadow=true;m.frustumCulled=false;this.bat.add(m);m.bind(this.skeleton,new Matrix4());}this.root.add(this.bat);}
   const looks={classic:['#c58d4b','#26352f'],tape:['#d9c7a2','#a3221c'],neon:['#23307e','#38d6ff'],truck:['#e0562b','#1d8a63'],gold:['#e3b341','#4a1d1d']}[skin]??['#c58d4b','#26352f'];
   for(const m of this.bat.children){const wood=m.userData.role==='BatWood';m.material.color.set(looks[wood?0:1]);m.material.metalness=skin==='gold'&&wood?.55:0;m.material.roughness=skin==='gold'?.3:.55;m.material.emissive.set(skin==='neon'?'#16207a':'#000');}
   this.bat.visible=true;return this;
  }
  hideBat(){if(this.bat)this.bat.visible=false;return this;}
  play(name,{once=false,fade=.18,speed=1,then=null,from=0,force=false}={}){
   const clip=clips.get(name);if(!clip)throw Error('No animation '+name);
   if(this.current===name&&!once&&!force){this.actions[name].setEffectiveTimeScale(speed);return this.actions[name];}
   const next=this.actions[name]??=this.mixer.clipAction(clip),previous=this.actions[this.current];
   next.stopFading();next.reset();next.setLoop(once?LoopOnce:LoopRepeat,once?1:Infinity);next.clampWhenFinished=once;next.setEffectiveTimeScale(speed).setEffectiveWeight(1);next.time=from;next.play();
   if(previous&&previous!==next){if(fade>0)next.crossFadeFrom(previous,fade,false);else previous.stop();}
   this.current=name;this.after=then;return next;
  }
  // Walk or run at the speed it is really moving, facing where it goes.
  stride(speed,bat=false){const gait=bat?'RunBat':speed>1.5?'Run':'Walk';this.play(gait,{fade:.12,speed:clamp(speed/(gait==='Walk'?1.35:3.1),.45,2.3)});}
  face(angle,dt,rate=11){const r=this.root.rotation,d=Math.atan2(Math.sin(angle-r.y),Math.cos(angle-r.y));r.y+=d*(1-Math.exp(-rate*dt));}
  place(x,z,angle=null){this.root.position.set(x,this.root.position.y,z);if(angle!==null)this.root.rotation.y=angle;return this;}
  update(dt){this.mixer.update(dt);}
  hand(side,out){this.root.updateMatrixWorld(true);return this.bones['Hand'+side].getWorldPosition(out);}
 }
 return{create:(look,options)=>new Person(look,options),clips};
}
export const FACE_BATTER=Math.PI,FACE_BOWLER=0;
export const headingTo=(dx,dz)=>Math.atan2(-dx,-dz);
