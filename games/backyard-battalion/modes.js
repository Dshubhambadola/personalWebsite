// Weapon drafts, the daily challenge and achievements. Plain rules with no page or 3D code.
import {WEAPONS,AREAS} from './physics.js?v=5a7e5bf1';
export const PICKS=20,HARMLESS=[2,11,18];
export function generator(seed){let n=seed>>>0;return()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
export function shuffle(list,random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
// Twenty different weapons, none of them purely for hiding: points come from damage.
export const makePool=seed=>shuffle(WEAPONS.map((_,i)=>i).filter(i=>!HARMLESS.includes(i)),generator(seed)).slice(0,PICKS).sort((a,b)=>a-b);
// First pick alternates in pairs (1,2,2,1), so going first is no advantage.
export const picker=n=>[0,1,1,0][n%4];
// Average score per shot from many computer matches; used for the computer's draft and as a tie-break.
export const WORTH=[24,28,0,17,21,22,22,18,12,13,18,0,22,15,21,19,17,21,0,20,24,16,27,27,23,14,23,16,18];
export function createDraft(seed){const pool=makePool(seed),taken=[];
 return{pool,taken,get turn(){return picker(taken.length)},get done(){return taken.length===PICKS},hands:()=>[0,1].map(s=>taken.filter((_,i)=>picker(i)===s)),
  // An unknown or already taken choice becomes the best one left, the same way for everybody.
  pick(w){if(this.done)return null;const free=pool.filter(i=>!taken.includes(i));if(!free.includes(w))w=free.reduce((a,b)=>WORTH[b]>WORTH[a]?b:a);taken.push(w);return w;},
  suggest(level,random){const free=pool.filter(i=>!taken.includes(i)).sort((a,b)=>WORTH[b]-WORTH[a]);return free[Math.floor(random()*Math.min(free.length,{easy:9,medium:5,hard:2}[level]??5))];}};}
// ---- One puzzle a day, the same for everybody (days change at midnight UTC) ----
export const DAILY_SHOTS=3,dayNumber=(now=Date.now())=>Math.floor(now/864e5);
export function daily(day){const r=generator(day*7919+13),area=Math.floor(r()*AREAS.length),weapons=shuffle(makePool(day*31+7),r).slice(0,DAILY_SHOTS);return{day,area,layout:Math.floor(r()*900),seed:Math.floor(r()*4294967295),weapons,tank:Math.floor(r()*3),move:Math.round((r()*2-1)*70)/10};}
export const medal=points=>points>=110?'🥇':points>=75?'🥈':points>=40?'🥉':'🎯';
export function shareText(day,shots){const total=shots.reduce((a,b)=>a+b,0),date=new Date(day*864e5).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});return`Backyard Battalion · ${date}\n${shots.map(s=>s>=35?'🟩':s>=15?'🟨':s>0?'🟧':'⬛').join('')} ${total} points ${medal(total)}`;}
export function recordDaily(save,day,shots){const total=shots.reduce((a,b)=>a+b,0),d=save.daily;if(d.day===day)return false;d.streak=d.day===day-1?d.streak+1:1;Object.assign(d,{day,shots,best:Math.max(d.best,total),played:d.played+1});return true;}
// ---- Things to wear ----
export const HATS=[{name:'No hat'},{name:'Party hat',need:'win1'},{name:'Acorn cap',need:'practice'},{name:'Paper crown',need:'boss'},{name:'Propeller',need:'long'},{name:'Bobble hat',need:'daily5'}];
export const FLAGS=[{name:'Team colour',color:null},{name:'Pirate black',color:0x2b2f33,need:'classic'},{name:'Bubblegum',color:0xf08ab8,need:'online'},{name:'Sunflower',color:0xf5c338,need:'crates'}];
export const TRAILS=[{name:'Weapon colour',color:null},{name:'Starlight',color:0xfff2b0,need:'accurate'},{name:'Mint',color:0x8ff0c8,need:'bounce'},{name:'Rainbow',color:'rainbow',need:'all'}];
export const ACHIEVEMENTS=[
 {id:'win1',name:'First of many',text:'Win a battle'},{id:'classic',name:'Old school',text:'Win a Classic match'},{id:'online',name:'Proper rivalry',text:'Finish an online match'},
 {id:'long',name:'From here?!',text:'Hit from 30 metres or more'},{id:'bounce',name:'Meant to do that',text:'Hit after a bounce'},{id:'accurate',name:'Not one wasted',text:'Win without missing a shot'},
 {id:'crates',name:'Finders keepers',text:'Open ten crates',goal:10},{id:'practice',name:'Homework',text:'Fire 20 practice shots',goal:20},{id:'daily5',name:'Regular visitor',text:'Play five daily challenges',goal:5},
 {id:'boss',name:'King of the backyard',text:'Beat General Mayhem'},{id:'all',name:'Tried everything',text:'Fire every weapon',goal:WEAPONS.length}
];
// Counters live in save.counts, tried weapons in save.fired. Returns the achievements earned just now.
export function achieve(save,what={}){
 for(const [k,n] of Object.entries(what.count??{}))save.counts[k]=(save.counts[k]??0)+n;if(what.fired!=null&&!save.fired.includes(what.fired))save.fired.push(what.fired);
 const met={...Object.fromEntries((what.did??[]).map(k=>[k,true])),crates:save.counts.crates>=10,practice:save.counts.practice>=20,daily5:save.daily.played>=5,all:save.fired.length>=WEAPONS.length};
 const fresh=ACHIEVEMENTS.filter(a=>met[a.id]&&!save.earned.includes(a.id));save.earned.push(...fresh.map(a=>a.id));return fresh;
}
export const progressOf=(save,a)=>a.goal?Math.min(a.goal,a.id==='all'?save.fired.length:a.id==='daily5'?save.daily.played:save.counts[a.id]??0):null;
