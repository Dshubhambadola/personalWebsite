// Progress lives in this browser only. Anything odd in storage is replaced with a sensible value.
import {RIVALS,BATS,BALLS,KITS,BADGES,VENUE_IDS,starsFor} from './league.js?v=fbdbd1ff';
export const SAVE_KEY='gully-cricket-v1';
const whole=(v,min,max,other)=>Number.isInteger(v)&&v>=min&&v<=max?v:other,box=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},one=(v,list,other)=>list.includes(v)?v:other;
export function readSave(text){
 let raw={};try{raw=box(JSON.parse(text));}catch{}
 const s=box(raw.settings),q=box(raw.quick),t=box(raw.totals),d=box(raw.daily),stars=RIVALS.map((_,i)=>whole(raw.stars?.[i],0,3,0)),have=stars.reduce((a,b)=>a+b,0),wear=box(raw.wear);
 const owned=(list,id)=>list.find(x=>x.id===id&&x.stars<=have)?.id??list[0].id,count=k=>whole(t[k],0,1e9,0);
 return{
  stars,wear:{bat:owned(BATS,wear.bat),ball:owned(BALLS,wear.ball),kit:owned(KITS,wear.kit)},
  badges:Array.isArray(raw.badges)?[...new Set(raw.badges.filter(id=>BADGES.some(b=>b.id===id)))]:[],
  seen:{bat:box(raw.seen).bat===true,bowl:box(raw.seen).bowl===true,run:box(raw.seen).run===true},
  settings:{sound:s.sound!==false,music:s.music!==false,volume:Number.isFinite(s.volume)?Math.max(0,Math.min(1,s.volume)):.8,replays:s.replays!==false,shake:s.shake!==false,motion:typeof s.motion==='boolean'?s.motion:null,autoCatch:s.autoCatch===true,buzz:s.buzz!==false,quality:one(s.quality,['auto','low','medium','high'],'auto'),timing:one(s.timing,['easy','medium','hard'],'medium')},
  quick:{rival:whole(q.rival,0,RIVALS.length-1,0),level:one(q.level,['easy','medium','hard'],'medium'),overs:one(q.overs,[1,2,3,5],2),venue:one(q.venue,VENUE_IDS,'evening'),first:one(q.first,['you','computer','toss'],'toss')},
  daily:{day:whole(d.day,0,1e6,0),won:d.won===true,tries:whole(d.tries,0,999,0),streak:whole(d.streak,0,1e6,0),lastWon:whole(d.lastWon,0,1e6,0),text:typeof d.text==='string'?d.text.slice(0,400):''},
  totals:{played:count('played'),won:count('won'),runs:count('runs'),fours:count('fours'),sixes:count('sixes'),wickets:count('wickets'),high:count('high'),best:count('best'),nets:count('nets')}
 };
}
export const totalStars=save=>save.stars.reduce((a,b)=>a+b,0);
export const unlocked=(save,i)=>i===0||save.stars[i-1]>0;
export const nextRival=save=>{const i=save.stars.findIndex(s=>!s);return i<0?RIVALS.length-1:i;};
export const owns=(save,item)=>item.stars<=totalStars(save);
// Adds a finished match to the save and reports what it earned.
export function record(save,summary,{league=null}={}){
 const t=save.totals,before=totalStars(save);t.played++;if(summary.won)t.won++;for(const k of['runs','fours','sixes','wickets'])t[k]+=summary[k];
 t.high=Math.max(t.high,summary.runs);t.best=Math.max(t.best,summary.best);
 let stars=0;if(league!==null){stars=starsFor(RIVALS[league],summary);save.stars[league]=Math.max(save.stars[league],stars);}
 const after=totalStars(save),gear=[...BATS,...BALLS,...KITS].filter(x=>x.stars>before&&x.stars<=after);
 const badges=BADGES.filter(b=>!save.badges.includes(b.id)&&b.test(summary,save));save.badges.push(...badges.map(b=>b.id));
 return{stars,gained:after-before,gear,badges};
}
export function recordDaily(save,{day,won,text}){
 const d=save.daily;if(d.day!==day)Object.assign(d,{day,won:false,tries:0,text:''});if(d.won)return d;
 d.tries++;d.text=text;if(won){d.won=true;d.streak=d.lastWon===day-1?d.streak+1:1;d.lastWon=day;}return d;
}
