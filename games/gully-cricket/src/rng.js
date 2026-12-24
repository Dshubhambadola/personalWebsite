// Small seeded random numbers, so the daily challenge is the same for everyone and tests repeat.
export function seededRandom(seed){
 let a=seed>>>0;
 return()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
}
export function hashSeed(text){let h=2166136261;for(const c of String(text)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
// A bell-shaped error: mostly small, occasionally large.
export const wobble=(random,size)=>(random()+random()+random()-1.5)*size*1.155;
export function pick(random,weights){
 const entries=Object.entries(weights).filter(([,w])=>w>0),total=entries.reduce((n,[,w])=>n+w,0);let roll=random()*total;
 for(const [name,w]of entries){roll-=w;if(roll<0)return name;}return entries.at(-1)[0];
}
