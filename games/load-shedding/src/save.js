// Settings and a small record of your nights, kept in this browser only.
const KEY='load-shedding-1',touch=()=>matchMedia('(pointer:coarse)').matches;
const START=()=>({name:'',look:0,quality:touch()?'low':'high',look_speed:1,master:.8,voice:1,effects:.9,music:.7,rain:.4,ptt:false,soft:false,calm:matchMedia('(prefers-reduced-motion:reduce)').matches,warned:false,told:{},map:'chawl',nights:0,wins:0,best:0});
let data;try{data={...START(),...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{data=START();}
export const save=data;
export function put(o){Object.assign(save,o);try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}}
