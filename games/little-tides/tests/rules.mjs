import assert from 'node:assert/strict';
import {FISH,SPECIES,ZONES,SWEET,biteTable,createFight,fishArt,hearts,nextWish,pickFish,priceOf,rollSize,weatherAt} from '../fish.js';
import {STORY,LEGEND,upgradeSave} from '../story.js';
let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647;
// Every fishing ground has something to catch at every hour and in all weather.
const reachable=new Set();
for(const zone of Object.values(ZONES))for(let hour=0;hour<24;hour++)for(const weather of ['clear','breeze','mist','rain']){
 const table=biteTable({zone,hour,weather,hotspot:true,festival:true});assert.ok(table.length>=2);table.forEach(f=>reachable.add(f.name));
}
assert.deepEqual([...reachable].sort(),[...SPECIES].sort(),'Every species can be found somewhere');
const names=c=>biteTable(c).map(f=>f.name);
assert.ok(!names({zone:ZONES.BAY,hour:22,hotspot:true}).includes(LEGEND),'The legend waits for the festival');
assert.ok(!names({zone:ZONES.BAY,hour:22,festival:true}).includes(LEGEND),'The legend needs rippling water');
assert.ok(!names({zone:ZONES.BAY,hour:12}).includes('Lanternfish'));
for(let i=0;i<500;i++){const f=pickFish({zone:ZONES.COVE,hour:21},random),size=rollSize(f,random);assert.ok(size>=FISH[f].size[0]&&size<=FISH[f].size[1]);assert.ok(priceOf({name:f,size})>0);}
assert.ok(priceOf({name:'Trout',size:42})>priceOf({name:'Trout',size:20}));
// A careful player lands everything; relaxed mode never fails; holding on blindly loses strong fish.
const play=(name,hold,options={})=>{const f=createFight(name,{random,...options});for(let t=0;t<90;t+=1/60){const r=f.tick(1/60,hold(f));if(r!=='fighting')return{result:r,t};}return{result:'timeout'};};
let slowest=0;
for(const name of SPECIES)for(let i=0;i<30;i++){
 let lag=[];const human=f=>{lag.push(!f.pulling&&f.tension<SWEET[1]);return lag.length>16?lag.shift():false;}; // about a quarter-second reaction
 const careful=play(name,human);assert.equal(careful.result,'caught',name);slowest=Math.max(slowest,careful.t);
 const relaxed=play(name,()=>false,{relaxed:true});assert.equal(relaxed.result,'caught');slowest=Math.max(slowest,relaxed.t);
}
assert.ok(slowest<45,'No fight drags on: '+slowest);
let lost=0;for(let i=0;i<100;i++)lost+=play('Sturgeon',()=>true).result==='lost';assert.ok(lost>90);
for(const v of ['Mina','Bram','Nori','Aya'])for(let i=0;i<12;i++){const w=nextWish(v,i);assert.ok(w.qty>=1&&!['rare','legend'].includes(FISH[w.fish].rarity));assert.ok(w.reward>w.qty*FISH[w.fish].price,'A wish beats the market');}
assert.equal(hearts(0),0);assert.equal(hearts(99),5);
const skies=new Set();for(let d=1;d<60;d++)for(let m=0;m<1440;m+=360)skies.add(weatherAt(d,m));assert.equal(skies.size,4);assert.equal(weatherAt(1,480),'clear');
for(const n of SPECIES){assert.match(fishArt(n),/^<svg/);assert.ok(!/NaN|undefined/.test(fishArt(n)+fishArt(n,true)));}
// Saves: version-one saves carry on, damaged ones do not break the harbour.
const old=upgradeSave({coins:120,fish:[{name:'Sardine',size:15}],seen:['Sardine'],capacity:24,rod:7,friendships:{Mina:2},orders:[]});
assert.equal(old.coins,120);assert.equal(old.capacity,24);assert.equal(old.rod,4);assert.equal(old.story,4,'Earlier chapters are recognised');
const broken=upgradeSave({coins:'lots',fish:[{name:'<img>',size:1},null,{name:'Trout',size:30}],seen:null,story:-4,position:{x:NaN},orders:[{}],met:[],records:{Trout:'x'}});
assert.equal(broken.coins,0);assert.deepEqual(broken.fish,[{name:'Trout',size:30}]);assert.equal(broken.story,0);assert.equal(broken.position,null);assert.equal(broken.records.Trout,30);
assert.equal(upgradeSave(null).story,0);assert.equal(STORY.length,11);
console.log(`Rules passed: all ${SPECIES.length} species reachable and landable, slowest fight ${slowest.toFixed(1)}s, saves migrate.`);
