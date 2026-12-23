import * as THREE from './vendor/three.module.js';
export function createAreas({box,cyl,sphere,mesh,mat}){
 const toy=new THREE.Group();
 box(toy,0,-.8,0,100,1,80,0x9e745a);box(toy,0,-.2,0,40,.9,16,0xa7704d);
 for(const z of [-7.8,7.8]){box(toy,0,.25,z,40,.8,.4,0x8f6047);box(toy,0,.7,z,40,.1,.46,0xc99c6e);}
 for(const x of [-20,20])box(toy,x,.25,0,.4,.8,16,0x8f6047);
 const colors=[0xbb795f,0x749293,0xc5a65b,0x7c9275];
 // Oversized toy blocks turn the table into a canyon at miniature scale.
 for(let i=0;i<12;i++){const x=-26+i*4.6,h=3.2+(i%3)*1.7;box(toy,x,h/2,-13,4.2,h,4,colors[i%4]);box(toy,x,h+.1,-13,4.25,.2,4.25,colors[(i+1)%4]);if(i%2===0){const arch=cyl(toy,x,h+1.1,-13,1.7,1.7,2,colors[(i+2)%4],3);arch.rotation.y=Math.PI/2;}}
 for(const x of [-24,24]){box(toy,x,2,0,3,4,4,0x759390);box(toy,x,4.2,0,3.5,.4,4.5,0xc8aa69);}
 const pencil=new THREE.Group();toy.add(pencil);pencil.position.set(22,1,-6);pencil.rotation.z=.4;const p=cyl(pencil,0,4,0,.35,.35,8,0xd3a548,6);const nib=cyl(pencil,0,8.6,0,0,.35,1.2,0xd5b78a,6);
 const moon=new THREE.Group();box(moon,0,-.7,0,130,.7,130,0x303f50);
 for(const z of [-7.8,7.8]){box(moon,0,.25,z,40,1,.4,0x5c6a7e);box(moon,0,.8,z,40,.12,.5,0x8c9baf);}
 for(const x of [-20,20])box(moon,x,.25,0,.4,1,16,0x5c6a7e);
 for(let i=0;i<20;i++){const x=-34+i*3.5,h=3+(i%4)*.8;box(moon,x,h/2,-16,3.3,h,.3,i%2?0x41536b:0x485e72);}
 for(const [x,z,s] of [[-22,-10,1.3],[19,-11,1.8],[25,1,1],[-25,4,.8],[8,-13,.9]]){const g=new THREE.Group();moon.add(g);g.position.set(x,.1,z);g.scale.setScalar(s);cyl(g,0,1.2,0,.15,.24,2.4,0x9aa4a1,12);const cap=sphere(g,0,2.3,0,1.4,0x8d8aa9,24);cap.scale.y=.45;for(let i=0;i<5;i++)sphere(g,Math.sin(i*2)*.9,2.68,Math.cos(i*2)*.9,.12,0xd8dfc3,8);}
 const moonLight=new THREE.MeshStandardMaterial({color:0xe0dfb6,emissive:0xe0dfb6,emissiveIntensity:.6,roughness:1});sphere(moon,-15,13,-35,3,moonLight,32).scale.x=38/54;
 const starPositions=[];let s=4821;for(let i=0;i<130;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;const a=s/4294967296;s=(Math.imul(s,1664525)+1013904223)>>>0;starPositions.push((a-.5)*130,8+s/4294967296*38,-38-(i%7));}
 const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));moon.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xf4eac6,size:.13,sizeAttenuation:true})));
 for(const x of [-18,-6,6,18]){cyl(moon,x,1,-8.8,.035,.04,2,0x798a84,8);sphere(moon,x,2.1,-8.8,.23,new THREE.MeshStandardMaterial({color:0xffdc98,emissive:0xffb75f,emissiveIntensity:2}),12);}

 // The bath: enamel rim, tiled wall, brass taps and a duck who has seen it all.
 const bath=new THREE.Group(),white=mat(0xf6f2ea,.25,.05),brass=mat(0xd2a95a,.3,.6);
 box(bath,0,-.5,0,150,.6,90,0x9cc9cf);const suds=new THREE.MeshStandardMaterial({color:0x86c5d3,roughness:.12,metalness:.1,transparent:true,opacity:.92});const pool=mesh(new THREE.PlaneGeometry(74,30),suds,bath,0,.25,0);pool.rotation.x=-Math.PI/2;pool.castShadow=false;
 for(const z of [-12.5,14])for(let i=0;i<2;i++)box(bath,0,.2+i*1.1,z+Math.sign(z)*i*.5,78,1.2,1.4+i*.5,white);
 for(const x of [-36.5,36.5])for(let i=0;i<2;i++)box(bath,x+Math.sign(x)*i*.5,.2+i*1.1,0,1.4+i*.5,1.2,27,white);
 const tile=document.createElement('canvas');tile.width=tile.height=128;const pen=tile.getContext('2d');pen.fillStyle='#d9ece9';pen.fillRect(0,0,128,128);pen.fillStyle='#a9d2d2';pen.fillRect(0,0,64,64);pen.fillStyle='#c3e0dd';pen.fillRect(64,64,64,64);pen.strokeStyle='#f7fbf7';pen.lineWidth=5;pen.strokeRect(0,0,128,128);pen.beginPath();pen.moveTo(64,0);pen.lineTo(64,128);pen.moveTo(0,64);pen.lineTo(128,64);pen.stroke();
 const tiles=new THREE.CanvasTexture(tile);tiles.wrapS=tiles.wrapT=THREE.RepeatWrapping;tiles.repeat.set(20,4);tiles.colorSpace=THREE.SRGBColorSpace;const wall=mesh(new THREE.PlaneGeometry(130,26),new THREE.MeshStandardMaterial({map:tiles,roughness:.4}),bath,0,12.6,-17);wall.castShadow=false;
 for(const x of [-3.2,3.2]){cyl(bath,x,2.6,-13,.45,.6,1,brass,20);const handle=new THREE.Group();bath.add(handle);handle.position.set(x,3.3,-13);for(let i=0;i<4;i++){const s=sphere(handle,Math.cos(i*Math.PI/2)*.65,0,Math.sin(i*Math.PI/2)*.65,.24,brass);s.castShadow=true;}sphere(handle,0,.1,0,.3,i_colour(x));}
 function i_colour(x){return x<0?0xd96a58:0x5b97c4;}
 cyl(bath,0,3,-13,.55,.65,2,brass,20);const spout=mesh(new THREE.TorusGeometry(1.25,.38,12,24,Math.PI),brass,bath,0,4,-11.75);spout.rotation.y=Math.PI/2;
 const duck=new THREE.Group();bath.add(duck);duck.position.set(23,.7,-9.3);duck.scale.setScalar(1.7);const db=sphere(duck,0,.4,0,1,0xf7cf3c,20);db.scale.set(1.25,.8,.95);sphere(duck,.75,1.45,0,.62,0xf7cf3c,20);const beak=cyl(duck,1.42,1.38,0,.05,.26,.4,0xe98a35,12);beak.rotation.z=-Math.PI/2;for(const z of [-.3,.3])sphere(duck,1.18,1.6,z,.09,0x2c3b38,10);const dt=sphere(duck,-1.15,.75,0,.35,0xf7cf3c,12);dt.scale.set(1,.8,.7);duck.rotation.y=-.5;bath.userData.duck=duck;
 const boat=new THREE.Group();bath.add(boat);boat.position.set(-22,.6,-9.5);const hull=box(boat,0,.2,0,3.4,.8,1.5,0xd96a58);hull.castShadow=true;box(boat,0,.65,0,3.1,.2,1.3,0xf4e6c8);cyl(boat,0,2.1,0,.07,.07,3,0xb68a52,8);const sail=mesh(new THREE.ConeGeometry(1.1,2.3,3),mat(0xf7f0df),boat,.35,2.2,0);sail.scale.z=.08;bath.userData.boat=boat;
 // A toy train keeps to its timetable behind the ridge.
 const train=new THREE.Group();toy.add(train);for(let i=0;i<4;i++){const car=new THREE.Group();train.add(car);car.position.x=-i*2.35;box(car,0,.75,0,2,i?.8:.9,1.2,[0xc4574a,0x4f8f8a,0xd9a441,0x7c8f5c][i]);if(i)box(car,0,1.25,0,1.6,.3,.9,0x7d5b41);else{box(car,-.55,1.55,0,.8,.9,1.15,0xc4574a);box(car,-.55,2.05,0,1,.14,1.3,0x3f4c46);cyl(car,.6,1.55,0,.22,.16,.8,0x3f4c46,12);}for(const x of [-.6,.6])for(const z of [-.62,.62]){const w=cyl(car,x,.32,z,.32,.32,.12,0x39413c,14);w.rotation.x=Math.PI/2;}}
 for(const z of [-10.3,-9.5])box(toy,0,.02,z,96,.12,.12,0x8b8f86);for(let i=0;i<48;i++)box(toy,-47+i*2,-.03,-9.9,.4,.1,1.5,0x6e5140);train.position.set(0,0,-9.9);toy.userData.train=train;
 return [toy,moon,bath];
}
