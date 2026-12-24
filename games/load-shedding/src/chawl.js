// How Shanti Sadan looks: painted rooms round a wet courtyard, two more floors above, washing, and rain.
import {BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial,PlaneGeometry,Color,AdditiveBlending,DoubleSide} from '../vendor/three.js?v=7f2a83a0';
import {CEIL} from './shared/plan.js?v=7f2a83a0';
import {dice} from './textures.js?v=7f2a83a0';
import {lit,U} from './light.js?v=7f2a83a0';
import {walls,doorways} from './masonry.js?v=7f2a83a0';
const PAINT={T:['#6f4d38','#c7ae7e'],K:['#c9cdbd','#b7bd9f'],J:['#5d7a5e','#d0a890'],S:['#4c6f86','#c3c9ba'],P:['#a7482a','#dc9a4a'],W:['#6d756c','#949a8e'],M:['#4c5a55','#9aa394'],L:['#6b5746','#8f7d66'],D:['#5c8591','#c2cfca'],C:['#7a6a3a','#cdb97c'],R:['#4d2630','#8a5b58'],N:['#a97a85','#d3b9ad'],h:['#3e706c','#d2c193'],c:['#3e706c','#d2c193'],'#':['#5e574a','#6d6556']};
const FLOOR={T:['wood','#8e6b4c'],K:['tile','#a8a48d'],J:['tile','#a7705a'],S:['stone','#8f8c7c'],P:['tile','#b88a5a'],W:['stone','#6f7770'],M:['stone','#73776c'],L:['stone','#6c6252'],D:['stone','#7f8a86'],C:['tile','#9c8f63'],R:['wood','#6b4a40'],N:['tile','#a18a8c']};
export const LOOK={
 fog:['#04080b',9,34],watcher:[18.8,CEIL+.15,14.45,Math.PI],bolts:[16,30],
 shell(k,map,w){
  const H=CEIL;walls(k,map,PAINT);
  for(const w of map.LOWS){const x=(w.x0+w.x1)/2,z=(w.z0+w.z1)/2,sx=w.x1-w.x0,sz=w.z1-w.z0;k.box('plaster','#3e706c',x,.4,z,sx,.8,sz);k.box('stone','#8d8b7f',x,.83,z,sx+.1,.07,sz+.1);}
  for(const [x,z]of[[8,8],[22,8],[8,14],[22,14],[11.5,8],[18.5,8],[11.5,14],[18.5,14],[14,8],[16,8],[14,14],[16,14],[8,10],[8,12],[22,10],[22,12]]){k.tube('wood','#4a3222',x,1.65,z,.07,.085,2.5,8);k.box('wood','#4a3222',x,2.72,z,.26,.12,.26);k.box('stone','#77756b',x,.86,z,.24,.1,.24);}
  for(const [r,[kind,c]]of Object.entries(FLOOR)){const [x0,z0,x1,z1]=map.ROOMS[r].box;k.box(kind,c,(x0+x1)/2,-.05,(z0+z1)/2,x1-x0,.1,z1-z0);k.box('plaster','#a89d86',(x0+x1)/2,H+.05,(z0+z1)/2,x1-x0,.1,z1-z0);for(let i=1;i<Math.round((x1-x0)/1.4);i++)k.box('wood','#3b281b',x0+i*1.4,H-.07,(z0+z1)/2,.12,.14,z1-z0);}
  for(const [x0,z0,x1,z1]of[[6,6,24,8],[6,14,24,16],[6,8,8,14],[22,8,24,14]]){k.box('tile','#a3785c',(x0+x1)/2,-.05,(z0+z1)/2,x1-x0,.1,z1-z0);k.box('wood','#5a4431',(x0+x1)/2,H+.05,(z0+z1)/2,x1-x0,.1,z1-z0);const long=x1-x0>z1-z0,n=long?x1-x0:z1-z0;for(let i=0;i<=n;i++)long?k.box('wood','#3b281b',x0+i,H-.05,(z0+z1)/2,.09,.12,z1-z0):k.box('wood','#3b281b',(x0+x1)/2,H-.05,z0+i,x1-x0,.12,.09);}
  k.box('stone','#6e746c',15,-.09,11,14,.1,6);
  doorways(k,map,PAINT,w.board.uv);
  // The floors above, seen from the courtyard.
  const r=dice(9);for(const [axis,at,a,b,s]of[['x',8,8,22,1],['x',14,8,22,-1],['z',8,8,14,1],['z',22,8,14,-1]])for(let f=0;f<2;f++){const y=CEIL+.1+f*3,put=(kind,c,u,yy,off,w,h,d)=>axis==='x'?k.box(kind,c,u,yy,at-s*off,w,h,d):k.box(kind,c,at-s*off,yy,u,d,h,w),m=(a+b)/2,n=b-a;
   put('plaster','#8f8a70',m,y+1.55,.95,n+2.2,3,.12);put('stone','#77756b',m,y+.02,.45,n+1.1,.14,1.1);put('wood','#3b281b',m,y+1.02,0,n+.1,.06,.08);for(let i=0;i<=n*3;i++)put('wood','#4a3222',a+i/3,y+.55,0,.035,.92,.035);for(let i=0;i<=n;i+=3.5)put('wood','#4a3222',a+i,y+1.5,0,.12,2.9,.12);
   for(let i=1;i<n;i+=2.2){const d=r()<.5;put('plain','#070a0b',a+i,y+(d?1.1:1.45),.88,.8,d?2:1,.03);put('wood','#4a3222',a+i,y+(d?2.13:1.98),.87,.92,.07,.05);if(r()<.4)put('cloth',['#8a3b3f','#c7b98f','#466a72','#77693d'][i*3%4|0],a+i+.9,y+.72,-.05,.7,.66,.02);}}
 },
 // Things left about.
 decor(k,map,w){
  const uv=w.pics.uv,pic=(key,x,y,z,w,h,ry)=>{k.at(0,0).card('pic','#fff',x,y,z,w,h,uv[key],0,ry);const f=.03,s=Math.abs(Math.sin(ry))>.5;k.box('wood','#241509',x-(s?Math.sin(ry)*.012:0),y,z-(s?0:Math.cos(ry)*.012),s?.02:w+f*2,h+f*2,s?w+f*2:.02);};const E=Math.PI/2;
  pic('a',19.4,1.75,.1,.42,.42,0);pic('b',18.7,1.8,.1,.42,.42,0);pic('c',15.1,1.75,1.4,.46,.46,E);pic('calendar',21.9,1.7,3,.4,.4,-E);pic('board',26,1.72,.1,2.3,1.1,0);pic('backdrop',18.5,1.35,21.9,2.6,2.3,Math.PI);pic('god',.1,1.95,8.5,.9,.9,E);pic('calendar',9.6,1.7,21.9,.42,.42,Math.PI);pic('notice',5.91+.18,1.6,9.6,.46,.46,E);pic('notice',20.2,1.6,6.1,.46,.46,0);pic('a',29.9,1.8,20.6,.36,.36,-E);pic('c',24.6,1.75,16.1,.44,.44,0);pic('tv',21.33,.8,4.3,.52,.44,-E);
  // Things left about.
  k.box('cloth','#6d2b34',18.2,.012,2.6,2.6,.014,1.7);k.box('cloth','#4a3a5a',26.2,.012,18.9,2.8,.014,2);k.box('cloth','#6e2a26',3.2,.012,8.6,2,.014,1.5);k.box('cloth','#59503f',12.9,.07,18.2,.75,.12,1.7,0,.2);
  k.tube('metal','#c9a24d',2.2,2.35,8.5,.02,.11,.16,14);k.tube('cloth','#a3271b',2.2,2.64,8.5,.008,.008,.5,5);
  for(let i=0;i<7;i++)k.ball('plain',['#a63d45','#466a72','#d5a137'][i%3],24.4+((i*37)%50)/14,.07,17.3+((i*53)%40)/14,.06);
  for(let i=0;i<12;i++)k.box('metal','#a8894a',12.6+(i%6)*.16,1.65-Math.floor(i/6)*.28,21.86,.035,.12,.02);k.box('wood','#4a3222',13,1.6,21.9,1.15,.7,.03);
  k.tube('metal','#8c8f88',16.6,.95,20.7,.012,.012,1.9,6);k.tube('metal','#2a2f30',16.6,1.85,20.6,.2,.09,.24,14,1.2,.4);k.tube('cloth','#3a3f40',7.1,2.55,16.8,.006,.006,.01);
  for(const z of[18.2,19.8]){k.tube('cloth','#a59768',4.6,2.16,z,.006,.006,6,4,0,0,E);}
  for(const [x,z]of[[7,6.4],[23,6.4],[7,15.6]])k.box('metal','#2a2f30',x+.6,2.5,z,.02,.02,.02);
  k.tube('metal','#6d3b28',6.2,1.45,6.9,.04,.04,2.9,8);k.tube('metal','#6d3b28',23.8,1.45,15.3,.04,.04,2.9,8);k.tube('plain','#8f3a2e',9.2,.3,13.4,.16,.12,.3,12);
  for(let i=0;i<9;i++){k.box('plain','#cbbf9e',9+((i*61)%140)/10,.006,6.6+((i*29)%12)/10+(i%2?8:0),.2,.004,.28,0,i);}
 },
 weather(stage,w){
  const n=w.q.rain,p=[],q=[],r=dice(4);for(let i=0;i<n;i++){const x=8.1+r()*13.8,z=8.1+r()*5.8,y=r()*9,s=7+r()*3;for(const [a,b]of[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){p.push(x,y,z);q.push(a,b,s);}}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('info',new Float32BufferAttribute(q,3));w.rainMat=new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,uniforms:{time:U.uTime,moon:U.uMoon},vertexShader:'attribute vec3 info;uniform float time;varying float a;void main(){vec3 p=position;p.y=mod(p.y-time*info.z,9.);vec4 v=viewMatrix*vec4(p,1.);v.x+=info.x*.0045;v.y+=info.y*.34;a=info.y*smoothstep(26.,4.,-v.z);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float moon;varying float a;void main(){gl_FragColor=vec4(vec3(.5,.65,.8)*a*(.1+moon*.22),1.);}'});w.rain=new Mesh(g,w.rainMat);w.rain.frustumCulled=false;stage.add(w.rain);
  w.cloths=[];const c=['#d9d4c6','#c3cdd0','#d9d4c6','#a9838a','#d0c6a8','#d9d4c6'];[[2.7,18.2],[4.6,18.2],[6.4,18.2],[2.9,19.8],[4.8,19.8],[6.5,19.8]].forEach(([x,z],i)=>{const g=new PlaneGeometry(1.5,1.65,9,7);g.translate(0,-.83,0);const col=new Color(c[i]),a=new Float32Array(g.attributes.position.count*3);for(let j=0;j<a.length;j+=3)col.toArray(a,j);g.setAttribute('color',new Float32BufferAttribute(a,3));const m=new Mesh(g,w.clothMat??=Object.assign(lit(w.mat.cloth.clone()),{side:DoubleSide}));m.position.set(x,2.15,z);m.castShadow=m.receiveShadow=true;m.base=g.attributes.position.array.slice();stage.add(m);w.cloths.push(m);});
 },
 // The dead see further through the dark than the living.
 air(w,bolt,dt,s){const f=w.scene.fog,k=1-Math.exp(-dt*3);f.near+=((s.ghost?18:9)-f.near)*k;f.far+=((s.ghost?75:34)-f.far)*k;w.scene.background.setRGB(.012+bolt*.1,.02+bolt*.13,.032+bolt*.17);}
};
