// What every map can do, whatever its shape: turn a floor plan into walls and doorways, and say where you can stand,
// what you can see, and how to walk from one place to another. Plain numbers only, so the server, the computer
// neighbours and the browser all agree on where a wall is. Nothing here remembers which map is in use: a room server
// may be running several at once.
export const CEIL=2.9,RADIUS=.25;
const T=.08,TURN=[[0,1],[1,0],[0,-1],[-1,0]];
// In every map M is the room the fuses go to, P is the one with the lamp, and L is the lock-up. '#' is solid, and '.'
// is out of bounds but open: a hillside you can look down but not walk on. "beyond" says which of them the map ends in.
export function draw({plan,seam,doors,gaps=[],grille,things,...own}){
 const W=plan[0].length,D=plan.length,{ROOMS,HEART,beyond='#'}=own,shutOff=c=>c==='#'||c==='.';
 // "In the kitchen", "near Room 13": how a neighbour would say it.
 const say=r=>ROOMS[r].proper?ROOMS[r].name:'the '+ROOMS[r].name.toLowerCase(),inside=r=>(ROOMS[r].on?'on ':'in ')+say(r);
 const cell=(x,z)=>x<0||z<0||x>=W||z>=D?beyond:plan[Math.floor(z)][Math.floor(x)],roomAt=cell;
 const key=(x,z,axis)=>axis==='z'?`${x-1},${z},e`:`${x},${z-1},s`; // axis: the direction the wall runs
 function edge(x,z,axis){
  const a=axis==='z'?cell(x-1,z):cell(x,z-1),b=cell(x,z);if(a===b)return null;const k=key(x,z,axis);
  if(doors.includes(k)||k===grille)return'door';if(shutOff(a)&&shutOff(b))return null;const s=a==='#'||b==='#'?'wall':seam(a,b,x,z);return s==='low'&&gaps.includes(k)?null:s;
 }
 const WALLS=[],LOWS=[],OPENINGS=[];
 for(const [axis,lines,cells]of[['z',W,D],['x',D,W]])for(let i=0;i<=lines;i++){
  let kind=null,from=0;
  const close=to=>{if(!kind)return;const b=axis==='z'?{x0:i-T,x1:i+T,z0:from-T,z1:to+T}:{x0:from-T,x1:to+T,z0:i-T,z1:i+T};(kind==='wall'?WALLS:LOWS).push({...b,axis});};
  for(let j=0;j<=cells;j++){
   let k=j===cells?null:axis==='z'?edge(i,j,'z'):edge(j,i,'x');
   if(k==='door'){OPENINGS.push(axis==='z'?{x:i,z:j+.5,axis,rooms:[cell(i-1,j),cell(i,j)]}:{x:j+.5,z:i,axis,rooms:[cell(j,i-1),cell(j,i)]});k=null;}
   if(k!==kind){close(j);kind=k;from=j;}
  }
 }
 // The lock-up's iron grille. It shuts when somebody is inside.
 const [gx,gz,gs]=grille.split(','),GRILLE=gs==='e'?{x0:+gx+1-T,x1:+gx+1+T,z0:+gz,z1:+gz+1,axis:'z'}:{x0:+gx,x1:+gx+1,z0:+gz+1-T,z1:+gz+1+T,axis:'x'};
 // Furniture: kind, centre x and z, width, depth, quarter-turns (0 faces south, 1 east, 2 north, 3 west), and the
 // words shown when it can be searched.
 const PROPS=things.map(([k,x,z,w,d,r,find])=>{const [fx,fz]=TURN[r],bw=(r%2?d:w)/2,bd=(r%2?w:d)/2;return{k,x,z,w,d,r,find,x0:x-bw,x1:x+bw,z0:z-bd,z1:z+bd,fx,fz};});
 const SPOTS=PROPS.filter(p=>p.find).map((p,i)=>({i,name:p.find,prop:p,x:p.x+p.fx*(p.d/2+.5),z:p.z+p.fz*(p.d/2+.5),room:roomAt(p.x,p.z)}));
 const facing=k=>{const p=PROPS.find(q=>q.k===k);return{x:p.x+p.fx*(p.d/2+.55),z:p.z+p.fz*(p.d/2+.55),prop:p};},METER=facing('meter'),ALTAR=facing('altar');
 const circle=(i,n)=>{const a=i/n*Math.PI*2+.4;return{x:HEART.x+Math.sin(a)*2.05,z:HEART.z+Math.cos(a)*2.05,r:a};}; // facing the middle
 const SOLID=[...WALLS,...LOWS,...PROPS];
 // Which of them are near each square metre, so that standing somewhere is only checked against what is close.
 const REACH=.4,near=Array.from({length:W*D},(_,i)=>{const x=i%W,z=(i/W)|0;return SOLID.filter(b=>b.x0<=x+1+REACH&&b.x1>=x-REACH&&b.z0<=z+1+REACH&&b.z1>=z-REACH);});
 const hits=(b,x,z,r)=>{const dx=x-Math.max(b.x0,Math.min(b.x1,x)),dz=z-Math.max(b.z0,Math.min(b.z1,z));return dx*dx+dz*dz<r*r;};
 function free(x,z,r=RADIUS,shut=false){
  if(!(x>r&&z>r&&x<W-r&&z<D-r))return false;if(shutOff(cell(x,z))||shut&&hits(GRILLE,x,z,r))return false;for(const b of r>REACH?SOLID:near[Math.floor(z)*W+Math.floor(x)])if(hits(b,x,z,r))return false;return true;
 }
 // Walk as far as possible, sliding along whatever is in the way.
 function slide(x,z,dx,dz,shut=false,r=RADIUS){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));dx/=n;dz/=n;
  for(let i=0;i<n;i++){if(free(x+dx,z+dz,r,shut)){x+=dx;z+=dz;}else if(free(x+dx,z,r,shut))x+=dx;else if(free(x,z+dz,r,shut))z+=dz;else break;}
  return{x,z};
 }
 function sweep(ax,az,bx,bz,shut=false,r=RADIUS){const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.15));for(let i=1;i<=n;i++)if(!free(ax+(bx-ax)*i/n,az+(bz-az)*i/n,r,shut))return false;return true;}
 function crosses(b,ax,az,bx,bz){
  let lo=0,hi=1;for(const [a,d,p,q]of[[ax,bx-ax,b.x0,b.x1],[az,bz-az,b.z0,b.z1]]){if(Math.abs(d)<1e-9){if(a<p||a>q)return false;continue;}let s=(p-a)/d,t=(q-a)/d;if(s>t)[s,t]=[t,s];lo=Math.max(lo,s);hi=Math.min(hi,t);if(lo>hi)return false;}return true;
 }
 // Most walls are nowhere near the line, so those are passed over first.
 const count=(ax,az,bx,bz,most)=>{const x0=Math.min(ax,bx),x1=Math.max(ax,bx),z0=Math.min(az,bz),z1=Math.max(az,bz);let n=0;for(const b of WALLS)if(b.x1>=x0&&b.x0<=x1&&b.z1>=z0&&b.z0<=z1&&crosses(b,ax,az,bx,bz)&&++n>=most)break;return n;};
 const wallsBetween=(ax,az,bx,bz)=>count(ax,az,bx,bz,Infinity),sees=(ax,az,bx,bz)=>!count(ax,az,bx,bz,1);

 // Routes for the computer neighbours. Points sit every half metre, so one always falls in the middle of a doorway.
 const N=.5,GW=W/N+1,GD=D/N+1,OPEN=new Uint8Array(GW*GD),SHUT=new Uint8Array(GW*GD);
 for(let j=0;j<GD;j++)for(let i=0;i<GW;i++){const x=i*N,z=j*N;OPEN[j*GW+i]=+free(x,z,RADIUS+.03);SHUT[j*GW+i]=+free(x,z,RADIUS+.03,true);}
 function nearest(x,z,grid){let best=-1,far=9;const ci=Math.round(x/N),cj=Math.round(z/N);for(let j=cj-2;j<=cj+2;j++)for(let i=ci-2;i<=ci+2;i++){if(i<0||j<0||i>=GW||j>=GD||!grid[j*GW+i])continue;const px=i*N,pz=j*N,d=Math.hypot(px-x,pz-z)+(sees(x,z,px,pz)?0:3);if(d<far){far=d;best=j*GW+i;}}return best;}
 function route(ax,az,bx,bz,shut=false){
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
 // How far it is to open sky: none in the open, and a little way in under the eaves or a porch. Broken roofs
 // let it into their own room.
 const {sky,eaves,holes=[]}=own,yards=[];for(let z=0;z<D;z++)for(let x=0;x<W;x++)if(plan[z][x]!=='.'&&sky.includes(plan[z][x]))yards.push([x,z]);
 const gap=(x,z,x0,z0,x1,z1)=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
 const outside=(x,z)=>{let d=99;for(const [a,b]of yards)d=Math.min(d,gap(x,z,a,b,a+1,b+1));return d;};
 const skylight=(x,z)=>{const c=cell(x,z);let d=99;if(sky.includes(c))return 0;if(eaves.includes(c))for(const [a,b]of yards)if(Math.abs(a-x)<4&&Math.abs(b-z)<4)d=Math.min(d,gap(x,z,a,b,a+1,b+1));for(const h of holes)if(cell(h[0]+.1,h[1]+.1)===c)d=Math.min(d,gap(x,z,...h)+.5);return d;};
 const under=(x,z)=>!!ROOMS[cell(x,z)]?.under,ground=(x,z)=>{const c=cell(x,z);return own.wet.includes(c)?'wet':own.grit?.includes(c)?'grit':'';};
 return{...own,W,D,under,ground,outside,skylight,say,inside,cell,roomAt,WALLS,LOWS,OPENINGS,GRILLE,PROPS,SPOTS,METER,ALTAR,circle,free,slide,sweep,wallsBetween,sees,route};
}
