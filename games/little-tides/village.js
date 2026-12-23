// A harbour that carries on with its own small life around the player.
export function buildVillage(api){
 const {THREE,scene,group,box,cyl,ball,line,house,tree,path,roof,mat,label}=api;
 const collisions=[],boats=[],walkers=[],gulls=[],flags=[],flowers=[];
 const cottages=[[-14,-7,3.3,3.2,'#d8d7bd','#869c98'],[-8,-11,3.6,3.3,'#efddbc','#bc8068'],[-2,-13,3.6,3.4,'#d1d8c1','#718b80'],[4,-12,3.1,3,'#e5cdb2','#9c7970'],[11,-9,3.4,3.3,'#e5dcc2','#83969b'],[-14,-1,2.8,2.8,'#d4d1b5','#a68a6a'],[6,-17,3.2,2.8,'#e6d8b4','#b88d6e']];
 for(const [x,z,w,d,c,r] of cottages){let home=house(x,z,w,d,c,r,'');home.scale.y=.9+(Math.abs(x)%4)*.08;home.rotation.y=Math.sin(x)*.035;collisions.push([x,z,w,d]);path(x,z+d/2+1,1.1,2.5);for(let j=0;j<4;j++){let pot=cyl(.15,.12,.24,'#b57c62',x-w/2+.35+j*.32,1.2,z+d/2+.8);let f=ball(.13,['#e4b573','#b391ab','#e5d0c2','#d2947c'][j],pot.position.x,1.46,pot.position.z);flowers.push(f);}}
 path(-2,-8,23,1.6);path(-10,-7,1.7,10);path(5,-11,1.5,11);path(-1,-14,11,1.2);
 // Garden fences, laundry and a bicycle outside a real home.
 function fence(x,z,len,turn=false){let g=group(x,1.1,z);if(turn)g.rotation.y=Math.PI/2;for(let i=0;i<=len;i+=.5){box(.11,.75,.12,'#c5bc97',i,.37,0,g);}for(let y of [.25,.6])box(len,.08,.1,'#cec7a5',len/2,y,0,g);}
 fence(-16,-4,4);fence(-16,-6,2,true);fence(-10,-8.5,4);fence(8,-6.5,5);
 for(let i=0;i<11;i++)ball(.2,'#92a677',-16+i*.35,1.25,-4.5);
 for(let x of [-6,-2])cyl(.055,.07,2.2,'#7d7e67',x,2.1,-9);
 line([-6,3.1,-9],[-2,3.1,-9],'#555f52');for(let i=0;i<4;i++){let cloth=box(.5,.7,.035,['#d3b28f','#a9bda9','#d9d1b2','#98aaa6'][i],-5.5+i*.8,2.73,-9);flags.push(cloth);}
 const cycle=group(-12,1.4,-4.4);for(let x of [-.45,.45]){let wheel=new THREE.Mesh(new THREE.TorusGeometry(.32,.028,5,16),mat('#4c665b'));wheel.position.x=x;cycle.add(wheel);}line([-.45,0,0],[0,.55,0],'#a6745c',cycle);line([.45,0,0],[0,.55,0],'#a6745c',cycle);line([-.45,0,0],[.45,0,0],'#a6745c',cycle);line([.45,0,0],[.34,.68,0],'#536d61',cycle);box(.3,.05,.15,'#68735e',0,.6,0,cycle);
 // A small public square and a bakery garden, away from the fish stalls.
 cyl(.95,1.05,.35,'#b5b7a0',-3,1.2,-7);cyl(.83,.83,.05,'#91b3a7',-3,1.4,-7);cyl(.12,.2,.8,'#a7ae97',-3,1.7,-7);ball(.22,'#bfc2a7',-3,2.2,-7);
 for(let x of [-5,1]){box(1.8,.12,.55,'#9b8c68',x,1.5,-7);box(1.8,.5,.1,'#b8a580',x,1.85,-7.25);for(let dx of [-.6,.6])box(.08,.5,.4,'#6c7762',x+dx,1.28,-7);}
 label('BAKERY',6,3.8,-15.55,{width:2.3,size:57});
 for(let x=3;x<9;x+=.6){ball(.22,'#91a16c',x,1.3,-14.8);ball(.09,'#d6b58c',x,1.55,-14.8);}
 // Harbour boardwalk, bollards, ropes, nets and fishing skiffs.
 for(let i=0;i<25;i++)box(.4,.14,2,'#a49572',-14+i*.45,1,10.1);
 for(let x of [-14,-10,-6]){cyl(.12,.17,1.6,'#79775e',x,.6,10.8);cyl(.2,.2,.09,'#c8bb94',x,1.45,10.8);}
 function skiff(x,z,s,c,angle=0){let g=group(x,0,z);g.scale.setScalar(s);g.rotation.y=angle;let hull=cyl(.85,.65,.6,c,0,.1,0,g,8);hull.scale.z=2;box(1.28,.12,2.3,'#c4b58c',0,.43,0,g);for(let q of [-.75,.65])box(1.35,.13,.28,'#ddcca5',0,.6,q,g);box(.09,.08,2.5,'#8d8061',.7,.7,0,g).rotation.y=.4;g.userData.dynamic=true;boats.push({g,x,z,angle});return g;}
 skiff(-9,13.3,.8,'#a87561',.18);skiff(-13,14.5,.9,'#7c9991',-.5);skiff(13,11,.7,'#c1a36a',.6);skiff(-34,24,.8,'#879ca1',-.7);
 for(let x of [-9,-13])line([x,1.2,10.8],[x,.5,12.5],'#7d8067');
 for(let i=0;i<7;i++){line([-15+i*.22,1.2,9.5],[-14.2+i*.22,2.9,9.2],'#777e63');line([-15,1.3+i*.22,9.5],[-12.7,1.7+i*.22,9.2],'#777e63');}
 // A moored schooner: mast, rigging, cloth sails, deckhouse and warm windows.
 const ship=group(-22,0,24);ship.rotation.y=.5;
 let hull=cyl(2,1.7,1.35,'#556f69',0,.2,0,ship,10);hull.scale.z=2.9;box(3.2,.15,8.6,'#b8a984',0,.9,0,ship);box(3.35,.18,8.7,'#d6c69f',0,.6,0,ship);
 for(let z of [-2.8,1.3]){cyl(.09,.15,9,'#8b8061',0,5.1,z,ship);box(5.1,.09,.09,'#a89671',0,8,z,ship);let sail=box(3.9,4.2,.07,'#e5dfc5',0,5.7,z+.04,ship);sail.rotation.y=.08;flags.push(sail);line([-2.2,8,z],[0,1,-4.7],'#6c7c69',ship);line([2.2,8,z],[0,1,4.7],'#6c7c69',ship);}
 box(2.2,1.1,1.8,'#a5ad94',0,1.5,3.1,ship);roof(2.5,.65,2.1,'#847969',0,2.05,3.1,ship);for(let x of [-.65,.65])box(.44,.45,.06,'#e5c88b',x,1.5,4.03,ship);
 ship.userData.dynamic=true;boats.push({g:ship,x:-22,z:24,angle:.5});
 // A little ferry passes slowly outside the harbour.
 const ferry=group(35,0,29);let fh=cyl(1.2,1,.8,'#ae7f67',0,.1,0,ferry,10);fh.scale.z=2.8;ferry.userData.dynamic=true;box(1.7,.13,5.2,'#e0cfaa',0,.5,0,ferry);box(1.55,1.4,2.2,'#d9d8bf',0,1.2,.5,ferry);box(1.8,.15,2.45,'#647f75',0,1.95,.5,ferry);for(let z of [-.15,.65,1.2])box(1.58,.5,.35,'#729993',0,1.35,z,ferry);cyl(.18,.22,.8,'#7f8370',0,2.3,.9,ferry);label('WILLOW HARBOUR',-4,1.7,11.15,{width:3.4,size:35});
 // Hills and pines frame the island instead of an empty horizon.
 for(let i=0;i<9;i++){let x=-44+i*10;let mountain=ball(1,'#98b2a1',x,1,-45-i%3*3);mountain.scale.set(8,5+i%4,6);mountain.castShadow=false;tree(x+2,-39,.85+i%3*.2,1);}
 for(let i=0;i<9;i++)tree(-19+i*4.2,-17.5, .75+i%3*.12, i%3===0?1:0);
 // Proper little gulls: a body, beak and wings rather than distant line marks.
 for(let i=0;i<13;i++){let g=group();ball(.12,'#efe9d4',0,0,0,g);ball(.075,'#f7efdb',0,.05,.13,g);box(.035,.035,.13,'#c5a471',0,.04,.23,g);g.userData.dynamic=true;let wings=[];for(let side of [-1,1]){let w=group(0,0,0,g);w.userData.dynamic=true;let wing=box(.4,.025,.13,'#e5e5cd',side*.2,0,0,w);wing.rotation.y=side*.15;box(.1,.028,.14,'#657c72',side*.39,0,0,w);wings.push(w);}gulls.push({g,wings,seed:i,x:-12+i*2.7,z:12+i%4*3});}
 // Neighbours have places to go, and stop occasionally along the lane.
 for(let i=0;i<5;i++){let g=api.person(-11+i*5,-7,['#9b8980','#90a594','#b49b74','#7d949a','#aa8c70'][i],i%2===0);walkers.push({g,i});}
 const fishSchool=group();fishSchool.userData.dynamic=true;for(let i=0;i<7;i++){let f=ball(.15,new THREE.MeshBasicMaterial({color:'#4e8e86',transparent:true,opacity:.28}),i*.45,-.375,Math.sin(i)*.6,fishSchool);f.scale.set(.4,.08,1.5);}
 // Lighthouse lantern and its slowly revolving beam.
 const beam=group(-28,9.2,-15);beam.userData.dynamic=true;let cone=new THREE.Mesh(new THREE.ConeGeometry(2.2,15,24,1,true),new THREE.MeshBasicMaterial({color:'#f6e0a0',transparent:true,opacity:.055,side:THREE.DoubleSide,depthWrite:false}));cone.rotation.z=Math.PI/2;cone.position.x=7.5;beam.add(cone);ball(.45,new THREE.MeshBasicMaterial({color:'#f6dfa0'}),-28,9.2,-15);
 flags.forEach(f=>f.userData.dynamic=true);
 return {collisions,vessels:[...boats.map(b=>b.g),ferry],beacon:{group:beam,material:cone.material},update(t,dt){
  boats.forEach((b,i)=>{b.g.position.y=Math.sin(t*1.05+i)*.07;b.g.rotation.z=Math.sin(t*.8+i)*.024;});
  ferry.position.set(Math.cos(t*.025)*38,Math.sin(t)*.045,30+Math.sin(t*.025)*4);ferry.rotation.y=-Math.PI/2;
  flags.forEach((f,i)=>f.rotation.z=Math.sin(t*1.2+i)*.025);
  gulls.forEach((b,i)=>{let a=t*.1+i;b.g.position.set(b.x+Math.cos(a)*4,5+i%4*.8+Math.sin(t+i)*.2,b.z+Math.sin(a)*3);b.g.rotation.y=-a;b.wings.forEach((w,j)=>w.rotation.z=Math.sin(t*4+i)*(j?-.35:.35));});
  walkers.forEach(({g,i})=>{let t2=t*.14+i*1.3;let x=-11+(Math.sin(t2)*.5+.5)*22;g.position.set(x,1.1+Math.abs(Math.sin(t*5+i))*.025,-7.2+i%2*.5);g.rotation.y=Math.cos(t2)>0?Math.PI/2:-Math.PI/2;g.userData.walk?.(t*5+i,Math.min(1,Math.abs(Math.cos(t2))*2));});
  fishSchool.position.set(-5+Math.sin(t*.12)*6,0,17+Math.cos(t*.12)*2);fishSchool.rotation.y=-t*.12;beam.rotation.y=t*.12;
 }};
}
