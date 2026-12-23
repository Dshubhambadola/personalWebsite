// Three homemade tanks, built from boxes, bottle caps and good intentions.
import {refineTank} from './tank-details.js';
export function createTankFactory({THREE,mat,mesh,box,cyl,sphere,labelTexture}){
function makeTank(type,team=0,colour=null){const root=new THREE.Group(),body=new THREE.Group();root.add(body);const teal=0x3a8f88,gold=0xd5a444,red=0xd96f53,col=colour??[teal,gold,red][type];const steel=mat(0x52625c,.65,.25),dark=mat(0x35453f),rubber=mat(0x363c36),paint=mat(col,.65,.12);const wheels=[];
  box(body,0,.37,0,2.12,.35,1.33,dark);
  if(type===0){box(body,0,.78,0,1.95,.7,1.18,paint);box(body,-.55,1.15,0,.5,.08,1.25,steel);for(const z of [-.72,.72])for(let i=0;i<3;i++){const w=cyl(body,-.78+i*.78,.4,z,.42,.42,.15,[0xceb553,0xc96552,0xb7b8a6][i],12);w.rotation.x=Math.PI/2;wheels.push(w);const hub=cyl(body,-.78+i*.78,.4,z+Math.sign(z)*.09,.17,.17,.03,0x788073,12);hub.rotation.x=Math.PI/2;for(let j=0;j<10;j++){const cap=box(body,-.78+i*.78+Math.sin(j*.628)*.4,.4+Math.cos(j*.628)*.4,z,.08,.09,.18,0x9a9c83);cap.rotation.z=-j*.628;}}
  for(const z of [-.61,.61]){box(body,-.1,.84,z,.4,.12,.025,0xc9c7a9).rotation.z=.7;box(body,-.1,.84,z,.4,.12,.03,0xc9c7a9).rotation.z=-.7;for(const x of [-.8,.75])sphere(body,x,.99,z,.045,0xb9bba5,8);}
  }else if(type===1){for(const z of [-.72,.72]){box(body,0,.42,z,2.45,.66,.34,rubber);for(let i=0;i<4;i++){let w=cyl(body,-.84+i*.56,.43,z+Math.sign(z)*.19,.27,.27,.045,0xb69958,12);w.rotation.x=Math.PI/2;wheels.push(w);}for(let i=0;i<12;i++)for(const y of [.12,.73])box(body,-1.1+i*.2,y,z,.12,.09,.39,0x53594c);}
  box(body,0,.88,0,2.1,.65,1.35,paint);for(const z of [-.7,.7]){box(body,0,1.19,z,2.15,.12,.45,paint);box(body,.25,.92,z,.37,.35,.03,labelTexture('✿','#d5a444','#fff0ba'));}
  }else{const can=cyl(body,0,.84,0,.65,.65,2,paint,24);can.rotation.z=Math.PI/2;for(const x of [-1.01,1.01]){const rim=cyl(body,x,.84,0,.66,.66,.06,0xa6b5a7,24);rim.rotation.z=Math.PI/2;}
  box(body,-.2,1.44,0,.3,.035,1.08,0x6b96b0);box(body,-.2,.85,.65,.3,1.1,.025,0x6b96b0);for(const z of [-.77,.77])for(const x of [-.77,.77]){const w=cyl(body,x,.42,z,.47,.47,.24,rubber,16);w.rotation.x=Math.PI/2;wheels.push(w);const h=cyl(body,x,.42,z+Math.sign(z)*.14,.25,.25,.03,0xc77754,16);h.rotation.x=Math.PI/2;}
  const tab=mesh(new THREE.TorusGeometry(.16,.04,5,12),steel,body,-.55,1.5,0);tab.rotation.x=Math.PI/2;
  }
  box(body,1.075,.57,0,.025,.12,.25,0x43544a);
  const turret=new THREE.Group();turret.position.set(-.1,1.22,0);body.add(turret);
  if(type===1){cyl(turret,0,.25,0,.46,.6,.65,0xbd7950,20);cyl(turret,0,.58,0,.51,.51,.12,0xcc8b60,20);cyl(turret,0,.65,0,.41,.41,.02,0x8c6044,20);}else{box(turret,0,.18,0,.9,.45,.85,paint);}
  const pivot=new THREE.Group();pivot.position.set(.1,.15,0);turret.add(pivot);const barrel=cyl(pivot,.78,0,0,type===1?.14:.12,type===1?.14:.16,1.6,type===1?0x4c8c67:type===2?0xf5dba4:0xb08c56,16);barrel.rotation.z=-Math.PI/2;const mouth=cyl(pivot,1.59,0,0,.17,.17,.1,type===2?0xc56049:0x77765a,16);mouth.rotation.z=Math.PI/2;const hole=cyl(pivot,1.65,0,0,.112,.112,.01,0x293d36,16);hole.rotation.z=Math.PI/2;
  for(let i=0;i<4;i++){const band=cyl(pivot,.4+i*.27,0,0,.145,.145,.045,type===1?0xe6c878:0xc7b58a,12);band.rotation.z=Math.PI/2;}
  if(type===0){box(turret,-.38,.59,0,.38,.45,.66,0xe1973d);box(turret,-.38,.59,0,.08,.46,.67,0xe5c98b);for(const z of [-.18,.18])cyl(turret,-.38,.85,z,.08,.08,.07,0x5b665e,12);}
  const pole=cyl(body,-.9,1.8,-.5,.025,.025,1.6,0x4f6557,8);const flag=box(body,-.64,2.35,-.5,.5,.28,.035,team===0?0x3c9c96:0xe7865c);flag.rotation.z=-.1;
  root.userData={body,turret,pivot,wheels,type,team,baseRot:0};pivot.rotation.z=Math.PI/4;return refineTank(root,type,team,{col,box,cyl,sphere,mesh,mat,labelTexture});
 }
 // Moods move the brows and eyelids; the pupils follow whatever is worth watching.
 function face(root,t,{mood='calm',look=null}={}){
  const {eyes,brows}=root.userData,blink=(t+root.userData.type*1.3)%3.7<.13?.08:1,open={calm:1,worried:1.12,cross:.72,happy:.6,out:.06}[mood],tilt={calm:.1,worried:-.38,cross:.42,happy:-.18,out:-.1}[mood];
  let dy=0,dz=0;if(look){const p=root.position,dx=look.x-p.x,d=Math.hypot(dx,look.y-p.y)||1;dy=Math.max(-.05,Math.min(.06,(look.y-p.y-1)/d*.07));dz=.03;}
  eyes.forEach(e=>{e.lens.scale.x+=(open*blink-e.lens.scale.x)*.4;e.pupil.scale.x=e.lens.scale.x;e.pupil.position.y+=(.88+dy-e.pupil.position.y)*.2;e.pupil.position.z+=(e.z+.015+dz-e.pupil.position.z)*.2;});
  brows.forEach(b=>{b.m.rotation.x+=((b.z>0?1:-1)*tilt-b.m.rotation.x)*.15;b.m.position.y+=(1.085+(mood==='worried'?.07:mood==='cross'?-.05:0)-b.m.position.y)*.15;});
 }
 function dispose(root){root.traverse(o=>{o.geometry?.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose();}});root.removeFromParent();}
 return{makeTank,face,dispose};
}
