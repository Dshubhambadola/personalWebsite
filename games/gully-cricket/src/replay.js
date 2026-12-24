// Remembers the last few seconds of every pose, so sixes and wickets can be shown again from a better angle.
import {Quaternion,Vector3} from '../vendor/three.js?v=fbdbd1ff';
import {clamp} from './rng.js?v=fbdbd1ff';
const RATE=30,SECONDS=7,MAX=RATE*SECONDS;
export function createReplay(){
 let cast=[],frames=[],clock=0,wait=0,marks={},ball=null,wickets=null;const a=new Quaternion(),b=new Quaternion();
 const width=p=>p.skeleton.bones.length*7+5;
 function snapshot(p){const o=new Float32Array(width(p)),r=p.root;let i=0;o[i++]=r.position.x;o[i++]=r.position.y;o[i++]=r.position.z;o[i++]=r.rotation.y;o[i++]=r.visible?1:0;for(const n of p.skeleton.bones){const q=n.quaternion,v=n.position;o[i++]=q.x;o[i++]=q.y;o[i++]=q.z;o[i++]=q.w;o[i++]=v.x;o[i++]=v.y;o[i++]=v.z;}return o;}
 function apply(p,f,g,t){const r=p.root;const mix=i=>f[i]+(g[i]-f[i])*t;const jump=Math.hypot(f[0]-g[0],f[2]-g[2])>1.2;const m=jump?i=>f[i]:mix;r.position.set(m(0),m(1),m(2));r.rotation.y=f[3]+Math.atan2(Math.sin(g[3]-f[3]),Math.cos(g[3]-f[3]))*(jump?0:t);r.visible=f[4]>0;let i=5;for(const n of p.skeleton.bones){a.set(f[i],f[i+1],f[i+2],f[i+3]);b.set(g[i],g[i+1],g[i+2],g[i+3]);n.quaternion.slerpQuaternions(a,b,t);n.position.set(m(i+4),m(i+5),m(i+6));i+=7;}}
 return{
  get marks(){return marks;},get clock(){return clock;},get length(){return frames.length;},
  begin(people,ballMesh,wicketItems){cast=people;ball=ballMesh;wickets=wicketItems;frames=[];clock=0;wait=0;marks={};},
  mark(name){marks[name]=clock;},
  capture(dt){if(!cast.length)return;clock+=dt;wait-=dt;if(wait>0)return;wait=1/RATE-.002;frames.push({t:clock,people:cast.map(snapshot),ball:[ball.position.x,ball.position.y,ball.position.z,ball.visible?1:0],bricks:wickets.map(w=>[...w.g.position.toArray(),w.g.rotation.x,w.g.rotation.y,w.g.rotation.z])});if(frames.length>MAX)frames.shift();},
  // Puts everyone where they were at time t. Returns the ball position then.
  show(t,out=new Vector3()){
   if(frames.length<2)return null;t=clamp(t,frames[0].t,frames.at(-1).t);let i=frames.findIndex(f=>f.t>=t);i=Math.max(1,i);const f=frames[i-1],g=frames[i],k=clamp((t-f.t)/(g.t-f.t||1),0,1);
   cast.forEach((p,j)=>apply(p,f.people[j],g.people[j],k));wickets.forEach((w,j)=>{const u=f.bricks[j],v=g.bricks[j],m=n=>u[n]+(v[n]-u[n])*k;w.g.position.set(m(0),m(1),m(2));w.g.rotation.set(m(3),m(4),m(5));});
   const far=Math.hypot(f.ball[0]-g.ball[0],f.ball[2]-g.ball[2])>4,m=n=>far?f.ball[n]:f.ball[n]+(g.ball[n]-f.ball[n])*k;out.set(m(0),m(1),m(2));out.seen=f.ball[3]>0;return out;
  },
  get from(){return frames[0]?.t??0;},get to(){return frames.at(-1)?.t??0;}
 };
}
