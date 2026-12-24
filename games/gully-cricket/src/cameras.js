// Where the camera is and what it looks at. Portrait screens widen the lens so the lane always fits.
import {Vector3,MathUtils} from '../vendor/three.js?v=fbdbd1ff';
import {clamp,lerp} from './rng.js?v=fbdbd1ff';
const SHOTS={
 bat:{pos:[.62,2.42,5.7],at:[.02,.95,-7.5],fov:44,wide:35},
 bowl:{pos:[-1.05,3.0,-27.4],at:[.02,.35,-5.4],fov:33,wide:27},
 aim:{pos:[-.55,4.1,-24.6],at:[0,0,-4.4],fov:33,wide:27},
 toss:{pos:[1.9,1.75,-3.4],at:[-.1,1.15,-8.5],fov:42,wide:38}
};
export function createCameras(camera){
 const pos=new Vector3(2.4,2.4,5),at=new Vector3(0,1.2,-10),goal=new Vector3(),look=new Vector3(),shift=new Vector3();let mode='home',data={},fov=46,trauma=0,time=0,wide=36,shake=true,calm=false,anchor=null,since=0;
 function lens(target,w){const a=camera.aspect,need=2*Math.atan(Math.tan(w*Math.PI/360)/a)*180/Math.PI;return clamp(Math.max(target,need),20,86);}
 return{
  camera,get mode(){return mode;},get focus(){return camera.position.distanceTo(at);},setShake(v){shake=v;},setCalm(v){calm=v;},
  set(name,extra={},cut=false){const change=mode!==name;mode=name;data=extra;if(change||cut)since=0;if(cut){this.aimAt(0);pos.copy(goal);at.copy(look);fov=lens(data.fov??fov,wide);camera.fov=fov;}},
  kick(v){if(shake&&!calm)trauma=Math.min(1,trauma+v);},
  aimAt(dt){
   const s=SHOTS[mode];let f=46;wide=36;
   if(s){goal.set(...s.pos);look.set(...s.at);f=s.fov;wide=s.wide;if(mode==='bat'&&data.batter!=null)goal.x+=data.batter*.25;
    // Placing the ball needs a steeper view on tall phones, and room above the panel on wide ones.
    if(mode==='aim'&&camera.aspect<.8){goal.set(-.3,6.6,-21.5);look.set(0,0,-7.6);wide=22;}else if(mode==='aim'&&camera.aspect>1.95){goal.y=5.0;look.z=-10.4;}}
   else if(mode==='home'){const t=calm?6:time*.05,z=Math.sin(t)*2.6;goal.set(Math.sin(t*1.7)*1.6+.4,2.25+Math.sin(t*1.1)*.35,5.6+z*.5);look.set(Math.sin(t*1.3)*.9,1.35,-9);f=48;wide=40;}
   else if(mode==='hit'){// trail behind the ball, rising with it
    const b=data.ball,high=clamp((b.y-1.5)/7,0,1),z=clamp(Math.min(5.4,b.z+9.2+high*2.4),-17.5,5.4);goal.set(clamp(b.x*.34+.35,-2.4,2.4),2.35+high*3.1+clamp((5.4-z)*.06,0,1.1),z);look.set(b.x*.72,clamp(b.y*.8,.45,9),b.z-1.8);f=lerp(46,38,clamp((5.4-z)/20,0,1));wide=lerp(35,31,clamp((5.4-z)/20,0,1));}
   else if(mode==='runs'){const b=data.ball;goal.set(3.15,3.6,-3.2);look.set(b.x*.4,.6,lerp(-10,b.z,.45));f=50;wide=44;}
   else if(mode==='person'){// a slow circle around whoever is celebrating
    const p=data.person.root.position,a=(data.angle??.5)+time*(calm?0:.16),r=data.distance??3.1;goal.set(clamp(p.x+Math.sin(a)*r,-3.5,3.5),data.height??1.55,clamp(p.z+Math.cos(a)*r,-28,6));look.set(p.x,1.12,p.z);f=40;wide=34;}
   else if(mode==='fixed'){goal.copy(data.pos);look.copy(data.at);f=data.fov??42;wide=data.wide??34;}
   data.fov=f;
  },
  update(dt){
   time+=dt;since+=dt;this.aimAt(dt);const quick={hit:5.5,fixed:7,bat:3.4,aim:3,bowl:3.6,runs:4}[mode]??1.8,k=1-Math.exp(-quick*dt);pos.lerp(goal,k);at.lerp(look,1-Math.exp(-(mode==='hit'?9:quick*1.15)*dt));fov+=(lens(data.fov,wide)-fov)*k;
   camera.position.copy(pos);trauma=Math.max(0,trauma-dt*1.7);const s=trauma*trauma;if(s>0){shift.set(Math.sin(time*61)*.10,Math.sin(time*73+2)*.10,Math.sin(time*53+4)*.05).multiplyScalar(s);camera.position.add(shift);}
   camera.fov=fov;camera.lookAt(at);if(s>0)camera.rotation.z+=Math.sin(time*47)*.02*s;
   // From up here the strings of bulbs hang in front of the pitch, so skip whatever is closer than the ground.
   camera.near=mode==='aim'?clamp((since-.15)*14,.1,camera.aspect<.8?8:6):.1;camera.updateProjectionMatrix();
  }
 };
}
