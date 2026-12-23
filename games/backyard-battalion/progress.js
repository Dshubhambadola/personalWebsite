import {TANKS,PAINTS,RIVALS} from './roster.js?v=2fdf2842';
import {WEAPONS} from './physics.js?v=2fdf2842';
export const SAVE_KEY='backyard-battalion-v1';
const whole=(v,min,max,fallback)=>Number.isInteger(v)&&v>=min&&v<=max?v:fallback;
// Accept anything found in storage and return a complete, sensible save.
export function readSave(text){
 let raw={};try{raw=JSON.parse(text)??{};}catch{}if(typeof raw!=='object'||Array.isArray(raw))raw={};
 const o=v=>v&&typeof v==='object'?v:{},settings=o(raw.settings),custom=o(raw.custom),totals=o(raw.totals);
 const stars=RIVALS.map((_,i)=>whole(raw.stars?.[i],0,3,0)),earned=stars.reduce((a,b)=>a+b,0);
 return{
  tank:whole(raw.tank,0,TANKS.length-1,0),paints:TANKS.map((_,i)=>{const p=whole(raw.paints?.[i],0,PAINTS.length-1,0);return PAINTS[p].stars<=earned?p:0;}),stars,
  favourites:Array.isArray(raw.favourites)?[...new Set(raw.favourites.filter(n=>whole(n,1,WEAPONS.length-1,0)))].slice(0,3):[7,1,3],
  tutorial:raw.tutorial===true,
  settings:{sound:settings.sound!==false,music:settings.music!==false,release:settings.release===true,shake:settings.shake!==false,quality:['low','medium','high'].includes(settings.quality)?settings.quality:'auto'},
  custom:{mode:custom.mode==='local'?'local':'computer',level:['easy','medium','hard'].includes(custom.level)?custom.level:'medium',rules:['relaxed','tactical','expert'].includes(custom.rules)?custom.rules:'tactical',rival:whole(custom.rival,0,2,2),area:whole(custom.area,0,3,0)},
  totals:{wins:whole(totals.wins,0,1e9,0),battles:whole(totals.battles,0,1e9,0),best:whole(totals.best,0,1e4,0)}
 };
}
export const totalStars=save=>save.stars.reduce((a,b)=>a+b,0);
export const unlocked=(save,i)=>i===0||save.stars[i-1]>0;
export const nextRival=save=>{const i=save.stars.findIndex(s=>!s);return i<0?RIVALS.length-1:i;};
// One star each for winning, keeping half your health, and winning within par turns.
export function starsFor(rival,{won,health,turns}){return won?1+(health>=.5?1:0)+(turns<=rival.par*2?1:0):0;}
export function record(save,index,result){
 save.totals.battles++;if(result.won)save.totals.wins++;save.totals.best=Math.max(save.totals.best,result.best||0);
 const before=totalStars(save),stars=index==null?0:starsFor(RIVALS[index],result);if(index!=null)save.stars[index]=Math.max(save.stars[index],stars);
 const after=totalStars(save);return{stars,paints:PAINTS.filter(p=>p.stars>before&&p.stars<=after)};
}
