// Three homemade tanks: a lunch tin on bottle caps, a flowerpot on tracks and a soda can on toy tyres.
import * as THREE from './vendor/three.module.min.js';
import {finish,shine,rounded,lathe,drum,cut,starPoints,mesh,node,box,cyl,sphere,decal,merge} from './surfaces.js?v=5a7e5bf1';
const along=m=>(m.rotation.z=-Math.PI/2,m),across=m=>(m.rotation.x=Math.PI/2,m),live=o=>(o.userData.live=true,o);
const tone=(c,k,s=1)=>{const o=new THREE.Color(c),h={};o.getHSL(h);return o.setHSL(h.h,Math.min(1,h.s*s),Math.min(.95,h.l*k)).getHex();};
const STEEL=0xaeb4ae,BRASS=0xd2a254,DARK=0x353d3a,CREAM=0xf2e2ba;
const screw=(p,x,y,z,side=1)=>{const g=node(p,x,y,z);g.rotation.x=side*Math.PI/2;mesh(drum(.045,.052,.035,12),finish(STEEL,'metal'),g);box(g,0,.018,0,.06,.012,.014,DARK);return g;};
const print=(text,ink,{size=150,font='Fredoka, Arial',back=null}={})=>decal((c,w,h)=>{if(back){c.fillStyle=back;c.beginPath();c.roundRect(6,6,w-12,h-12,40);c.fill();}c.fillStyle=ink;c.font=`700 ${size}px ${font}`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h/2+8);c.globalCompositeOperation='destination-out';for(let i=0;i<26;i++){c.globalAlpha=.5;c.fillRect(Math.sin(i*91)*w/2+w/2,Math.cos(i*47)*h/2+h/2,3+i%5*4,2);}});
const cap=[...Array(84)].map((_,i)=>{const a=i/84*Math.PI*2,r=.395+.026*Math.cos(a*21);return[Math.cos(a)*r,Math.sin(a)*r];});
function eyes(body,u,x,y,glow){
 u.eyes=[-.31,.31].map(z=>{const g=live(node(body,x,y,z)),rim=along(mesh(new THREE.TorusGeometry(.215,.035,10,28),finish(STEEL,'metal'),g));rim.rotation.set(0,Math.PI/2,0);const ball=mesh(new THREE.SphereGeometry(.205,28,18),new THREE.MeshStandardMaterial({color:0xfffaf0,roughness:.06,emissive:glow,emissiveIntensity:.07}),g);ball.scale.x=.55;const pupil=live(node(g,.1,0,z>0?.02:-.02)),black=mesh(new THREE.SphereGeometry(.105,20,14),new THREE.MeshStandardMaterial({color:0x14201d,roughness:.04}),pupil);black.scale.x=.42;mesh(new THREE.SphereGeometry(.028,10,8),shine(0xffffff,1.3),pupil,.045,.045,-.03);return{g,pupil,z,home:pupil.position.z};});
}
function brows(body,u,x,y,color){u.brows=[-.31,.31].map(z=>{const m=live(box(body,x,y,z,.1,.085,.36,color,'enamel',.035));return{m,z,y};});}
function scout(u,body,turret,pivot,col){
 const dark=tone(col,.68,1.1),paint=finish(col,'dusty'),lid=finish(tone(col,1.06),'enamel');
 box(body,0,.4,0,2.02,.26,1.06,DARK,'enamel',.08);mesh(rounded(2.02,.72,1.2,.17,4),paint,body,0,.8,0);box(body,0,1.13,0,2.1,.09,1.28,tone(col,.85),'enamel',.04);
 for(const s of [-1,1]){for(const x of [-.86,.86])for(const y of [.62,.98])screw(body,x,y,s*.605,s);for(const x of [-.32,-.2,-.08])box(body,x,.98,s*.602,.05,.16,.03,DARK);
  const star=mesh(cut(starPoints(.2,.09),.02,.012),finish(CREAM,'enamel'),body,.4,.84,s*.62);star.rotation.z=.12;for(const r of [.75,-.75]){const t=box(body,-.42,.72,s*.612,.44,.11,.02,CREAM,'cloth',.008);t.rotation.z=r;}
  // Bottle-cap wheels, each from a different drink.
  [[0xe8c33e,'dusty'],[0xd95b45,'dusty'],[0xd9d6c4,'metal']].forEach(([c,k],i)=>{const w=live(node(body,-.76+i*.76,.41,s*.7));w.userData.r=.41;mesh(cut(cap,.13,.016),finish(c,k),w);const face=node(w,0,0,s*.09);face.rotation.x=s*Math.PI/2;mesh(drum(.27,.27,.03,32),finish(tone(c,1.12),'enamel'),face);mesh(drum(.1,.1,.09,20),finish(STEEL,'metal'),face);const st=mesh(cut(starPoints(.21,.12,6),.01,.005),finish(tone(c,.62),'enamel'),w,0,0,s*.108);st.rotation.z=i;u.wheels.push(w);});}
 // A battery for a turret pack, a pen for a gun, and a wind-up key because of course.
 mesh(rounded(.92,.46,.86,.13,3),lid,turret,0,.17,0);box(turret,.02,.42,0,.62,.06,.62,dark,'enamel',.025);
 const cell=across(cyl(turret,-.36,.64,0,.215,.215,.8,0xe8903a,30,'plastic'));across(cyl(turret,-.36,.64,-.25,.219,.219,.3,0x2b302e,30,'plastic'));across(cyl(turret,-.36,.64,.43,.085,.085,.08,BRASS,18,'metal'));for(const z of [-.15,.22]){const strap=mesh(new THREE.TorusGeometry(.232,.022,8,28),finish(STEEL,'metal'),turret,-.36,.64,z);strap.scale.z=1.6;}
 const wire=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.36,.66,.47],[-.2,.72,.56],[.05,.5,.52],[.2,.36,.42]].map(p=>new THREE.Vector3(...p))),20,.022,8),finish(0xcf4c3c,'plastic'),turret);
 const key=u.key=live(node(body,-1.06,.84,0));along(cyl(key,-.14,0,0,.04,.04,.3,BRASS,14,'metal'));for(const s of [-1,1]){const loop=mesh(new THREE.TorusGeometry(.13,.038,10,24),finish(BRASS,'metal'),key,-.36,s*.13,0);loop.scale.x=.9;}
 along(mesh(lathe([[.13,-.1],[.15,-.05],[.15,.6],[.15,.6],[.135,.66],[.135,.66],[.125,1.28],[.125,1.28],[.155,1.31],[.155,1.44],[.155,1.44],[.1,1.44],[.09,1.2]],32),finish(0xc79a5f,'enamel'),pivot,.12));for(const x of [.36,.62]){const b=along(mesh(drum(.163,.163,.055,28),finish(BRASS,'metal'),pivot,x));}along(mesh(drum(.17,.17,.05,28),finish(dark,'enamel'),pivot,1.42));along(mesh(drum(.095,.095,.02,20),finish(0x151a18,'rubber'),pivot,1.545));
 eyes(body,u,1.03,.86,0xffc873);brows(body,u,1.13,1.13,dark);box(body,1.03,.52,0,.1,.13,.9,STEEL,'metal',.04);for(const z of [-.2,0,.2])box(body,1.04,.66,z,.04,.025,.13,DARK);
}
function bruiser(u,body,turret,pivot,col){
 const dark=tone(col,.62,1.05),paint=finish(col,'dusty'),clay=finish(0xc06d45,'clay'),rim=finish(0xcb7a50,'clay');
 const hull=cut([[-1.04,.42],[.86,.42],[1.12,.72],[.98,1.02],[.5,1.2],[-.98,1.2],[-1.12,.86]],1.0,.045);mesh(hull,paint,body);box(body,-.1,1.23,0,1.66,.07,1.06,tone(col,.88),'enamel',.03);
 // Treads: thirty rubber links a side, walking round their wheels as the tank moves.
 const link=rounded(.165,.075,.4,.022,1),rubber=finish(0x3a3f3b,'rubber'),place=new THREE.Object3D(),L=1.72,R=.335,total=2*L+2*Math.PI*R;
 const belts=[-1,1].map(s=>{const m=new THREE.InstancedMesh(link,rubber,28);m.position.set(0,.385,s*.73);m.castShadow=m.receiveShadow=true;live(m);body.add(m);return m;});let run=0;
 u.walk=d=>{run=((run+d)%total+total)%total;for(let i=0;i<28;i++){let t=(run+i/28*total)%total,x,y,a;if(t<L){x=-L/2+t;y=R;a=0;}else if((t-=L)<Math.PI*R){a=-t/R;x=L/2-Math.sin(a)*R;y=Math.cos(a)*R;}else if((t-=Math.PI*R)<L){x=L/2-t;y=-R;a=Math.PI;}else{a=Math.PI-(t-L)/R;x=-L/2-Math.sin(a)*R;y=Math.cos(a)*R;}place.position.set(x,y,0);place.rotation.z=a;place.updateMatrix();for(const b of belts)b.setMatrixAt(i,place.matrix);}for(const b of belts)b.instanceMatrix.needsUpdate=true;};u.walk(0);
 for(const s of [-1,1]){for(let i=0;i<4;i++){const w=live(node(body,-.84+i*.56,.385,s*.76));w.userData.r=.3;across(mesh(drum(.262,.262,.34,28),finish(tone(col,.92),'enamel'),w));across(cyl(w,0,0,s*.17,.12,.13,.07,BRASS,20,'metal'));for(let k=0;k<5;k++){const a=k*Math.PI*.4;across(cyl(w,Math.cos(a)*.19,Math.sin(a)*.19,s*.175,.026,.026,.025,STEEL,8,'metal'));}u.wheels.push(w);}
  box(body,0,.86,s*.74,2.24,.06,.46,paint,'',.028);box(body,1.12,.8,s*.74,.09,.15,.46,paint,'',.03);for(const x of [-.8,-.3,.3])screw(body,x,1.05,s*.545,s);
  const daisy=node(body,-.02,1.03,s*.555);for(let i=0;i<8;i++){const a=i*Math.PI/4,p=sphere(daisy,Math.cos(a)*.105,Math.sin(a)*.105,0,.062,0xfff6e0,12,'plastic');p.scale.z=.3;}sphere(daisy,0,0,s*.012,.06,0xf0aa2c,14,'plastic').scale.z=.5;}
 // The flowerpot, complete with a resident.
 mesh(lathe([[.44,-.06],[.44,-.06],[.56,.52],[.56,.52],[.61,.54],[.62,.72],[.62,.72],[.6,.76],[.53,.76],[.53,.76],[.51,.66],[0,.64]],44),clay,turret);mesh(lathe([[.565,.5],[.625,.53],[.632,.72],[.6,.765]],44),rim,turret);mesh(drum(.5,.5,.04,30),finish(0x4d3526,'stone'),turret,0,.68,0);
 const plant=u.plant=live(node(turret,-.16,.7,0));mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,0,0],[-.03,.2,.02],[.03,.42,0]].map(p=>new THREE.Vector3(...p))),14,.026,8),finish(0x5b8f3f,'leaf'),plant);for(const [x,y,r] of [[.15,.16,-.5],[-.17,.24,.6]]){const l=sphere(plant,x,y,0,.15,0x6fa648,16,'leaf');l.scale.set(1,.24,.55);l.rotation.z=r;}for(let i=0;i<7;i++){const a=i/7*Math.PI*2,p=sphere(plant,.03+Math.cos(a)*.1,.45,Math.sin(a)*.1,.066,0xf39a86,12,'plastic');p.scale.y=.4;}sphere(plant,.03,.475,0,.062,0xf7cf52,14,'plastic').scale.y=.7;
 // Garden-hose gun with a brass nozzle.
 const hose=[[.135,.1]];for(let i=0;i<13;i++)hose.push([.15,.14+i*.078],[.128,.18+i*.078]);along(mesh(lathe(hose,30),finish(0x3f8f62,'plastic'),pivot));along(mesh(lathe([[.15,1.12],[.18,1.14],[.18,1.24],[.18,1.24],[.15,1.27],[.12,1.42],[.12,1.42],[.165,1.46],[.165,1.6],[.165,1.6],[.1,1.6],[.09,1.4]],32),finish(BRASS,'metal'),pivot));along(mesh(drum(.095,.095,.02,20),finish(0x151a18,'rubber'),pivot,1.575));along(mesh(drum(.2,.2,.14,28),finish(dark,'enamel'),pivot,.12));
 eyes(body,u,1.06,.83,0xffc873);brows(body,u,1.13,1.12,dark);box(body,1.12,.5,0,.1,.15,.94,STEEL,'metal',.045);
}
function speedster(u,body,turret,pivot,col){
 const hex='#'+new THREE.Color(col).getHexString(),deep='#'+new THREE.Color(tone(col,.62,1.1)).getHexString();
 const label=decal((c,w,h)=>{c.fillStyle=hex;c.fillRect(0,0,w,h);c.fillStyle=deep;c.beginPath();c.moveTo(0,h*.62);for(let x=0;x<=w;x+=8)c.lineTo(x,h*.62+Math.sin(x/w*Math.PI*4)*h*.09);c.lineTo(w,h);c.lineTo(0,h);c.fill();c.strokeStyle='#fff3d2';c.lineWidth=14;c.beginPath();for(let x=0;x<=w;x+=8)c.lineTo(x,h*.6+Math.sin(x/w*Math.PI*4)*h*.09);c.stroke();for(let i=0;i<70;i++){c.globalAlpha=.75;c.fillStyle='#fff3d2';c.beginPath();c.arc((i*197)%w,h*.7+(i*73)%(h*.28),2+i%6*2,0,7);c.fill();}c.globalAlpha=1;for(const x of [.25,.75]){c.save();c.translate(w*x,h*.36);c.rotate(-.1);c.font='700 200px Fredoka, Arial';c.textAlign='center';c.textBaseline='middle';c.lineWidth=26;c.lineJoin='round';c.strokeStyle=deep;c.strokeText('POP!',0,0);c.fillStyle='#fff6dc';c.fillText('POP!',0,0);c.restore();}},1024,512,{transparent:false,metalness:.55,roughness:.24});
 // The can lies on its side; its printed wall is wrapped so the words face out both ways.
 const can=node(body,0,.86,0);can.rotation.z=-Math.PI/2;const wall=mesh(new THREE.CylinderGeometry(.62,.62,1.64,56,1,true),label,can);
 {const uv=wall.geometry.attributes.uv,p=wall.geometry.attributes.position;for(let i=0;i<p.count;i++){const s=p.getZ(i)>=0?1:-1,h=p.getX(i)/.62,y=p.getY(i)/1.64;uv.setXY(i,(s>0?.25:.75)+s*y*.5,.5-h*.4);}}
 const alu=finish(0xc9ceca,'metal');for(const s of [-1,1]){const e=mesh(lathe([[.62,0],[.62,.02],[.53,.13],[.53,.13],[.55,.17],[.52,.19],[.5,.15],[.5,.15],[.47,.1],[0,.11]],48),alu,can,0,s*.82,0);if(s<0)e.rotation.x=Math.PI;}
 box(body,0,.4,0,1.7,.16,.86,DARK,'enamel',.06);
 const strap=finish(0x4d7fa6,'cloth');for(const x of [-.36]){const b=mesh(new THREE.TorusGeometry(.63,.022,8,48),strap,body,x,.86,0);b.rotation.y=Math.PI/2;b.scale.z=6;}box(body,-.36,1.5,.0,.3,.07,.22,BRASS,'metal',.02);
 const tread=[[.2,-.15],[.36,-.16],[.44,-.13],[.475,-.07],[.475,.07],[.44,.13],[.36,.16],[.2,.15]];
 for(const s of [-1,1])for(const x of [-.74,.74]){const w=live(node(body,x,.475,s*.76));w.userData.r=.475;across(mesh(lathe(tread,40),finish(0x2f3432,'rubber'),w));for(let k=0;k<18;k++){const a=k*Math.PI/9,b=box(w,Math.cos(a)*.475,Math.sin(a)*.475,(k%2?1:-1)*.055,.05,.075,.15,0x2f3432,'rubber',.015);b.rotation.z=a;}
   const hub=node(w,0,0,s*.1);across(mesh(drum(.27,.27,.12,32),finish(tone(col,1.05),'enamel'),hub));across(cyl(hub,0,0,s*.06,.1,.11,.08,STEEL,20,'metal'));for(let k=0;k<5;k++){const a=k*Math.PI*.4+.3;across(cyl(hub,Math.cos(a)*.185,Math.sin(a)*.185,s*.055,.045,.045,.03,DARK,12));}u.wheels.push(w);}
 // Pull tab, lolly-stick spoiler and a fizzy exhaust.
 const tab=node(turret,-.42,.44,0);mesh(cut([...Array(24)].map((_,i)=>{const a=i/24*Math.PI*2;return[Math.cos(a)*.17,Math.sin(a)*.1];}),.02,.012),alu,tab).rotation.x=Math.PI/2;
 const wing=node(body,-.98,1.52,0);for(const z of [-.3,.3])box(wing,.02,-.16,z,.05,.34,.06,0xe0bf86,'wood',.015);const stick=box(wing,-.04,.04,0,.24,.05,1.26,0xe6c791,'woodz',.024);stick.rotation.z=-.18;for(const z of [-.34,.34]){const e=box(body,-1.12,.66,z,.34,.13,.13,STEEL,'metal',.06);e.rotation.z=-.2;}
 mesh(lathe([[.46,-.08],[.46,-.08],[.47,.1],[.4,.27],[.4,.27],[.24,.36],[0,.38]],40),finish(tone(col,.92),'enamel'),turret);mesh(new THREE.TorusGeometry(.465,.035,10,40),alu,turret,0,.02,0).rotation.x=Math.PI/2;
 // Striped paper straw.
 const stripes=decal((c,w,h)=>{c.fillStyle='#fff4d8';c.fillRect(0,0,w,h);c.fillStyle='#dd4f43';for(let i=-3;i<9;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64+32,0);c.lineTo(i*64+32+128,h);c.lineTo(i*64+128,h);c.fill();}},256,256,{transparent:false,roughness:.5});stripes.map.wrapS=stripes.map.wrapT=THREE.RepeatWrapping;stripes.map.repeat.set(1,2);
 along(mesh(new THREE.CylinderGeometry(.13,.13,1.5,32,1,true),stripes,pivot,.82));along(mesh(drum(.16,.16,.1,28),finish(0xd8483c,'plastic'),pivot,1.54));along(mesh(drum(.1,.1,.02,20),finish(0x151a18,'rubber'),pivot,1.59));const bend=[[.13,-.02]];for(let i=0;i<5;i++)bend.push([.17,.02+i*.055],[.14,.047+i*.055]);along(mesh(lathe(bend,28),finish(0xfff0cf,'plastic'),pivot,.12));
 eyes(body,u,1.03,.93,0xffc873);brows(body,u,1.12,1.21,tone(col,.6,1.1));box(body,1.02,.46,0,.12,.14,.8,STEEL,'metal',.05);
}
function wearHat(n,turret,u,type){
 const h=live(node(turret,...[[.06,.45,0],[-.02,.78,0],[-.02,.36,0]][type]));u.hat=h;if(type===1&&u.plant)u.plant.visible=false;h.rotation.z=.1;
 if(n===1){mesh(new THREE.ConeGeometry(.3,.78,28),finish(0xef5fa0,'plastic'),h,0,.4,0);for(let i=0;i<9;i++){const a=i*2.4,y=.1+i*.065,q=.3*(1-y/.8);sphere(h,Math.cos(a)*q,y+.02,Math.sin(a)*q,.045,[0xfff2b8,0x7fe0ff,0xffffff][i%3],10,'plastic');}sphere(h,0,.82,0,.1,0xffe066,14,'cloth');}
 else if(n===2){const c=sphere(h,0,.05,0,.38,0x8a5f3a,24,'stone');c.scale.y=.72;cyl(h,.03,.4,0,.035,.05,.2,0x6b4526,10,'woody');const l=mesh(cut([[0,0],[.16,.09],[.36,.02],[.2,-.09]],.015,.008),finish(0x7fae48,'leaf'),h,.05,.4,0);l.rotation.y=.6;}
 else if(n===3){const pts=[];for(let i=0;i<=40;i++)pts.push(i);const g=new THREE.CylinderGeometry(.36,.33,.42,40,1,true),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){const a=Math.atan2(p.getZ(i),p.getX(i));p.setY(i,.06+.26*Math.abs(Math.cos(a*4)));}g.computeVertexNormals();mesh(g,finish(0xf6c744,'plastic',{side:THREE.DoubleSide}),h,0,.2,0);for(let i=0;i<8;i++){const a=i*Math.PI/4;sphere(h,Math.cos(a)*.35,.12,Math.sin(a)*.35,.05,[0xd9443a,0x3f8fd0][i%2],12,'glazed');}}
 else if(n===4){const cap=mesh(new THREE.SphereGeometry(.36,28,14,0,Math.PI*2,0,Math.PI/2),finish(0xe0483a,'cloth'),h);cap.scale.y=.75;box(h,.36,.03,0,.3,.05,.44,0x3f6fc0,'plastic',.02);cyl(h,0,.36,0,.02,.02,.2,0xb9bfbb,10,'metal');const spin=u.spin=live(node(h,0,.47,0));for(const s of [-1,1]){const b=box(spin,s*.2,0,0,.36,.02,.12,s>0?0xffd34d:0x59b56a,'plastic',.01);b.rotation.x=s*.35;}}
 else if(n===5){const w=sphere(h,0,.1,0,.38,0x3f7fb5,26,'cloth');w.scale.y=.85;const band=mesh(new THREE.TorusGeometry(.35,.085,12,34),finish(0xf6efe0,'cloth'),h,0,.04,0);band.rotation.x=Math.PI/2;const s=mesh(new THREE.TorusGeometry(.33,.03,8,34),finish(0xe0503f,'cloth'),h,0,.23,0);s.rotation.x=Math.PI/2;sphere(h,0,.48,0,.13,0xf6efe0,16,'stone');}
}
export function createTankFactory(){
 function makeTank(type,team=0,colour=null,{hat=0,flag=null}={}){
  const root=new THREE.Group(),body=live(node(root)),turret=live(node(body,-.1,1.24,0)),pivot=live(node(turret,.1,.15,0)),u=root.userData={body,turret,pivot,wheels:[],type,team};
  [scout,bruiser,speedster][type](u,body,turret,pivot,colour??[0x1f8f86,0xe0a32e,0xe0573d][type]);
  // Team flag on a cocktail stick.
  cyl(body,-.92,1.72,-.5,.02,.024,1.3,0xe0bf86,10,'woody');sphere(body,-.92,2.39,-.5,.05,team?0xf2682a:0x23a093,14,'plastic');if(hat)wearHat(hat,turret,u,type);const mast=u.flag=live(node(body,-.92,2.18,-.5)),cloth=new THREE.PlaneGeometry(.62,.34,10,3);cloth.translate(.33,0,0);u.clothRest=cloth.attributes.position.array.slice();u.cloth=mesh(cloth,finish(flag??(team?0xf2682a:0x23a093),'cloth',{side:THREE.DoubleSide}),mast);u.cloth.userData.live=true;
  u.roll=d=>{for(const w of u.wheels)w.rotation.z-=d/w.userData.r;u.walk?.(d);};pivot.rotation.z=Math.PI/4;merge(root);return root;
 }
 // Moods move the brows and squash the eyes; the pupils follow whatever is worth watching.
 function face(root,t,{mood='calm',look=null}={}){
  const u=root.userData,blink=(t+u.type*1.3)%3.7<.13?.08:1,open={calm:1,worried:1.13,cross:.74,happy:.62,out:.1}[mood],tilt={calm:.1,worried:-.38,cross:.42,happy:-.18,out:-.1}[mood];
  let dy=0,dz=.03;if(look){const p=root.position,d=Math.hypot(look.x-p.x,look.y-p.y)||1;dy=Math.max(-.075,Math.min(.085,(look.y-p.y-1)/d*.1));}
  for(const e of u.eyes){e.g.scale.y+=(open*blink-e.g.scale.y)*.4;e.pupil.position.y+=(dy-e.pupil.position.y)*.2;e.pupil.position.z+=(e.home+dz-e.pupil.position.z)*.2;}
  for(const b of u.brows){b.m.rotation.x+=((b.z>0?1:-1)*tilt-b.m.rotation.x)*.15;b.m.position.y+=(b.y+(mood==='worried'?.07:mood==='cross'?-.06:0)-b.m.position.y)*.15;}
  if(u.key)u.key.rotation.x=t*1.4;if(u.spin)u.spin.rotation.y=t*9;if(u.plant)u.plant.rotation.z=Math.sin(t*1.7)*.09;
  const p=u.cloth.geometry.attributes.position,r=u.clothRest;for(let i=0;i<p.count;i++){const x=r[i*3];p.setZ(i,Math.sin(x*9-t*5)*x*.14);p.setY(i,r[i*3+1]+Math.sin(x*6-t*4)*x*.05);}p.needsUpdate=true;
 }
 function dispose(root){root.traverse(o=>{o.geometry?.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose();}if(o.isInstancedMesh)o.dispose();});root.removeFromParent();}
 return{makeTank,face,dispose};
}
