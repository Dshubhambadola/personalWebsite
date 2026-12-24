// Keyboard, mouse and touch, reduced to a handful of wishes.
import {save} from './save.js?v=f2711538';
export class Controls{
 constructor(canvas){
  this.canvas=canvas;this.yaw=0;this.pitch=0;this.keys=new Set();this.on=false;this.stick={x:0,y:0};this.taps={};this.use=false;this.voice=false;this.map=false;this.run=false;this.touch=matchMedia('(pointer:coarse)').matches;this.fire=()=>{};
  const typing=e=>/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
  addEventListener('keydown',e=>{if(typing(e))return;const k=e.code;if(this.on&&(k==='Tab'||k==='Space'||k.startsWith('Arrow')))e.preventDefault();if(e.repeat)return;this.keys.add(k);if(!this.on){if(k==='KeyM')this.fire('mic');return;}if(k==='KeyE'){this.use=true;this.fire('use');}if(k==='KeyF')this.fire('torch');if(k==='KeyM')this.fire('mic');if(k==='KeyQ')this.voice=true;if(k==='Tab')this.map=true;if(k==='KeyV')this.fire('ptt',true);});
  addEventListener('keyup',e=>{this.keys.delete(e.code);if(e.code==='KeyE'){this.use=false;this.fire('drop');}if(e.code==='KeyQ')this.voice=false;if(e.code==='Tab')this.map=false;if(e.code==='KeyV')this.fire('ptt',false);});
  addEventListener('blur',()=>this.release());
  canvas.addEventListener('mousedown',e=>{if(!this.on||this.touch)return;if(document.pointerLockElement!==canvas){this.lock();return;}if(e.button===0){this.use=true;this.fire('use');}});
  addEventListener('mouseup',()=>{if(this.use&&!this.keys.has('KeyE')){this.use=false;this.fire('drop');}});
  addEventListener('mousemove',e=>{if(this.on&&document.pointerLockElement===canvas)this.turn(e.movementX*.0022,e.movementY*.0022);});
  document.addEventListener('pointerlockchange',()=>{if(this.on&&!this.touch&&document.pointerLockElement!==canvas&&!this.freeing)this.fire('pause');this.freeing=false;});
  let look=null;canvas.addEventListener('touchstart',e=>{this.sawTouch();for(const t of e.changedTouches)if(!look)look={id:t.identifier,x:t.clientX,y:t.clientY};e.preventDefault();},{passive:false});
  canvas.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(look&&t.identifier===look.id){this.turn((t.clientX-look.x)*.0058,(t.clientY-look.y)*.0052);look.x=t.clientX;look.y=t.clientY;}e.preventDefault();},{passive:false});
  for(const n of['touchend','touchcancel'])canvas.addEventListener(n,e=>{for(const t of e.changedTouches)if(look?.id===t.identifier)look=null;});
  const pad=document.getElementById('stick'),nub=pad.firstElementChild;const move=e=>{const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.max(1,Math.hypot(x,y));this.stick={x:x/l,y:y/l};nub.style.transform=`translate(${x/l*38}px,${y/l*38}px)`;};
  pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);move(e);});pad.addEventListener('pointermove',e=>{if(pad.hasPointerCapture(e.pointerId))move(e);});for(const n of['pointerup','pointercancel'])pad.addEventListener(n,()=>{this.stick={x:0,y:0};nub.style.transform='';});
  const press=(id,down,up)=>{const b=document.getElementById(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');down(b);});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{b.classList.remove('on');up?.(b);});b.addEventListener('contextmenu',e=>e.preventDefault());};
  press('tUse',()=>{this.use=true;this.fire('use');},()=>{if(this.use){this.use=false;this.fire('drop');}});press('tTorch',()=>this.fire('torch'));press('tMic',()=>this.fire('mic'));press('tMenu',()=>this.fire('pause'));press('tMap',()=>{this.map=true;},()=>{this.map=false;});press('tVoice',()=>{this.voice=true;},()=>{this.voice=false;});document.getElementById('tRun').addEventListener('click',e=>{this.run=!this.run;e.currentTarget.classList.toggle('on',this.run);});
 }
 sawTouch(){if(!this.touch){this.touch=true;this.fire('touch');}}
 turn(x,y){const s=save.look_speed;this.yaw-=x*s;this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch-y*s));}
 lock(){if(this.touch)return;try{const p=this.canvas.requestPointerLock?.();p?.catch?.(()=>{});}catch{}}
 free(){if(document.pointerLockElement){this.freeing=true;document.exitPointerLock();}}
 release(){this.keys.clear();if(this.use){this.use=false;this.fire('drop');}this.voice=false;this.map=false;this.stick={x:0,y:0};}
 enable(on){if(this.on===on)return;this.on=on;if(!on)this.release();}
 wish(){const k=this.keys,h=(a,b)=>k.has(a)||k.has(b)?1:0;let x=h('KeyD','ArrowRight')-h('KeyA','ArrowLeft')+this.stick.x,z=h('KeyS','ArrowDown')-h('KeyW','ArrowUp')+this.stick.y;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}return{x,z,run:this.run||h('ShiftLeft','ShiftRight')>0};}
}
