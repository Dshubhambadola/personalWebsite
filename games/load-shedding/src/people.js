// The six neighbours, and the face of the thing that borrows them.
import {Group,Sprite,SpriteMaterial,CanvasTexture,SRGBColorSpace,Mesh,CylinderGeometry,ShaderMaterial,AdditiveBlending,DoubleSide,Color,MeshBasicMaterial,SphereGeometry} from '../vendor/three.js?v=7f39fd82';
import {Kit} from './build.js?v=7f39fd82';
export const LOOKS=[
 {name:'Asha',job:'Tailor',skin:'#8d5b3d',hair:'#14100e',top:'#c08a2c',skirt:'#8a1f38',trim:'#d9aa45',drape:'#8a1f38',bun:true,colour:'#d8586f'},
 {name:'Ravi',job:'Night watchman',skin:'#6f4429',hair:'#120e0c',top:'#8d7a4c',legs:'#7b6a41',cap:'#6b5b36',belt:true,moustache:true,colour:'#d3b25a'},
 {name:'Meera',job:'Student',skin:'#a26c49',hair:'#17110e',top:'#2f5d8c',long:true,legs:'#d9d4c5',braids:true,scarf:'#e4dfd0',colour:'#63a0dc'},
 {name:'Joshi uncle',job:'Retired clerk',skin:'#94633f',hair:'#c9c5bb',top:'#ddd6c2',long:true,legs:'#ddd6c2',vest:'#5e2327',bald:true,glasses:true,colour:'#e3dcc7'},
 {name:'Farhan',job:'Mechanic',skin:'#7c4e31',hair:'#0f0c0b',top:'#5a6068',legs:'#23384f',bib:'#23384f',beard:true,colour:'#8d9bb0'},
 {name:'Lata tai',job:'Grandmother',skin:'#7f5135',hair:'#b9b4aa',top:'#4d6b56',skirt:'#6f8f74',trim:'#d8d0b4',drape:'#6f8f74',bun:true,hood:true,small:true,colour:'#8fc79a'}];
function part(materials,draw,x=0,y=0,z=0){const k=new Kit();draw(k);const g=k.group(materials);g.position.set(x,y,z);return g;}
const cone=new CylinderGeometry(1.05,.035,3.4,20,6,true);cone.rotateX(-Math.PI/2);cone.translate(0,0,-1.7);
const coneMat=new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,uniforms:{},vertexShader:'varying float d;varying vec3 n,v;void main(){d=-position.z/3.4;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying float d;varying vec3 n,v;void main(){float e=pow(abs(dot(n,v)),1.6);gl_FragColor=vec4(vec3(1.,.83,.58)*.085*e*pow(1.-d,1.7),1.);}'});
export class Person{
 constructor(look,name,materials,glow,{ghostly=false}={}){
  const L=LOOKS[look];this.look=look;this.root=new Group();this.body=new Group();this.root.add(this.body);if(L.small)this.body.scale.setScalar(.93);const m=materials;this.t=Math.random()*9;this.pace=0;this.yaw=0;
  const S=L.skin;
  this.torso=part(m,k=>{
   k.ball('cloth',L.top,0,1.27,0,.2,1.06,.92,.66,14);k.tube('cloth',L.top,0,1.05,0,.185,.165,.36,14);k.tube('plain',S,0,1.44,0,.052,.062,.12,10);
   if(L.long){k.tube('cloth',L.top,0,.72,0,.165,.235,.42,14);}
   if(L.skirt){k.tube('cloth',L.skirt,0,.5,0,.17,.27,.9,18);k.tube('cloth',L.trim,0,.075,0,.271,.277,.07,18);k.tube('cloth',L.skirt,0,.98,0,.178,.176,.12,14);k.box('cloth',L.drape,.03,1.2,.115,.13,.62,.035,-.12,0,.62);k.box('cloth',L.trim,-.03,1.21,.137,.028,.6,.012,-.12,0,.62);k.box('cloth',L.drape,-.12,1.05,-.155,.24,.72,.03,.08);k.box('cloth',L.trim,-.12,.69,-.14,.24,.05,.034,.08);}
   if(L.vest){k.ball('cloth',L.vest,0,1.265,-.004,.207,1.02,.9,.69,14);k.tube('cloth',L.vest,0,1.06,-.004,.194,.176,.34,14);k.box('cloth',L.top,0,1.17,.137,.075,.5,.1,-.02);for(let i=0;i<4;i++)k.ball('plain','#c9a24d',.05,1.3-i*.09,.186,.008);}
   if(L.bib){k.box('cloth',L.bib,0,1.13,.125,.25,.28,.03,-.08);k.tube('cloth',L.bib,0,.93,0,.186,.186,.16,14);for(const x of[-1,1])k.box('cloth',L.bib,x*.09,1.33,.02,.035,.05,.3,0,0,0);}
   if(L.belt){k.tube('plain','#2a1a10',0,.93,0,.182,.182,.05,14);k.box('metal','#c9a24d',0,.93,.17,.05,.045,.03);for(const x of[-1,1])k.box('cloth','#77673e',x*.085,1.26,.135,.09,.09,.02);}
   if(L.scarf){for(const x of[-1,1])k.box('cloth',L.scarf,x*.083,1.13,.163,.065,.5,.022,-.02,x*.3);k.ring('cloth',L.scarf,0,1.4,0,.1,.03,Math.PI/2);}
  });
  this.head=part(m,k=>{
   k.ball('plain',S,0,.12,0,.108,.92,1.18,.98,16);k.ball('plain',S,0,.06,.02,.078,.95,.9,.98,12);k.ball('plain',S,0,.112,.107,.018,.9,1.2,1,8);for(const x of[-1,1]){k.ball('plain',S,x*.1,.11,-.005,.022,.5,1.2,.9,8);k.ball('plain','#e6dfd2',x*.037,.132,.087,.0165,1.15,.72,.7,9);k.ball('plain','#120c0a',x*.037,.132,.0985,.0085,1,1,.6,8);k.box('plain',L.hair,x*.038,.158,.098,.04,.008,.012,0,0,x*-.1);}
   k.box('plain','#5b2a22',0,.05,.094,.044,.009,.012);
   if(L.bald){k.ball('plain',L.hair,0,.13,-.03,.112,1,.62,.95,14);k.ball('plain',S,0,.17,.004,.1,.94,.95,1,14);}
   else k.ball('plain',L.hair,0,.172,-.02,.117,1,.9,1.02,16);
   if(L.bun)k.ball('plain',L.hair,0,.16,-.135,.055);if(L.braids)for(const x of[-1,1]){for(let i=0;i<5;i++)k.ball('plain',L.hair,x*(.1+i*.004),.06-i*.055,-.03+i*.012,.031-i*.002);k.ball('cloth','#b8303a',x*.12,-.22,.03,.025);}
   if(L.cap){k.tube('cloth',L.cap,0,.235,-.01,.125,.115,.075,16);k.box('plain','#1b1410',0,.2,.115,.16,.012,.09,.22);k.ball('metal','#c9a24d',0,.235,.115,.016);}
   if(L.moustache)k.box('plain',L.hair,0,.072,.103,.075,.016,.014);if(L.beard){k.ball('plain',L.hair,0,.035,.028,.083,.95,.72,.95,12);k.box('plain',S,0,.078,.1,.04,.016,.012);}
   if(L.glasses)for(const x of[-1,1]){k.ring('metal','#1b1b1b',x*.038,.13,.104,.025,.003);k.box('metal','#1b1b1b',x*.083,.135,.055,.004,.004,.1);}
   if(L.hood){k.ball('cloth',L.drape,0,.165,-.035,.135,1,.98,1,14);k.box('cloth',L.drape,0,.02,-.115,.23,.26,.05,.1);k.ball('plain',S,0,.1,.052,.083,.95,1.02,.7,12);for(const x of[-1,1])k.ball('plain','#120c0a',x*.035,.128,.105,.01);k.ball('plain','#a3271b',0,.168,.108,.009);}
   if(L.skirt&&!L.hood)k.ball('plain','#a3271b',0,.172,.098,.009);
  },0,1.44,0);
  const arm=s=>{const g=part(m,k=>{k.ball('cloth',L.top,0,0,0,.062);k.tube('cloth',L.top,0,-.13,0,.056,.046,.26,10);});g.position.set(s*.215,1.35,0);const f=part(m,k=>{const c=L.long||L.belt?L.top:S;k.tube(c===S?'plain':'cloth',c,0,-.115,0,.043,.033,.23,10);k.ball('plain',S,0,-.262,.004,.036,.85,1.25,.7);},0,-.255,0);g.add(f);g.fore=f;return g;};
  this.left=arm(1);this.right=arm(-1);
  const leg=s=>{const g=part(m,k=>{if(!L.skirt){k.tube('cloth',L.legs,0,-.2,0,.082,.066,.42,10);}},s*.09,.88,0),f=part(m,k=>{if(!L.skirt)k.tube('cloth',L.legs,0,-.2,0,.066,.056,.4,10);k.box('plain','#2b1b13',0,-.415,.045,.085,.05,.23);},0,-.41,0);g.add(f);g.shin=f;return g;};
  this.legL=leg(1);this.legR=leg(-1);this.body.add(this.torso,this.head,this.left,this.right,this.legL,this.legR);this.skirt=!!L.skirt;
  this.torch=part(m,k=>{k.tube('metal','#9aa29d',0,0,0,.022,.022,.16,10,Math.PI/2);k.tube('metal','#b8beb9',0,0,.1,.038,.026,.05,12,Math.PI/2);},0,-.28,.05);this.right.fore.add(this.torch);
  this.lens=new Sprite(new SpriteMaterial({map:glow,color:new Color(1,.86,.62),blending:AdditiveBlending,depthWrite:false,transparent:true}));this.lens.position.set(0,0,.14);this.lens.scale.setScalar(.34);this.torch.add(this.lens);
  this.cone=new Mesh(cone,coneMat);this.cone.rotation.y=Math.PI;this.cone.position.z=.13;this.torch.add(this.cone);
  this.eyes=new Group();const em=new MeshBasicMaterial({color:new Color(3,.16,.05)});for(const x of[-1,1]){const e=new Mesh(new SphereGeometry(.013,8,6),em);e.position.set(x*.037,.132,.099);this.eyes.add(e);}this.head.add(this.eyes);this.eyes.visible=false;
  this.item=null;this.tag=tag(name,L.colour);this.tag.position.y=1.93;this.root.add(this.tag);this.name=name;
  if(ghostly)this.root.traverse(o=>{if(o.isMesh){o.castShadow=false;}});
 }
 hold(mesh){if(this.item){this.left.fore.remove(this.item);this.item=null;}if(mesh){mesh.position.set(0,-.3,.05);this.left.fore.add(mesh);this.item=mesh;}}
 animate(dt,speed,{torch=false,busy=false,seated=false,talk=0}={}){
  this.pace+=(speed-this.pace)*Math.min(1,dt*9);const v=this.pace,go=Math.min(1,v/1.6);this.t+=dt*(1.6+v*2.75);const s=Math.sin(this.t),c=Math.cos(this.t),run=Math.max(0,Math.min(1,(v-2.8)/1.2)),A=(.42+run*.34)*go;
  this.legL.rotation.x=-s*A;this.legR.rotation.x=s*A;this.legL.shin.rotation.x=Math.max(0,c)*A*1.35;this.legR.shin.rotation.x=Math.max(0,-c)*A*1.35;
  const breathe=Math.sin(this.t*.9)*.012*(1-go);this.torso.rotation.set(run*.16+go*.03+breathe,0,this.skirt?s*.03*go:0);this.head.rotation.set((busy?.34:0)-run*.08+breathe+talk*.05*Math.sin(this.t*9),Math.sin(this.t*.27)*.12*(1-go),0);this.body.position.y=Math.abs(c)*.03*go;
  this.left.rotation.set(this.item||busy?-.75:s*A*.85,0,.1);this.left.fore.rotation.x=this.item||busy?-1.0:-.16-run*1.1;
  this.right.rotation.set(torch?-.52+s*.03*go:busy?-.8:-s*A*.85,0,-.1);this.right.fore.rotation.x=torch?-.95:busy?-.9:-.16-run*1.1;this.torch.visible=torch;if(torch)this.torch.rotation.x=1.47;
 }
 dispose(){this.root.removeFromParent();this.root.traverse(o=>{if(o.isMesh&&o.geometry!==cone)o.geometry.dispose();});this.tag.material.map.dispose();}
}
export function tag(text,colour='#f2e6c8'){
 const c=document.createElement('canvas');c.width=320;c.height=72;const g=c.getContext('2d');g.font='38px "Mukta","Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='rgba(5,8,9,.85)';g.lineJoin='round';g.strokeText(text,160,38,300);g.fillStyle=colour;g.fillText(text,160,38,300);
 const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;const s=new Sprite(new SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(.96,.216,1);return s;
}
// Seen for about a second, very close.
export function scareFace(materials){
 return part(materials,k=>{const S='#b9b3a4',H='#070606';k.ball('plain',S,0,.02,0,.115,.86,1.5,.92,20);k.ball('plain',S,0,-.1,.02,.08,.85,1.25,.95,14);for(const x of[-1,1]){k.ball('plain','#050404',x*.042,.045,.083,.031,1,1.3,.65,14);k.ball('plain','#fffdf0',x*.042,.044,.102,.0052);k.box('plain','#8f897b',x*.05,-.045,.088,.012,.07,.012,.1,0,x*.3);}
  k.ball('plain','#090303',0,-.105,.082,.036,.92,1.75,.6,14);for(let i=0;i<7;i++){k.box('plain','#a79a7c',-.021+i*.007,-.056,.1,.005,.013+(i%3)*.004,.006);k.box('plain','#a79a7c',-.018+i*.006,-.152,.096,.004,.01+(i%2)*.005,.006);}
  k.ball('plain',H,0,.07,-.035,.135,1,1.25,.95,16);for(let i=0;i<34;i++){const a=-1.9+i/33*3.8,front=Math.abs(a)<.55;if(front&&i%2)continue;k.tube('plain',H,Math.sin(a)*.115,-.09+(front?.13:0),Math.cos(a)*.1-.005,.012,.003,front?.2:.52+((i*7)%5)*.05,5,0,0,Math.sin(a)*.06);}});
}
export function itemMesh(kind,materials){
 return part(materials,k=>{if(kind===1){k.box('plain','#d9d2bf',0,0,0,.05,.12,.045);k.box('metal','#b87333',0,.068,0,.03,.03,.03);k.box('metal','#b87333',0,-.068,0,.03,.03,.03);}
  else if(kind===3){k.ball('plain','#d9c93a',0,-.07,0,.034,1,1.15,1);for(let i=0;i<4;i++)k.tube('plain','#4e8a34',(i%2?1:-1)*.022,-.015+i*.026,0,.007,.003,.07,6,0,0,(i%2?1:-1)*1.1);k.tube('cloth','#1a1512',0,.03,0,.003,.003,.24,4);}
  else if(kind===4){k.box('plain','#a3271b',0,0,0,.055,.085,.024);k.box('plain','#e3c04a',0,.005,.013,.036,.036,.002);k.box('wood','#c9b48c',0,.055,0,.044,.03,.014);}});
}
