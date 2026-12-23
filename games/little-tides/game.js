import * as THREE from './vendor/three.module.js';
import {createAtmosphere} from './atmosphere.js';
import {buildVillage} from './village.js';
import {buildShellhaven} from './shellhaven.js';
import {createLighting,timeOfDay} from './lighting.js';
import {createConversations} from './conversations.js';
import {createSoundtrack,scores} from './soundtrack.js';
import {FISH,SPECIES,WEATHER,ZONES,fishArt,hearts,priceOf,weatherAt} from './fish.js';
import {BOTTLES,STORY,festivalReady,hintFor,upgradeSave} from './story.js';
import {createFishing} from './fishing.js';
import {createWater} from './water.js';
import {createLife} from './life.js';
import {bake} from './bake.js';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const renderer=new THREE.WebGLRenderer({canvas:$('#world'),antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
const scene=new THREE.Scene();scene.background=new THREE.Color('#80b6b1');scene.fog=new THREE.Fog('#a8c5b4',65,145);
let viewSize=32;const camera=new THREE.OrthographicCamera(-viewSize*innerWidth/innerHeight/2,viewSize*innerWidth/innerHeight/2,viewSize/2,-viewSize/2,.1,220);
const hemisphere=new THREE.HemisphereLight('#fff4cf','#537c77',1.9);scene.add(hemisphere);
const sun=new THREE.DirectionalLight('#ffdfaa',2.3);sun.position.set(-22,40,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:100});sun.shadow.normalBias=.035;scene.add(sun,sun.target);
const ink=new THREE.LineBasicMaterial({color:'#344b43',transparent:true,opacity:.8});
const mats={};function mat(c){return mats[c]??=new THREE.MeshStandardMaterial({color:c,roughness:.92});}
function mesh(geo,c,x=0,y=0,z=0,parent=scene){const m=new THREE.Mesh(geo,typeof c==='string'?mat(c):c);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);const p=geo.parameters||{};if((geo.type==='BoxGeometry'&&Math.max(p.width,p.height,p.depth)>1.2&&Math.min(p.width,p.height,p.depth)>.1)||(geo.type==='CylinderGeometry'&&Math.max(p.radiusTop,p.radiusBottom)>.9&&p.radialSegments<30)||(geo.type==='BufferGeometry'&&geo.attributes.position?.count===18)){const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geo,24),ink);m.add(edge);if(geo.type==='BoxGeometry'&&Math.min(p.width,p.height,p.depth)>.5){const silhouette=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:'#4d5e50',side:THREE.BackSide}));silhouette.scale.set(1.012,1.012,1.012);m.add(silhouette);}}return m;}
function box(w,h,d,c,x,y,z,p){return mesh(new THREE.BoxGeometry(w,h,d),c,x,y,z,p);}
function cyl(r1,r2,h,c,x,y,z,p,n=10){return mesh(new THREE.CylinderGeometry(r1,r2,h,n),c,x,y,z,p);}
function ball(r,c,x,y,z,p,detail=1){return mesh(new THREE.IcosahedronGeometry(r,detail),c,x,y,z,p);}
function group(x=0,y=0,z=0,parent=scene){let g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
function line(a,b,c='#554c3a',parent=scene){let g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a),new THREE.Vector3(...b)]);let l=new THREE.Line(g,new THREE.LineBasicMaterial({color:c}));parent.add(l);return l;}
const islands=[];
function island(x,z,rx,rz){islands.push({x,z,rx,rz});const g=group(x,0,z);let sand=cyl(1,1.05,1.1,'#d5d0b0',0,.1,0,g,64);sand.scale.set(rx,1,rz);let grass=cyl(1,1.015,.45,'#a3b183',0,.81,0,g,64);grass.scale.set(rx-.5,1,rz-.5);for(let terrain of [sand,grass]){const pos=terrain.geometry.attributes.position;for(let i=0;i<pos.count;i++){let a=Math.atan2(pos.getZ(i),pos.getX(i)),f=1+.035*Math.sin(a*3)+.025*Math.cos(a*5)+.02*Math.sin(a*8);pos.setX(i,pos.getX(i)*f);pos.setZ(i,pos.getZ(i)*f);}pos.needsUpdate=true;terrain.geometry.computeVertexNormals();}return g;}
const water=new THREE.Mesh(new THREE.PlaneGeometry(350,350));
island(0,-4,21,16);island(25,-1,9,8);island(-28,-15,8,7);island(-36,21,12,9);
const sea=createWater(THREE,islands);water.material=sea.material;water.userData={keep:true,sea};water.position.y=-.43;water.rotation.x=-Math.PI/2;water.receiveShadow=true;scene.add(water);
function rock(x,z,s=1){const r=ball(s,'#899c8b',x,.1,z);r.scale.set(1.3,.75,1);r.rotation.set(rand(0,1),rand(0,6),rand(0,1));return r;}
for(let i=0;i<50;i++){let a=rand(0,Math.PI*2);let isl=pick(islands);rock(isl.x+Math.cos(a)*(isl.rx+.4),isl.z+Math.sin(a)*(isl.rz+.25),rand(.35,1.1));}
const trees=[],sways=[];
function tree(x,z,s=1,kind=0){let g=group(x,1,z);g.userData.dynamic=true;cyl(.16*s,.26*s,2.8*s,'#75634c',0,1.3*s,0,g,7);if(kind){for(let j=0;j<3;j++)cyl(0,(1.8-j*.35)*s,2.6*s,j===1?'#6c8e69':'#7c996c',0,(2.8+j*.9)*s,0,g,7);}else{for(let j=0;j<4;j++){let b=ball((j?1.35:1.8)*s,j%2?'#a5b67e':'#8fa774',j?Math.cos(j*2)*s:0,(3.2+j*.26)*s,j?Math.sin(j*2)*s:0,g);b.scale.y=.85;}}trees.push(g);return g;}
for(const p of [[-14,-4,1.2],[-12,-8,1.1],[-8,-10,1],[-4,-10,.85],[7,-9,1],[12,-7,1.3],[15,-3,1],[27,-5,1.2],[30,-1,1],[23,-5,1],[-31,-16,1],[-34,20,.9]])tree(...p);
function bush(x,z,s=1){ball(s,'#8caa70',x,1.4,z);ball(s*.7,'#9db780',x+s*.6,1.3,z+.2);}
for(let i=0;i<35;i++){let a=rand(0,Math.PI*2);bush(Math.cos(a)*rand(12,16),-1+Math.sin(a)*rand(8,10),rand(.3,.7));}
// The village paths are broad, softly edged ribbons through the grass.
const paths=[];function path(x,z,w,d){paths.push([x,z,w,d]);return box(w,.05,d,'#d0c6a2',x,1.065+paths.length*.0012,z);}
path(0,3,24,3.1);path(-.5,2.5,3.2,10);path(-10,5,4,6);path(11,0,3,8);
function roof(w,h,d,c,x,y,z,p){let geo=new THREE.BufferGeometry();let v=[-w/2,0,-d/2,w/2,0,-d/2,0,h,-d/2,-w/2,0,d/2,0,h,d/2,w/2,0,d/2,-w/2,0,-d/2,0,h,-d/2,0,h,d/2,-w/2,0,-d/2,0,h,d/2,-w/2,0,d/2,w/2,0,-d/2,w/2,0,d/2,0,h,d/2,w/2,0,-d/2,0,h,d/2,0,h,-d/2];geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();let roofMaterial=mat(c).clone();roofMaterial.side=THREE.DoubleSide;let m=mesh(geo,roofMaterial,x,y,z,p);return m;}
function label(text,x,y,z,{color='#314d40',bg='#f4e8c8',width=3.5,size=46}={}){let c=document.createElement('canvas');c.width=512;c.height=128;let ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.strokeStyle='#a79571';ctx.lineWidth=5;ctx.strokeRect(7,7,498,114);ctx.fillStyle=color;ctx.font=`600 ${size}px Georgia`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,67);let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;let m=new THREE.Mesh(new THREE.PlaneGeometry(width,width/4),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));m.position.set(x,y,z);scene.add(m);return m;}
const smoke=[];
function house(x,z,w,d,color,roofcolor,name){let g=group(x,1.1,z);box(w,3.5,d,color,0,1.75,0,g);box(w+.18,.22,d+.15,'#ded4b2',0,.12,0,g);roof(w+.8,1.9,d+.6,roofcolor,0,3.5,0,g);for(let i=0;i<5;i++){let stripe=box(.05,.04,d+.66,'#c2aa82',-.9+i*.45,4.5-Math.abs(-.9+i*.45)*.65,0,g);stripe.rotation.z=-Math.sign(-.9+i*.45)*.65;}box(1.05,2.1,.1,'#655f49',0,1.1,d/2+.08,g);box(.86,1.9,.12,'#8a9e83',0,1.1,d/2+.16,g);ball(.05,'#dcc38d',.3,1.1,d/2+.25,g);for(let side of [-1,1]){box(.95,1.1,.13,'#e5d6ac',side*(w/2-.85),2,d/2+.12,g);box(.73,.85,.14,'#688c88',side*(w/2-.85),2,d/2+.2,g);box(.07,.9,.1,'#eee2bf',side*(w/2-.85),2,d/2+.3,g);box(.8,.07,.1,'#eee2bf',side*(w/2-.85),2,d/2+.3,g);box(1.2,.18,.42,'#887857',side*(w/2-.85),1.38,d/2+.3,g);for(let j=0;j<4;j++)ball(.15,j%2?'#e5b69b':'#b6bc7e',side*(w/2-.85)-.4+j*.27,1.6,d/2+.32,g);}box(.6,1.3,.65,'#bdac8e',w/3,4.6,-.8,g);for(let i=0;i<3;i++){let sm=ball(.38+i*.15,new THREE.MeshBasicMaterial({color:'#efefdc',transparent:true,opacity:.2-i*.04}),x+w/3,6.4+i*.9,z-.8);smoke.push(sm);}if(name)label(name,x,3.8,z+d/2+.27,{width:w*.85});return g;}
house(-8,-2,5,4,'#eee1b9','#b8755d','MINA’S CAFÉ');house(0,-4,4.4,4,'#e2d9b7','#748c7c','HARBOUR MARKET');house(8,-2,4.5,4,'#d9c7a6','#947c61','BRAM’S SMOKEHOUSE');house(-11,5,3.5,3.1,'#e4dcb8','#759b91','HOME');
// Café canopy, tables, tiny cups and stools.
for(let i=0;i<8;i++)box(.62,.12,1.8,i%2?'#ead8ad':'#a4ac7d',-10.17+i*.62,3.7,1.15).rotation.x=.16;
for(let x of [-10.4,-5.6])cyl(.065,.065,2.6,'#8a7a59',x,2.3,1.85);
for(let x of [-10,-6]){cyl(.58,.58,.12,'#b89668',x,1.9,3,undefined,16);cyl(.08,.12,.8,'#706c50',x,1.5,3);cyl(.08,.08,.16,'#f5e6c5',x+.15,2.04,3);for(let dz of [-.85,.85]){cyl(.28,.3,.12,'#a4865c',x,1.6,3+dz);cyl(.08,.08,.45,'#73694d',x,1.32,3+dz);}}
function crate(x,z,s=.7){let g=group(x,1.1,z);box(s,s,s,'#b79969',0,s/2,0,g);for(let i of [-1,1]){box(s+.03,.08,s+.04,'#8d7956',0,s/2+i*s*.3,0,g);box(.08,s+.02,s+.04,'#d2b582',i*s*.35,s/2,0,g);}return g;}
for(let p of [[5,1],[6,1],[10,.7],[11,1],[-3,-1],[3,-1],[-13,4]])crate(...p);
function barrel(x,z){cyl(.4,.35,.9,'#9c815a',x,1.55,z);for(let y of [1.2,1.8])cyl(.41,.41,.09,'#616c59',x,y,z);}
barrel(10.6,.3);barrel(-4.7,-.3);barrel(-12.7,3);
function lamp(x,z){cyl(.065,.1,2.6,'#6b7056',x,2.3,z);box(.42,.6,.42,'#756f4e',x,3.8,z);box(.3,.4,.3,new THREE.MeshStandardMaterial({color:'#f8d78b',emissive:'#e5af49',emissiveIntensity:.6}),x,3.8,z);roof(.58,.3,.58,'#6b7056',x,4.1,z);}
lamp(-3,4);lamp(5,4);lamp(-13,7);lamp(2,10);
function dock(x,z,len=8,width=2.5){for(let i=0;i<len/.45;i++)box(width,.16,.4,'#a98f66',x,.95,z+i*.45);for(let dz of [0,len-1])for(let dx of [-width/2,width/2]){cyl(.13,.16,2.2,'#776a50',x+dx,.3,z+dz);cyl(.18,.18,.13,'#c7af7a',x+dx,1.4,z+dz);}}
dock(0,8,9);dock(13,4,5,2);
// Footbridge to the reed island.
for(let i=0;i<15;i++)box(.45,.15,2.1,'#aa936b',15+i*.48,1.15,1);
for(let z of [.05,1.95]){box(7.5,.1,.1,'#a7936c',18.5,2,z);for(let x=15;x<23;x+=1.5)box(.11,1,.11,'#8e7d5b',x,1.6,z);}
house(26,-1,3.2,3,'#d9d5ab','#8f9a71','TACKLE & TEA');
// A little lighthouse stands across the bay.
cyl(1.2,1.6,7.2,'#e4dfc0',-28,4.6,-15,undefined,16);cyl(1.22,1.35,.8,'#b77d62',-28,5.5,-15,undefined,16);cyl(1.55,1.55,.25,'#737d68',-28,8.3,-15,undefined,16);cyl(1,1,1.6,'#ebdba5',-28,9.1,-15,undefined,8);cyl(0,1.6,1.5,'#778e7d',-28,10.5,-15,undefined,12);box(.7,1.8,.2,'#7e8063',-28,1.9,-13.55);
for(let i=0;i<36;i++){let x=rand(19,31),z=rand(4,7);let g=group(x,.6,z);g.userData.dynamic=true;for(let j=0;j<3;j++){let h=rand(.7,1.6);let r=cyl(.025,.04,h,'#7f9660',rand(-.15,.15),h/2,rand(-.15,.15),g,4);r.rotation.z=rand(-.2,.2);if(j===0)cyl(.07,.07,.3,'#90764a',r.position.x,h,r.position.z,g,6);}sways.push(g);}
// Water lilies, scattered foam and long, quiet wavelets.
for(let i=0;i<18;i++){let x=rand(19,32),z=rand(8,12);let leaf=cyl(.27,.27,.02,'#93ad79',x,-.37,z,undefined,12);if(i%4===0)ball(.11,'#f0d0b3',x,-.28,z);}
const birds=[];for(let i=0;i<8;i++){let g=group(rand(-35,35),rand(10,17),rand(-20,25));let a=line([-.3,0,0],[0,.12,0],'#657c70',g),b=line([0,.12,0],[.3,0,0],'#657c70',g);g.userData.dynamic=true;birds.push(g);}
// Figures use rounded shapes, with hats, sleeves, hands, boots and faces.
function person(x,z,shirt,hat=true){
 const g=group(x,1.1,z),limbs=[];g.userData.dynamic=true;
 const limb=(x,y)=>{const l=group(x,y,0,g);l.userData.dynamic=true;limbs.push(l);return l;};
 for(const s of [-1,1]){const l=limb(s*.15,.58);cyl(.115,.12,.5,'#536b65',0,-.28,0,l,7);box(.23,.15,.36,'#565a48',0,-.48,.08,l);}
 cyl(.34,.26,.65,shirt,0,.85,0,g,8);ball(.25,'#dfbd91',0,1.42,0,g,2);
 for(const s of [-1,1]){const l=limb(s*.32,1.12);cyl(.1,.1,.57,shirt,s*.04,-.26,0,l,7).rotation.z=s*.15;ball(.1,'#dfbd91',s*.08,-.54,0,l);}
 for(const s of [-1,1])ball(.024,'#494d3a',s*.085,1.45,.228,g,0);
 if(hat){cyl(.42,.42,.09,'#d6bc7f',0,1.66,0,g,16);cyl(.25,.3,.28,'#d6bc7f',0,1.8,0,g,12);cyl(.29,.3,.07,'#8b8060',0,1.7,0,g,12);}else ball(.255,'#7d7860',0,1.57,-.03,g);
 g.userData.walk=(phase,amount)=>limbs.forEach((l,i)=>l.rotation.x=Math.sin(phase)*(i%2?-1:1)*(i<2?.6:-.45)*amount);
 return g;}
const vendors=[
 {name:'Mina',shop:'Seaside café',x:-7,z:2.1,color:'#b78268',fish:'Sardine',qty:3,reward:42,round:0},
 {name:'Bram',shop:'The smokehouse',x:8,z:1,color:'#7d907a',fish:'Mackerel',qty:2,reward:64,round:0},
 {name:'Nori',shop:'Harbour market',x:0,z:-.7,color:'#ba9d71',fish:'Mullet',qty:2,reward:38,round:0},
 {name:'Aya',shop:'Shellhaven soup stall',x:-36,z:25.5,color:'#bd9e7f',fish:'Trout',qty:2,reward:54,round:0}
];
vendors.forEach(v=>v.model=person(v.x,v.z,v.color,false));
const player=person(0,5,'#c49765');
const boat=group(1.7,0,15.5);boat.userData.dynamic=true;
const hull=cyl(1,1,.7,'#6e8d81',0,.12,0,boat,8);hull.scale.set(.95,1,1.9);hull.userData.dynamic=true;
box(1.45,.13,2.5,'#b99c71',0,.5,0,boat);for(const z of [-.9,.7])box(1.5,.13,.3,'#e1c99b',0,.72,z,boat);
const oars=[-1,1].map(s=>{const o=group(s*.7,.68,0,boat);o.userData.dynamic=true;const shaft=box(2.1,.07,.07,'#bca073',s*.75,0,0,o);shaft.rotation.z=-s*.12;box(.6,.05,.24,'#cbb186',s*1.75,-.12,0,o);return o;});
const wake=cyl(1,1,.01,new THREE.MeshBasicMaterial({color:'#d8e6c4',transparent:true,opacity:.2,depthWrite:false}),1.7,-.41,15.5,undefined,40);wake.scale.set(1.4,1,2.8);wake.castShadow=false;
const zones=[
 {name:ZONES.HARBOUR,x:0,z:20,hint:'Sardines gather around the old jetty.'},
 {name:ZONES.CREEK,x:26,z:12,hint:'Trout and perch hide beneath the reeds.'},
 {name:ZONES.BAY,x:-25,z:-4,hint:'Follow the seabirds for mackerel.'},
 {name:ZONES.COVE,x:-25,z:22,hint:'A quiet cove, with a few surprises.'}
];
const harbours=[{name:'Willow Harbour',hint:'Home, café and the harbour market',x:1.7,z:15.5,lx:0,lz:15.2},{name:'Shellhaven',hint:'Tea garden, boatwright, soup stall and shells',x:-32.3,z:34.5,lx:-34,lz:34.5},{name:'Lighthouse Landing',hint:'Ivo and the keeper’s cottage',x:-26.3,z:-1.5,lx:-28,lz:-3},{name:'Reedwater Landing',hint:'Tackle & Tea and the sheltered creek',x:30.7,z:12,lx:29,lz:11.4}];

// ---------- Saved life ----------
const SAVE='little-tides-v1';let saved=null,fresh=true,forgetting=false;
try{saved=JSON.parse(localStorage.getItem(SAVE));fresh=!saved;}catch{}
const state=upgradeSave(saved);
const settings=Object.assign({music:.45,ambience:.25,relaxed:false,sound:true},state.settings);state.settings=settings;
state.orders.forEach((o,i)=>{if(vendors[i])Object.assign(vendors[i],o);});
let worldMinutes=Number.isFinite(state.worldMinutes)?state.worldMinutes:480,timeMode=['auto','day','night'].includes(state.timeMode)?state.timeMode:'auto';
if(state.position)player.position.set(state.position.x,1.1,state.position.z);
if(state.paint)hull.material=mat(state.paint);
let conversations,started=false,onBoat=false,keys={},stick={x:0,z:0},near=null,elapsed=0,toastTimer,bannerTimer,overview=0,zoom=1,festivalShow=0;
const nearestHarbour=()=>harbours.reduce((a,b)=>Math.hypot(boat.position.x-a.x,boat.position.z-a.z)<Math.hypot(boat.position.x-b.x,boat.position.z-b.z)?a:b);
const dockInReach=()=>{const h=nearestHarbour();return Math.hypot(boat.position.x-h.x,boat.position.z-h.z)<4.5?h:null;};
function save(){
 if(forgetting)return;const h=onBoat?nearestHarbour():null;
 state.orders=vendors.map(({fish,qty,reward,round})=>({fish,qty,reward,round}));
 state.position=h?{x:h.lx,z:h.lz}:{x:player.position.x,z:player.position.z};state.worldMinutes=worldMinutes;state.timeMode=timeMode;
 try{localStorage.setItem(SAVE,JSON.stringify(state));}catch{}
}

// ---------- Small notices ----------
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4200);}
function banner(small,title,text=''){$('#banner').innerHTML=`<div class="eyebrow">${small}</div><b>${title}</b>${text?`<span>${text}</span>`:''}`;$('#banner').classList.add('show');clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>$('#banner').classList.remove('show'),5200);}
const have=v=>state.fish.filter(f=>f.name===v.fish).length,ready=v=>have(v)>=v.qty;
function renderOrders(){
 $('#coins').textContent=$('#purse').textContent=state.coins;$('#basketcount').textContent=state.fish.length;$('#capacity').textContent=state.capacity;
 $('#wishes').classList.toggle('ready',vendors.some(ready));
 $('#orderlist').innerHTML=vendors.map((v,i)=>`<div class="order ${ready(v)?'ready':''}" data-vendor="${i}" role="button" tabindex="0"><span class="avatar">${v.name[0]}</span><div><b>${v.name}<em>◉ ${v.reward+hearts(state.friendships[v.name]||0)*4}</em></b><small>${v.shop} <i>${'♥'.repeat(hearts(state.friendships[v.name]||0))}</i></small><div class="request">${v.qty} ${v.fish.toLowerCase()} <em>${Math.min(have(v),v.qty)} / ${v.qty}</em></div></div></div>`).join('');
 $$('[data-vendor]').forEach(e=>{e.onclick=()=>{const v=vendors[+e.dataset.vendor];toast(ready(v)?`You have everything ${v.name} asked for. Take it along!`:`${v.fish}: ${FISH[v.fish].tip}`);};e.onkeydown=k=>{if(k.key==='Enter')e.click();};});
}
function renderStory(){
 const step=STORY[state.story];$('#story').hidden=!step;
 if(step){$('#storytitle').textContent=step.title;$('#storyhint').textContent=hintFor(state);}
}
function checkStory(){
 let i=state.story;
 while(i<STORY.length&&STORY[i].done(state)){const step=STORY[i++];state.story=i;state.coins+=step.coins;soundtrack.effect('story');banner(i===STORY.length?'THE WHOLE STORY':'A LITTLE STORY',step.title,step.coins?`◉ ${step.coins} for your pocket`:'The bay is yours to wander.');save();renderOrders();}
 renderStory();
}
function modal(html){if(conversations?.active)conversations.close();$('#modalbody').innerHTML=html;if(!$('#modal').open)$('#modal').showModal();$('#modal').scrollTop=0;keys={};stick.x=stick.z=0;fishing.release();soundtrack.effect('page');}
$('.close').onclick=()=>$('#modal').close();$('#modal').addEventListener('click',e=>{if(e.target===$('#modal'))$('#modal').close();});

// ---------- Pages of the notebook ----------
function basket(){
 const wished=new Set(vendors.map(v=>v.fish));
 modal(`<div class="eyebrow">FRESH FROM THE WATER</div><h2>Your basket</h2><p>${state.fish.length} of ${state.capacity} spaces filled. Your catches stay fresh.</p><p>Seashells for Mara: ${state.shells} / 5${state.sidequests.parcel==='carrying'?' · Hana’s letter is ready for Mina.':''}</p>${state.fish.length?state.fish.map((f,i)=>`<div class="row"><span class="fishrow">${fishArt(f.name)}<span>${f.name}${wished.has(f.name)?' <i class="wished">wished for</i>':''}<small>${f.size} cm · market value ◉ ${priceOf(f)}</small></span></span><button data-release="${i}">Release</button></div>`).join(''):'<p>A little empty, a little full of possibilities. Try casting from the end of the jetty.</p>'}`);
 $$('[data-release]').forEach(b=>b.onclick=()=>{state.fish.splice(+b.dataset.release,1);save();renderOrders();basket();});
}
const clockHour=h=>`${String(h).padStart(2,'0')}:00`;
function journal(){
 modal(`<div class="eyebrow">NOTES FROM A QUIET LIFE · DAY ${state.day}</div><h2>The fishing journal</h2><p>${state.seen.length} of ${SPECIES.length} species discovered. The hour, the weather and rippling water all change what bites.</p><div class="species">${SPECIES.map(name=>{const f=FISH[name],seen=state.seen.includes(name),when=[...f.zones,...(f.when?[`${clockHour(f.when[0])}–${clockHour(f.when[1])}`]:[]),...(f.weather?[f.weather.map(w=>WEATHER[w].label.toLowerCase()).join(' or ')]:[])].join(' · ');return `<div class="specimen ${seen?'':'unknown'}">${fishArt(name,!seen)}<b>${seen?name:'Not yet met'}</b><small>${f.needs&&!state.flags[f.needs]?'A story for another evening.':when}</small>${seen?`<small>${state.records[name]?`Best ${state.records[name]} cm · caught ${state.caught[name]||1}`:'An old friend'}</small>`:''}</div>`;}).join('')}</div>${state.bottles.length?`<h3>Letters from the water · ${state.bottles.length} of ${BOTTLES.length}</h3>${BOTTLES.filter((_,i)=>state.bottles.includes(i)).map(b=>`<p class="letter">${b.text}</p>`).join('')}`:'<p>Something glints out at sea now and then. A bottle, perhaps?</p>'}`);
}
const PRICES={basket:()=>70+(state.capacity-16)*5,rod:()=>100+state.rod*70,boat:()=>90+state.boatUpgrade*60,lure:()=>80+state.lure*70};
function buy(cost,change,again){if(state.coins<cost){toast('A few more catches will cover that.');return;}state.coins-=cost;change();save();renderOrders();checkStory();soundtrack.effect('coins');again();}
function upgrades(){
 state.flags.shop=true;checkStory();
 const item=(id,title,text,maxed)=>`<div class="row"><span>${title}<small>${text}</small></span><button data-buy="${id}" ${maxed?'disabled':''}>${maxed?'Finest':'◉ '+PRICES[id]()}</button></div>`;
 modal(`<div class="eyebrow">TACKLE & REPAIRS</div><h2>Little improvements</h2><p>You have ◉ ${state.coins}. Make tomorrow’s trip a little nicer.</p>${item('basket','Woven fish basket',`Eight extra spaces · current ${state.capacity}`,state.capacity>=48)}${item('rod','Supple bamboo rod',`The line strains more slowly · level ${state.rod+1} of 5`,state.rod>=4)}${item('lure','Feather lures',`Quicker bites and rarer fish · level ${state.lure} of 3`,state.lure>=3)}${item('boat','Freshly tuned oars',`A quicker journey · level ${state.boatUpgrade+1} of 5`,state.boatUpgrade>=4)}<p>Boat paint · choose a little colour</p><div id="paints">${['#6e8d81','#bd826a','#c5ad6c','#809cb6','#a3708a','#e4dcc0'].map(c=>`<button aria-label="Paint boat ${c}" data-paint="${c}" style="background:${c}"></button>`).join('')}</div>`);
 const change={basket:()=>state.capacity+=8,rod:()=>state.rod++,boat:()=>state.boatUpgrade++,lure:()=>state.lure++};
 $$('[data-buy]').forEach(b=>b.onclick=()=>buy(PRICES[b.dataset.buy](),change[b.dataset.buy],upgrades));
 $$('[data-paint]').forEach(b=>b.onclick=()=>{hull.material=mat(b.dataset.paint);state.paint=b.dataset.paint;save();toast('A fresh coat of paint. Looking lovely.');});
}
const COMFORTS=[['garden','A kitchen garden','Four small beds and far too many marigolds',60],['bench','A reading bench','With a parasol, for the bright hours',90],['lights','A string of lights','They come on by themselves at dusk',130]];
function home(){
 modal(`<div class="eyebrow">A PLACE TO CALL YOUR OWN</div><h2>Home</h2><p>The kettle’s warm. You have ◉ ${state.coins}.</p><div class="row"><span>Sleep until morning<small>A new day, and new shells on the shore</small></span><button data-rest="420">Rest</button></div><div class="row"><span>Nap until dusk<small>For lanterns and evening fish</small></span><button data-rest="1110">Nap</button></div>${COMFORTS.map(([id,title,text,cost])=>`<div class="row"><span>${title}<small>${text}</small></span><button data-comfort="${id}" ${state.home.includes(id)?'disabled':''}>${state.home.includes(id)?'Yours':'◉ '+cost}</button></div>`).join('')}`);
 $$('[data-rest]').forEach(b=>b.onclick=()=>{$('#modal').close();$('#fade').classList.add('show');setTimeout(()=>{timeMode='auto';waitUntil(+b.dataset.rest);save();$('#fade').classList.remove('show');},900);});
 $$('[data-comfort]').forEach(b=>b.onclick=()=>{const [id,,,cost]=COMFORTS.find(c=>c[0]===b.dataset.comfort);buy(cost,()=>state.home.push(id),home);});
}
function chart(){
 modal(`<div class="eyebrow">NEIGHBOURING SHORES</div><h2>The harbour crossings</h2><p>A ferry calls at every landing. Or take a skiff and follow the little lights home.</p>${chartMap()}${harbours.map((h,i)=>`<div class="row"><span>${h.name}<small>${h.hint}</small></span><button data-crossing="${i}">Take ferry</button></div>`).join('')}<p>Crossings are free. Your fish travel with you.</p>`);
 $$('[data-crossing]').forEach(b=>b.onclick=()=>{const h=harbours[+b.dataset.crossing];fishing.stop();onBoat=false;velocity.set(0,0);player.position.set(h.lx,1.1,h.lz);boat.position.set(h.x,0,h.z);snapCamera();keys={};$('#modal').close();save();toast('A gentle crossing. Welcome to '+h.name+'.');});
}
function chartMap(){
 const names=['Willow','Reedwater','Lighthouse','Shellhaven'],p=player.position,target=storyTarget();
 return `<svg class="chart-map" viewBox="-60 -40 112 84" role="img" aria-label="Map of the four islands and rippling fishing spots">${islands.map((a,i)=>`<ellipse cx="${a.x}" cy="${a.z}" rx="${a.rx}" ry="${a.rz}" fill="#b9c391" stroke="#e8dfbc" stroke-width="1.6"/><text x="${a.x}" y="${a.z+(i===1?-2:1)}">${names[i]}</text>`).join('')}${life.spots.map(s=>`<g fill="none" stroke="#fffbe2" stroke-width=".5"><circle cx="${s.x}" cy="${s.z}" r="2.4"/><circle cx="${s.x}" cy="${s.z}" r="1.2"/></g>`).join('')}${target?`<path d="M${target.x} ${target.z-1.5}l-1.6-3.4h3.2z" fill="#dd9d38" stroke="#7b5a24" stroke-width=".3"/>`:''}<circle cx="${p.x}" cy="${p.z}" r="1.5" fill="#b4553c" stroke="#fff8e0" stroke-width=".6"/></svg><p class="legend"><span><i class="you"></i>You</span><span><i class="ripple"></i>Rippling water</span><span><i class="next"></i>Your story</span></p>`;
}
function settingsPage(){
 modal(`<div class="eyebrow">A LITTLE ROOM TO BREATHE</div><h2>The sound of home</h2><label>Music<input id="musicvolume" aria-label="Music volume" type="range" min="0" max="1" step=".01" value="${settings.music}"></label><label>Water, rain & birds<input id="ambientvolume" aria-label="Water ambience volume" type="range" min="0" max=".8" step=".01" value="${settings.ambience}"></label><div class="scorelist">${scores.map((t,i)=>`<button class="score ${soundtrack.index===i?'selected':''}" data-score="${i}"><b>${t.title}</b><small>${t.mood}</small></button>`).join('')}</div><p><label><input id="relaxed" type="checkbox" ${settings.relaxed?'checked':''}> Relaxed fishing · the line looks after itself</label></p><p><label>Time of day<select id="time-mode" aria-label="Time of day"><option value="auto" ${timeMode==='auto'?'selected':''}>Natural day–night cycle</option><option value="day" ${timeMode==='day'?'selected':''}>Always daylight</option><option value="night" ${timeMode==='night'?'selected':''}>Always moonlight</option></select></label></p><h3>Keys</h3><p class="keys"><kbd>WASD</kbd> wander · <kbd>Shift</kbd> hurry · <kbd>E</kbd> talk or board · <kbd>Space</kbd> fish · <kbd>B</kbd> basket · <kbd>J</kbd> journal · <kbd>O</kbd> wishes · <kbd>M</kbd> chart · <kbd>N</kbd> wait for night or day · <kbd>Q</kbd> or scroll to look around · <kbd>P</kbd> hide the interface for a picture</p><button class="textbtn" id="forget">Begin a new life here…</button>`);
 $('#time-mode').onchange=e=>{timeMode=e.target.value;save();};$('#musicvolume').oninput=e=>{settings.music=+e.target.value;soundtrack.setVolume(settings.music);};$('#ambientvolume').oninput=e=>{settings.ambience=+e.target.value;soundtrack.setAmbience(settings.ambience);};$('#relaxed').onchange=e=>{settings.relaxed=e.target.checked;save();};
 $$('[data-score]').forEach(b=>b.onclick=async()=>{try{await soundtrack.choose(+b.dataset.score);settings.sound=true;}catch{}updateSoundButton();$$('[data-score]').forEach(n=>n.classList.toggle('selected',n===b));});
 $('#forget').onclick=e=>{if(!e.target.dataset.sure){e.target.dataset.sure='1';e.target.textContent='This clears your fish, coins and friendships. Press again to be sure.';return;}forgetting=true;try{localStorage.removeItem(SAVE);}catch{}location.reload();};
}
$('#basket').onclick=basket;$('#journal').onclick=$('#journalbutton').onclick=journal;$('#settings').onclick=settingsPage;$('#chart').onclick=chart;

// ---------- Where things are ----------
const DOCKS=[[-1.4,1.4,7,17.2],[11.8,14.2,3,9.4],[-35.4,-32.6,27,36.4],[-29.4,-26.6,-10,-1.6],[27.6,30.4,4,13.4],[-14.5,-2.5,8.8,11.4],[14,24,-.4,2.4]];
function openWater(x,z,margin=.3){return Math.hypot(x,z)<78&&!islands.some(a=>((x-a.x)/(a.rx*1.1+margin))**2+((z-a.z)/(a.rz*1.1+margin))**2<1)&&!DOCKS.some(([l,r,t,b])=>x>l&&x<r&&z>t&&z<b);}
function walkable(x,z){return islands.some(a=>((x-a.x)/(a.rx-.7))**2+((z-a.z)/(a.rz-.7))**2<1)||(x>-1.1&&x<1.1&&z>=8&&z<16.1)||(x>14&&x<24&&z>0&&z<2)||(x>-35.1&&x<-32.9&&z>27&&z<35.7)||(x>-29.1&&x<-26.9&&z>-9&&z<-2.4)||(x>27.9&&x<30.1&&z>5&&z<12.6);}
const buildings=[[-8,-2,5,4],[0,-4,4.4,4],[8,-2,4.5,4],[-11,5,3.5,3.1],[26,-1,3.2,3],[-28,-15,2.8,2.8]];
function blocked(x,z){return buildings.some(([bx,bz,w,d])=>Math.abs(x-bx)<w/2+.35&&Math.abs(z-bz)<d/2+.35);}
const zoneAt=p=>zones.reduce((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)<Math.hypot(p.x-b.x,p.z-b.z)?a:b);
// Look for open water in front first, then a little to each side.
function castSpot(){
 const p=player.position;
 for(let i=0;i<=12;i++)for(const s of i?[1,-1]:[1]){const a=player.rotation.y+s*i*Math.PI/12;for(const r of onBoat?[4]:[4.4,3.4]){const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(openWater(x,z,.35))return{x,z};}}
 return null;
}
const displayedMinutes=()=>timeMode==='night'?1260:timeMode==='day'?600:worldMinutes,weather=()=>weatherAt(state.day,worldMinutes);
const conditions=p=>({zone:zoneAt(p).name,hour:displayedMinutes()/60,weather:weather(),hotspot:!!life.hotspotAt(p.x,p.z),lure:state.lure,festival:!!state.flags.festival,seeking:STORY[state.story]?.seeking});
function newDay(){state.day++;state.shellPickups=[];banner(`DAY ${state.day}`,WEATHER[weather()].label,'The tide has left new shells at Shellhaven.');}
function waitUntil(minutes){if(minutes<=worldMinutes){worldMinutes=minutes;newDay();}else worldMinutes=minutes;}

// ---------- Sound ----------
const soundtrack=createSoundtrack(track=>{$('#trackname').textContent=track.title;},()=>toast('The music could not load. Try the sound button again.'));
soundtrack.setVolume(settings.music);soundtrack.setAmbience(settings.ambience);
function updateSoundButton(){$('#sound').innerHTML=`♫ <span>${soundtrack.enabled?'Sound on':'Sound off'}</span>`;$('#sound').classList.toggle('muted',!soundtrack.enabled);$('#sound').ariaLabel=soundtrack.enabled?'Mute music':'Enable music';}
async function toggleSound(){try{await soundtrack.toggle();settings.sound=soundtrack.enabled;updateSoundButton();save();}catch{toast('Use the sound button to start the music.');}}
$('#sound').onclick=toggleSound;

// ---------- The rest of the world ----------
conversations=createConversations({state,vendors,player,save,renderOrders,cue:(...a)=>soundtrack.cue(...a),sound:(...a)=>soundtrack.effect(...a),weather,closed:()=>checkStory()});
const village=buildVillage({THREE,scene,group,mesh,box,cyl,ball,line,house,tree,path,roof,mat,label,person});
buildings.push(...village.collisions);
const shellhaven=buildShellhaven({THREE,scene,group,box,cyl,ball,line,house,tree,path,roof,label,person,dock,lamp,
 upgrades,
 night:()=>{timeMode='auto';if(timeOfDay(worldMinutes).night<.5)waitUntil(1260);save();return 'Of course. Watch the light sweep across the water. Every passing boat has a little light of its own, but this one tells them where home is.';},
 parcel:()=>{if(state.sidequests.parcel==='delivered')return 'Mina sent word that you arrived safely. Thank you for carrying a little kindness across the water.';if(state.sidequests.parcel==='carrying')return 'Mina’s letter is still tucked safely in your coat. You’ll find her beside the café at Willow Harbour.';state.sidequests.parcel='carrying';save();return 'Would you take this little letter to Mina at Willow Harbour? Just say hello to her, and she’ll know it’s from me.';},
 tradeShells:()=>{if(state.shells<5)return 'You have '+state.shells+' shells. A few more will make five. Look beside the paths and garden fences.';state.shells-=5;state.coins+=25;state.sidequests.garland=true;save();renderOrders();return 'Five lovely little houses from the sea. Here are 25 coins, with my thanks. The garland will look lovely by the tea garden.';},
 hasLanternfish:()=>!state.flags.beacon&&state.fish.some(f=>f.name==='Lanternfish'),
 beaconDim:()=>!state.flags.beacon&&!state.fish.some(f=>f.name==='Lanternfish'),
 beacon:()=>{const i=state.fish.findIndex(f=>f.name==='Lanternfish');if(i<0)return 'Bring one when you find it.';state.fish.splice(i,1);state.flags.beacon=true;save();renderOrders();return 'Look at that. It keeps the glow folded up small, and lets it out slowly. That’s what I was getting wrong! I’ll let this one go tonight. And you’ll see the beam from Willow again.';},
 festivalReady:()=>festivalReady(state),
 festival:()=>{state.flags.festival=true;timeMode='auto';if(timeOfDay(worldMinutes).night<.8)waitUntil(1260);festivalShow=26;if(soundtrack.enabled)soundtrack.choose(2).catch(()=>{});save();return 'My grandmother’s lanterns, after all these years. One for each neighbour. One for whoever hasn’t arrived yet. And this one, I think, is yours. Look at the water!';}
});
buildings.push(...shellhaven.collisions);
shellhaven.residents.push({id:'elin',name:'Elin',shop:'The village bakery',kind:'neighbour',x:6,z:-13.2,color:'#b68c77',model:person(6,-13.2,'#b68c77',false),greeting:'You followed the smell of warm bread! I always leave a little flour on the doorstep. The sparrows insist.',options:[{label:'Where would you spend a quiet afternoon?',reply:'Take the lane past the fountain, then borrow a skiff at the long jetty. Shellhaven has a tea garden. If you stay until dusk, the water carries all the little lights home.'},{label:'Do you ever go fishing?',reply:'Only when the dough is resting. Mina likes sardines for lunch, but Bram waits patiently for mackerel from the lighthouse. Nori will buy whatever is left in your basket.'},{label:'Whose cat is that?',reply:'Nobody’s. Everybody’s. It sits by your cottage waiting for somebody with a fish to spare.'}]});
const people=[...vendors,...shellhaven.residents];
const clearGround=(x,z)=>islands.some(a=>((x-a.x)/(a.rx-1.6))**2+((z-a.z)/(a.rz-1.6))**2<1)&&!buildings.some(([bx,bz,w,d])=>Math.abs(x-bx)<w/2+.3&&Math.abs(z-bz)<d/2+.3)&&!paths.some(([bx,bz,w,d])=>Math.abs(x-bx)<w/2+.1&&Math.abs(z-bz)<d/2+.1)&&!DOCKS.some(([l,r,t,b])=>x>l&&x<r&&z>t&&z<b);
const life=createLife({THREE,scene,group,mesh,box,cyl,ball,line,roof,openWater,clearGround,zones,islands,harbours});
const fishing=createFishing({THREE,scene,player,group,ball,cyl,state,conditions,castSpot,toast,settings,sound:(...a)=>soundtrack.effect(...a),splash:life.splash,onCatch:()=>{save();renderOrders();checkStory();}});
const atmosphere=createAtmosphere({THREE,scene,islands,boat});
const lighting=createLighting({THREE,scene,sun,hemisphere,water,boat,vessels:village.vessels,beacon:village.beacon});
for(const t of trees)if(buildings.some(([x,z,w,d])=>Math.abs(t.position.x-x)<w/2+.25&&Math.abs(t.position.z-z)<d/2+.25))t.visible=false;
const drawn=bake(THREE,scene);
// When a roof or tree is in the way, the walker shows through as a soft silhouette.
{const veil=new THREE.MeshBasicMaterial({color:'#f3d9a0',transparent:true,opacity:.42,depthWrite:false,depthFunc:THREE.GreaterDepth}),parts=[];player.traverse(o=>{if(o.isMesh)parts.push(o);});for(const o of parts){o.material=o.material.clone();o.material.transparent=true;o.renderOrder=3;const ghost=new THREE.Mesh(o.geometry,veil);ghost.renderOrder=2;o.add(ghost);}}

// ---------- Doing things ----------
const canAct=()=>started&&!$('#modal').open&&!conversations.active;
function storyTarget(){
 const step=STORY[state.story],t=step?.target;
 if(t&&!Array.isArray(t)){const v=people.find(p=>p.name===t);return{x:v.x,z:v.z,person:true};}
 if(t)return{x:t[0],z:t[1]};
 const v=vendors.find(ready);return v?{x:v.x,z:v.z,person:true}:null;
}
function cast(){if(canAct())fishing.press();}
function talk(v){
 keys={};stick.x=stick.z=0;fishing.release();
 if(v.name==='Mina'){v.greeting=null;if(state.sidequests.parcel==='carrying'){state.sidequests.parcel='delivered';state.coins+=18;v.greeting='A letter from Hana! Thank you for bringing a little kindness across the water. Here are 18 coins for the crossing.';save();renderOrders();}}
 conversations.open(v);
}
const ACTIONS={
 person:n=>talk(n.v),shop:upgrades,home,
 shell:({item})=>{state.shellPickups.push(item.id);state.shells++;soundtrack.effect('discover');save();toast('A little seashell. '+state.shells+' gathered for Mara.');},
 cat:()=>{const small=[...state.fish].sort((a,b)=>priceOf(a)-priceOf(b))[0];soundtrack.effect('cat');if(!small){toast('The cat looks at your empty basket, then at you. Perhaps a small fish?');return;}state.fish.splice(state.fish.indexOf(small),1);state.flags.cat=true;save();renderOrders();toast(`One ${small.name.toLowerCase()}, gone in a blink. You seem to have a cat now.`);},
 boat:({h})=>{onBoat=true;velocity.set(0,0);boat.position.set(h.x,0,h.z);toast('A borrowed skiff, a little open water. Look for ripples, and SPACE to fish.');},
 bottle:({b})=>{state.bottles.push(b.id);state.coins+=12;soundtrack.effect('discover');save();renderOrders();modal(`<div class="eyebrow">A LETTER FROM THE WATER · ${state.bottles.length} OF ${BOTTLES.length}</div><h2>Rolled up in the glass</h2><p class="letter">${b.text}</p><p>Twelve old coins rattle out after it.</p>`);},
 dock:({h})=>{onBoat=false;velocity.set(0,0);player.position.set(h.lx,1.1,h.lz);save();toast('Welcome ashore at '+h.name+'.');}
};
function interact(){if(!canAct())return;if(fishing.card){fishing.closeCard();return;}if(fishing.phase!=='idle')return;if(near)ACTIONS[near.type](near);else cast();}
$('#interact').onclick=interact;$('#cast').onclick=cast;
function findNear(){
 const p=player.position,within=(x,z,r)=>Math.hypot(p.x-x,p.z-z)<r;
 if(onBoat){const b=life.bottles.find(b=>!state.bottles.includes(b.id)&&within(b.x,b.z,3));if(b)return{type:'bottle',b,text:'E · Lift out the bottle'};const h=dockInReach();return h?{type:'dock',h,text:'E · Dock at '+h.name}:null;}
 let best=null,far=2.3;for(const v of people){const d=Math.hypot(p.x-v.x,p.z-v.z);if(d<far){far=d;best=v;}}
 if(best)return{type:'person',v:best,text:'E · Say hello to '+best.name};
 if(within(26,2,2.4))return{type:'shop',text:'E · Visit Tackle & Tea'};
 if(!state.flags.cat&&within(life.cat.position.x,life.cat.position.z,1.3))return{type:'cat',text:'E · Offer the cat a fish'};
 if(within(-11,7,2.2))return{type:'home',text:'E · Make yourself at home'};
 const item=shellhaven.shells.find(s=>!state.shellPickups.includes(s.id)&&within(s.x,s.z,1.3));if(item)return{type:'shell',item,text:'E · Pick up the little shell'};
 const h=harbours.find(h=>within(h.lx,h.lz,2.6));return h?{type:'boat',h,text:'E · Borrow a skiff'}:null;
}
function toggleNight(){const toDay=timeOfDay(displayedMinutes()).night>.5;if(timeMode!=='auto'){timeMode=toDay?'day':'night';}else waitUntil(toDay?480:1260);if(soundtrack.enabled)soundtrack.choose(toDay?0:2).catch(()=>{});save();}
$('#time-toggle').onclick=toggleNight;
function toggleWishes(){const open=$('#orders').classList.toggle('open');$('#wishes').setAttribute('aria-expanded',String(open));}
$('#wishes').onclick=$('#orders-close').onclick=toggleWishes;
$('#begin').onclick=()=>{
 started=true;document.body.classList.remove('starting');$('#welcome').style.opacity=0;setTimeout(()=>$('#welcome').hidden=true,1000);$('#begin').blur?.();
 if(settings.sound)toggleSound();if(fresh)toast('Welcome home. Mina is by the café. Follow the golden arrow.');else banner(`DAY ${state.day}`,'Welcome back',hintFor(state));checkStory();
};

// ---------- Input ----------
const MENU={b:basket,j:journal,m:chart};let openPage=null;
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(conversations.active){if([' ','e','escape'].includes(k)&&!(k===' '&&e.target?.dataset?.reply))e.preventDefault();if(k==='escape')conversations.close();else if((k===' '||k==='e')&&!e.repeat)conversations.advance();else if(/^[1-9]$/.test(k))$(`[data-reply="${k-1}"]`)?.click();return;}
 if($('#modal').open){if(MENU[k]&&k===openPage&&!e.repeat)$('#modal').close();return;}
 if(!started)return;
 if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&!(k===' '&&e.target?.closest?.('button')))e.preventDefault();else if(k===' ')return;
 keys[k]=true;if(e.repeat)return;
 if(k==='e')interact();if(k===' ')cast();if(MENU[k]&&fishing.phase==='idle'){openPage=k;MENU[k]();}
 if(k==='o')toggleWishes();if(k==='q')overview=overview?0:1;if(k==='n'&&fishing.phase==='idle')toggleNight();if(k==='p')document.body.classList.toggle('picture');
 if(k==='escape'){fishing.stop();fishing.closeCard();document.body.classList.remove('picture');}
});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.key===' ')fishing.release();});
addEventListener('blur',()=>{keys={};fishing.release();});
$('#world').addEventListener('wheel',e=>{e.preventDefault();zoom=THREE.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.6,1.6);},{passive:false});
// Clicking a story or closing a button should hand the keyboard back to the walker.
document.body.addEventListener?.('click',e=>{const b=e.target.closest?.('button');if(b&&e.detail&&!b.closest('dialog,#conversation'))b.blur();});
{const pad=$('#touch'),knob=$('#knob');let id=null,origin=null;
 const drag=e=>{if(e.pointerId!==id)return;const x=e.clientX-origin.x,z=e.clientY-origin.z,n=Math.hypot(x,z),r=Math.min(n,42),d=n||1;stick.x=n<7?0:x/d*r/42;stick.z=n<7?0:z/d*r/42;knob.style.transform=`translate(${x/d*r}px,${z/d*r}px)`;};
 const drop=e=>{if(e.pointerId!==id)return;id=null;stick.x=stick.z=0;knob.style.transform='';};
 pad.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;const b=pad.getBoundingClientRect();origin={x:b.left+b.width/2,z:b.top+b.height/2};pad.setPointerCapture(id);drag(e);});
 pad.addEventListener('pointermove',drag);pad.addEventListener('pointerup',drop);pad.addEventListener('pointercancel',drop);}

// ---------- Walking and rowing ----------
// Up on the keyboard is up on the screen, whatever way the camera is turned.
const CAMERA=[23,30,29],flatLength=Math.hypot(CAMERA[0],CAMERA[2]),FORWARD=[-CAMERA[0]/flatLength,-CAMERA[2]/flatLength],RIGHT=[-FORWARD[1],FORWARD[0]];
const velocity=new THREE.Vector2();let stride=0;
const turn=(from,to,amount)=>{let d=(to-from)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return from+d*Math.min(1,amount);};
function move(dt){
 let x=0,z=0;
 if(canAct()&&(fishing.phase==='idle')){x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x;z=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-stick.z;const n=Math.hypot(x,z);if(n>1){x/=n;z/=n;}}
 if((x||z)&&fishing.card)fishing.closeCard();
 const speed=onBoat?4.6+state.boatUpgrade*.8:keys.shift?6:4.1,ease=1-Math.exp(-dt*(onBoat?2.2:14));
 velocity.x+=((RIGHT[0]*x+FORWARD[0]*z)*speed-velocity.x)*ease;velocity.y+=((RIGHT[1]*x+FORWARD[1]*z)*speed-velocity.y)*ease;
 const pace=velocity.length(),o=(onBoat?boat:player).position,nx=o.x+velocity.x*dt,nz=o.z+velocity.y*dt;
 if(pace>.02){
  if(onBoat){const free=(x,z)=>Math.hypot(x,z)<80&&!islands.some(a=>((x-a.x)/(a.rx+.9))**2+((z-a.z)/(a.rz+.9))**2<1);const stuck=!free(o.x,o.z);if(stuck||free(nx,o.z))o.x=nx;else velocity.x=0;if(stuck||free(o.x,nz))o.z=nz;else velocity.y=0;}
  else{const free=(x,z)=>walkable(x,z)&&!blocked(x,z);if(!free(o.x,o.z)&&!walkable(o.x,o.z)){o.x=0;o.z=5;}else{const stuck=blocked(o.x,o.z);if(stuck||free(nx,o.z))o.x=nx;if(stuck||free(o.x,nz))o.z=nz;}}
  if(x||z){const angle=Math.atan2(velocity.x,velocity.y);(onBoat?boat:player).rotation.y=turn((onBoat?boat:player).rotation.y,angle,dt*(onBoat?3.5:13));}
 }
 const amount=onBoat?0:Math.min(1,pace/4);stride+=dt*pace*2.7;player.userData.walk(stride,amount);
 if(!onBoat)player.position.y=1.1+Math.abs(Math.sin(stride))*.05*amount;
 const row=onBoat?Math.min(1,pace/3):0;oars.forEach((o,i)=>{const s=i?1:-1;o.rotation.y=Math.sin(elapsed*3.4)*.5*row*s;o.rotation.z=(Math.cos(elapsed*3.4)*.16*row+.04)*s;});
}

// ---------- One frame ----------
let previous=performance.now(),saveElapsed=0,slow=0,frames=0,frameIndex=0,ratio=Math.min(devicePixelRatio,2);const camTarget=new THREE.Vector3(),desired=new THREE.Vector3(),focus=new THREE.Vector3(),point=new THREE.Vector3();
const setText=(s,t)=>{const e=$(s);if(e.textContent!==t)e.textContent=t;};
const touch=!!globalThis.matchMedia?.('(pointer:coarse)').matches;if(touch)$('#cast').textContent='Cast a line';
function snapCamera(){camTarget.set(player.position.x,0,player.position.z);camera.position.set(camTarget.x+CAMERA[0],CAMERA[1],camTarget.z+CAMERA[2]);}
// If a device struggles, soften the picture before the movement suffers.
function pacing(raw){if(document.hidden||raw>.5)return;slow+=raw;if(++frames<90)return;const average=slow/frames;slow=frames=0;if(average>1/36){if(ratio>1){ratio=Math.max(1,ratio-.35);renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);}else renderer.shadowMap.autoUpdate=false;}}
function animate(now){
 requestAnimationFrame(animate);const raw=Math.max(0,(now-previous)/1000),dt=Math.min(raw,.05);previous=now;elapsed+=dt;saveElapsed+=dt;pacing(raw);if(!renderer.shadowMap.autoUpdate&&++frameIndex%4===0)renderer.shadowMap.needsUpdate=true;
 if(started){worldMinutes+=dt*1.6;if(worldMinutes>=1440){worldMinutes-=1440;newDay();}if(saveElapsed>8){save();saveElapsed=0;}}
 move(dt);
 if(onBoat){boat.position.y=Math.sin(elapsed*1.4)*.045;boat.rotation.z=Math.sin(elapsed*1.2)*.025;player.position.set(boat.position.x,.55+boat.position.y,boat.position.z);player.rotation.y=fishing.phase==='idle'?boat.rotation.y:player.rotation.y;}else boat.position.y=Math.sin(elapsed*1.3)*.05;
 wake.position.set(boat.position.x,-.4,boat.position.z);wake.rotation.y=boat.rotation.y;
 const minutes=displayedMinutes(),{rain,mist,wind}=life.levels,sky=lighting.update(minutes,dt,elapsed,{rain,mist,beaconPower:state.flags.beacon?1.25:.4}),night=lighting.night,p=player.position;
 village.update(elapsed,dt);shellhaven.update(elapsed,state.shellPickups);atmosphere.update(elapsed,dt,night,onBoat);water.userData.sea.update(elapsed,{night,rain,wind});
 conversations.update(dt,elapsed);soundtrack.setScene({rain,night});soundtrack.update(dt,elapsed);fishing.update(dt,elapsed);
 const target=started?storyTarget():null,talking=conversations.active;
 life.update({t:elapsed,dt,night,weather:weather(),slot:state.day*8+Math.floor(worldMinutes/180),state,player,onBoat,focus:camTarget,target:talking?null:target,festival:state.flags.festival});
 for(let i=0;i<trees.length;i++)trees[i].rotation.z=Math.sin(elapsed*(.7+wind)+i)*(.012+wind*.018);
 for(let i=0;i<sways.length;i++)sways[i].rotation.z=Math.sin(elapsed*(1.1+wind)+i)*(.06+wind*.08);
 for(let i=0;i<smoke.length;i++){smoke[i].position.y=6.5+(i%3)*.8+Math.sin(elapsed*.6+i)*.25;smoke[i].position.x+=Math.sin(elapsed*.3+i)*dt*.03;}
 birds.forEach((b,i)=>{b.position.x+=dt*.65;if(b.position.x>45)b.position.x=-45;b.position.y+=Math.sin(elapsed*2+i)*dt*.07;b.rotation.z=Math.sin(elapsed*4+i)*.1;});
 for(const [i,v] of people.entries())if(v!==talking)v.model.position.y=1.1+Math.sin(elapsed*1.6+i)*.012;
 // Words on the screen
 near=canAct()&&fishing.phase==='idle'?findNear():null;const canCast=started&&!talking&&fishing.phase==='idle'&&!fishing.card&&!!castSpot();
 setText('#interact',touch?(near?.text||'').replace('E · ',''):near?.text||'');$('#interact').hidden=!near||!!talking||fishing.card;$('#cast').hidden=!canCast;
 const ripples=onBoat&&life.hotspotAt(p.x,p.z),zone=zoneAt(p);
 setText('#placename',onBoat?zone.name:p.x<-20?(p.z>6?'Shellhaven':'Lighthouse Landing'):p.x>19?'Reedwater Island':'Willow Harbour');
 setText('#placehint',ripples?'The water is rippling. A lovely place to cast.':onBoat?zone.hint:p.x<-20&&p.z>6?'Tea, seashells, and familiar faces.':'Somewhere you can take your time.');
 const mins=Math.floor(minutes),w=WEATHER[weather()];setText('#clock',`${String(Math.floor(mins/60)).padStart(2,'0')}:${String(mins%60).padStart(2,'0')}`);
 document.body.classList.toggle('night',night>.5);setText('#weather-icon',weather()!=='clear'?w.icon:sky.night>.5?'☾':'☀');setText('#timehint',weather()==='clear'?sky.period:w.label);
 const toggle=sky.night>.5?'☀ Day':'☾ Night';if(toggle!==$('#time-toggle').dataset.mode){$('#time-toggle').dataset.mode=toggle;$('#time-toggle').innerHTML=toggle.replace(/ (.*)/,' <span>$1</span>');$('#time-toggle').ariaLabel=sky.night>.5?'Wait for daylight':'Wait for moonlight';}
 if(target){const dx=target.x-p.x,dz=target.z-p.z;$('#storyarrow').hidden=Math.hypot(dx,dz)<3;$('#storyarrow').style.transform=`rotate(${Math.atan2(dx*RIGHT[0]+dz*RIGHT[1],dx*FORWARD[0]+dz*FORWARD[1])}rad)`;}else $('#storyarrow').hidden=true;
 // Camera
 if(festivalShow>0&&!talking){festivalShow-=dt;if(festivalShow<=0)banner('THE LANTERN FESTIVAL','The lights are home','They will drift here every night from now on.');}
 focus.set(started?p.x:0,0,started?p.z:-3);if(talking)focus.set((p.x+talking.x)/2,0,(p.z+talking.z)/2);else if(fishing.phase!=='idle')focus.set((p.x+fishing.spot.x)/2,0,(p.z+fishing.spot.z)/2);
 let size=!started?47:talking?18:festivalShow>0?52:fishing.phase!=='idle'?22:overview?52:onBoat?36:29;if(started&&!talking)size*=zoom;if(innerWidth<600)size*=1.15;
 if(fishing.phase!=='idle'||fishing.card){focus.x-=FORWARD[0]*size*.32;focus.z-=FORWARD[1]*size*.32;} // keep the float above the fishing panel
 const ease=1-Math.exp(-dt*2.4);camTarget.lerp(focus,ease);viewSize+=(size-viewSize)*ease;camera.left=-viewSize*innerWidth/innerHeight/2;camera.right=-camera.left;camera.top=viewSize/2;camera.bottom=-viewSize/2;camera.updateProjectionMatrix();
 desired.set(camTarget.x+CAMERA[0],CAMERA[1],camTarget.z+CAMERA[2]);camera.position.copy(desired);camera.lookAt(camTarget.x,.8,camTarget.z-1.5);
 sun.position.set(camTarget.x-22,40,camTarget.z+15);sun.target.position.set(camTarget.x,0,camTarget.z);sun.target.updateMatrixWorld();
 const nearby=$('#nearby');if(near?.type==='person'){point.set(near.v.x,3.8,near.v.z).project(camera);nearby.hidden=false;nearby.style.left=(point.x*.5+.5)*innerWidth+'px';nearby.style.top=(-point.y*.5+.5)*innerHeight+'px';setText('#nearby',near.v.name+(vendors.includes(near.v)&&ready(near.v)?' ♥':'')+' · E');}else nearby.hidden=true;
 renderer.render(scene,camera);
}
updateSoundButton();renderOrders();renderStory();$('#sound').classList.toggle('muted',!settings.sound);$('#loading').remove();if(!fresh)$('#begin').innerHTML='Come back home <span>☀</span>';
requestAnimationFrame(animate);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);});
addEventListener('beforeunload',save);addEventListener('pagehide',save);
window.__littleTides={getState:()=>({coins:state.coins,fish:state.fish,phase:fishing.phase,onBoat,story:state.story,day:state.day,player:{x:player.position.x,z:player.position.z},orders:state.orders}),scene,drawn};
