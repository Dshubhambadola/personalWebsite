// Turns mouse, touch and keyboard into the same few actions.
import {clamp} from './rng.js?v=fbdbd1ff';
import {MAX_ANGLE} from './batting.js?v=fbdbd1ff';
import {SHAPE_IDS} from './bowling.js?v=fbdbd1ff';
export function createControls({canvas,game,ui,audio,groundAt}){
 const keys=new Set();let angle=0,mouse=false,gesture=null,drag=null;
 const fromX=x=>clamp((x/innerWidth-.5)*2.3,-1,1)*MAX_ANGLE,batting=()=>game.humanBat&&(game.phase==='runup'||game.phase==='flight');
 const hit=(o,at)=>game.swing({loft:ui.loft||keys.has('ShiftLeft')||keys.has('ShiftRight'),...o,...(at===undefined?{}:{at})});
 // Under a finger the mark sits a little higher, so it stays in sight.
 const mark=e=>{const p=groundAt(e.clientX,e.clientY-(e.pointerType==='mouse'?0:44));if(p)game.setPlan({line:p.x,pitch:p.z});};
 function settle(){// a finger that did not swipe: play towards where it touched, timed from the touch
  const g=gesture;gesture=null;if(g&&game.phase==='flight')hit({angle:fromX(g.x)*.8},g.phase==='flight'?g.at:undefined);
 }
 canvas.addEventListener('pointerdown',e=>{
  ui.setTouch(e.pointerType!=='mouse');audio.wake();mouse=e.pointerType==='mouse';if(ui.open||game.demo||game.phase==='off'||game.paused)return;e.preventDefault();
  if(game.replaying||game.phase==='after')return game.primary();
  if(game.phase==='ready'&&game.humanBowl){drag=e.pointerId;canvas.setPointerCapture(e.pointerId);mark(e);return;}
  if(game.phase==='ready'){if(game.wait===Infinity)game.begin();return;}
  if(game.phase==='runup'&&game.humanBowl)return game.letGo();if(game.phase==='play'&&game.humanBowl)return game.catchBall();
  if(!batting())return;
  if(mouse){angle=fromX(e.clientX);hit({angle,...(e.button===2?{loft:true}:{})});return;}
  if(!gesture){gesture={id:e.pointerId,x:e.clientX,y:e.clientY,at:game.t,phase:game.phase,time:performance.now()};canvas.setPointerCapture(e.pointerId);}
 });
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){mouse=true;angle=fromX(e.clientX);}
  if(drag===e.pointerId)return mark(e);
  const g=gesture;if(!g||g.id!==e.pointerId)return;const dx=e.clientX-g.x,dy=e.clientY-g.y,d=Math.hypot(dx,dy);if(d<24)return;if(game.phase!=='flight'){if(d>70){g.x=e.clientX;g.y=e.clientY;}return;}gesture=null;
  if(dy>Math.abs(dx)*1.1)return hit({defend:true},Math.max(0,game.t-.03));angle=clamp(Math.atan2(dx,-dy)*180/Math.PI,-MAX_ANGLE,MAX_ANGLE);hit({angle},Math.max(0,game.t-.03));
 });
 const end=e=>{if(drag===e.pointerId)drag=null;if(gesture?.id===e.pointerId)settle();};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',e=>{if(drag===e.pointerId)drag=null;if(gesture?.id===e.pointerId)gesture=null;});canvas.addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('keydown',e=>{
  if(e.code==='Escape'||(e.code==='KeyP'&&!ui.open)){if(!game.demo||ui.open){e.preventDefault();ui.escape();}return;}if(ui.open||game.demo||game.phase==='off'||e.metaKey||e.ctrlKey||e.altKey)return;audio.wake();
  const used=['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code);if(used){e.preventDefault();if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();}if(e.repeat)return;keys.add(e.code);
  if(e.code==='Space'||(e.code==='Enter'&&document.activeElement===document.body)){if(batting()){mouse=false;hit({angle});}else game.primary();}
  else if(e.code==='ArrowDown'&&batting())hit({defend:true});else if(e.code==='KeyR')game.run();else if(e.code==='KeyB')game.back();else if(e.code==='KeyJ'){if(game.arm())ui.phase(game.phase==='ready'?(game.humanBowl?'aim':game.wait===Infinity?'tap':'wait'):game.phase);}
  else if(/^Digit[1-6]$/.test(e.code)&&game.phase==='ready'&&game.humanBowl){game.setPlan({shape:SHAPE_IDS[+e.code[5]-1]});ui.phase('aim');}
 });
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
 return{get angle(){return angle;},
  update(dt){const x=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0),y=(keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0);if(gesture&&performance.now()-gesture.time>130&&game.phase==='flight'&&gesture.phase==='flight')settle();
   if(game.humanBowl&&game.phase==='ready'){if(x||y)game.setPlan({line:game.plan.line-x*dt*.9,pitch:game.plan.pitch-y*dt*-6});}else if(x){angle=clamp(angle+x*dt*150,-MAX_ANGLE,MAX_ANGLE);mouse=true;}
   const show=game.humanBat&&!game.demo&&mouse&&!game.replaying&&!game.swung&&(['ready','runup','flight'].includes(game.phase)),up=ui.loft||keys.has('ShiftLeft')||keys.has('ShiftRight');return{show,angle,colour:game.armed?'#ff5f94':up?'#ffa14a':'#fff3b8'};}
 };
}
