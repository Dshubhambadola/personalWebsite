// What a phone needs and a laptop doesn't: the whole screen, a screen that stays awake while you only talk, and a
// Back gesture that opens the menu instead of throwing you out of the night. Anything a browser lacks is skipped.
const root=document.documentElement,small=()=>Math.min(screen.width,screen.height)<600;
export const touch=()=>matchMedia('(pointer:coarse)').matches;
let declined=false,leaving=false,wanted=false,lock=null;
export const canFill=()=>touch()&&!!root.requestFullscreen&&document.fullscreenEnabled,filled=()=>!!document.fullscreenElement;
// Must be called from a tap. Somebody who has left full screen is not pushed back into it unless they ask.
export async function fill(asked=false){
 if(!canFill()||filled()||!asked&&(declined||!small()))return;declined=false;
 try{await root.requestFullscreen({navigationUI:'hide'});if(small())await screen.orientation?.lock?.('landscape');}catch{}
}
export function unfill(asked=false){if(!filled())return;leaving=!asked;document.exitFullscreen().catch(()=>{});}
document.addEventListener('fullscreenchange',()=>{if(!filled()){if(!leaving)declined=true;leaving=false;}});
export async function awake(on){
 wanted=on;if(!on){lock?.release().catch(()=>{});lock=null;return;}if(lock||document.hidden||!navigator.wakeLock)return;
 try{const l=lock=await navigator.wakeLock.request('screen');l.addEventListener('release',()=>{if(lock===l)lock=null;});if(!wanted)awake(false);}catch{lock=null;}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&wanted)awake(true);});
// One extra step in the history, so that Back has something harmless to use up.
export function guard(back){
 const step=()=>{if(touch()&&!history.state?.night)history.pushState({night:1},'',location.href);};
 addEventListener('popstate',()=>{if(back())step();});return step;
}
// A page brought back from the browser's memory has lost its calls and its room, so start it properly.
addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
