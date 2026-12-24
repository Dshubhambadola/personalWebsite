// How Lambi Dehar looks: a gravel yard along a ridge, roofless concrete, dripping forest, a stepped quarry, and the lights
// of the valley a long way down. The buildings follow pictures of the real ones. The tunnels under the hill are invented.
import {Mesh,MeshStandardMaterial,MeshBasicMaterial,ShaderMaterial,BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,Color,Group,AdditiveBlending,NormalBlending,DoubleSide} from '../vendor/three.js?v=7f2a83a0';
import {CEIL} from './shared/plan.js?v=7f2a83a0';
import {dice,needles} from './textures.js?v=7f2a83a0';
import {lit,U} from './light.js?v=7f2a83a0';
import {walls,doorways} from './masonry.js?v=7f2a83a0';
import {Rock,noise} from './rock.js?v=7f2a83a0';
const MOSS=['#565a48','#87846f'],BARE=['#77776a','#868474','#696f5e','#8f8b7b'],E=Math.PI/2;
const PAINT={h:['#562c27','#9a927e'],O:['#5c4a36','#ab9a78'],D:['#56786c','#b3b9a8'],A:['#5b5a3c','#ada88c'],Q:['#4d6470','#aca895'],G:['#54483c','#9c927c'],L:['#443e3a','#6f675c'],N:['#4a5c4e','#a5a48c'],M:['#4c5a55','#8a9084'],S:['#55564a','#827f70'],K:['#33616e','#8fa9a4'],W:['#5a584c','#86826f'],P:['#8f3420','#c98a3e'],T:MOSS,R:MOSS,U:MOSS,V:MOSS,E:MOSS,c:MOSS,F:MOSS,B:MOSS,'.':MOSS,'#':MOSS};
const FLOOR={h:['stone','#77705f'],O:['tile','#8a7c64'],D:['tile','#8f978a'],A:['tile','#8a836a'],Q:['stone','#77705f'],G:['stone','#6f695a'],L:['stone','#5d574c'],N:['tile','#7f8674'],M:['stone','#6b6f66'],S:['stone','#6c6b5e'],K:['stone','#75695a'],W:['stone','#77705f'],P:['tile','#a57c5a']};
const HIGH={U:2.72,V:4.5,E:2.6},UNDER=['#786f61','#3d382f'],ROCKY='cFB.UVE';
const GROUND={U:UNDER,V:UNDER,E:UNDER,c:['#918976','#5a5342'],F:['#64573d','#35321f'],B:['#a39c8a','#6b6555'],T:['#7d7766','#4b4a38'],R:['#7d7766','#4b4a38']};
const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// The hill drops into the valley to the west, runs on level where the track comes in at the north, falls away in cut
// steps below the quarry, and slopes off through the trees everywhere else.
const fall=(x,z,dx,dz,far)=>{
 const track=dz<0?step(3,6,x)*step(18,15,x):0,west=dx<0?dx*dx:0,quarry=dz>0?dz*dz*step(15.5,13.5,x):0;
 return Math.max(-17,-far*(.42*(1-west)*(1-track)*(1-quarry)+1.05*west+.04*track)-quarry*2.3*(Math.floor((far+2.2)/3.2)+step(.86,1,(far+2.2)/3.2%1)));
};
export const LOOK={
 fog:['#0a1014',2,21],watcher:[13.42,CEIL+.12,23.5,Math.PI],bolts:[24,40],surfaces:['rock','gravel','tin'],
 // Most of the doors were carried off years ago.
 doorless:o=>o.rooms.some(r=>'TRWKhP'.includes(r)&&(r!=='h'||(o.x*3+o.z)%2<1))||(o.x*3+o.z)%5<1,
 roof(x,z){return this.rock.under(x,z)?this.rock.roof(x,z):this.map.sky.includes(this.map.cell(x,z))?2.72:CEIL;},
 shell(k,map,w){
  this.map=map;const r=dice(12),fine=(w.q.body??1)>.7,rock=this.rock=new Rock(map,fine?4:2,fall,HIGH),sky=c=>map.sky.includes(c),bare=()=>BARE[Math.floor(r()*4)];rock.brow=(x,z,y)=>x<16||z>14.5?y:y*(.28+.72*step(21.6,24.3,x))+step(26,34,x)*.9;rock.build(k,{ground:GROUND,slope:(x,z)=>x<15&&z>35?['#96907f','#5d594b']:['#5f5a3c','#2f331f'],wall:'#a69e8d',damp:'#565245'});
  w.mat.needle??=lit(new MeshStandardMaterial({map:needles(),vertexColors:true,roughness:.9,alphaTest:.42,side:DoubleSide}));w.mat.water??=lit(new MeshStandardMaterial({color:'#1a211f',roughness:.07,metalness:.15,transparent:true,opacity:.82}));
  const outer=(a,b)=>a==='.'&&'TR'.includes(b)||b==='.'&&'TR'.includes(a)||a==='#'&&ROCKY.includes(b)||b==='#'&&ROCKY.includes(a);walls(k,map,PAINT,{other:'c',bare:'cFBTRhSW.',skip:outer});doorways(k,map,PAINT,w.board.uv,{other:'c'});
  // The long ruin: a row of tall, narrow window gaps with the valley behind them, and the top broken off.
  for(let z=3;z<22;z++){const top=3.35+noise(z*.6,1,2)*.7;k.box('plaster',bare(),0,.48,z+.5,.24,.96,1.02);k.box('plaster',bare(),0,top/2,z+.04,.26,top,.44);k.box('plaster',bare(),0,(3.02+top)/2,z+.5,.24,Math.max(.12,top-3.02),1.02,0,0,(r()-.5)*.02);}
  for(const z of[3,12,22])for(let x=0;x<5;x++){const h=z===12?.2+r()*.7:1.7+noise(x*.7,3,z)*1.1+(x<2?1:0);k.box('plaster',bare(),x+.5,z===12?CEIL+h/2-.02:h/2,z,1.04,h,.2);}
  for(const [x,z,h]of[[0,22,5.7],[5,22,3.3],[5,3,2.9],[5,12,3.5],[5,6.83,2.6],[5,9.17,3.2],[5,15.83,3.4],[5,18.17,1.9]]){k.box('plaster',bare(),x,h/2,z,.36,h,.36,0,0,(r()-.5)*.02);k.box('plaster','#6b6d5f',x+.04,h+.05,z-.03,.2,.18,.22,.3,.4,0);}
  // Low walls, a metre at a time: what is left of a front wall, a tea counter, or dry stone along the edge of the hill.
  for(const b of map.LOWS){const along=b.axis==='z',from=Math.round((along?b.z0:b.x0)+.08),to=Math.round((along?b.z1:b.x1)-.08),at=along?(b.x0+b.x1)/2:(b.z0+b.z1)/2;for(let i=from;i<to;i++){
   const A=along?map.cell(at-.5,i+.5):map.cell(i+.5,at-.5),B=along?map.cell(at+.5,i+.5):map.cell(i+.5,at+.5),put=(kind,c,u,y,off,len,h,deep,rz=0)=>along?k.box(kind,c,at+off,y,u,deep,h,len,rz):k.box(kind,c,u,y,at+off,len,h,deep,0,0,rz);
   if((A+B).includes('K')){put('plaster','#33616e',i+.5,.42,0,1,.84,.16);put('wood','#5b3f29',i+.5,.87,.02,1.02,.05,.42);if(i%2)for(const s of[-.22,.12]){put('plain',s<0?'#b7a987':'#8c4a2c',i+.5+s,1,.02,.13,.2,.13);put('metal','#8f3a2e',i+.5+s,1.115,.02,.14,.03,.14);}}
   else if('TR'.includes(A)||'TR'.includes(B)){const h=.42+r()*.75;put('plaster',bare(),i+.5,h/2,0,1.02,h,.24);put('plaster',bare(),i+.2+r()*.5,h+.08,0,.34,.2,.2,(r()-.5)*.5);}
   else for(let u=0;u<3;u++)for(let j=0;j<3;j++)if(j<2||r()<.6)put('stone',['#7f7b69','#8f8a78','#676753'][(u+i+j)%3],i+.17+u*.333,.12+j*.22,(r()-.5)*.08,.3+r()*.08,.22,.34,(r()-.5)*.1);}}
  // Floors, and the slab over each room, with pieces of it come down.
  const gone=(x,z)=>map.holes.some(h=>x>h[0]&&x<h[2]&&z>h[1]&&z<h[3]);
  for(let z=0;z<map.D;z++)for(let x=0;x<map.W;x++){const id=map.cell(x+.5,z+.5),f=FLOOR[id];if(!f)continue;const g=.93+noise(x*.7,2,z*.7)*.12;k.box(f[0],new Color(f[1]).multiplyScalar(g),x+.5,-.05,z+.5,1,.1,1);if(id==='K'||gone(x+.5,z+.5))continue;k.box('plaster',['#7b7869','#6f6f60','#817c6c'][Math.floor(r()*3)],x+.5,CEIL+.08,z+.5,1,.16,1);}
  for(const h of map.holes){const X=h[2]-h[0],Z=h[3]-h[1];for(let i=0;i<9;i++)k.box(i%3?'plaster':'plain',['#7d7a6b','#6a6a5b','#8d8778'][i%3],h[0]+r()*X,.03,h[1]+r()*Z,.1+r()*.3,.05,.08+r()*.24,r()*.3,r()*3,0);for(let i=0;i<5;i++){const u=.15+r()*(X-.3);k.tube('metal','#5a3d2c',h[0]+u,CEIL+.02,h[1]+.14,.008,.008,.42,4,E+(r()-.5)*.9);k.tube('metal','#5a3d2c',h[0]+.14,CEIL+.02,h[1]+.15+r()*(Z-.3),.008,.008,.42,4,0,0,E+(r()-.5)*.9);}}
  // An empty upper floor, dark on the inside because no lamp is up there. "gap" leaves a bay out altogether.
  const storey=(x0,z0,x1,z1,y0,y1,{bay=1.75,wide=.95,sill=.75,head=2.05,rag=.5,gap=()=>false}={})=>{for(const [side,len]of[['n',x1-x0],['s',x1-x0],['w',z1-z0],['e',z1-z0]]){const n=Math.round(len/bay),b=len/n,flat=side==='n'||side==='s',at=side==='n'?z0:side==='s'?z1:side==='w'?x0:x1,put=(u,y,l,h)=>{const out=bare(),ink=(nx,ny,nz)=>({n:nz,s:-nz,w:nx,e:-nx})[side]>.5?'#24251f':out;flat?k.box('plaster',ink,x0+u,y,at,l,h,.2):k.box('plaster',ink,at,y,z0+u,.2,h,l);};
   for(let i=0;i<n;i++){const u=(i+.5)*b,top=y1-r()*r()*rag,g=gap(side,i);if(!g)put(u,y0+sill/2,b,sill);for(const s of[-1,1])put(u+s*(b+wide)/4,(y0+top)/2,(b-wide)/2+.01,top-y0);put(u,(y0+head+top)/2,b,Math.max(.1,top-y0-head));}}};
  const ledge=(x0,z0,x1,z1,y,out=.22)=>{const X=(x0+x1)/2,Z=(z0+z1)/2;for(const [x,z,l,d]of[[X,z0-out/2,x1-x0+out*2,out],[X,z1+out/2,x1-x0+out*2,out],[x0-out/2,Z,out,z1-z0],[x1+out/2,Z,out,z1-z0]])k.box('plaster','#6d6f60',x,y,z,l,.12,d);};
  // The block with the staircase up its face, and a tree growing out of the top.
  const top=CEIL+.16;storey(7,23,14,29,top,6.7,{sill:.9,head:2.1,wide:.8,rag:.25,gap:(s,i)=>s==='n'&&i===3});ledge(7,23,14,29,CEIL+.08,.12);k.box('plaster',(nx,ny)=>ny<-.5?'#24251f':'#6c6e5f',10.5,6.72,26,7.3,.18,6.3);
  k.tube('wood','#3a2c20',9.2,7.7,24.4,.04,.09,2,6,.1,0,.12);leaves(k,r,9.1,8.6,24.5,.95,['#3c4a26','#2b3a20','#4a5228'],fine?46:26);for(let i=0;i<4;i++)k.tube('wood','#33271c',8.9+i*.24,6.2-i*.16,22.86,.012,.026,1.3,5,.06,0,(i-1.5)*.16);
  // The administrative building: two floors of empty windows, and the ribs of a roof that has gone.
  storey(17,24,34,34,top,5.6,{rag:.3,gap:(s,i)=>s==='n'&&i===4});ledge(17,24,34,34,CEIL+.08,.2);
  const rust='#3b2a20',pitch=Math.atan2(2.4,5);for(let i=0;i<9;i++){const x=17.1+i*2.1;k.box('metal',rust,x,5.62,29,.09,.12,10);if(i!==5)for(const s of[-1,1]){k.box('metal',rust,x,6.82,29+s*2.5,.09,.12,5.56,s*pitch);k.box('metal',rust,x,6.4,29+s*1.7,.06,1.55,.06,s*-.5);}k.box('metal',rust,x,6.8,29,.07,2.4,.07);}
  for(const [s,t]of[[-1,.12],[-1,.5],[-1,.84],[1,.2],[1,.62],[0,1]]){const from=17+(t*37%1)*4,to=34-(t*53%1)*3;k.box('metal',rust,(from+to)/2,5.68+t*2.4,29+s*5*(1-t),to-from,.07,.07);}
  for(const x of[17,34])for(let j=0;j<6;j++){const h=5*(1-(j+.4)/6.2);k.box('plaster',bare(),x,5.75+j*.38,29+(r()-.5)*.2,.2,.4,h*2);}
  for(const [x,z,y,s]of[[19.6,26.4,6.72,-1],[29.3,31.7,6.75,1],[30.4,27.2,7.05,-1]])k.box('tin','#6a4a3a',x,y,z,1.05,.03,2.2,s*pitch*-1+(s<0?0:0),0,.05);
  // Its porch, with the name on dark red tin.
  const lean=Math.atan2(1.25,2.75);for(const s of[-1,1])k.box('tin','#4f2824',25+s*1.38,3.66,22.66,3.06,.035,2.8,0,0,-s*lean);for(let i=-7;i<=7;i++){const x=i*.36,h=1.25*(1-Math.abs(x)/2.75);if(h>.06)k.box('tin','#4f2824',25+x,3.02+h/2,21.38,.37,h,.03);}k.card('pic','#c9bda6',25,3.32,21.355,2.75,.56,uvs(w).porch,0,Math.PI);
  for(const z of[21.7,23.5])k.box('plaster','#59332c',25,2.96,z,4.9,.18,.24);for(const x of[22.8,27.2])k.box('plaster','#59332c',x,2.96,22.6,.24,.18,2);k.box('stone','#837d6c',25,-.036,22.7,5.4,.1,2.6);k.box('plaster','#8a8270',25,2.72,24,2.1,.4,.16);
  for(let x=17;x<34;x++)for(let z=19;z<22;z++)if((z<21||x<22||x>27)&&noise(x*.9,6,z*.9)>-.35)k.box('stone',['#7d7766','#8a8372','#6c6857'][(x+z)%3],x+.5,-.04,z+.5,.97,.1,.97,0,(r()-.5)*.03);
  // The flat-roofed shed, the tea stall under its tin, and the temple.
  k.box('plaster','#747263',39,CEIL+.24,31.5,6.7,.2,5.7);k.box('plaster','#6a6b5c',39,CEIL+.42,28.72,6.7,.2,.14);
  for(let z=0;z<6;z++)for(let x=0;x<6;x++)k.box('tin',['#5d7480','#77736a','#7f6350','#6d6a62'][Math.floor(r()*4)],28+x*.96+.1,3.3-z*.1+r()*.02,13.7+z*.94,1.02,.03,1.02,.105,0,(r()-.5)*.04);for(const x of[27.9,33.1])k.tube('wood','#4a3727',x,1.35,18.6,.05,.06,2.7,7);k.box('cloth','#2b5a78',30.5,2.62,18.9,5.4,.02,.9,.3);
  const clad=(id,low,high,band)=>{const [x0,z0,x1,z1]=map.ROOMS[id].box,skin=(x,z,l,d,X,Z)=>{if(!sky(map.cell(x+X,z+Z))||map.OPENINGS.some(o=>Math.hypot(o.x-x,o.z-z)<.3))return;k.box('plaster',low,x+X*.03,.5,z+Z*.03,l,1,d);k.box('plaster',high,x+X*.03,1.95,z+Z*.03,l,1.9,d);if(band)k.box('plaster',band,x+X*.035,1.02,z+Z*.035,l,.12,d);};for(let x=x0;x<x1;x++){skin(x+.5,z0,1,.14,0,-1);if(id!=='K')skin(x+.5,z1,1,.14,0,1);}for(let z=z0;z<z1;z++){skin(x0,z+.5,.14,1,-1,0);skin(x1,z+.5,.14,1,1,0);}for(const x of[x0,x1])for(const z of[z0,z1]){k.box('plaster',low,x,.5,z,.24,1,.24);k.box('plaster',high,x,1.95,z,.24,1.9,.24);}};
  clad('P','#b5532a','#cfc7b4','#d99a3a');clad('K','#2f5c69','#7f9c98');
  for(let j=0;j<8;j++){const q=2.7*(1-(j/8.6)**1.5);k.box('plaster',j%2?'#cfc7b4':'#c4602e',40.4,CEIL+.36+j*.42,16.5,q,.42,q);if(j<7)k.box('plaster','#d99a3a',40.4,CEIL+.17+j*.42,16.5,q+.1,.06,q+.1);}k.ball('metal','#c9a24d',40.4,6.5,16.5,.16,1,1.2,1,10);k.tube('metal','#c9a24d',40.4,6.8,16.5,.01,.05,.4,7);k.tube('wood','#4a3727',37.6,3.9,14.5,.03,.04,7.8,6);k.box('cloth','#c0391f',38.1,7.4,14.5,.95,.5,.015,0,.2,-.12);
 },
 decor(k,map,w){
  const rock=this.rock,r=dice(23),uv=uvs(w),fine=(w.q.body??1)>.7;k.at(0,0);
  // The name, on posts where the track comes in.
  for(const x of[8.9,12.1])k.tube('wood','#4a3727',x,1.5,1.72,.06,.08,3,7);k.box('wood','#3d2f23',10.5,2.5,1.74,3.5,.92,.05);k.card('pic','#9a937f',10.5,2.5,1.775,3.36,.84,uv.name);
  for(const [x,z,q]of[[7,.2,.9],[8.4,-.7,1.2],[10.2,-.3,.8],[11.9,-.9,1.3],[13.6,.1,1],[14.8,-.8,.8],[9.4,.6,.5],[12.8,.8,.45]])k.box('rock',['#8b8475','#756f61','#99917f'][Math.floor(q*7)%3],x,q*.3,z,q,q*.8,q*.9,q,q*3,q*.4);
  const sign=(key,x,y,z,s,ry)=>{const f=Math.abs(Math.sin(ry))>.5;k.box('wood','#2d2118',x-Math.sin(ry)*.014,y,z-Math.cos(ry)*.014,f?.02:s+.06,s+.06,f?s+.06:.02);k.card('pic','#fff',x,y,z,s,s,uv[key],0,ry);};
  k.tube('wood','#4a3727',4.2,.9,29.9,.04,.05,1.8,6);sign('danger',6.92,1.6,25.6,.6,-E);sign('danger',16.9,1.6,26.2,.55,-E);sign('danger',37.3,1.6,28.9,.5,Math.PI);sign('notice',24.3,1.55,27.4,.42,E);sign('calendar',23.9,1.7,26.6,.42,-E);sign('c',21.4,1.95,24.1,.42,0);sign('a',19.6,2,24.1,.36,0);sign('b',33.9,1.8,25.2,.38,-E);sign('calendar',28.12,1.7,15.2,.4,E);sign('notice',29.9,1.6,26.6,.42,-E);sign('god',41.88,2.05,16.5,.9,-E);
  // Marks people left on the walls.
  const mark=(key,x,y,z,s,ry)=>k.card('decal','#fff',x,y,z,s,s,uv[key],0,ry);mark('scrawl',18.6,1.65,23.9,1.5,Math.PI);mark('scrawl',6.9,1.5,27.6,1.3,-E);mark('hands',13.9+.2,1.3,24.4,.72,E);mark('hands',29.2,1.3,28.1,.72,0);mark('hands',19.6,1.35,29.9,.72,Math.PI);mark('tally',26.1,1.45,32.4,1,E);mark('tally',28.9,1.45,31.2,.9,-E);mark('tally',17.1,1.4,33,1,E);mark('hands',3.4,1.3,11.9,.72,Math.PI);mark('hands',32.6,1.4,29.9,.72,Math.PI);
  // Empty window frames, some with planks across.
  const pane=(x,z,f,planks)=>{const out=f==='x',P=(kind,c,a,y,d,ww,h,rz=0)=>out?k.box(kind,c,x+a,y,z+d,ww,h,.03,0,0,rz):k.box(kind,c,x+d,y,z+a,.03,h,ww,rz);for(const s of[-1,1]){P('plain','#06090a',0,1.62,s*.082,.84,1.1);for(const [a,y,ww,h]of[[0,2.2,.98,.09],[0,1.04,.98,.09],[-.45,1.62,.07,1.2],[.45,1.62,.07,1.2],[0,1.62,.04,1.1]])P('wood','#43372a',a,y,s*.1,ww,h);if(planks){P('wood','#6a523a',0,1.86,s*.12,1.05,.13,.12);P('wood','#5b4531',0,1.45,s*.12,1.05,.13,-.09);}}};
  for(const [x,z,f,p]of[[20.6,24,'x',1],[22.2,24,'x',0],[27.6,24,'x',0],[29.3,24,'x',1],[31.3,24,'x',0],[33,24,'x',0],[18.2,34,'x',0],[20,34,'x',1],[22.5,34,'x',0],[27.6,34,'x',1],[30.4,34,'x',0],[32.6,34,'x',0],[17,25.4,'z',0],[17,27,'z',1],[17,31.5,'z',0],[34,25.4,'z',0],[34,26.8,'z',1],[34,33,'z',0],[7,24.2,'z',0],[7,27.6,'z',0],[14,24.6,'z',1],[14,28,'z',0],[36,30,'z',1],[36,33,'z',0],[40.8,29,'x',0]])pane(x,z,f,p);
  for(const [x,y]of[[9.7,1.7]])for(let i=0;i<5;i++)k.tube('metal','#4a3a30',x-.34+i*.17,y,22.88,.012,.012,1,5);k.box('plain','#06090a',9.7,1.7,22.905,.86,1,.03);
  // The temple: flags, bells, trishuls and clay lamps.
  for(let i=0;i<9;i++)k.box('cloth',['#b3261c','#c9561f','#8f1d22'][i%3],37.4+i*.54,2.6-Math.sin(i/8*Math.PI)*.14,19.7,.24,.34,.012,.1,(i%2-.5)*.2);k.tube('cloth','#4a1512',39.5,2.76,19.7,.006,.006,5,4,0,0,E);
  for(const [x,z,h]of[[41.6,15.1,1.7],[41.62,17.9,1.5]]){k.tube('metal','#5d5a55',x,h/2,z,.018,.018,h,6);for(const s of[-1,0,1])k.tube('metal','#5d5a55',x,h+.1,z+s*.09,.005,.016,s?.24:.34,5,s*.12);k.box('metal','#5d5a55',x,h,z,.02,.02,.2);k.box('cloth','#b3261c',x-.02,h-.22,z,.01,.26,.2);}
  for(let i=0;i<5;i++)k.tube('metal','#a8793a',38.6+i*.3,2.5-(i%2)*.1,18.6,.025,.07,.11,10);for(let i=0;i<7;i++)k.tube('plain','#a85c36',40.6-(i%2)*.18,.03,15.3+i*.36,.05,.035,.035,9);
  // Cloth dolls and red thread in the forest.
  for(const [x,z]of[[36.3,22.2],[37.4,27.1],[36,25.6],[26.9,17.9],[40.8,25.5]]){for(let i=0;i<3;i++)k.ring('cloth','#8f1d22',x,1.1+i*.09,z,.235,.014,E);const a=r()*6,dx=Math.sin(a)*.85,dz=Math.cos(a)*.85;k.tube('cloth','#7d6a4a',x+dx,2.2,z+dz,.004,.004,1.1,4);k.ball('cloth','#c9bb9b',x+dx,1.62,z+dz,.055,1,1.15,1,8);k.tube('cloth',['#8a3b3f','#31545c','#a07a35'][Math.floor(r()*3)],x+dx,1.43,z+dz,.035,.085,.28,8);k.box('cloth','#c9bb9b',x+dx,1.5,z+dz,.22,.03,.03);}
  // Papers from the offices, slippers in the staff room, candles by the strong room.
  for(let i=0;i<34;i++)k.box('plain',i%4?'#c3b894':'#9c9276',17.4+r()*16.2,.012,(i%3?24.4:30.4)+r()*3.4,.2,.004,.28,0,r()*6);for(let i=0;i<14;i++)k.box('plain','#b3a986',17.4+r()*16,.012,28.3+r()*1.4,.2,.004,.28,0,r()*6);
  for(let i=0;i<4;i++)for(const s of[-.05,.05])k.box('plain','#5a3a26',19.5+(i%2)*.06,.03,30.8+i*.5+s,.22,.03,.08,0,i);for(let i=0;i<9;i++)k.tube('plain','#d9d0b4',26.3+((i*47)%80)/34,.06,30.3+((i*31)%7)/26,.02,.024,.06+((i*13)%7)/60,7);
  // The tunnels. Pit props are set into the sides, clear of anybody walking.
  const beam='#4b3828',frame=(x,z,along,top=2.2,tilt=0)=>{for(const s of[-1,1])along?k.tube('wood',beam,x+s*.8,top/2,z,.085,.1,top,8):k.tube('wood',beam,x,top/2,z+s*.8,.085,.1,top,8);along?k.box('wood',beam,x,top+.02,z,2,.17,.17,0,0,tilt):k.box('wood',beam,x,top+.02,z,.17,.17,2,tilt);};
  for(const [x,t]of[[28.4,.03],[32.6,-.05]])frame(x,9,false,2.2,t);for(const x of[32.42,36.3])frame(x,5,false,2.14);for(const [x,z]of[[25,10.1],[25,12.8],[35,10.3],[35,12.8],[27,7.5],[35,6.9]])frame(x,z,true);
  // Rails, out through the mouth until the leaves cover them.
  const rail=(x0,z0,x1,z1)=>{const along=x0===x1,n=Math.hypot(x1-x0,z1-z0),X=(x0+x1)/2,Z=(z0+z1)/2;for(const s of[-.3,.3])along?k.box('metal','#6d5a4a',X+s,.045,Z,.05,.06,n):k.box('metal','#6d5a4a',X,.045,Z+s,n,.06,.05);for(let i=.3;i<n;i+=.72)along?k.box('wood','#3d2f23',X,.012,Math.min(z0,z1)+i,.95,.035,.17,0,(r()-.5)*.08):k.box('wood','#3d2f23',Math.min(x0,x1)+i,.012,Z,.17,.035,.95,0,(r()-.5)*.08);};
  rail(25.1,8.62,34.6,8.62);rail(25.35,8.95,25.35,15.1);
  // The two mouths: heavy timber round each, planks torn off and left hanging, and a warning.
  for(const x of[25,35]){for(const s of[-1,1]){k.box('wood','#54402e',x+s*1.08,1.3,14.16,.24,2.6,.26);k.box('wood','#3d2f23',x+s*1.08,2.72,14.4,.09,.09,.6,-.3);}k.box('wood','#54402e',x,2.62,14.18,2.7,.28,.3);k.box('wood','#6a523a',x-.1,2.36,14.33,2.3,.17,.04,0,0,x<30?-.07:.09);k.box('wood','#5b4531',x+(x<30?.86:-.86),1.75,14.34,.16,1.5,.04,0,0,x<30?.16:-.2);}
  sign('danger',26.62,1.6,14.36,.56,0);sign('danger',33.42,1.6,14.36,.5,0);
  // Where Tunnel 13 came down: a broken beam across fallen rock, candles, and a doll somebody left.
  k.box('wood',beam,37.35,1.15,4.75,.18,.18,2.3,.62,.15);k.tube('wood',beam,37.1,.55,5.72,.08,.1,1.5,8,0,0,.75);for(const [x,y,z,q]of[[37.8,.5,4.5,1.1],[37.85,.6,5.4,1.2],[37.75,1.4,4.9,1],[37.9,2,5.5,.9],[37.85,2.05,4.4,.8]])k.box('rock',['#8b8475','#756f61','#99917f'][Math.floor(q*9)%3],x,y,z,q*.6,q*.75,q,q*2,q*3,q);
  for(let i=0;i<9;i++)k.tube('plain','#d9d0b4',36.5+((i*31)%7)/16,.06,4.24+((i*47)%80)/95,.02,.024,.06+((i*13)%7)/60,7);k.ball('cloth','#c9bb9b',36.62,.3,4.2,.055,1,1.15,1,8);k.tube('cloth','#8a3b3f',36.62,.14,4.2,.035,.085,.26,8);
  // The cavern: roots through the roof, spikes of stone, and an iron ladder that goes nowhere.
  for(let i=0;i<22;i++){const x=24.5+r()*6,z=2.5+r()*4.2;if(map.cell(x,z)!=='V')continue;const y=rock.roof(x,z);if(y<3)continue;i%3?k.tube('rock','#8d8573',x,y-.2,z,.13+r()*.08,.015,.6+r()*.7,6):k.tube('wood','#2f241a',x,y-.4,z,.012,.004,1+r()*.8,4,(r()-.5)*.3,0,(r()-.5)*.3);}
  for(const s of[-.2,.2])k.tube('metal','#5a4336',25.6+s,1.7,2.3,.02,.02,3.4,6,-.05);for(let i=0;i<9;i++)k.tube('metal','#5a4336',25.6,.3+i*.36,2.36-i*.018,.014,.014,.4,5,0,0,E);
  // Lines from post to post.
  const wire=(x0,z0,x1,z1)=>{const n=5;for(let i=0;i<n;i++){const P=t=>[x0+(x1-x0)*t,2.8-Math.sin(t*Math.PI)*.3,z0+(z1-z0)*t],[a,b,c]=P(i/n),[d,e,f]=P((i+1)/n),h=Math.hypot(d-a,f-c);k.box('plain','#14181a',(a+d)/2,(b+e)/2,(c+f)/2,Math.hypot(h,e-b),.014,.014,0,-Math.atan2(f-c,d-a),Math.atan2(e-b,h));}};
  for(const l of[[5.4,4.6,5.4,12.2],[5.4,12.2,5.4,20],[5.4,12.2,15.5,14.7],[15.5,8.6,15.5,14.7],[15.5,14.7,15.5,21.3],[15.5,14.7,18.9,19.4],[18.9,19.4,33.4,20],[33.4,20,36.9,20],[36.9,20,39.6,22.2],[36.9,20,35.4,28.4],[35.4,28.4,31.6,35.6],[31.6,35.6,20.8,35.6],[20.8,35.6,9.8,35.6],[9.8,35.6,7.4,30.5],[7.4,30.5,2.6,30.6]])wire(...l);
  // Trees on the slopes, thickest away from the valley, and one with orange leaves beside the ruin.
  const tree=(x,z)=>{const y=(rock.solid(x,z)?rock.rim(x,z):rock.height(x,z))-.4,h=6+r()*5.5,q=1.1+r()*.7;k.tube('wood','#2a211a',x,y+h/2,z,.06,.2,h,5);for(let i=0;i<5;i++)k.tube('needle',i%2?'#17211a':'#1e2b20',x,y+h*(.3+i*.16),z,.08,q*(1.25-i*.2),h*.25,6,0,i,0,true);};
  let left=fine?150:85;for(let i=0;i<4000&&left;i++){const x=-14+r()*70,z=-16+r()*68;const hill=(a,b)=>rock.off(a,b)||x>22&&z<14&&rock.solid(a,b);if(!hill(x,z)||x>3&&x<18&&z<2||x<15.5&&z>35)continue;let near=9;for(const [a,b]of[[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]])if(!hill(x+a,z+b))near=0;if(!near||x<0&&r()<.72)continue;tree(x,z);left--;}
  k.tube('wood','#3a2c20',2.6,2.2,1.4,.07,.16,4.6,7,0,0,.1);for(let i=0;i<5;i++)k.tube('wood','#33271c',2.4+Math.sin(i*1.3)*.5,3.5+i*.2,1.4+Math.cos(i*1.3)*.5,.012,.04,1.5,5,Math.cos(i*1.3)*.8,0,-Math.sin(i*1.3)*.8);leaves(k,r,2.35,4.5,1.4,1.45,['#a3521c','#b8691f','#8a3f1a','#96611f'],fine?90:50);
  // Ferns and long grass, wherever nobody has walked.
  for(let i=0;i<(fine?420:190);i++){const x=-2+r()*46,z=r()*39,c=map.cell(x,z),y=rock.off(x,z)?rock.height(x,z):0;if(!map.sky.includes(c)||c==='c'&&r()<.86||c==='B'&&r()<.8||'TR'.includes(c)&&r()<.5)continue;const h=.16+r()*.3,hue=['#4c5a2c','#3a4a28','#6a6434','#5a4d28'][Math.floor(r()*4)];for(let j=0;j<7;j++){const a=j*.9+r(),t=.15+r()*.55,l=h*(.6+r()*.5);k.tube('plain',hue,x+Math.sin(a)*l*t*.55,y+l*.45,z+Math.cos(a)*l*t*.55,.002,.013,l,3,Math.cos(a)*t,0,-Math.sin(a)*t,true);}}
 },
 weather(stage,w){
  const map=this.map,r=dice(8);
  for(const [x,z,a,b]of[[8.4,8.2,1.7,.9],[13.2,12.4,1.3,1.1],[8.9,20.7,1.4,.7],[20.6,20.2,1.9,.8],[30.2,20.6,1.2,.9],[6.1,27,.9,1.3],[9.2,33,2,1.2],[24.9,29.1,1.4,.5],[21,29,1.2,.7],[2.8,15,1.3,.8],[37.2,24.6,1.2,.9],[26.2,5.7,2.2,1.2]]){const m=new Mesh(puddle(r),w.mat.water);m.scale.set(a,1,b);m.position.set(x,.016,z);stage.add(m);}
  // Fog that moves: big soft sheets, always turned to you, thinner where you stand.
  const open=[];for(let z=0;z<map.D;z++)for(let x=0;x<map.W;x++)if(map.sky.includes(map.cell(x+.5,z+.5)))open.push([x+.5,z+.5]);const n=Math.round(w.q.rain/9),p=[],q=[],s=[];
  for(let i=0;i<n;i++){const [x,z]=open[Math.floor(r()*open.length)],y=.5+r()*r()*3.2,size=2.2+r()*2.6,t=r()*60;for(const [a,b]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){p.push(x,y,z);q.push(a,b);s.push(size,t);}}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('corner',new Float32BufferAttribute(q,2));g.setAttribute('seed',new Float32BufferAttribute(s,2));
  this.tint={value:new Color()};this.thick={value:1};const m=new ShaderMaterial({transparent:true,depthWrite:false,blending:NormalBlending,uniforms:{time:U.uTime,tint:this.tint,thick:this.thick},vertexShader:'attribute vec2 corner,seed;uniform float time;varying vec2 c;varying float a;varying float s;void main(){float t=time*.05+seed.y;vec3 p=position+vec3(sin(t)*2.4,sin(t*1.7)*.2,cos(t*.8)*2.);vec4 v=viewMatrix*vec4(p,1.);float d=-v.z;a=smoothstep(1.2,4.5,d)*smoothstep(26.,12.,d);v.xy+=corner*vec2(seed.x,seed.x*.55);c=corner;s=seed.y;gl_Position=projectionMatrix*v;}',fragmentShader:'uniform vec3 tint;uniform float thick,time;varying vec2 c;varying float a;varying float s;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float r=1.-smoothstep(.1,1.,length(c));float k=n(c*2.3+s+time*.07)*.6+n(c*5.+s*2.-time*.05)*.4;gl_FragColor=vec4(tint,r*smoothstep(.18,.85,k)*a*thick*.5);}'});
  const fog=new Mesh(g,m);fog.frustumCulled=false;fog.renderOrder=2;stage.add(fog);
  // Lamps make a ball of light in it.
  const at=[],hue=[];for(const [x,z,,,h]of map.BULBS)if(map.sky.includes(map.cell(x,z))){at.push(x,2.4,z);hue.push(...(h==='tube'?[.6,.9,.85]:[1,.58,.26]));}const b=new BufferGeometry();b.setAttribute('position',new Float32BufferAttribute(at,3));b.setAttribute('color',new Float32BufferAttribute(hue,3));this.balls=new PointsMaterial({map:w.glow,size:7,vertexColors:true,transparent:true,opacity:0,blending:AdditiveBlending,depthWrite:false,fog:false});stage.add(new Points(b,this.balls));this.open=0;
  // The country round about, too far off to come any nearer as you walk: the ridge above to the north, low hills across
  // the valley to the south, the quarry's steps on the slope opposite, and the town's lights between them.
  const far=this.far=new Group(),ring=(reach,rise)=>{const v=[],n=180,P=(i,y)=>{const a=i/n*6.2832-Math.PI;v.push(Math.sin(a)*reach,y,Math.cos(a)*reach);},H=i=>Math.tan(rise((i%n)/n*6.2832-Math.PI)*Math.PI/180)*reach;for(let i=0;i<n;i++){P(i,-34);P(i+1,-34);P(i+1,H(i+1));P(i,-34);P(i+1,H(i+1));P(i,H(i));}const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(v,3));const m=new Mesh(g,new MeshBasicMaterial({color:'#000',fog:false,side:DoubleSide,depthWrite:false}));m.frustumCulled=false;far.add(m);return m;};
  const up=a=>step(-.1,-.95,Math.cos(a)),hum=(a,f,k)=>noise(Math.sin(a)*f+20,k,Math.cos(a)*f+20);
  this.hills=[ring(56,a=>2.4+up(a)*10+hum(a,3.4,2)*2.6+hum(a,11,5)*.8),ring(52,a=>{const o=step(.55,.2,Math.abs(a+.95));return-7.5+up(a)*17+hum(a,4.2,8)*3+hum(a,14,3)*.9+o*(6+Math.floor((1-Math.abs(a+.95)/.55)*5)*1.7);})];this.hills.forEach((m,i)=>m.renderOrder=i*2-12);
  const lp=[],lc=[],light=(a,e,c)=>{const y=Math.tan(e*Math.PI/180)*54;lp.push(Math.sin(a)*54,y,Math.cos(a)*54);lc.push(...c);};for(let i=0;i<230;i++){const a=.15+(r()+r()+r()-1.5)*.85,e=-1.1-r()*r()*6.2,v=.35+r()*.65;light(a,e,r()<.75?[v,v*.66,v*.32]:[v*.8,v*.9,v]);}for(let i=0;i<9;i++)light(Math.PI+(r()-.5)*1.5,7+r()*2.6,[.5,.34,.18]);
  const lg=new BufferGeometry();lg.setAttribute('position',new Float32BufferAttribute(lp,3));lg.setAttribute('color',new Float32BufferAttribute(lc,3));this.town=new PointsMaterial({map:w.glow,size:5,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:0,blending:AdditiveBlending,depthWrite:false,fog:false});const town=new Points(lg,this.town);town.frustumCulled=false;town.renderOrder=-11;far.add(town);stage.add(far);
 },
 // Thick and pale outside, thin and black indoors. Lightning fills all of it at once.
 air(w,bolt,dt,s){
  const c=w.camera.position,map=this.map,on=U.uPower.value,under=map.under(c.x,c.z),d=map.outside(c.x,c.z),k=1-Math.exp(-dt*3);this.open+=((under?Math.max(0,.75-d/5):d>0?.45:1)-this.open)*k;const o=this.open,f=w.scene.fog,dead=s.ghost?1.7:1,L=[.011+on*.03,.017+on*.034,.023+on*.034];
  f.color.setRGB(.004+(L[0]+bolt*.2)*o,.005+(L[1]+bolt*.25)*o,.006+(L[2]+bolt*.3)*o);w.scene.background.copy(f.color);f.near=2.2*dead;f.far=(28-o*7)*dead;this.tint.value.setRGB(.03+on*.075+bolt*.5,.042+on*.08+bolt*.58,.052+on*.08+bolt*.68);this.balls.opacity=.13*on;
  // Now and then the mist opens on the valley.
  const t=U.uTime.value,clear=.45+.4*Math.sin(t*.11)*Math.sin(t*.043+1);this.far.position.set(c.x,1.5,c.z);this.hills.forEach((m,i)=>m.material.color.copy(f.color).multiplyScalar((i?.74:.88)-bolt*.3));this.town.opacity=clear*(1-bolt*.7);
 }
};
const uvs=w=>w.pics.uv;
// A loose crown of leaves: many small sprays, each hanging its own way.
const leaves=(k,r,x,y,z,R,hues,n)=>{for(let i=0;i<n;i++){const a=r()*6.283,b=Math.acos(r()*1.7-.7),q=R*(.45+r()*.55);k.tube('needle',hues[i%hues.length],x+Math.sin(a)*Math.sin(b)*q,y+Math.cos(b)*q*.75,z+Math.cos(a)*Math.sin(b)*q,.015,R*(.2+r()*.14),R*(.34+r()*.2),4,(r()-.5)*1.3,r()*6.283,(r()-.5)*1.3,true);}};
const puddle=r=>{const n=18,p=[];const R=Array.from({length:n},(_,i)=>.36+noise(i*.7,4,r()*9)*.12+.06);for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,q=R[(i+1)%n];p.push(0,0,0,Math.sin(a)*R[i],0,Math.cos(a)*R[i],Math.sin(b)*q,0,Math.cos(b)*q);}const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(new Array(p.length/3*2).fill(0),2));g.computeVertexNormals();return g;};
