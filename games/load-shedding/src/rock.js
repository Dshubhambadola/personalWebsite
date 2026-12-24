// The hill: cut rock where a map is solid, the sides and roof of a tunnel, the ground underfoot, and the slopes that
// fall away past the edge of it.
// Every point of a rock face is pushed out of the flat plan by an amount that depends only on where it is, so faces that
// meet at a corner stay joined and nothing shows through.
import {BufferGeometry,Float32BufferAttribute,Color} from '../vendor/three.js?v=95520bc8';
import {dice} from './textures.js?v=95520bc8';
const N=32,LAT=(()=>{const r=dice(41),a=new Float32Array(N*N*N);for(let i=0;i<a.length;i++)a[i]=r()*2-1;return a;})(),at=(x,y,z)=>LAT[((z&31)*N+(y&31))*N+(x&31)],mix=(a,b,t)=>a+(b-a)*t;
export function noise(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),w=s(z-k);
 const f=(b,c)=>mix(at(i,j+b,k+c),at(i+1,j+b,k+c),u);return mix(mix(f(0,0),f(1,0),v),mix(f(0,1),f(1,1),v),w);
}
const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export class Rock{
 // "n" is points along each metre of rock. "fall" says how steeply the hill drops, given which way is out and how far.
 // "high" names the places cut under the hill, and how high the roof is in the middle of each.
 constructor(map,n,fall,high={}){this.map=map;this.n=n;this.fall=fall;this.high=high;this.tops=new Map();}
 solid(x,z){return this.map.cell(x,z)==='#';}
 off(x,z){return this.map.cell(x,z)==='.';}
 under(x,z){return this.map.cell(x,z)in this.high;}
 // The roof comes down towards the sides, and slopes from one height to the next where two places meet.
 roof(x,z){
  const key=Math.round(x*24)*4096+Math.round(z*24);if(this.tops.has(key))return this.tops.get(key);let d=9,sum=0,w=0;
  for(let j=Math.floor(z)-3;j<=Math.floor(z)+3;j++)for(let i=Math.floor(x)-3;i<=Math.floor(x)+3;i++){const c=this.map.cell(i+.5,j+.5),g=Math.hypot(Math.max(i-x,0,x-i-1),Math.max(j-z,0,z-j-1));if(c==='#')d=Math.min(d,g);const h=this.high[c];if(h&&g<1.6){const q=1.6-g;sum+=h*q;w+=q;}}
  const hi=w?sum/w:2.65,wide=hi>3.4?2.6:1.1,t=1-(1-Math.min(1,d/wide))**2,y=2.12+(hi-2.12)*t+noise(x*.9,3,z*.9)*.13;this.tops.set(key,y);return y;
 }
 // "brow", if a map has one, wears the top of the rock down to a slope.
 rim(x,z){const y=4.7+noise(x*.35,9,z*.35)*.9;return this.brow?this.brow(x,z,y):y;}
 // Which way is out of the rock, from any point on its edge.
 way(x,z){let a=0,b=0;for(const i of[-.35,.35])for(const j of[-.35,.35])if(this.solid(x+i,z+j)){a-=i;b-=j;}a=Math.abs(a)>.1?Math.sign(a):0;b=Math.abs(b)>.1?Math.sign(b):0;
  // At a tunnel's mouth the edge of its roof comes forward to meet the face above.
  if(!a||!b){let p=0,q=0;for(const i of[-.35,.35])for(const j of[-.35,.35]){if(this.map.sky.includes(this.map.cell(x+i,z+j))){p+=i;q+=j;}else if(this.under(x+i,z+j)){p-=i;q-=j;}}if(!a&&Math.abs(p)>1)a=Math.sign(p);if(!b&&Math.abs(q)>1)b=Math.sign(q);}return[a,b];}
 // Never so far out at chest height that somebody leaning on it could see through.
 out(x,y,z,top){
  const n=noise(x*.8,y*.9,z*.8),m=noise(x*2.3,y*2.6+7,z*2.3);let d=.13+.035*n+.035*m;if(y<.9)d+=(.9-y)*.16*(1+n+m*.5);if(top)return d+step(.58,1,y/top)*(.36+.1*m)*Math.min(1,this.map.outside(x,z)/1.6);return d+step(2.8,3.8,y)*(.2+.2*noise(x*.5,y*1.1+3,z*.5)+.12*m);
 }
 point(x,y,z,top=0){const [a,b]=this.way(x,z),d=this.out(x,y,z,top);return[x+a*d,y,z+b*d];}
 // How high the hillside is, past the edge. It is level where it meets anywhere you can walk.
 height(x,z){
  if(!this.edge){const {W,D}=this.map;this.edge=[];for(let j=0;j<D;j++)for(let i=0;i<W;i++)if(!this.off(i+.5,j+.5)&&[[0,1],[1,0],[0,-1],[-1,0]].some(([a,b])=>this.off(i+.5+a,j+.5+b)))this.edge.push([i,j]);}
  let far=1e9,dx=0,dz=0;for(const [i,j]of this.edge){const a=x<i?x-i:x>i+1?x-i-1:0,b=z<j?z-j:z>j+1?z-j-1:0,d=a*a+b*b;if(d<far){far=d;dx=a;dz=b;}}far=Math.sqrt(far);if(far<.01)return 0;
  return this.fall(x,z,dx/far,dz/far,far)+noise(x*.31,2,z*.31)*Math.min(1,far/3)*.9;
 }
 build(kit,{wall='#8f8778',damp='#4c4a42',ground={},slope,reach=22}={}){
  const {W,D,sky}=this.map,n=this.n,pos=[],uv=[],col=[],c=new Color(),a=new Color(wall),b=new Color(damp),floor=[[],[],[]];
  const tone=(x,y,z)=>{const t=noise(x*.45,y*.6,z*.45)*.5+.5,band=Math.sin(y*7+noise(x*.6,1,z*.6)*3)*.09;c.copy(b).lerp(a,Math.max(0,Math.min(1,.3+t*.75-(y<.6?(.6-Math.max(0,y))*.7:0)))).multiplyScalar(.95+band+noise(x*3,y*3,z*3)*.12);return[c.r,c.g,c.b];};
  const quad=(p,q,r,s,u)=>{for(const i of[0,1,2,0,2,3]){const v=[p,q,r,s][i];pos.push(...v);uv.push(...u[i]);col.push(...tone(...v));}};
  // One metre of rock face, from (x0,z0) to (x1,z1), seen from its left: up to the rim outside, or to the roof inside.
  const face=(x0,z0,x1,z1,low,high,rows,under)=>{const L=x0===x1?z0:x0,s=x1+z1>x0+z0?1:-1;for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const P=(u,v)=>{const x=x0+(x1-x0)*u,z=z0+(z1-z0)*u,l=low(x,z),h=high(x,z);return this.point(x,l+(h-l)*v,z,under?h:0);},u0=i/n,u1=(i+1)/n,v0=j/rows,v1=(j+1)/rows,p=P(u0,v0),q=P(u1,v0),r=P(u1,v1),t=P(u0,v1),U=(u,y)=>[(L+s*u)/2.4,y/2.4];quad(p,q,r,t,[U(u0,p[1]),U(u1,q[1]),U(u1,r[1]),U(u0,t[1])]);}};
  const zero=()=>0,roof=(x,z)=>this.roof(x,z),rim=(x,z)=>this.rim(x,z);
  const patch=(v,g,size)=>{a.set(g[0]);b.set(g[1]);for(const k of[0,1,2,0,2,3]){const [p,y,q]=v[k],t=noise(p*.6,5,q*.6)*.5+.5+noise(p*2.7,2,q*2.7)*.22;floor[0].push(p,y,q);floor[1].push(p/size,q/size);c.copy(b).lerp(a,Math.max(0,Math.min(1,t)));floor[2].push(c.r,c.g,c.b);}};
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
   const me=this.map.cell(x,z);a.set(wall);b.set(damp);
   if(me==='#'||me in this.high){const P=(i,j)=>{const y=this.rim(x+i,z+j);return this.point(x+i,y,z+j);},v=[P(0,0),P(0,1),P(1,1),P(1,0)];quad(...v,v.map(p=>[p[0]/2.4,p[2]/2.4]));if(me==='#')continue;}
   const under=me in this.high;if(!under&&!sky.includes(me))continue;
   for(const [dx,dz,x0,z0,x1,z1]of[[0,-1,x,z,x+1,z],[0,1,x+1,z+1,x,z+1],[-1,0,x,z+1,x,z],[1,0,x+1,z,x+1,z+1]]){
    if(this.solid(x+dx+.5,z+dz+.5))face(x0,z0,x1,z1,zero,under?roof:rim,Math.round((under?2.7:4)*n),under);
    else if(!under&&this.under(x+dx+.5,z+dz+.5))face(x0,z0,x1,z1,roof,rim,2*n,false);}
   if(under)for(let j=0;j<n;j++)for(let i=0;i<n;i++){const P=(u,v)=>{const p=x+u/n,q=z+v/n,y=this.roof(p,q);return this.point(p,y,q,y);},p=P(i,j),q=P(i+1,j),r=P(i+1,j+1),s=P(i,j+1);quad(p,q,r,s,[p,q,r,s].map(v=>[v[0]/2.4,v[2]/2.4]));}
   const g=ground[me];if(g)for(const [i,j]of[[0,0],[0,.5],[.5,0],[.5,.5]])patch([[x+i,0,z+j],[x+i,0,z+j+.5],[x+i+.5,0,z+j+.5],[x+i+.5,0,z+j]],g,1.7);
  }
  // The hillside itself, a metre at a time, as far as the fog lets you see.
  const N=W+reach*2+1,tall=new Float32Array(N*(D+reach*2+1)),at=(i,j)=>tall[(j+reach)*N+i+reach];for(let j=-reach;j<=D+reach;j++)for(let i=-reach;i<=W+reach;i++)tall[(j+reach)*N+i+reach]=this.height(i,j);
  for(let j=-reach;j<D+reach;j++)for(let i=-reach;i<W+reach;i++)if(this.off(i+.5,j+.5)){const v=[[i,at(i,j),j],[i,at(i,j+1),j+1],[i+1,at(i+1,j+1),j+1],[i+1,at(i+1,j),j]],drop=Math.max(...v.map(p=>p[1]))-Math.min(...v.map(p=>p[1]));if(drop>1.5){a.set(wall);b.set(damp);quad(...v,v.map(p=>[(p[0]+p[1])/2.4,(p[2]+p[1])/2.4]));}else patch(v,slope(i,j),1.7);}
  for(const [kind,[p,u,q]]of Object.entries({rock:[pos,uv,col],gravel:floor})){const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(u,2));g.setAttribute('color',new Float32BufferAttribute(q,3));g.computeVertexNormals();if(!kit.parts.has(kind))kit.parts.set(kind,[]);kit.parts.get(kind).push(g);}
 }
}
