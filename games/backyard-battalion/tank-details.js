import * as THREE from './vendor/three.module.js';
// Rounded, toy-like armour with no external model dependencies.
export function roundedGeometry(w,h,d,r=.09){const g=new THREE.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position,v=new THREE.Vector3(),q=new THREE.Vector3();const ex=new THREE.Vector3(w/2-r,h/2-r,d/2-r);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.copy(v).clamp(ex.clone().negate(),ex);v.sub(q).normalize().multiplyScalar(r).add(q);p.setXYZ(i,v.x,v.y,v.z);}p.needsUpdate=true;g.computeVertexNormals();return g;}
export function refineTank(root,type,team,{col,box,cyl,sphere,mesh,mat,labelTexture}){
 const {body,turret,pivot}=root.userData;
 const deep=new THREE.Color(col).multiplyScalar(.72).getHex(),deepText='#'+new THREE.Color(deep).getHexString(),colText='#'+new THREE.Color(col).getHexString();
 function panel(p,x,y,z,w,h,d,c,r=.06){return mesh(roundedGeometry(w,h,d,Math.min(r,w/3,h/3,d/3)),mat(c,.58,.16),p,x,y,z);}
 // Replace rectangular main armour with softened, manufactured edges.
 for(const m of [...body.children,...turret.children]){if(m.isMesh&&m.geometry.type==='BoxGeometry'){const {width:w,height:h,depth:d}=m.geometry.parameters;if(w>.7&&h>.3&&d>.7){m.geometry.dispose();m.geometry=roundedGeometry(w,h,d,.08);}}}
 // Consistent bumpers, tow hooks, suspension and visible fasteners.
 panel(body,1.05,.43,0,.2,.18,1.28,0x68766b);panel(body,-1.1,.43,0,.17,.18,1.28,0x68766b);
 for(const z of [-.57,.57]){const hook=mesh(new THREE.TorusGeometry(.09,.025,6,12),mat(0x454f45,.5,.45),body,1.17,.43,z);hook.rotation.y=Math.PI/2;for(const x of [-.73,.67])sphere(body,x,1.04,z,.037,0xe8c68c,8);}
 for(const z of [-.68,.68]){panel(body,-.6,.64,z,.47,.15,.06,0x667265,.02);for(let k=0;k<3;k++)box(body,-.74+k*.12,.65,z+Math.sign(z)*.04,.045,.07,.02,0x253e37);}
 // Warm lenses and eyebrows: expressive, without changing gameplay hitboxes.
 const lenses=[],eyes=[],brows=[];
 for(const z of [-.3,.3]){const lens=new THREE.MeshStandardMaterial({color:0xffeac0,emissive:0xffb94c,emissiveIntensity:.48,roughness:.25});const eye=cyl(body,1.139,.87,z,.165,.165,.014,lens,24);eye.rotation.z=Math.PI/2;lenses.push(eye);const pupil=cyl(body,1.155,.88,z+.015,.071,.071,.015,0x213b36,16);pupil.rotation.z=Math.PI/2;eyes.push({lens:eye,pupil,z});const brow=panel(body,1.17,1.085,z,.06,.065,.33,0x4f6558,.018);brow.rotation.x=(z>0?1:-1)*(type===2?.26:.1);brows.push({m:brow,z});}
 for(const z of [-.13,0,.13])box(body,1.183,.58,z,.025,.045,.06,0x1f3c33);
 const antenna=cyl(body,-.92,1.61,.45,.013,.018,1.35,0x3d5148,8);sphere(body,-.92,2.3,.45,.045,team?0xffa56b:0x71c6b5,8);
 if(type===0){
  panel(turret,-.39,.6,0,.45,.43,.75,0xe69d3b);for(const z of [-.22,.22]){const cap=cyl(turret,-.39,.84,z,.08,.08,.06,0x485c52,16);}
  box(turret,-.39,.61,.39,.2,.25,.015,labelTexture('ϟ','#e69d3b','#fff0c7'));
  for(const z of [-.612,.612]){panel(body,.36,.83,z,.58,.45,.04,deep,.012);box(body,.36,.83,z+Math.sign(z)*.025,.38,.3,.015,labelTexture('★',deepText,'#f1d8a4'));for(const x of [-.7,.7])sphere(body,x,.74,z+Math.sign(z)*.035,.034,0xd8cba3,8);}
  const wire=mesh(new THREE.TorusGeometry(.22,.035,7,20,Math.PI),mat(0xbc6752),turret,-.58,.66,-.32);wire.rotation.y=Math.PI/2;
 }else if(type===1){
  const flower=box(turret,0,.28,.5,.4,.34,.015,labelTexture('✿','#bc7950','#ffeac0'));
  for(let i=0;i<6;i++){const t=cyl(pivot,.3+i*.22,0,0,.154,.154,.035,0xd1b25d,16);t.rotation.z=Math.PI/2;}
  for(const z of [-.9,.9])for(const x of [-.8,-.25,.3,.85]){const bolt=cyl(body,x,.43,z,.09,.09,.035,0xb8a46a,12);bolt.rotation.x=Math.PI/2;}
  panel(body,-.82,1.25,0,.3,.18,1.3,0xc79a4b,.04);
 }else{
  for(const x of [-1.03,1.03]){const ring=mesh(new THREE.TorusGeometry(.62,.035,7,32),mat(0xc3c9ad,.35,.55),body,x,.84,0);ring.rotation.y=Math.PI/2;}
  for(const z of [-.655,.655]){box(body,.38,.89,z,.5,.28,.02,labelTexture('POP',colText,'#fff2c8'));panel(body,-.2,.88,z,.29,.92,.025,0x577e9e,.007);}
  for(const x of [.45,.95,1.4]){const stripe=cyl(pivot,x,0,0,.137,.137,.14,0xdd6851,16);stripe.rotation.z=Math.PI/2;}
  const exhaust=cyl(body,-1.05,1.35,.48,.08,.08,.42,0x7e8980,12);exhaust.rotation.z=.3;
 }
 Object.assign(root.userData,{lenses,eyes,brows});
 return root;
}
