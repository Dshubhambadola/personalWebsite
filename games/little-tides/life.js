// The living details laid over the village: rippling fishing spots, drifting letters, weather,
// the harbour cat, home comforts and the lantern festival.
import {BOTTLES} from './story.js';
export function createLife(api){
 const {THREE,scene,group,mesh,box,cyl,ball,line,roof,openWater,clearGround,zones}=api;
 const dummy=new THREE.Object3D(),dynamic=o=>{o.userData.dynamic=true;return o;};
 const flat=(geo,material,parent)=>{const m=new THREE.Mesh(geo,material);m.rotation.x=-Math.PI/2;parent.add(m);return m;};
 const see=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});

 // Meadow: grass and tiny flowers wherever nobody walks or builds.
 const blade=new THREE.ConeGeometry(.05,.34,3);blade.translate(0,.17,0);
 const grass=new THREE.InstancedMesh(blade,new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1}),2000);
 const petals=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07,0),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1}),150);
 const colour=new THREE.Color();let g=0,f=0,seed=1;const random=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let tries=0;tries<6000&&(g<2000||f<150);tries++){
  const a=api.islands[Math.floor(random()*api.islands.length)],x=a.x+(random()*2-1)*a.rx,z=a.z+(random()*2-1)*a.rz;if(!clearGround(x,z))continue;
  if(f<150&&tries%5===0){dummy.position.set(x,1.16,z);dummy.rotation.set(0,0,0);dummy.scale.setScalar(.7+random()*.7);dummy.updateMatrix();petals.setMatrixAt(f,dummy.matrix);petals.setColorAt(f++,colour.set(['#f3e6c4','#e2a58c','#c9a2bd','#ecc66f'][Math.floor(random()*4)]));continue;}
  for(let j=0;j<3&&g<2000;j++){dummy.position.set(x+random()*.25,1.02,z+random()*.25);dummy.rotation.set((random()-.5)*.6,random()*3,(random()-.5)*.6);dummy.scale.setScalar(.6+random()*.8);dummy.updateMatrix();grass.setMatrixAt(g,dummy.matrix);grass.setColorAt(g++,colour.set(['#8fa468','#9db274','#7f9860'][j]));}
 }
 grass.count=g;petals.count=f;for(const m of [grass,petals]){m.receiveShadow=true;m.frustumCulled=false;scene.add(m);}

 // Rippling water: one good spot in each fishing ground, moving on every three hours.
 const spots=zones.map(zone=>{const root=dynamic(group(0,-.38,0));
  const rings=[0,1,2].map(()=>flat(new THREE.RingGeometry(.94,1,40),see('#f4f3da',.4),root));
  const shadows=[0,1,2,3].map(()=>{const s=flat(new THREE.CircleGeometry(.3,12),see('#1d4a4f',.38),root);s.scale.set(.5,1.4,1);return s;});
  return{zone,root,rings,shadows,x:0,z:0,slot:-1};});
 function placeSpots(slot){for(const [i,s] of spots.entries()){if(s.slot===slot)continue;s.slot=slot;
  for(let k=0;k<60;k++){const angle=(slot*2.4+i*1.7+k*.61)%(Math.PI*2),r=4+(k%5)*1.3,x=s.zone.x+Math.cos(angle)*r,z=s.zone.z+Math.sin(angle)*r;if(openWater(x,z,2.2)&&!api.harbours.some(h=>Math.hypot(h.x-x,h.z-z)<4)){s.x=x;s.z=z;break;}}
  s.root.position.set(s.x,-.38,s.z);}}

 const bottles=BOTTLES.map((b,i)=>{const root=dynamic(group(b.x,-.3,b.z)),body=cyl(.13,.15,.42,'#8fc0a4',0,.05,0,root,8);body.rotation.z=1.15;const cork=cyl(.06,.06,.12,'#b58e5e',-.24,.17,0,root,6);cork.rotation.z=1.15;const ring=flat(new THREE.RingGeometry(.9,1,32),see('#fff6d5',.4),root);return{...b,id:i,root,ring};});

 // The harbour cat.
 const cat=dynamic(group(-8.4,1.09,7.4));const fur='#c98f5a',cream='#f0ddb8';
 const body=ball(.2,fur,0,.24,0,cat,2);body.scale.set(.85,.9,1.45);ball(.16,fur,0,.45,.26,cat,2);ball(.08,cream,0,.41,.38,cat,1);
 for(const s of [-1,1]){const ear=cyl(0,.06,.12,fur,s*.09,.62,.25,cat,4);ear.rotation.z=-s*.2;ball(.018,'#2f3a33',s*.06,.49,.4,cat,0);for(const z of [-.16,.16])cyl(.045,.045,.2,cream,s*.1,.1,z,cat,5);}
 const tail=dynamic(group(0,.3,-.26,cat));cyl(.035,.045,.42,fur,0,.2,-.04,tail,6).rotation.x=-.25;ball(.05,cream,0,.41,-.09,tail,1);
 let catWalk=0;

 // Things bought for the cottage appear beside it.
 const comforts={garden:dynamic(group(-13.9,1.07,8.2)),lights:dynamic(group()),bench:dynamic(group(-8.1,1.08,5))};
 for(let i=0;i<4;i++){box(.42,.18,1.1,'#8d7350',i*.55,.09,0,comforts.garden);for(let j=0;j<3;j++){ball(.13,'#7f9c5d',i*.55,.27,-.35+j*.35,comforts.garden);ball(.08,['#e4b573','#b391ab','#f0dfc8','#d2825f'][(i+j)%4],i*.55,.42,-.35+j*.35,comforts.garden);}}
 const bulb=new THREE.MeshStandardMaterial({color:'#f7d58a',emissive:'#ffcf7a',emissiveIntensity:.4});
 for(const x of [-13.3,-8.7])cyl(.05,.07,2.6,'#7d6a4b',x,2.35,8,comforts.lights,6);
 for(let i=0;i<=10;i++){const x=-13.3+i*.46,y=3.6-Math.sin(i/10*Math.PI)*.45;if(i)line([x-.46,3.6-Math.sin((i-1)/10*Math.PI)*.45,8],[x,y,8],'#5b5a45',comforts.lights);ball(.085,bulb,x,y-.1,8,comforts.lights,1);}
 box(.5,.1,1.5,'#a98a5e',0,.45,0,comforts.bench);box(.1,.5,1.5,'#b99a6c',-.22,.72,0,comforts.bench);for(const z of [-.6,.6])box(.42,.42,.1,'#77684a',0,.22,z,comforts.bench);cyl(.04,.04,2.3,'#8a7a59',-.4,1.15,0,comforts.bench,6);cyl(.06,1.15,.45,'#cf8d6c',-.1,2.35,0,comforts.bench,10);

 // A golden arrowhead floats over whoever the story is about.
 const marker=dynamic(group());const gem=new THREE.Mesh(new THREE.ConeGeometry(.2,.42,4),new THREE.MeshBasicMaterial({color:'#e9b44f'}));gem.rotation.x=Math.PI;marker.add(gem);

 // Rain falls in a volume carried by the camera's target.
 const rainMaterial=new THREE.LineBasicMaterial({color:'#e3eee8',transparent:true,opacity:0,depthWrite:false}),drops=[],rainPosition=new Float32Array(700*6);
 for(let i=0;i<700;i++)drops.push([(random()-.5)*64,random()*26,(random()-.5)*64,17+random()*7]);
 const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPosition,3));
 const rain=dynamic(new THREE.LineSegments(rainGeometry,rainMaterial));rain.frustumCulled=false;rain.visible=false;scene.add(rain);

 // Festival lanterns: most drift on the tide, some climb.
 const count=130,paper=new THREE.InstancedMesh(new THREE.CylinderGeometry(.2,.15,.36,6),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0}),count);paper.frustumCulled=false;paper.visible=false;scene.add(paper);
 const shine=new THREE.InstancedMesh(new THREE.CircleGeometry(.85,18),see('#ffc873',0),count);shine.frustumCulled=false;shine.visible=false;scene.add(shine);
 const flames=[];while(flames.length<count){const x=-52+random()*88,z=-6+random()*52;if(openWater(x,z,1.4))flames.push({x,z,sky:flames.length%3===0,phase:random()*40});}
 flames.forEach((_,i)=>paper.setColorAt(i,colour.set(['#ffd58c','#ffb877','#ffe6b4','#f79f79'][i%4])));

 // Reusable splash rings.
 const splashes=Array.from({length:8},()=>{const m=flat(new THREE.RingGeometry(.86,1,28),see('#fbf8e4',0),scene);dynamic(m);m.visible=false;return{m,age:9,size:1};});let next=0;
 const levels={rain:0,mist:0,wind:0};
 return{
  spots,bottles,cat,comforts,levels,marker,bulb,
  splash(x,z,size=1){const s=splashes[next=(next+1)%8];s.age=0;s.size=size;s.m.position.set(x,-.37,z);s.m.visible=true;},
  hotspotAt:(x,z)=>spots.find(s=>Math.hypot(s.x-x,s.z-z)<3.4)||null,
  update({t,dt,night,weather,slot,state,player,onBoat,moving,focus,target,festival}){
   placeSpots(slot);
   for(const [k,v] of Object.entries({rain:weather==='rain'?1:0,mist:weather==='mist'?1:0,wind:weather==='breeze'?1:weather==='rain'?.5:0}))levels[k]+=(v-levels[k])*Math.min(1,dt*.6);
   spots.forEach((s,i)=>{s.rings.forEach((r,k)=>{const age=(t*.28+k/3+i*.2)%1;r.scale.setScalar(.4+age*2.3);r.material.opacity=(1-age)*(.5-night*.15);});s.shadows.forEach((h,k)=>{const a=t*(.5+k*.07)+k*1.6,r=1+k*.35;h.position.set(Math.cos(a)*r,.003,Math.sin(a)*r);h.rotation.z=-a;});});
   for(const b of bottles){b.root.visible=!state.bottles.includes(b.id);b.root.position.y=-.3+Math.sin(t*1.3+b.id)*.06;b.root.rotation.y=Math.sin(t*.4+b.id)*.5;const age=(t*.4+b.id*.2)%1;b.ring.scale.setScalar(.3+age);b.ring.material.opacity=(1-age)*.5;}
   for(const s of splashes)if(s.m.visible){s.age+=dt;const p=s.age/1.1;s.m.scale.setScalar(s.size*(.2+p*1.5));s.m.material.opacity=Math.max(0,.75*(1-p));if(p>=1)s.m.visible=false;}
   for(const [k,o] of Object.entries(comforts))o.visible=state.home.includes(k);bulb.emissiveIntensity=.4+night*2.2;
   // The cat keeps a polite distance, and sits in the bow at sea.
   tail.rotation.z=Math.sin(t*1.7)*.35;
   if(state.flags.cat){
    if(onBoat){cat.position.set(player.position.x+Math.sin(player.rotation.y)*1.05,.6,player.position.z+Math.cos(player.rotation.y)*1.05);cat.rotation.y=player.rotation.y;}
    else{const dx=player.position.x-cat.position.x,dz=player.position.z-cat.position.z,d=Math.hypot(dx,dz);
     if(d>9){cat.position.x=player.position.x-.7;cat.position.z=player.position.z-.7;}
     else if(d>1.5){const speed=Math.min(6,(d-1.2)*3.2)*dt/d;cat.position.x+=dx*speed;cat.position.z+=dz*speed;cat.rotation.y=Math.atan2(dx,dz);catWalk+=dt*14;}
     cat.position.y=1.09+Math.abs(Math.sin(catWalk))*.05;}
   }
   marker.visible=!!target;if(target){marker.position.set(target.x,(target.person?3.25:2.6)+Math.sin(t*2.4)*.14,target.z);marker.rotation.y=t*1.4;}
   rain.visible=levels.rain>.02;rainMaterial.opacity=levels.rain*.34;
   if(rain.visible){for(let i=0;i<700;i++){const d=drops[i];d[1]-=d[3]*dt;if(d[1]<-.4)d[1]+=26;const k=i*6;rainPosition[k]=d[0]+focus.x;rainPosition[k+1]=d[1];rainPosition[k+2]=d[2]+focus.z;rainPosition[k+3]=d[0]+focus.x+.07;rainPosition[k+4]=d[1]+.65;rainPosition[k+5]=d[2]+focus.z;}rainGeometry.attributes.position.needsUpdate=true;}
   const glow=festival?night:0;paper.visible=shine.visible=glow>.02;paper.material.opacity=glow;shine.material.opacity=glow*.2;
   if(paper.visible){flames.forEach((l,i)=>{const climb=l.sky?(t*.45+l.phase)%22:0,x=l.x+Math.sin(t*.13+l.phase)*1.1,z=l.z+Math.cos(t*.1+l.phase)*.8,fade=l.sky?Math.min(1,(22-climb)/4):1;
     dummy.position.set(x,-.18+climb+Math.sin(t*1.2+l.phase)*.04,z);dummy.rotation.set(0,l.phase,0);dummy.scale.setScalar(fade);dummy.updateMatrix();paper.setMatrixAt(i,dummy.matrix);
     dummy.position.set(x,-.386,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.setScalar(Math.max(0,1-climb*.25)*(1+Math.sin(t*3+l.phase)*.06));dummy.updateMatrix();shine.setMatrixAt(i,dummy.matrix);});paper.instanceMatrix.needsUpdate=shine.instanceMatrix.needsUpdate=true;}
  }
 };
}
