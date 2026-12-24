// Keyboard, mouse and touch, reduced to a handful of wishes.
import {save} from './save.js?v=95520bc8';
export class Controls{
 constructor(canvas){
  this.canvas=canvas;this.yaw=0;this.pitch=0;this.keys=new Set();this.on=false;this.stick={x:0,y:0};this.taps={};this.use=false;this.voice=false;this.map=false;this.run=false;this.touch=matchMedia('(pointer:coarse)').matches;this.holdToTalk=false;this.fire=()=>{};
  const typing=e=>/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
  addEventListener('keydown',e=>{if(typing(e))return;const k=e.code;if(this.on&&(k==='Tab'||k==='Space'||k.startsWith('Arrow')))e.preventDefault();if(e.repeat)return;this.keys.add(k);if(!this.on){if(k==='KeyM')this.fire('mic');return;}if(k==='KeyE'){this.use=true;this.fire('use');}if(k==='KeyF')this.fire('torch');if(k==='KeyR'&&!e.metaKey&&!e.ctrlKey)this.fire('blow');if(k==='KeyM')this.fire('mic');if(k==='KeyQ')this.voice=true;if(k==='Tab')this.map=true;if(k==='KeyV')this.fire('ptt',true);});
  addEventListener('keyup',e=>{this.keys.delete(e.code);if(e.code==='KeyE'){this.use=false;this.fire('drop');}if(e.code==='KeyQ')this.voice=false;if(e.code==='Tab')this.map=false;if(e.code==='KeyV')this.fire('ptt',false);});
  addEventListener('blur',()=>this.release());
  canvas.addEventListener('mousedown',e=>{if(!this.on||this.touch)return;if(document.pointerLockElement!==canvas){this.lock();return;}if(e.button===0){this.use=true;this.fire('use');}});
  addEventListener('mouseup',()=>{if(this.use&&!this.keys.has('KeyE')){this.use=false;this.fire('drop');}});
  addEventListener('mousemove',e=>{if(this.on&&document.pointerLockElement===canvas)this.turn(e.movementX*.0022,e.movementY*.0022);});
  document.addEventListener('pointerlockchange',()=>{if(this.on&&!this.touch&&document.pointerLockElement!==canvas&&!this.freeing)this.fire('pause');this.freeing=false;});
  let look=null;canvas.addEventListener('touchstart',e=>{this.sawTouch();for(const t of e.changedTouches)if(!look)look={id:t.identifier,x:t.clientX,y:t.clientY};e.preventDefault();},{passive:false});
  canvas.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(look&&t.identifier===look.id){this.turn((t.clientX-look.x)*.0058,(t.clientY-look.y)*.0052);look.x=t.clientX;look.y=t.clientY;}e.preventDefault();},{passive:false});
  for(const n of['touchend','touchcancel'])canvas.addEventListener(n,e=>{for(const t of e.changedTouches)if(look?.id===t.identifier)look=null;});
  // Put your thumb on the ring, or anywhere on that side and the ring comes to it.
  const zone=document.getElementById('pad'),ring=document.getElementById('stick'),nub=ring.firstElementChild;let from=null;this.rest=()=>{from=null;this.stick={x:0,y:0};ring.style.transform=nub.style.transform='';ring.classList.remove('on');};
  const drag=e=>{const x=(e.clientX-from.x)/from.r,y=(e.clientY-from.y)/from.r,l=Math.max(1,Math.hypot(x,y)),small=Math.hypot(x,y)<.12;this.stick=small?{x:0,y:0}:{x:x/l,y:y/l};nub.style.transform=`translate(${x/l*from.r*.6}px,${y/l*from.r*.6}px)`;};
  const thumb=e=>{if(from)return;e.preventDefault();ring.style.transform='';const b=ring.getBoundingClientRect(),r=b.width/2,x=b.left+r,y=b.top+r,on=Math.hypot(e.clientX-x,e.clientY-y)<=r;from={id:e.pointerId,r,x:on?x:e.clientX,y:on?y:e.clientY};ring.style.transform=`translate(${from.x-x}px,${from.y-y}px)`;ring.classList.add('on');zone.setPointerCapture(e.pointerId);drag(e);};
  zone.addEventListener('pointerdown',thumb);zone.addEventListener('pointermove',e=>{if(from?.id===e.pointerId)drag(e);});for(const n of['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(n,e=>{if(from?.id===e.pointerId)this.rest();});
  const press=(id,down,up)=>{const b=document.getElementById(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');down(b);});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{b.classList.remove('on');up?.(b);});b.addEventListener('contextmenu',e=>e.preventDefault());};
  press('tUse',()=>{this.use=true;this.fire('use');},()=>{if(this.use){this.use=false;this.fire('drop');}});press('tTorch',()=>this.fire('torch'));press('tBlow',()=>this.fire('blow'));press('tMic',()=>this.fire(this.holdToTalk?'ptt':'mic',true),()=>{if(this.holdToTalk)this.fire('ptt',false);});// These two put something under your finger, so they wait until it is lifted; otherwise the same tap presses that too.
  document.getElementById('tMenu').addEventListener('click',()=>this.fire('pause'));document.getElementById('tMap').addEventListener('click',()=>{this.map=true;});document.getElementById('map').addEventListener('click',()=>{this.map=false;});press('tVoice',()=>{this.voice=true;},()=>{this.voice=false;});document.getElementById('tRun').addEventListener('click',e=>{this.run=!this.run;e.currentTarget.classList.toggle('on',this.run);});
 }
 sawTouch(){if(!this.touch){this.touch=true;this.fire('touch');}}
 turn(x,y){const s=save.look_speed;this.yaw-=x*s;this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch-y*s));}
 lock(){if(this.touch)return;try{const p=this.canvas.requestPointerLock?.();p?.catch?.(()=>{});}catch{}}
 free(){if(document.pointerLockElement){this.freeing=true;document.exitPointerLock();}}
 release(){this.keys.clear();if(this.use){this.use=false;this.fire('drop');}this.voice=false;this.map=false;this.rest();}
 enable(on){if(this.on===on)return;this.on=on;if(!on)this.release();}
 wish(){const k=this.keys,h=(a,b)=>k.has(a)||k.has(b)?1:0;let x=h('KeyD','ArrowRight')-h('KeyA','ArrowLeft')+this.stick.x,z=h('KeyS','ArrowDown')-h('KeyW','ArrowUp')+this.stick.y;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}return{x,z,run:this.run||h('ShiftLeft','ShiftRight')>0};}
}
