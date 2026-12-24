// The ground floor of Shanti Sadan: its walls, furniture and hiding places. Plain numbers only, so the
// server, the computer neighbours and the browser all agree on where a wall is.
export const W=30,D=22,CEIL=2.9,RADIUS=.25;
const row=(s,n)=>Array(n).fill(s);
const PLAN=[
 ...row('TTTTTTTTKKKKKKKJJJJJJJSSSSSSSS',6),
 ...row('PPPPPPhhhhhhhhhhhhhhhhhhMMMMMM',2),
 ...row('PPPPPPhhcccccccccccccchhMMMMMM',3),
 ...row('WWWWWWhhcccccccccccccchhLLLLLL',3),
 ...row('WWWWWWhhhhhhhhhhhhhhhhhhLLLLLL',2),
 ...row('DDDDDDDDCCCCCCCRRRRRRRNNNNNNNN',6)];
export const ROOMS={
 T:{name:"Tailor's shop",sign:'दर्ज़ी',box:[0,0,8,6]},K:{name:'Kitchen',sign:'रसोई',box:[8,0,15,6]},
 J:{name:"Joshi's flat",sign:'जोशी',box:[15,0,22,6]},S:{name:'Tuition class',sign:'ट्यूशन',box:[22,0,30,6]},
 P:{name:'Puja room',sign:'पूजा घर',box:[0,6,6,11]},W:{name:'Water tank',sign:'पानी की टंकी',box:[0,11,6,16]},
 M:{name:'Meter room',sign:'मीटर रूम',box:[24,6,30,11]},L:{name:'Storeroom',sign:'गोदाम',box:[24,11,30,16]},
 D:{name:'Laundry',sign:'धुलाई',box:[0,16,8,22]},C:{name:"Caretaker's office",sign:'चौकीदार',box:[8,16,15,22]},
 R:{name:'Photo studio',sign:'फोटो स्टूडियो',box:[15,16,22,22]},N:{name:'Room 13',sign:'खोली नं. १३',box:[22,16,30,22]},
 h:{name:'Veranda',sign:'',box:[6,6,24,16]},c:{name:'Courtyard',sign:'',box:[8,8,22,14]}};
// "In the kitchen", "near Room 13": how a neighbour would say it.
export const say=r=>r==='J'||r==='N'?ROOMS[r].name:'the '+ROOMS[r].name.toLowerCase(),inside=r=>(r==='h'?'on ':'in ')+say(r);
export const cell=(x,z)=>x<0||z<0||x>=W||z>=D?'#':PLAN[Math.floor(z)][Math.floor(x)];
export const roomAt=(x,z)=>cell(x,z);

// Doorways are one metre wide. "s" is on the south edge of a cell, "e" on its east edge.
const DOORS=['6,5,s','3,5,s','11,5,s','18,5,s','23,5,s','26,5,s','14,3,e','5,8,e','5,13,e','23,8,e','23,13,e','3,15,s','6,15,s','11,15,s','18,15,s','23,15,s','14,19,e'];
const GAPS=['14,7,s','15,7,s','14,13,s','15,13,s','7,10,e','7,11,e','21,10,e','21,11,e'];
const key=(x,z,axis)=>axis==='z'?`${x-1},${z},e`:`${x},${z-1},s`; // axis: the direction the wall runs
function edge(x,z,axis){
 const a=axis==='z'?cell(x-1,z):cell(x,z-1),b=cell(x,z);if(a===b)return null;const k=key(x,z,axis);
 if(DOORS.includes(k))return'door';const open=c=>c==='h'||c==='c';if(open(a)&&open(b))return GAPS.includes(k)?null:'low';return'wall';
}
const T=.08;export const WALLS=[],LOWS=[],OPENINGS=[];
for(const [axis,lines,cells]of[['z',W,D],['x',D,W]])for(let i=0;i<=lines;i++){
 let kind=null,from=0;
 const close=to=>{if(!kind)return;const b=axis==='z'?{x0:i-T,x1:i+T,z0:from-T,z1:to+T}:{x0:from-T,x1:to+T,z0:i-T,z1:i+T};(kind==='wall'?WALLS:LOWS).push({...b,axis});};
 for(let j=0;j<=cells;j++){
  let k=j===cells?null:axis==='z'?edge(i,j,'z'):edge(j,i,'x');
  if(k==='door'){OPENINGS.push(axis==='z'?{x:i,z:j+.5,axis,rooms:[cell(i-1,j),cell(i,j)]}:{x:j+.5,z:i,axis,rooms:[cell(j,i-1),cell(j,i)]});k=null;}
  if(k!==kind){close(j);kind=k;from=j;}
 }
}
// The storeroom's iron grille. It shuts when somebody is locked in.
export const GRILLE={x0:24-T,x1:24+T,z0:13,z1:14};

// Furniture: kind, centre x and z, width, depth, quarter-turns (0 faces south, 1 east, 2 north, 3 west), and the
// words shown when it can be searched.
const F=[
 ['cupboard',1.2,.42,1.4,.6,0,'cloth cupboard'],['sewing',4,.5,1.2,.7,0,'sewing machine drawer'],['rolls',.4,3,1.8,.55,1,'cloth rolls'],['mannequin',6.7,1.1,.45,.45,0],['mannequin',7.3,2.5,.45,.45,3],['mannequin',5.5,2.6,.45,.45,1],['table',3,3,1.9,.95,0],
 ['stove',11,.42,3,.65,0,'gas cylinder shelf'],['shelf',8.4,2.2,1.5,.45,1,'masala shelf'],['fridge',14.5,.5,.72,.7,0,'old fridge'],['table',10.2,3.5,1.4,.9,0],['matka',8.6,5.35,.6,.6,0],['sacks',13.4,5.45,1.5,.6,2,'rice sacks'],
 ['bed',21,1.2,1.6,2.1,0,'mattress'],['locker',17,.38,1.1,.55,0,'steel cupboard'],['tv',21.6,4.3,1.2,.5,3,'television stand'],['chair',19.3,4,.75,.75,1],['trunk',15.5,5.3,1,.55,1,'wedding trunk'],
 ['desk',26,1.15,1.4,.65,0,"teacher's desk"],['bench',24.5,2.75,1.7,.4,2],['bench',27.3,2.75,1.7,.4,2],['bench',24.5,4.05,1.7,.4,2],['bench',27.3,4.05,1.7,.4,2],['bookcase',29.65,2.3,1.8,.4,3,'bookcase'],['bags',29.4,5.2,1,.6,3,'school bags'],
 ['altar',.55,8.5,1.9,.7,1],['trunk',4.4,10.6,1.1,.55,2,'brass trunk'],['shelf',5.25,6.35,1,.4,0,'prayer book shelf'],
 ['tank',1.3,12.5,2.1,2.2,0],['pump',4.6,11.5,.8,.6,0,'pump housing'],['drums',.7,15.2,1,1,1,'plastic drum'],['shelf',5.65,15,1.2,.4,3,'paint shelf'],
 ['meter',29.75,8.5,2.4,.3,3],['workbench',25.6,10.55,1.7,.6,2,'tool drawer'],['reel',29.3,10.3,.85,.85,0],['locker',29.2,6.4,1,.5,0,'wire locker'],
 ['crates',29.2,11.8,1.2,1.2,0],['junk',29.3,15.2,1.1,1.1,0],['cot',26.6,15.3,1.9,.85,0],['trunk',26.4,11.5,1.1,.55,0,'rusty trunk'],
 ['trough',1.3,21.5,1.9,.7,2,'wash trough'],['basket',7.4,21.3,.8,.8,3,'laundry basket'],['iron',.5,18.7,1.6,.6,1,'ironing table'],
 ['desk',11.4,20.3,1.6,.75,2,"caretaker's desk"],['cabinet',8.38,18.2,1.2,.5,1,'filing cabinet'],['cupboard',14.6,17.3,1.2,.55,3,'uniform cupboard'],['clock',8.45,21.5,.55,.45,0],
 ['tripod',18.5,19.1,.5,.5,0],['stool',18.5,20.8,.42,.42,0],['workbench',21.6,18,1.6,.6,3,'darkroom table'],['trunk',15.5,17.4,1.1,.55,1,'costume trunk'],['cabinet',20.8,21.6,1.2,.5,2,'negatives drawer'],
 ['cradle',25.2,19,.95,.55,0],['dolls',29.65,18.6,1.7,.4,3,'doll shelf'],['cupboard',26.6,21.58,1.3,.55,2,'painted cupboard'],['horse',28,20.3,.9,.4,1],['chest',22.5,20.5,1.1,.55,1,'toy chest'],
 ['shoes',9.4,6.3,1.1,.36,0,'shoe rack'],['bicycle',16.2,6.4,1.6,.4,0],['letters',20.6,15.78,1.1,.28,2,'letterboxes'],['seat',9,15.68,1.4,.42,2],
 ['tulsi',15,11,.85,.85,0],['handpump',9.6,9,.5,.5,0],['scooter',19.7,12.9,1.6,.65,0],['cot',10.6,12.9,1.9,.85,0]];
const TURN=[[0,1],[1,0],[0,-1],[-1,0]];
export const PROPS=F.map(([k,x,z,w,d,r,find])=>{const [fx,fz]=TURN[r],bw=(r%2?d:w)/2,bd=(r%2?w:d)/2;return{k,x,z,w,d,r,find,x0:x-bw,x1:x+bw,z0:z-bd,z1:z+bd,fx,fz};});
export const SPOTS=PROPS.filter(p=>p.find).map((p,i)=>({i,name:p.find,prop:p,x:p.x+p.fx*(p.d/2+.5),z:p.z+p.fz*(p.d/2+.5),room:roomAt(p.x,p.z)}));
const facing=k=>{const p=PROPS.find(q=>q.k===k);return{x:p.x+p.fx*(p.d/2+.55),z:p.z+p.fz*(p.d/2+.55),prop:p};};
export const METER=facing('meter'),ALTAR=facing('altar'),HEART={x:15,z:11},CELL={x:26.8,z:13.4};
export const circle=(i,n)=>{const a=i/n*Math.PI*2+.4;return{x:HEART.x+Math.sin(a)*2.05,z:HEART.z+Math.cos(a)*2.05,r:a};}; // facing the tulsi
const SOLID=[...WALLS,...LOWS,...PROPS];

// Bulbs: x, z, reach, strength, and colour as red, green, blue.
export const BULBS=[
 [4,3,7,1,'warm'],[11.4,3,7,1,'tube'],[18.4,2.8,6.5,.95,'warm'],[26,3,7.5,1.05,'tube'],[3,8.7,5.5,.8,'warm'],[3.4,13.5,5.5,.75,'tube'],
 [27,8.5,6,1,'tube'],[27,13.5,5.5,.55,'warm'],[4,19,7,.95,'tube'],[11.5,19,6.5,.95,'warm'],[18.5,18,6.5,.85,'red'],[26,19,7,.7,'warm'],
 [7,7,6,.7,'warm'],[15,7,6.5,.75,'warm'],[23,7,6,.7,'warm'],[7,11,5,.55,'warm'],[23,11,5,.55,'warm'],[7,15,6,.7,'warm'],[15,15,6.5,.75,'warm'],[23,15,6,.7,'warm']];

const hits=(b,x,z,r)=>{const dx=x-Math.max(b.x0,Math.min(b.x1,x)),dz=z-Math.max(b.z0,Math.min(b.z1,z));return dx*dx+dz*dz<r*r;};
export function free(x,z,r=RADIUS,shut=false){
 if(!(x>r&&z>r&&x<W-r&&z<D-r))return false;if(shut&&hits(GRILLE,x,z,r))return false;for(const b of SOLID)if(hits(b,x,z,r))return false;return true;
}
// Walk as far as possible, sliding along whatever is in the way.
export function slide(x,z,dx,dz,shut=false,r=RADIUS){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));dx/=n;dz/=n;
 for(let i=0;i<n;i++){if(free(x+dx,z+dz,r,shut)){x+=dx;z+=dz;}else if(free(x+dx,z,r,shut))x+=dx;else if(free(x,z+dz,r,shut))z+=dz;else break;}
 return{x,z};
}
export function sweep(ax,az,bx,bz,shut=false,r=RADIUS){const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.15));for(let i=1;i<=n;i++)if(!free(ax+(bx-ax)*i/n,az+(bz-az)*i/n,r,shut))return false;return true;}
function crosses(b,ax,az,bx,bz){
 let lo=0,hi=1;for(const [a,d,p,q]of[[ax,bx-ax,b.x0,b.x1],[az,bz-az,b.z0,b.z1]]){if(Math.abs(d)<1e-9){if(a<p||a>q)return false;continue;}let s=(p-a)/d,t=(q-a)/d;if(s>t)[s,t]=[t,s];lo=Math.max(lo,s);hi=Math.min(hi,t);if(lo>hi)return false;}return true;
}
export const wallsBetween=(ax,az,bx,bz)=>{let n=0;for(const b of WALLS)if(crosses(b,ax,az,bx,bz))n++;return n;};
export const sees=(ax,az,bx,bz)=>{for(const b of WALLS)if(crosses(b,ax,az,bx,bz))return false;return true;};

// Routes for the computer neighbours. Points sit every half metre, so one always falls in the middle of a doorway.
const N=.5,GW=W/N+1,GD=D/N+1,OPEN=new Uint8Array(GW*GD),SHUT=new Uint8Array(GW*GD);
for(let j=0;j<GD;j++)for(let i=0;i<GW;i++){const x=i*N,z=j*N;OPEN[j*GW+i]=+free(x,z,RADIUS+.03);SHUT[j*GW+i]=+free(x,z,RADIUS+.03,true);}
function nearest(x,z,grid){let best=-1,far=9;const ci=Math.round(x/N),cj=Math.round(z/N);for(let j=cj-2;j<=cj+2;j++)for(let i=ci-2;i<=ci+2;i++){if(i<0||j<0||i>=GW||j>=GD||!grid[j*GW+i])continue;const px=i*N,pz=j*N,d=Math.hypot(px-x,pz-z)+(sees(x,z,px,pz)?0:3);if(d<far){far=d;best=j*GW+i;}}return best;}
export function route(ax,az,bx,bz,shut=false){
 const grid=shut?SHUT:OPEN,from=nearest(ax,az,grid),to=nearest(bx,bz,grid);if(from<0||to<0)return null;
 const cost=new Float32Array(GW*GD).fill(1e9),back=new Int32Array(GW*GD).fill(-1),heap=[[0,from]];cost[from]=0;const ti=to%GW,tj=(to/GW)|0;
 const push=e=>{let i=heap.push(e)-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[i][0]<=heap[c][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c;}}return top;};
 while(heap.length){
  const [,n]=pop();if(n===to)break;const i=n%GW,j=(n/GW)|0;
  for(const [di,dj]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const a=i+di,b=j+dj;if(a<0||b<0||a>=GW||b>=GD)continue;const m=b*GW+a;if(!grid[m]||di&&dj&&(!grid[j*GW+a]||!grid[b*GW+i]))continue;
   const c=cost[n]+(di&&dj?1.414:1);if(c<cost[m]){cost[m]=c;back[m]=n;push([c+Math.hypot(a-ti,b-tj),m]);}
  }
 }
 if(from!==to&&back[to]<0)return null;const pts=[];for(let n=to;n>=0;n=back[n])pts.unshift({x:n%GW*N,z:((n/GW)|0)*N});
 const out=[];let here={x:ax,z:az},i=0;while(i<pts.length){let k=i;for(let j=Math.min(pts.length-1,i+14);j>i;j--)if(sweep(here.x,here.z,pts[j].x,pts[j].z,shut,RADIUS+.02)){k=j;break;}out.push(here=pts[k]);i=k+1;}
 return out;
}
