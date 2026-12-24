// The hill: cut rock where a map is solid, the ground underfoot, and the slopes that fall away past the edge of it.
// Every point of a rock face is pushed out of the flat plan by an amount that depends only on where it is, so faces that
// meet at a corner stay joined and nothing shows through.
import {BufferGeometry,Float32BufferAttribute,Color} from '../vendor/three.js?v=88828286';
import {dice} from './textures.js?v=88828286';
const N=32,LAT=(()=>{const r=dice(41),a=new Float32Array(N*N*N);for(let i=0;i<a.length;i++)a[i]=r()*2-1;return a;})(),at=(x,y,z)=>LAT[((z&31)*N+(y&31))*N+(x&31)],mix=(a,b,t)=>a+(b-a)*t;
export function noise(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),w=s(z-k);
 const f=(b,c)=>mix(at(i,j+b,k+c),at(i+1,j+b,k+c),u);return mix(mix(f(0,0),f(1,0),v),mix(f(0,1),f(1,1),v),w);
}
const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export class Rock{
 // "n" is points along each metre of rock. "fall" says how steeply the hill drops, given which way is out and how far.
 constructor(map,n,fall){this.map=map;this.n=n;this.fall=fall;}
 solid(x,z){return this.map.cell(x,z)==='#';}
 off(x,z){return this.map.cell(x,z)==='.';}
 rim(x,z){return 4.7+noise(x*.35,9,z*.35)*.9;}
 // Which way is out of the rock, from any point on its edge.
 way(x,z){let a=0,b=0;for(const i of[-.35,.35])for(const j of[-.35,.35])if(this.solid(x+i,z+j)){a-=i;b-=j;}return[Math.abs(a)>.1?Math.sign(a):0,Math.abs(b)>.1?Math.sign(b):0];}
 // Never so far out at chest height that somebody leaning on it could see through.
 out(x,y,z){
  const n=noise(x*.8,y*.9,z*.8),m=noise(x*2.3,y*2.6+7,z*2.3);let d=.13+.035*n+.035*m;if(y<.9)d+=(.9-y)*.16*(1+n+m*.5);return d+step(2.8,3.8,y)*(.2+.2*noise(x*.5,y*1.1+3,z*.5)+.12*m);
 }
 point(x,y,z){const [a,b]=this.way(x,z),d=this.out(x,y,z);return[x+a*d,y,z+b*d];}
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
  // One metre of rock face, from (x0,z0) to (x1,z1), seen from its left.
  const rows=4*n,face=(x0,z0,x1,z1)=>{const L=x0===x1?z0:x0,s=x1+z1>x0+z0?1:-1;for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const P=(u,v)=>{const x=x0+(x1-x0)*u,z=z0+(z1-z0)*u;return this.point(x,this.rim(x,z)*v,z);},u0=i/n,u1=(i+1)/n,v0=j/rows,v1=(j+1)/rows,p=P(u0,v0),q=P(u1,v0),r=P(u1,v1),t=P(u0,v1),U=(u,y)=>[(L+s*u)/2.4,y/2.4];quad(p,q,r,t,[U(u0,p[1]),U(u1,q[1]),U(u1,r[1]),U(u0,t[1])]);}};
  const patch=(v,g,size)=>{a.set(g[0]);b.set(g[1]);for(const k of[0,1,2,0,2,3]){const [p,y,q]=v[k],t=noise(p*.6,5,q*.6)*.5+.5+noise(p*2.7,2,q*2.7)*.22;floor[0].push(p,y,q);floor[1].push(p/size,q/size);c.copy(b).lerp(a,Math.max(0,Math.min(1,t)));floor[2].push(c.r,c.g,c.b);}};
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
   const me=this.map.cell(x,z);a.set(wall);b.set(damp);
   if(me==='#'){const P=(i,j)=>{const y=this.rim(x+i,z+j);return this.point(x+i,y,z+j);},v=[P(0,0),P(0,1),P(1,1),P(1,0)];quad(...v,v.map(p=>[p[0]/2.4,p[2]/2.4]));continue;}
   if(!sky.includes(me))continue;
   for(const [dx,dz,x0,z0,x1,z1]of[[0,-1,x,z,x+1,z],[0,1,x+1,z+1,x,z+1],[-1,0,x,z+1,x,z],[1,0,x+1,z,x+1,z+1]])if(this.solid(x+dx+.5,z+dz+.5))face(x0,z0,x1,z1);
   const g=ground[me];if(g)for(const [i,j]of[[0,0],[0,.5],[.5,0],[.5,.5]])patch([[x+i,0,z+j],[x+i,0,z+j+.5],[x+i+.5,0,z+j+.5],[x+i+.5,0,z+j]],g,1.7);
  }
  // The hillside itself, a metre at a time, as far as the fog lets you see.
  const N=W+reach*2+1,tall=new Float32Array(N*(D+reach*2+1)),at=(i,j)=>tall[(j+reach)*N+i+reach];for(let j=-reach;j<=D+reach;j++)for(let i=-reach;i<=W+reach;i++)tall[(j+reach)*N+i+reach]=this.height(i,j);
  for(let j=-reach;j<D+reach;j++)for(let i=-reach;i<W+reach;i++)if(this.off(i+.5,j+.5)){const v=[[i,at(i,j),j],[i,at(i,j+1),j+1],[i+1,at(i+1,j+1),j+1],[i+1,at(i+1,j),j]],drop=Math.max(...v.map(p=>p[1]))-Math.min(...v.map(p=>p[1]));if(drop>1.5){a.set(wall);b.set(damp);quad(...v,v.map(p=>[(p[0]+p[1])/2.4,(p[2]+p[1])/2.4]));}else patch(v,slope(i,j),1.7);}
  for(const [kind,[p,u,q]]of Object.entries({rock:[pos,uv,col],gravel:floor})){const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(u,2));g.setAttribute('color',new Float32BufferAttribute(q,3));g.computeVertexNormals();if(!kit.parts.has(kind))kit.parts.set(kind,[]);kit.parts.get(kind).push(g);}
 }
}
