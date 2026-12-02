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
 const moonLight=new THREE.MeshStandardMaterial({color:0xe0dfb6,emissive:0xe0dfb6,emissiveIntensity:.6,roughness:1});sphere(moon,-18,8,-35,3,moonLight,32);
 const starPositions=[];let s=4821;for(let i=0;i<130;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;const a=s/4294967296;s=(Math.imul(s,1664525)+1013904223)>>>0;starPositions.push((a-.5)*130,8+s/4294967296*38,-38-(i%7));}
 const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));moon.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xf4eac6,size:.13,sizeAttenuation:true})));
 for(const x of [-18,-6,6,18]){cyl(moon,x,1,-8.8,.035,.04,2,0x798a84,8);sphere(moon,x,2.1,-8.8,.23,new THREE.MeshStandardMaterial({color:0xffdc98,emissive:0xffb75f,emissiveIntensity:2}),12);}
 return [toy,moon];
}
