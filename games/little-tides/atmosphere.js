// Small, shared batches keep the sea alive without adding shadow passes.
export function createAtmosphere({THREE,scene,islands,boat}){
 const root=new THREE.Group();root.name='Harbour atmosphere';root.userData.keep=true;scene.add(root);
 const dummy=new THREE.Object3D();
 const waterMaterial=new THREE.MeshBasicMaterial({color:'#e4edcf',transparent:true,opacity:.22,depthWrite:false});
 const flecks=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),waterMaterial,180);flecks.frustumCulled=false;root.add(flecks);
 const seeds=[];
 for(let i=0;i<180;i++){
  const x=Math.sin(i*127.1)*64,z=Math.cos(i*311.7)*49+8;
  seeds.push({x,z,water:!islands.some(a=>((x-a.x)/(a.rx+1.3))**2+((z-a.z)/(a.rz+1.3))**2<1)});
 }
 const shores=islands.map(a=>{
  const points=[];
  for(let i=0;i<=96;i++){
   const angle=i/96*Math.PI*2;
   const edge=1+.035*Math.sin(angle*3)+.025*Math.cos(angle*5)+.02*Math.sin(angle*8);
   points.push(new THREE.Vector3(Math.cos(angle)*a.rx*edge,-.395,Math.sin(angle)*a.rz*edge));
  }
  const shore=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#f1e8cb',transparent:true,opacity:.3,depthWrite:false}));
  shore.position.set(a.x,0,a.z);root.add(shore);return shore;
 });
 const reflectionMaterial=new THREE.MeshBasicMaterial({color:'#ffd69a',transparent:true,opacity:0,depthWrite:false});
 const reflections=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),reflectionMaterial,64);reflections.frustumCulled=false;root.add(reflections);
 const lamps=[[-9,13.3],[-13,14.5],[-22,24],[-34,33],[-28,-1],[29,14],[0,17],[5,13]];
 const wakeMaterial=new THREE.MeshBasicMaterial({color:'#e2ebd2',transparent:true,opacity:.065,depthWrite:false,side:THREE.DoubleSide});
 const trails=new THREE.InstancedMesh(new THREE.RingGeometry(.95,1,28),wakeMaterial,16);trails.frustumCulled=false;root.add(trails);
 const history=Array.from({length:16},()=>({x:0,z:0,age:9}));let cursor=0,lastX=boat.position.x,lastZ=boat.position.z;
 const wingMaterial=new THREE.MeshBasicMaterial({color:'#e5bd86',transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false});
 const butterflies=new THREE.InstancedMesh(new THREE.PlaneGeometry(.14,.2),wingMaterial,16);butterflies.frustumCulled=false;root.add(butterflies);
 const gardens=[[-14,-4],[-3,-8],[6,-14],[-40,25]];
 return {root,update(t,dt,night,onBoat){
  waterMaterial.opacity=.19-night*.09;
  seeds.forEach((s,i)=>{dummy.position.set(s.x+Math.sin(t*.2+i)*.25,-.398,s.z+Math.cos(t*.13+i)*.12);dummy.rotation.set(-Math.PI/2,0,-.2);const pulse=.45+.55*Math.sin(t*.7+i)**2;dummy.scale.set(s.water?( .3+i%7*.12)*pulse:0,.018+i%3*.008,1);dummy.updateMatrix();flecks.setMatrixAt(i,dummy.matrix);});flecks.instanceMatrix.needsUpdate=true;
  shores.forEach((s,i)=>{const swell=1.035+Math.sin(t*.65+i)*.012;s.scale.set(swell,1,swell);s.material.opacity=(.24+Math.sin(t*.65+i)*.08)*(1-night*.6);});
  reflectionMaterial.opacity=night*.26;reflections.visible=night>.01;
  lamps.forEach(([x,z],j)=>{for(let k=0;k<8;k++){const i=j*8+k;dummy.position.set(x+Math.sin(t*1.6+k+j)*(.06+k*.018),-.392,z+1+k*.3);dummy.rotation.set(-Math.PI/2,0,.05*Math.sin(t+k));dummy.scale.set((.7-k*.065)*(.65+Math.sin(t*1.3+i)**2*.35),.05+k*.004,1);dummy.updateMatrix();reflections.setMatrixAt(i,dummy.matrix);}});reflections.instanceMatrix.needsUpdate=true;
  const distance=Math.hypot(boat.position.x-lastX,boat.position.z-lastZ);
  if(onBoat&&distance>.32&&distance<4){const h=history[cursor];h.x=boat.position.x;h.z=boat.position.z;h.age=0;cursor=(cursor+1)%history.length;lastX=boat.position.x;lastZ=boat.position.z;}
  else if(!onBoat||distance>=4){lastX=boat.position.x;lastZ=boat.position.z;}
  history.forEach((h,i)=>{h.age+=dt;const life=Math.max(0,1-h.age/3.5),size=1+h.age*.6;dummy.position.set(h.x,-.389,h.z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(size*life,size*.65*life,1);dummy.updateMatrix();trails.setMatrixAt(i,dummy.matrix);});trails.instanceMatrix.needsUpdate=true;
  butterflies.visible=night<.7;wingMaterial.opacity=(1-night)*.8;
  gardens.forEach(([x,z],i)=>{for(let b=0;b<2;b++){const n=i*2+b,angle=t*.45+n;for(let side=0;side<2;side++){dummy.position.set(x+Math.sin(angle)*1.1,1.9+Math.sin(t*.8+n)*.35,z+Math.cos(angle*.8)*.65);dummy.rotation.set(.35,angle,(side?1:-1)*(.5+Math.sin(t*9+n)*.6));dummy.scale.set(1,1,1);dummy.updateMatrix();butterflies.setMatrixAt(n*2+side,dummy.matrix);}}});butterflies.instanceMatrix.needsUpdate=true;
 }};
}
