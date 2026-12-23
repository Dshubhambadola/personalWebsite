import {TANKS,PAINTS,RIVALS} from './roster.js?v=5a7e5bf1';
import {WEAPONS} from './physics.js?v=5a7e5bf1';
import {ACHIEVEMENTS,HATS,FLAGS,TRAILS} from './modes.js?v=5a7e5bf1';
const ids=ACHIEVEMENTS.map(a=>a.id),list=(v,allowed)=>Array.isArray(v)?[...new Set(v.filter(x=>allowed.includes(x)))]:[];
export const SAVE_KEY='backyard-battalion-v1';
const whole=(v,min,max,fallback)=>Number.isInteger(v)&&v>=min&&v<=max?v:fallback;
// Accept anything found in storage and return a complete, sensible save.
export function readSave(text){
 let raw={};try{raw=JSON.parse(text)??{};}catch{}if(typeof raw!=='object'||Array.isArray(raw))raw={};
 const o=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},settings=o(raw.settings),custom=o(raw.custom),totals=o(raw.totals);
 const stars=RIVALS.map((_,i)=>whole(raw.stars?.[i],0,3,0)),earned=stars.reduce((a,b)=>a+b,0);
 return{
  tank:whole(raw.tank,0,TANKS.length-1,0),paints:TANKS.map((_,i)=>{const p=whole(raw.paints?.[i],0,PAINTS.length-1,0);return PAINTS[p].stars<=earned?p:0;}),stars,
  favourites:Array.isArray(raw.favourites)?[...new Set(raw.favourites.filter(n=>whole(n,1,WEAPONS.length-1,0)))].slice(0,3):[7,1,3],
  tutorial:raw.tutorial===true,
  settings:{sound:settings.sound!==false,music:settings.music!==false,release:settings.release===true,shake:settings.shake!==false,buzz:settings.buzz!==false,quality:['low','medium','high'].includes(settings.quality)?settings.quality:'auto'},
  custom:{mode:custom.mode==='local'?'local':'computer',level:['easy','medium','hard'].includes(custom.level)?custom.level:'medium',rules:['relaxed','tactical','expert'].includes(custom.rules)?custom.rules:'tactical',rival:whole(custom.rival,0,2,2),area:whole(custom.area,0,4,0),game:custom.game==='classic'?'classic':'knockout'},
  earned:list(raw.earned,ids),fired:list(raw.fired,WEAPONS.map((_,i)=>i)),counts:{crates:whole(o(raw.counts).crates,0,1e9,0),practice:whole(o(raw.counts).practice,0,1e9,0)},
  daily:{day:whole(o(raw.daily).day,0,1e6,0),shots:Array.isArray(o(raw.daily).shots)?raw.daily.shots.filter(n=>whole(n,0,999,-1)>=0).slice(0,3):[],best:whole(o(raw.daily).best,0,999,0),streak:whole(o(raw.daily).streak,0,1e6,0),played:whole(o(raw.daily).played,0,1e6,0)},
  wear:Object.fromEntries([['hat',HATS],['flag',FLAGS],['trail',TRAILS]].map(([k,all])=>{const n=whole(o(raw.wear)[k],0,all.length-1,0);return[k,!all[n].need||list(raw.earned,ids).includes(all[n].need)?n:0];})),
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
