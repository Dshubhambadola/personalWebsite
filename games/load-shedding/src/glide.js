// Smooth movement: your own steps through tight doorways, and the other players between updates. Only sums here,
// no page and no drawing, so the tests can walk about in it.
import {here} from './here.js?v=7f2a83a0';
export const ease=(rate,dt)=>1-Math.exp(-rate*dt); // the same feel at 30 frames a second as at 120
export const stride=v=>.55+.2*v; // metres in one step, longer the faster you go
// Walk, and when a door frame or the corner of a cupboard is in the way, ease round it instead of sticking.
export function stroll(x,z,dx,dz,shut=false){
 const {free,slide}=here,want=Math.hypot(dx,dz),q=slide(x,z,dx,dz,shut);if(want<1e-5)return q;const ux=dx/want,uz=dz/want;
 if((q.x-x)*ux+(q.z-z)*uz>want*.55)return q;
 for(const off of[.08,.16,.24,.32,.4])for(const s of[1,-1]){const a=-uz*off*s,b=ux*off*s;if(!free(x+a,z+b,undefined,shut)||!free(x+a+ux*.32,z+b+uz*.32,undefined,shut)||!free(x+a+ux*.16,z+b+uz*.16,undefined,shut))continue;const k=Math.min(1,want*.85/off);return slide(x,z,a*k,b*k,shut);}
 return q;
}
// Updates leave the room ten times a second but arrive a little early or late. This works out when each was really
// sent, and how far behind to draw so that the next one is nearly always here in time.
export class Pulse{
 constructor(every=100){this.every=every;this.due=null;this.late=10;}
 hear(now){
  if(this.due==null){this.due=now;return now;}this.due+=this.every;let off=now-this.due;while(off>this.every*.9&&off<this.every*4){this.due+=this.every;off-=this.every;}
  if(Math.abs(off)>this.every*3){this.due=now;return now;}this.late+=(Math.abs(off)-this.late)*.1;this.due+=off*(off<0?.3:.12);return this.due;
 }
 get delay(){return Math.max(this.every+30,Math.min(this.every+230,this.every+22+this.late*2.4));}
}
// Where somebody was at any moment, as a curve through their last few updates.
export class Track{
 constructor(){this.list=[];this.x=this.z=this.r=this.vx=this.vz=0;this.fresh=true;}
 push(t,x,z,r){
  const l=this.list,b=l[l.length-1];if(b){const d=Math.hypot(x-b.x,z-b.z);if(d>3.2){l.length=0;this.fresh=true;}else if(t<b.t+8){if(d<.004){b.r=r;return;}t=b.t+8;}}
  l.push({t,x,z,r});if(l.length>14)l.shift();
 }
 at(t,dt=0){
  const l=this.list;if(!l.length)return this;let i=l.length-1;while(i>0&&l[i].t>t)i--;const a=l[i],b=l[i+1]??a,span=b.t-a.t;let x=b.x,z=b.z,r=b.r;
  if(b!==a){const k=Math.max(0,Math.min(1,(t-a.t)/span)),p=l[i-1]??a,n=l[i+2]??b,k2=k*k,k3=k2*k;
   // Tangents from the neighbours on each side, but none across a stop, so nobody slides past where they halted.
   const bend=c=>{const step=b[c]-a[c],flat=Math.abs(step)<.012,m=q=>flat?0:Math.max(-Math.abs(step)*2.6,Math.min(Math.abs(step)*2.6,q)),m0=m((b[c]-p[c])/Math.max(1,b.t-p.t)*span),m1=m((n[c]-a[c])/Math.max(1,n.t-a.t)*span);return a[c]*(2*k3-3*k2+1)+m0*(k3-2*k2+k)+b[c]*(3*k2-2*k3)+m1*(k3-k2);};
   x=bend('x');z=bend('z');r=a.r+turnTo(a.r,b.r)*k;}
  if(this.fresh||!dt){this.fresh=false;this.x=x;this.z=z;this.r=r;this.vx=this.vz=0;return this;}
  const s=ease(24,dt),x0=this.x,z0=this.z;this.x+=(x-this.x)*s;this.z+=(z-this.z)*s;this.r+=turnTo(this.r,r)*ease(20,dt);const v=ease(14,dt);this.vx+=((this.x-x0)/dt-this.vx)*v;this.vz+=((this.z-z0)/dt-this.vz)*v;return this;
 }
 get speed(){return Math.hypot(this.vx,this.vz);}
}
export function turnTo(a,b){let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;}
