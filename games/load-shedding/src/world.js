// Shanti Sadan as you see it: rooms, rain, lamps and neighbours. It only draws; the rules live in shared/.
import {WebGLRenderer,Scene,PerspectiveCamera,Color,Fog,Group,Mesh,InstancedMesh,Points,PointsMaterial,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,MeshBasicMaterial,ShaderMaterial,SpotLight,Sprite,SpriteMaterial,PlaneGeometry,BoxGeometry,SphereGeometry,Object3D,AdditiveBlending,DoubleSide,PCFShadowMap,NoToneMapping,LinearSRGBColorSpace,Vector3,Matrix4,mergeGeometries} from '../vendor/three.js?v=c4be09a9';
import {free,CEIL,ROOMS,WALLS,LOWS,OPENINGS,PROPS,SPOTS,BULBS,ALTAR,METER,cell,sees} from './shared/house.js?v=c4be09a9';
import {surfaces,signs,pictures,beam,glow,dice} from './textures.js?v=c4be09a9';
import {bakePlan,lit,U} from './light.js?v=c4be09a9';
import {Kit} from './build.js?v=c4be09a9';
import {furnish,HATCH} from './furniture.js?v=c4be09a9';
import {Person,itemMesh,eyeMat} from './people.js?v=c4be09a9';
import {hairMap} from './faces.js?v=c4be09a9';
import {Woman,Haunting} from './spirit.js?v=c4be09a9';
import {torchHand,claw} from './hands.js?v=c4be09a9';
import {ease} from './glide.js?v=c4be09a9';
import {Lens} from './lens.js?v=c4be09a9';
export const QUALITY={high:{ratio:1.6,shadow:1024,others:2,samples:4,tex:512,rain:520},medium:{ratio:1.15,shadow:1024,others:1,samples:2,tex:512,rain:360,body:.8},low:{ratio:1,out:1.5,grain:.5,shadow:512,others:0,samples:0,tex:256,rain:200,body:.6}};
const PAINT={T:['#6f4d38','#c7ae7e'],K:['#c9cdbd','#b7bd9f'],J:['#5d7a5e','#d0a890'],S:['#4c6f86','#c3c9ba'],P:['#a7482a','#dc9a4a'],W:['#6d756c','#949a8e'],M:['#4c5a55','#9aa394'],L:['#6b5746','#8f7d66'],D:['#5c8591','#c2cfca'],C:['#7a6a3a','#cdb97c'],R:['#4d2630','#8a5b58'],N:['#a97a85','#d3b9ad'],h:['#3e706c','#d2c193'],c:['#3e706c','#d2c193'],'#':['#5e574a','#6d6556']};
const FLOOR={T:['wood','#8e6b4c'],K:['tile','#a8a48d'],J:['tile','#a7705a'],S:['stone','#8f8c7c'],P:['tile','#b88a5a'],W:['stone','#6f7770'],M:['stone','#73776c'],L:['stone','#6c6252'],D:['stone','#7f8a86'],C:['tile','#9c8f63'],R:['wood','#6b4a40'],N:['tile','#a18a8c']};
const ONE=new Vector3(1,1,1);
export class World{
 constructor(canvas,quality='high',{calm=false}={}){
  this.q=QUALITY[quality];this.calm=calm;const r=this.renderer=new WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});r.toneMapping=NoToneMapping;r.outputColorSpace=LinearSRGBColorSpace;r.shadowMap.enabled=true;r.shadowMap.type=PCFShadowMap;
  this.scene=new Scene();this.scene.background=new Color('#03060a');this.scene.fog=new Fog('#04080b',9,34);this.camera=new PerspectiveCamera(72,1,.05,60);this.scene.add(this.camera);this.lens=new Lens(r,this.q.samples);
  this.scale=1;this.people=new Map();this.time=0;this.power=1;this.powerTo=1;this.bolt=0;this.nextBolt=14;this.kick=new Vector3();this.rattle=[];this.dim=0;
 }
 async build(step=()=>{}){
  const pause=()=>new Promise(r=>setTimeout(r));step(.1);const tex=surfaces(this.q.tex);U.uGrime.value=tex.plaster;await pause();step(.35);bakePlan();await pause();step(.55);
  const ROUGH={plaster:.93,tile:.42,stone:.5,wood:.72,cloth:.97,metal:.48,plain:.62},BUMP={plaster:1.6,tile:1.2,stone:2.2,wood:1.2,cloth:.8,metal:.5,plain:.2};this.mat={};
  for(const k of Object.keys(ROUGH))this.mat[k]=lit(new MeshStandardMaterial({map:tex[k],vertexColors:true,roughness:ROUGH[k],metalness:k==='metal'?.25:0,bumpMap:this.q.tex>300?tex[k]:null,bumpScale:BUMP[k]}),{grime:k==='plaster'?.75:k==='stone'||k==='tile'?.4:0});
  this.mat.hair=lit(new MeshStandardMaterial({map:hairMap(this.q.tex/2),vertexColors:true,roughness:.42}));this.mat.eye=eyeMat();
  this.pics=pictures();this.board=signs();this.mat.pic=lit(new MeshStandardMaterial({map:this.pics.map,vertexColors:true,roughness:.7}));this.mat.sign=lit(new MeshStandardMaterial({map:this.board.map,vertexColors:true,roughness:.8}));this.glow=glow();
  this.scene.add(this.shell());await pause();step(.75);const k=new Kit();furnish(k,PROPS);this.decor(k);this.scene.add(k.group(this.mat));await pause();step(.88);
  this.doors();this.hatches();this.lamps();this.rainfall();this.sheets();this.torches();this.grille();this.fuseLamps();this.extras();step(1);
 }
 shell(){
  const k=new Kit(),H=CEIL;
  // Walls, metre by metre, painted differently on each side.
  for(const w of WALLS){const along=w.axis==='z',a=along?w.z0+.08:w.x0+.08,b=along?w.z1-.08:w.x1-.08,at=along?(w.x0+w.x1)/2:(w.z0+w.z1)/2;
   for(let i=Math.round(a);i<Math.round(b);i++){const lo=i-(i===Math.round(a)?.08:0),hi=i+1+(i===Math.round(b)-1?.08:0),mid=(lo+hi)/2,A=along?cell(at-.5,i+.5):cell(i+.5,at-.5),B=along?cell(at+.5,i+.5):cell(i+.5,at+.5);
    for(const [part,y,h]of[[0,.575,1.15],[1,(1.15+H)/2,H-1.15]]){const paint=(nx,ny,nz)=>{const s=along?nx:nz;return PAINT[s<-.5?A:s>.5?B:'h'][part];};along?k.box('plaster',paint,at,y,mid,.16,h,hi-lo):k.box('plaster',paint,mid,y,at,hi-lo,h,.16);}
    const strip=(s,room)=>{if(room==='#')return;along?k.box('wood','#33241a',at+s*.088,.06,mid,.02,.12,hi-lo):k.box('wood','#33241a',mid,.06,at+s*.088,hi-lo,.12,.02);k.box('plain','#2b2a26',along?at+s*.083:mid,1.15,along?mid:at+s*.083,along?.008:hi-lo,.025,along?hi-lo:.008);};strip(-1,A);strip(1,B);}}
  for(const w of LOWS){const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2,sx=w.x1-w.x0,sz=w.z1-w.z0;k.box('plaster','#3e706c',x,.4,z,sx,.8,sz);k.box('stone','#8d8b7f',x,.83,z,sx+.1,.07,sz+.1);}
  for(const [x,z]of[[8,8],[22,8],[8,14],[22,14],[11.5,8],[18.5,8],[11.5,14],[18.5,14],[14,8],[16,8],[14,14],[16,14],[8,10],[8,12],[22,10],[22,12]]){k.tube('wood','#4a3222',x,1.65,z,.07,.085,2.5,8);k.box('wood','#4a3222',x,2.72,z,.26,.12,.26);k.box('stone','#77756b',x,.86,z,.24,.1,.24);}
  // Lintels, frames and signs.
  for(const o of OPENINGS){const z=o.axis==='z',[A,B]=o.rooms,paint=(nx,ny,nz)=>{const s=z?nx:nz;return PAINT[s<-.5?A:s>.5?B:'h'][1];};z?k.box('plaster',paint,o.x,2.53,o.z,.16,.74,1):k.box('plaster',paint,o.x,2.53,o.z,1,.74,.16);
   for(const s of[-1,1])z?k.box('wood','#432c1c',o.x,1.08,o.z+s*.45,.22,2.16,.07):k.box('wood','#432c1c',o.x+s*.45,1.08,o.z,.07,2.16,.22);z?k.box('wood','#432c1c',o.x,2.18,o.z,.22,.08,.98):k.box('wood','#432c1c',o.x,2.18,o.z,.98,.08,.22);z?k.box('stone','#77756b',o.x,.012,o.z,.24,.024,.9):k.box('stone','#77756b',o.x,.012,o.z,.9,.024,.24);
   [[A,-1],[B,1]].forEach(([from,s])=>{const to=s<0?B:A;if(!ROOMS[to].sign)return;const uv=this.board.uv[to];z?k.card('sign','#fff',o.x+s*.095,2.5,o.z,1.12,.36,uv,0,s*Math.PI/2):k.card('sign','#fff',o.x,2.5,o.z+s*.095,1.12,.36,uv,0,s>0?0:Math.PI);});}
  for(const [r,[kind,c]]of Object.entries(FLOOR)){const [x0,z0,x1,z1]=ROOMS[r].box;k.box(kind,c,(x0+x1)/2,-.05,(z0+z1)/2,x1-x0,.1,z1-z0);k.box('plaster','#a89d86',(x0+x1)/2,H+.05,(z0+z1)/2,x1-x0,.1,z1-z0);for(let i=1;i<Math.round((x1-x0)/1.4);i++)k.box('wood','#3b281b',x0+i*1.4,H-.07,(z0+z1)/2,.12,.14,z1-z0);}
  for(const [x0,z0,x1,z1]of[[6,6,24,8],[6,14,24,16],[6,8,8,14],[22,8,24,14]]){k.box('tile','#a3785c',(x0+x1)/2,-.05,(z0+z1)/2,x1-x0,.1,z1-z0);k.box('wood','#5a4431',(x0+x1)/2,H+.05,(z0+z1)/2,x1-x0,.1,z1-z0);const long=x1-x0>z1-z0,n=long?x1-x0:z1-z0;for(let i=0;i<=n;i++)long?k.box('wood','#3b281b',x0+i,H-.05,(z0+z1)/2,.09,.12,z1-z0):k.box('wood','#3b281b',(x0+x1)/2,H-.05,z0+i,x1-x0,.12,.09);}
  k.box('stone','#6e746c',15,-.09,11,14,.1,6);
  // The floors above, seen from the courtyard.
  const r=dice(9);for(const [axis,at,a,b,s]of[['x',8,8,22,1],['x',14,8,22,-1],['z',8,8,14,1],['z',22,8,14,-1]])for(let f=0;f<2;f++){const y=CEIL+.1+f*3,put=(kind,c,u,yy,off,w,h,d)=>axis==='x'?k.box(kind,c,u,yy,at-s*off,w,h,d):k.box(kind,c,at-s*off,yy,u,d,h,w),m=(a+b)/2,n=b-a;
   put('plaster','#8f8a70',m,y+1.55,.95,n+2.2,3,.12);put('stone','#77756b',m,y+.02,.45,n+1.1,.14,1.1);put('wood','#3b281b',m,y+1.02,0,n+.1,.06,.08);for(let i=0;i<=n*3;i++)put('wood','#4a3222',a+i/3,y+.55,0,.035,.92,.035);for(let i=0;i<=n;i+=3.5)put('wood','#4a3222',a+i,y+1.5,0,.12,2.9,.12);
   for(let i=1;i<n;i+=2.2){const d=r()<.5;put('plain','#070a0b',a+i,y+(d?1.1:1.45),.88,.8,d?2:1,.03);put('wood','#4a3222',a+i,y+(d?2.13:1.98),.87,.92,.07,.05);if(r()<.4)put('cloth',['#8a3b3f','#c7b98f','#466a72','#77693d'][i*3%4|0],a+i+.9,y+.72,-.05,.7,.66,.02);}}
  return k.group(this.mat);
 }
 decor(k){
  const pic=(key,x,y,z,w,h,ry)=>{k.at(0,0).card('pic','#fff',x,y,z,w,h,this.pics.uv[key],0,ry);const f=.03,s=Math.abs(Math.sin(ry))>.5;k.box('wood','#241509',x-(s?Math.sin(ry)*.012:0),y,z-(s?0:Math.cos(ry)*.012),s?.02:w+f*2,h+f*2,s?w+f*2:.02);};const E=Math.PI/2;
  pic('a',19.4,1.75,.1,.42,.42,0);pic('b',18.7,1.8,.1,.42,.42,0);pic('c',15.1,1.75,1.4,.46,.46,E);pic('calendar',21.9,1.7,3,.4,.4,-E);pic('board',26,1.72,.1,2.3,1.1,0);pic('backdrop',18.5,1.35,21.9,2.6,2.3,Math.PI);pic('god',.1,1.95,8.5,.9,.9,E);pic('calendar',9.6,1.7,21.9,.42,.42,Math.PI);pic('notice',5.91+.18,1.6,9.6,.46,.46,E);pic('notice',20.2,1.6,6.1,.46,.46,0);pic('a',29.9,1.8,20.6,.36,.36,-E);pic('c',24.6,1.75,16.1,.44,.44,0);pic('tv',21.33,.8,4.3,.52,.44,-E);
  // Things left about.
  k.box('cloth','#6d2b34',18.2,.012,2.6,2.6,.014,1.7);k.box('cloth','#4a3a5a',26.2,.012,18.9,2.8,.014,2);k.box('cloth','#6e2a26',3.2,.012,8.6,2,.014,1.5);k.box('cloth','#59503f',12.9,.07,18.2,.75,.12,1.7,0,.2);
  k.tube('metal','#c9a24d',2.2,2.35,8.5,.02,.11,.16,14);k.tube('cloth','#a3271b',2.2,2.64,8.5,.008,.008,.5,5);
  for(let i=0;i<7;i++)k.ball('plain',['#a63d45','#466a72','#d5a137'][i%3],24.4+((i*37)%50)/14,.07,17.3+((i*53)%40)/14,.06);
  for(let i=0;i<12;i++)k.box('metal','#a8894a',12.6+(i%6)*.16,1.65-Math.floor(i/6)*.28,21.86,.035,.12,.02);k.box('wood','#4a3222',13,1.6,21.9,1.15,.7,.03);
  k.tube('metal','#8c8f88',16.6,.95,20.7,.012,.012,1.9,6);k.tube('metal','#2a2f30',16.6,1.85,20.6,.2,.09,.24,14,1.2,.4);k.tube('cloth','#3a3f40',7.1,2.55,16.8,.006,.006,.01);
  for(const z of[18.2,19.8]){k.tube('cloth','#a59768',4.6,2.16,z,.006,.006,6,4,0,0,E);}
  for(const [x,z]of[[7,6.4],[23,6.4],[7,15.6]])k.box('metal','#2a2f30',x+.6,2.5,z,.02,.02,.02);
  k.tube('metal','#6d3b28',6.2,1.45,6.9,.04,.04,2.9,8);k.tube('metal','#6d3b28',23.8,1.45,15.3,.04,.04,2.9,8);k.tube('plain','#8f3a2e',9.2,.3,13.4,.16,.12,.3,12);
  for(let i=0;i<9;i++){k.box('plain','#cbbf9e',9+((i*61)%140)/10,.006,6.6+((i*29)%12)/10+(i%2?8:0),.2,.004,.28,0,i);}
 }
 doors(){
  const k=new Kit();k.box('wood','#5b3b25',.45,1.05,0,.88,2.08,.045);for(const y of[.5,1.55])k.box('wood','#472c1a',.45,y,.028,.62,.78,.02),k.box('wood','#472c1a',.45,y,-.028,.62,.78,.02);const wood=k.parts.get('wood');this.leafs=OPENINGS.filter(o=>!o.rooms.includes('L')).map((o,i)=>{const in0=o.rooms[0]!=='h',s=in0?-1:1;const hinge=o.axis==='z'?[o.x,o.z-.44]:[o.x-.44,o.z],shut=o.axis==='z'?-Math.PI/2:0,open=o.axis==='z'?shut+s*2.8:shut-s*2.8;return{x:hinge[0],z:hinge[1],a:open,shut,o};});
  this.leaf=new InstancedMesh(mergeGeometries(wood),this.mat.wood,this.leafs.length);this.leaf.castShadow=this.leaf.receiveShadow=true;this.leaf.frustumCulled=false;const d=new Object3D();this.leafs.forEach((l,i)=>{d.position.set(l.x,0,l.z);d.rotation.set(0,l.a,0);d.updateMatrix();this.leaf.setMatrixAt(i,d.matrix);});this.scene.add(this.leaf);
 }
 swing(i,by){const l=this.leafs[i],d=new Object3D();d.position.set(l.x,0,l.z);d.rotation.set(0,l.a+(l.shut-l.a)*by,0);d.updateMatrix();this.leaf.setMatrixAt(i,d.matrix);this.leaf.instanceMatrix.needsUpdate=true;}
 hatches(){
  const g=new BoxGeometry(.42,.24,.05),c=new Float32Array(g.attributes.position.count*3).fill(1);g.setAttribute('color',new Float32BufferAttribute(c,3));this.hatch=new InstancedMesh(g,this.mat.wood,SPOTS.length);this.hatch.castShadow=true;this.hatch.receiveShadow=true;this.hatch.frustumCulled=false;this.knob=new InstancedMesh(new SphereGeometry(.022,8,6),new MeshStandardMaterial({color:'#e2b75c',roughness:.25,metalness:.7,emissive:'#5a3a10',emissiveIntensity:.35}),SPOTS.length);this.knob.frustumCulled=false;this.slide=SPOTS.map(()=>0);this.want=SPOTS.map(()=>0);
  SPOTS.forEach((s,i)=>{this.hatch.setColorAt(i,new Color(HATCH[s.prop.k][1]).multiplyScalar(1.12));this.place(i);});this.scene.add(this.hatch,this.knob);
  this.bundles=SPOTS.map(()=>null);
 }
 place(i){const s=SPOTS[i],p=s.prop,o=this.slide[i],d=new Object3D(),out=p.d/2+.012+o*.2,y=HATCH[p.k][0];d.position.set(p.x+p.fx*out,y,p.z+p.fz*out);d.rotation.y=Math.atan2(p.fx,p.fz);d.rotateX(o*.35);d.updateMatrix();this.hatch.setMatrixAt(i,d.matrix);d.position.set(p.x+p.fx*(out+.04),y,p.z+p.fz*(out+.04));d.updateMatrix();this.knob.setMatrixAt(i,d.matrix);this.hatch.instanceMatrix.needsUpdate=this.knob.instanceMatrix.needsUpdate=true;}
 lamps(){
  const k=new Kit(),pos=[],col=[];for(const [x,z,,,hue]of BULBS){k.at(x,z);k.tube('plain','#15181a',0,CEIL-.2,0,.006,.006,.4,4);if(hue==='tube'){k.box('metal','#a9b0ac',0,CEIL-.36,0,1.2,.05,.09);}else{k.tube('metal','#22282a',0,CEIL-.42,0,.03,.045,.08,8);k.tube('metal','#2f4f49',0,CEIL-.42,0,.05,.19,.1,14,0,0,0,true);}const c=hue==='warm'?[1,.62,.28]:hue==='tube'?[.75,1,.92]:[1,.16,.08];for(const o of hue==='tube'?[-.38,0,.38]:[0]){pos.push(x+o,CEIL-(hue==='tube'?.4:.5),z);col.push(...c);}}
  const g=k.group(this.mat,{cast:false});this.scene.add(g);this.bulbMat=[];const hot=new Kit();for(const [x,z,,,hue]of BULBS){hot.at(x,z);hue==='tube'?hot.box(hue,'#fff',0,CEIL-.4,0,1.1,.035,.035):hot.ball(hue,'#fff',0,CEIL-.5,0,.05);}
  this.hot={warm:new MeshBasicMaterial({color:new Color(3,1.9,.8)}),tube:new MeshBasicMaterial({color:new Color(2,2.7,2.4)}),red:new MeshBasicMaterial({color:new Color(3,.4,.2)})};this.hotBase=Object.fromEntries(Object.entries(this.hot).map(([a,m])=>[a,m.color.clone()]));this.scene.add(hot.group(this.hot,{cast:false,receive:false}));
  const b=new BufferGeometry();b.setAttribute('position',new Float32BufferAttribute(pos,3));b.setAttribute('color',new Float32BufferAttribute(col,3));this.halo=new Points(b,new PointsMaterial({map:this.glow,size:1.7,vertexColors:true,transparent:true,opacity:.6,blending:AdditiveBlending,depthWrite:false,fog:false}));this.scene.add(this.halo);
  this.flame=new Sprite(new SpriteMaterial({map:this.glow,blending:AdditiveBlending,depthWrite:false,transparent:true}));this.flame.position.set(.62,.86,8.5);this.flame.visible=false;const d=new Kit();d.tube('metal','#c9a24d',.62,.73,8.5,.1,.05,.06,14);d.tube('metal','#c9a24d',.62,.69,8.5,.06,.08,.03,14);this.scene.add(this.flame,d.group(this.mat));
 }
 rainfall(){
  const n=this.q.rain,p=[],q=[],r=dice(4);for(let i=0;i<n;i++){const x=8.1+r()*13.8,z=8.1+r()*5.8,y=r()*9,s=7+r()*3;for(const [a,b]of[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){p.push(x,y,z);q.push(a,b,s);}}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('info',new Float32BufferAttribute(q,3));this.rainMat=new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,uniforms:{time:U.uTime,moon:U.uMoon},vertexShader:'attribute vec3 info;uniform float time;varying float a;void main(){vec3 p=position;p.y=mod(p.y-time*info.z,9.);vec4 v=viewMatrix*vec4(p,1.);v.x+=info.x*.0045;v.y+=info.y*.34;a=info.y*smoothstep(26.,4.,-v.z);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float moon;varying float a;void main(){gl_FragColor=vec4(vec3(.5,.65,.8)*a*(.1+moon*.22),1.);}'});this.rain=new Mesh(g,this.rainMat);this.rain.frustumCulled=false;this.scene.add(this.rain);
 }
 sheets(){
  this.cloths=[];const c=['#d9d4c6','#c3cdd0','#d9d4c6','#a9838a','#d0c6a8','#d9d4c6'];[[2.7,18.2],[4.6,18.2],[6.4,18.2],[2.9,19.8],[4.8,19.8],[6.5,19.8]].forEach(([x,z],i)=>{const g=new PlaneGeometry(1.5,1.65,9,7);g.translate(0,-.83,0);const col=new Color(c[i]),a=new Float32Array(g.attributes.position.count*3);for(let j=0;j<a.length;j+=3)col.toArray(a,j);g.setAttribute('color',new Float32BufferAttribute(a,3));const m=new Mesh(g,this.clothMat??=Object.assign(lit(this.mat.cloth.clone()),{side:DoubleSide}));m.position.set(x,2.15,z);m.castShadow=m.receiveShadow=true;m.base=g.attributes.position.array.slice();this.scene.add(m);this.cloths.push(m);});
 }
 torches(){
  const make=(shadow,size)=>{const l=new SpotLight('#ffdcae',0,20,.74,.6,1.15);l.castShadow=shadow;if(shadow){l.shadow.mapSize.set(size,size);l.shadow.bias=-.0025;l.shadow.normalBias=.02;l.shadow.camera.near=.12;l.shadow.camera.far=17;l.map=this.beamMap;}this.scene.add(l,l.target);return l;};
  this.beamMap=beam();this.mine=make(true,this.q.shadow);this.theirs=[];for(let i=0;i<2;i++)this.theirs.push(make(i<this.q.others,512));this.hand=new Vector3(0,0,-1);
 }
 grille(){const k=new Kit();for(let i=0;i<7;i++)k.tube('metal','#4a3a30',0,1.05,-.42+i*.14,.013,.013,2.1,6);for(const y of[.12,1.05,2.02])k.box('metal','#4a3a30',0,y,0,.035,.05,.92);k.box('metal','#8a6d35',.02,1.05,.36,.07,.14,.09);this.gate=k.group(this.mat);this.gate.position.set(24,0,12.55);this.gateAt=0;this.gateTo=0;this.scene.add(this.gate);}
 fuseLamps(){this.pips=new Group();this.scene.add(this.pips);}
 setFuses(done,need){if(this.pips.children.length!==need){this.pips.clear();for(let i=0;i<need;i++){const m=new Mesh(new SphereGeometry(.022,10,8),new MeshBasicMaterial());m.position.set(29.42,1.72-Math.floor(i/4)*.16,9.42-(i%4)*.13);this.pips.add(m);}}this.pips.children.forEach((m,i)=>i<done?m.material.color.setRGB(2.6,1.3,.25):m.material.color.setRGB(.12,.03,.02));}
 extras(){
  const k=new Kit();for(const x of[-.06,.06]){k.box('plain','#7a4a2a',x,.02,0,.08,.03,.23,0,x*3);k.box('plain','#a3271b',x,.045,.04,.085,.02,.04,0,x*3);}this.slippers=Array.from({length:6},()=>{const kk=new Kit();for(const x of[-.06,.06]){kk.box('plain','#7a4a2a',x,.02,0,.08,.03,.23,0,x*3);kk.box('plain','#a3271b',x,.045,.04,.085,.02,.04,0,x*3);}const g=kk.group(this.mat);g.visible=false;this.scene.add(g);return g;});k.parts.clear();
  const d=this.q.body??1;this.woman=new Woman(this.mat,d);this.haunting=new Haunting(this.woman);this.scene.add(this.woman.root);
  // Somebody upstairs, seen only by lightning.
  this.watcher=new Woman(this.mat,.4,{shadow:true}).root;this.watcher.position.set(18.8,CEIL+.15,14.45);this.watcher.rotation.y=Math.PI;this.scene.add(this.watcher);
  this.near={};for(const k of['metal','plain','cloth','wood'])this.near[k]=new MeshBasicMaterial({map:this.mat[k].map,vertexColors:true,fog:false});this.fist=new Group();this.fist.position.set(.21,-.2,-.4);this.camera.add(this.fist);this.dress(0);
  this.grim=Object.fromEntries(['plain','cloth'].map(k=>[k,new MeshBasicMaterial({map:this.mat[k].map,vertexColors:true,fog:false,color:new Color(.3,.31,.33)})]));this.claws=[-1,1].map(s=>{const g=claw(s,this.grim);g.visible=false;this.camera.add(g);return g;});this.reach=0;this.carry=new Group();this.carry.position.set(-.22,-.2,-.45);this.camera.add(this.carry);
 }
 // The scene may be drawn small on a slow machine, but the last step, with its grain, is always drawn sharp.
 resize(w,h){this.w=w;this.h=h;const dpr=Math.min(devicePixelRatio||1,2),p=Math.min(dpr,this.q.ratio)*this.scale,o=Math.min(dpr,this.q.out??this.q.ratio),px=(v,k)=>Math.max(2,Math.round(v*k)),c=this.renderer.domElement;this.renderer.setPixelRatio(1);if(c.width!==px(w,o)||c.height!==px(h,o))this.renderer.setSize(px(w,o),px(h,o),false);this.lens.size(px(w,p),px(h,p));this.camera.aspect=w/h;this.camera.fov=w<h?84:72;this.camera.updateProjectionMatrix();}
 // Drop the picture size a little when frames are slow, and win it back when they are not.
 pacing(ms){this.slow=(this.slow??16)*.96+ms*.04;this.sinceScale=(this.sinceScale??0)+ms;if(this.sinceScale<2500||document.hidden)return;if(this.slow>24&&this.scale>.5){if(this.raised===this.scale)this.best=this.scale-.06;this.scale=Math.max(.5,this.scale-.12);this.sinceScale=0;this.resize(this.w,this.h);}else if(this.slow<18&&this.scale<(this.best??1)){this.scale=Math.min(this.best??1,this.scale+.06);this.sinceScale=-5000;this.raised=this.scale;this.resize(this.w,this.h);}}
 setPeople(list){for(const [seat,p]of this.people)if(!list.some(q=>q.seat===seat&&q.look===p.look&&q.name===p.name)){p.dispose();this.people.delete(seat);}for(const q of list)if(!this.people.has(q.seat)){const p=new Person(q.look,q.name,this.mat,this.glow,{detail:this.q.body??1});p.root.visible=false;this.scene.add(p.root);this.people.set(q.seat,p);}}
 setItem(holder,kind){if(holder.kind===kind)return;holder.kind=kind;const mesh=kind?itemMesh(kind,holder.hold?this.mat:this.near):null;if(holder.hold)holder.hold(mesh);else{holder.clear();if(mesh)holder.add(mesh);}}
 setSpots(list){list.forEach((s,i)=>{this.want[i]=s?1:0;const b=this.bundles[i];if(s===2&&!b){const k=new Kit();k.ball('cloth','#b0843c',0,0,0,.07,1.2,.7,1);const g=k.group(this.mat),p=SPOTS[i].prop;g.position.set(p.x+p.fx*(p.d/2+.16),HATCH[p.k][0]+.12,p.z+p.fz*(p.d/2+.16));this.scene.add(g);this.bundles[i]=g;}else if(s!==2&&b){this.scene.remove(b);this.bundles[i]=null;}});}
 strike(){this.bolt=1;this.nextBolt=16+Math.random()*30;this.watcher.visible=Math.random()<.4;return 600+Math.random()*2200;}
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
  this.nextBolt-=dt;let strike=0;if(this.nextBolt<0)strike=this.strike();this.bolt=Math.max(0,this.bolt-dt*1.7);const b=this.calm?this.bolt*.35:this.bolt*(this.bolt>.72||this.bolt<.5?1:.2);if(this.bolt<=0)this.watcher.visible=false;U.uMoon.value=.34+b*5.5;this.scene.background.setRGB(.012+b*.1,.02+b*.13,.032+b*.17);
  const lamp=s.lamp?(.86+.14*Math.sin(t*11)*Math.sin(t*6.7)):0;s.lampBlue?U.uLamp.value.setRGB(.16*lamp,.45*lamp,1.5*lamp):U.uLamp.value.setRGB(1.3*lamp,.62*lamp,.2*lamp);this.flame.visible=!!s.lamp;if(s.lamp){this.flame.material.color.setRGB(...(s.lampBlue?[.35,.8,2.4]:[2.2,1.1,.35]));this.flame.scale.set(.34+.03*Math.sin(t*13),.5+.08*Math.sin(t*9.3),1);}
  U.uAmb.value.setRGB(...(s.ghost?[.4,.58,.7]:[.026,.036,.05]));U.uEye.value.setRGB(...(s.haunt?[.85,.5,.44]:s.ghost?[.62,.86,1]:[.085*(this.bounce??0),.066*(this.bounce??0),.046*(this.bounce??0)]));
  for(let i=0;i<this.slide.length;i++)if(Math.abs(this.slide[i]-this.want[i])>.004){this.slide[i]+=(this.want[i]-this.slide[i])*Math.min(1,dt*7);this.place(i);}
  this.gateTo=s.shut?1:0;if(this.gateAt!==this.gateTo){this.gateAt+=Math.sign(this.gateTo-this.gateAt)*Math.min(Math.abs(this.gateTo-this.gateAt),dt*2.6);this.gate.position.z=12.55+.95*this.gateAt;}
  this.rattle=this.rattle.filter(r=>{r.t+=dt;this.swing(r.i,r.t<1.1?Math.abs(Math.sin(r.t*26))*.13*(1.1-r.t):0);return r.t<1.1;});
  for(const m of this.cloths){if(Math.hypot(m.position.x-this.camera.position.x,m.position.z-this.camera.position.z)>11)continue;const a=m.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){const y=-m.base[i+1],x=m.base[i];a[i+2]=(Math.sin(t*1.1+x*2.4+m.position.x*3)*.05+Math.sin(t*.53+m.position.z*5)*.08)*y;}m.geometry.attributes.position.needsUpdate=true;}
  const w=this.woman;if(w.mode==='scare'){this.scareT+=dt;const q=this.scareT;w.pose(dt,'lunge',Math.min(1,q*4));w.lunge(this.camera.position,this.camera.rotation.y,q*4.6,q>.16?.02:.004);}
  // Your hands, when they are not yours.
  this.reach+=((s.grab?1:0)-this.reach)*ease(9,dt);const on=!!s.claws;this.claws.forEach((g,i)=>{const e=i?1:-1;g.visible=on;if(on){const r=this.reach,b=Math.sin(t*1.7+i)*.008,j=Math.sin(t*13+i*2)*.004*(.3+r);g.position.set(e*(.27-r*.1)+j,-.27+b+r*.1,-.4-r*.16);g.rotation.set(.22+r*.32+b,e*(.2+r*.08),e*(-.28-r*.3));}});
  return strike;
 }
 // Your own torch lags a little behind your eyes, like a hand would.
 light(on,level,wobble,scare){
  const c=this.camera,to=new Vector3(0,0,-1).applyQuaternion(c.quaternion);this.hand.lerp(to,.22).normalize();// Pulled back from walls, and softened up close, so it never burns white against one.
  const h=this.hand,flat=Math.hypot(h.x,h.z)||1;let ahead=0;while(ahead<3.6&&free(c.position.x+h.x/flat*(ahead+.2),c.position.z+h.z/flat*(ahead+.2),.02))ahead+=.2;const o=new Vector3(.23,-.2,-Math.max(.06,Math.min(.62,ahead-.15))).applyQuaternion(c.quaternion);this.soft=(this.soft??1)+(Math.max(.13,Math.min(1,ahead/3.4))-(this.soft??1))*.12;level*=this.soft;this.mine.position.copy(c.position).add(o);this.mine.target.position.copy(c.position).addScaledVector(this.hand,6);if(scare){const f=new Vector3(0,0,-1).applyQuaternion(c.quaternion);this.hand.copy(f);this.mine.position.copy(c.position).addScaledVector(f,.05);this.mine.position.y-=.42;this.mine.target.position.copy(c.position).addScaledVector(f,.55);this.mine.target.position.y+=.06;}this.mine.intensity=scare?5.5:on?level*(wobble||1)*40:0;this.bounce=on||scare?level*(wobble||1):0;this.fist.visible=on&&!scare;const lum=.03+.42*U.uPower.value+.16*(on?1:0);for(const k in this.near)this.near[k].color.setRGB(lum,lum*.95,lum*.86);this.fist.position.y=-.2+Math.sin(this.time*1.6)*.003;
 }
 // Two of the nearest visible torches carried by others are real lights; the rest are only seen.
 borrow(list){list.sort((a,b)=>a.d-b.d);this.theirs.forEach((l,i)=>{const p=list[i];if(!p){l.intensity=0;return;}const dir=new Vector3(-Math.sin(p.yaw),-.1,-Math.cos(p.yaw));l.position.set(p.x+dir.x*.35,1.2,p.z+dir.z*.35);l.target.position.set(p.x+dir.x*6,.75,p.z+dir.z*6);l.intensity=26*p.flick;});}
 draw(){this.lens.u.time.value=this.time%1000;this.lens.render(this.scene,this.camera);}
}
