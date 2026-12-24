import {clamp,wobble,pick} from './rng.js?v=fbdbd1ff';
import {LANE} from './lane.js?v=fbdbd1ff';
// Right-handed batters: -x is the leg side, +x is the off side.
// move: where the ball drifts. Swing curves in the air, spin turns off the pitch.
export const SHAPES={
 pace:{kind:'pace',direction:0,label:'Pace',short:'Pace',min:78,max:104},
 inswing:{kind:'swing',direction:-1,label:'In-swinger',short:'In-swing',min:68,max:92},
 outswing:{kind:'swing',direction:1,label:'Out-swinger',short:'Out-swing',min:68,max:92},
 offspin:{kind:'spin',direction:-1,label:'Off spin',short:'Off spin',min:44,max:62},
 legspin:{kind:'spin',direction:1,label:'Leg spin',short:'Leg spin',min:44,max:62},
 slower:{kind:'slower',direction:0,label:'Slower ball',short:'Slower',min:50,max:60}
};
export const SHAPE_IDS=Object.keys(SHAPES);
export const RELEASE_Z=-17.2,ARRIVE_Z=-.15;
export const lengthName=z=>z>-1.7?'yorker':z>-4.6?'full':z>-7.9?'good':'short';
export const LENGTHS={yorker:-1.1,full:-3.2,good:-6.1,short:-9.4};
export const PACES=[0,.5,1];
// quality is 0 to 1 from the release timing. josh is the charged-up special ball.
export function makeDelivery({shape='pace',pace=.5,line=0,pitch=LENGTHS.good,josh=false},quality=1,random=Math.random){
 const s=SHAPES[shape]||SHAPES.pace,loose=1-clamp(quality,0,1);
 const speed=(s.min+(s.max-s.min)*clamp(pace,0,1))*(1-.10*loose)*(josh?1.14:1);
 const aimLine=clamp(line,-.75,.75)+wobble(random,.62*loose),aimPitch=clamp(clamp(pitch,-11.5,-.9)+wobble(random,3.4*loose),-12.5,-.75);
 const amount=(s.kind==='swing'?.36:s.kind==='spin'?.44:0)*(.45+.55*quality)*(josh?1.45:1);
 return{shape:shape in SHAPES?shape:'pace',kind:s.kind,direction:s.direction,label:s.label,speed,line:aimLine,pitch:aimPitch,length:lengthName(aimPitch),amount,quality,josh};
}
export const flightTime=(d,release)=>Math.abs((release?.z??RELEASE_Z)-ARRIVE_Z)/(d.speed/3.6);
const heightAt=pitch=>pitch>-1.7?.24:.36+clamp((-pitch-1.7)/9.8,0,1)*.98;
// line is where the ball pitches, so what the bowler aims at is what lands. Movement happens around it.
export function deliveryPoint(d,u,release={x:0,y:1.95,z:RELEASE_Z},wet=false){
 const z=release.z+(ARRIVE_Z-release.z)*u,bounceAt=clamp((d.pitch-release.z)/(ARRIVE_Z-release.z),.2,.985),q=u/bounceAt;
 let x,y;
 if(u<bounceAt){const curve=d.kind==='swing'?-d.direction*d.amount*q*(1-q)*1.5:0;x=release.x+(d.line-release.x)*q+curve;y=release.y+(LANE.ballRadius-release.y)*q+Math.sin(q*Math.PI)*(d.kind==='spin'?.62:d.kind==='slower'?.7:.30);}
 else{const run=(d.line-release.x)*.10,after=(u-bounceAt)/Math.max(.02,1-bounceAt),turn=d.direction*d.amount*clamp((ARRIVE_Z-d.pitch)/6,.12,1.15);
  x=d.line+run*after+turn*after;const top=heightAt(d.pitch)*(wet?.72:1);y=LANE.ballRadius+after*(top-LANE.ballRadius+.2)-.2*after*after;}
 return{x,y:Math.max(LANE.ballRadius,y),z};
}
// Release meter: error in seconds. Very late means overstepping the crease.
export const NO_BALL_AT=.15;
export function judgeRelease(error){
 if(error===null)return{quality:.25,label:'No release — loose ball',noball:false};
 const a=Math.abs(error);if(error>NO_BALL_AT)return{quality:.55,label:'Overstepped!',noball:true};
 return{quality:clamp(1-(Math.max(0,a-.025))/.26,.1,1),label:a<.035?'Perfect release':a<.09?'Good release':error<0?'Early release':'Late release',noball:false};
}
export const AI_BOWLER={weights:{pace:3,inswing:2,outswing:2,offspin:1,legspin:1,slower:1},pace:[.3,.8],accuracy:.72,noball:.02,josh:0};
// The computer varies its plan, and moves away from whatever was just hit.
export function computerDelivery(profile=AI_BOWLER,history=[],random=Math.random,{josh=false,death=false}={}){
 const p={...AI_BOWLER,...profile},last=history.slice(-2),punished=last.some(b=>b.boundary),weights={...p.weights};
 if(punished){weights.slower=(weights.slower||0)+1.5;weights.pace=(weights.pace||0)*.6;}
 const shape=pick(random,weights),spin=SHAPES[shape].kind==='spin';
 const length=pick(random,spin?{full:2,good:5,short:1,yorker:.3}:{full:2,good:5,short:2.4,yorker:death||punished?2.6:.8});
 const line=clamp((random()-.5)*.62+(shape==='outswing'||shape==='legspin'?-.12:shape==='inswing'||shape==='offspin'?.14:0),-.42,.5);
 const quality=clamp(p.accuracy+wobble(random,.24),.15,1);
 return{settings:{shape,pace:p.pace[0]+random()*(p.pace[1]-p.pace[0]),line,pitch:clamp(LENGTHS[length]+wobble(random,.8),-11,-.85),josh},quality,noball:random()<p.noball};
}
