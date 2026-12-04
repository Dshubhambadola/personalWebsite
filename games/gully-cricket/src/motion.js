export const RUNUP_SECONDS=1.6, RELEASE_SECONDS=.66, SHOT_CONTACT=.30;
export const SHOT_NAMES=['Drive','CoverDrive','LegGlance','Pull','Loft'];
export function chooseShot(angle,loft){return loft?'Loft':Math.abs(angle)>=28?'Pull':angle<=-7?'CoverDrive':angle>=7?'LegGlance':'Drive';}
export function shotLabel(name){return {Drive:'STRAIGHT DRIVE',CoverDrive:'COVER DRIVE',LegGlance:'LEG GLANCE',Pull:'PULL SHOT',Loft:'LOFTED DRIVE'}[name]||'STRAIGHT DRIVE';}
export function turnTowards(current,target,dt,rate=9){return current+Math.atan2(Math.sin(target-current),Math.cos(target-current))*(1-Math.exp(-rate*dt));}
// Accelerate and brake before the target. Root motion and gait share actual ground speed.
export function stepLocomotion(state,target,dt,maxSpeed=2.6){
 const dx=target.x-state.x,dz=target.z-state.z,dist=Math.hypot(dx,dz),accel=7;
 const speed=dist<.035?0:Math.min(maxSpeed,Math.sqrt(2*accel*dist));
 const tx=dist>.001?dx/dist*speed:0,tz=dist>.001?dz/dist*speed:0;
 const delta=Math.hypot(tx-state.vx,tz-state.vz),weight=delta>0?Math.min(1,accel*dt/delta):1;
 state.vx+=(tx-state.vx)*weight;state.vz+=(tz-state.vz)*weight;
 if(Math.hypot(state.vx,state.vz)*dt>=dist){state.x=target.x;state.z=target.z;state.vx=state.vz=0;}else{state.x+=state.vx*dt;state.z+=state.vz*dt;}
 const actual=Math.hypot(state.vx,state.vz);if(actual>.08)state.rotation=turnTowards(state.rotation,Math.atan2(-state.vx,-state.vz),dt);
 return actual;
}
