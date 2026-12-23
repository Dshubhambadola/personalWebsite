import {Battle} from './battle.js?v=2fdf2842';
import {Terrain,WEAPONS,AREAS,clamp} from './physics.js?v=2fdf2842';
export const AI_LEVELS={easy:{name:'Easy',angleError:7,powerError:8,moves:[0],angles:[30,45,60,75],powers:[25,40,55,70]},medium:{name:'Medium',angleError:2.5,powerError:3,moves:[0,-1.5,1.5],angles:[25,40,55,70],powers:[25,35,45,55,65]},hard:{name:'Hard',angleError:.35,powerError:.5,moves:[0,-3,3],angles:[20,30,40,50,60,70,80,85],powers:[25,40,55,70,85]}};
function randomGenerator(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export function serializeBattle(b){return {area:b.area,rules:b.rules,seed:b.seed,turn:b.turn,active:b.active,wind:b.wind,calm:b.calm,boost:b.boost,crates:b.crates.map(c=>({...c})),fuel:b.fuel,layout:b.terrain.layout,heights:Array.from(b.terrain.heights),players:b.players.map(p=>({...p,ammo:[...p.ammo]})),hazards:b.hazards.map(h=>({...h})),barrels:b.barrels.map(h=>({...h}))};}
export function evaluateAction(snapshot,action){
 const terrain=Object.create(Terrain.prototype);terrain.area=snapshot.area;terrain.layout=snapshot.layout??0;terrain.heights=new Float32Array(snapshot.heights);const b=new Battle({area:snapshot.area,rules:snapshot.rules,seed:snapshot.seed,terrain});b.active=snapshot.active;b.turn=snapshot.turn;b.wind=snapshot.wind;b.fuel=snapshot.fuel;b.players=snapshot.players.map(p=>({...p,ammo:[...p.ammo]}));b.hazards=snapshot.hazards.map(h=>({...h}));b.barrels=snapshot.barrels.map(h=>({...h}));b.boost=snapshot.boost??1;b.crates=(snapshot.crates??[]).map(c=>({...c}));const crates=b.crates.length;b.move(action.move);b.events.length=0;
 if(!b.fire(action.angle,action.power,action.weapon))return {score:-10000,damage:0,selfDamage:0};let steps=0;while(b.phase==='flight'&&steps++<1200){b.step(1/60);b.events.length=0;}
 const target=1-b.active,damage=snapshot.players[target].hp-b.players[target].hp,selfDamage=snapshot.players[b.active].hp-b.players[b.active].hp,def=WEAPONS[action.weapon];let score=damage-selfDamage*1.8;
 // Delayed weapons are valued by their marked blast radius, without assuming the opponent stays still.
 for(const h of b.hazards)if(h.kind==='sticky'&&h.owner===b.active&&h.due===b.turn+1){const distance=Math.abs(h.x-b.players[target].x);score+=Math.max(0,28-distance*7);if(Math.abs(h.x-b.players[b.active].x)<4)score-=25;}
 if(['punch','magnet','gravity'].includes(def.kind))score+=Math.min(6,Math.abs(b.players[target].x-snapshot.players[target].x)*2);
 if(['plant','foam','fortress'].includes(def.kind)&&snapshot.players[b.active].hp<30){const p=b.players[b.active],op=b.players[target];const ahead=p.x+p.direction*2.5;const protection=terrain.height(ahead)-snapshot.players[b.active].y+(b.hazards.some(h=>h.kind==='fortress'&&h.hp>0&&Math.abs(h.x-ahead)<2)?3:0);if(protection>1&&Math.abs(p.x-op.x)>6)score+=8;}
 if(def.ammo!==Infinity)score-=def.ammo===1?3:1.5;score-=Math.abs(action.move)*.1;score+=(crates-b.crates.length)*7;
 if(b.players[target].hp<=0)score+=100;if(b.players[b.active].hp<=0)score-=150;
 return {score,damage,selfDamage};
}
export function planAction(snapshot,level='medium',seed=128,{favour=[],error=1}={}){const config=AI_LEVELS[level]??AI_LEVELS.medium;const rng=randomGenerator(seed),owner=snapshot.active,ammo=snapshot.players[owner].ammo;let weapons=WEAPONS.map((_,i)=>i).filter(i=>ammo[i]>0);if(level==='easy')weapons=weapons.filter(i=>[0,1,3,7,10,13,16].includes(i));if(level==='medium')weapons=weapons.filter(i=>[0,1,3,5,7,10,12,13,14,15,16,17,19].includes(i));weapons=[...new Set([...weapons,...favour.filter(i=>ammo[i]>0)])];const me=snapshot.players[owner],reach=snapshot.fuel/3;let best={angle:45,power:40,weapon:0,move:0,score:-Infinity};
 // Faster tanks consider longer drives, and everybody notices a crate within reach.
 const errands=level==='easy'?[]:(snapshot.crates??[]).map(c=>c.x-me.x).filter(d=>Math.abs(d)<=snapshot.fuel);
 const judge=action=>{const r=evaluateAction(snapshot,action);if(favour.includes(action.weapon)&&r.score>0)r.score+=6;return r;};
 for(const search of (level==='hard'?[AI_LEVELS.medium,config]:[config]))for(const move of [...search.moves.map(m=>m*reach),...errands])for(const weapon of weapons)for(const angle of search.angles)for(const power of search.powers){const action={move,weapon,angle,power};const result=judge(action);if(result.score>best.score)best={...action,...result};}
 if(level!=='easy'){const coarse={...best};for(const angle of [coarse.angle-6,coarse.angle-3,coarse.angle,coarse.angle+3,coarse.angle+6])for(const power of [coarse.power-5,coarse.power-2,coarse.power,coarse.power+2,coarse.power+5]){const action={...coarse,angle:clamp(angle,10,85),power:clamp(power,15,100)};const r=judge(action);if(r.score>best.score)best={...action,...r};}}
 if(level==='hard'){const precise={...best};for(const da of [-2,-1,0,1,2])for(const dp of [-2,-1,0,1,2]){const action={...precise,angle:clamp(precise.angle+da,10,85),power:clamp(precise.power+dp,15,100)};const r=judge(action);if(r.score>best.score)best={...action,...r};}}
 const ability=!!me.ability&&[best.damage>=18,me.hp<me.maxHp*.7,best.damage>=22][me.type];
 return {...best,ability,angle:clamp(best.angle+(rng()*2-1)*config.angleError*error,10,85),power:clamp(best.power+(rng()*2-1)*config.powerError*error,15,100)};
}
