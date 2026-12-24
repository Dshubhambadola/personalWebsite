import {clamp,wobble} from './rng.js?v=fbdbd1ff';
export const CLIP_CONTACT=.30;// seconds into each shot's animation when the bat is on the ball
export const CONTACT_DELAY=.20;// seconds from pressing swing to bat meeting ball
export const LEVELS={easy:{window:.20,cue:'full'},medium:{window:.165,cue:'full'},hard:{window:.135,cue:'light'}};
export const MAX_ANGLE=58;
// Each shot suits some lengths and one side of the wicket. 1 is ideal.
const SUITS={
 defend:{yorker:1,full:1,good:1,short:.95},
 straight:{yorker:.74,full:1.06,good:.94,short:.70},
 cover:{yorker:.62,full:1.04,good:.93,short:.72},
 cut:{yorker:.40,full:.62,good:.84,short:1.06},
 flick:{yorker:.72,full:.98,good:.92,short:.80},
 pull:{yorker:.35,full:.60,good:.82,short:1.08},
 loft:{yorker:.60,full:1.04,good:.92,short:.80}
};
export const SHOTS={
 defend:{clip:'Defend',label:'Solid defence'},straight:{clip:'Drive',label:'Straight drive'},cover:{clip:'CoverDrive',label:'Cover drive'},cut:{clip:'Cut',label:'Square cut'},
 flick:{clip:'LegGlance',label:'Leg flick'},pull:{clip:'Pull',label:'Pull shot'},loft:{clip:'Loft',label:'Lofted drive'},helicopter:{clip:'Helicopter',label:'Helicopter shot'}
};
export function chooseShot(angle,{loft=false,defend=false,josh=false}={}){
 if(defend)return'defend';if(josh)return'helicopter';if(loft&&Math.abs(angle)<34)return'loft';
 return angle<=-36?'pull':angle<=-11?'flick':angle<11?'straight':angle<36?'cover':'cut';
}
export function judgeTiming(error,window=.165){
 const a=Math.abs(error);if(a>window)return{hit:false,quality:0,label:error<0?'Too early':'Too late'};
 const quality=clamp(1-(Math.max(0,a-window*.12)/window)*.92,.12,1);
 return{hit:true,quality,label:a<window*.27?'Perfect timing':a<window*.58?'Good timing':error<0?'A bit early':'A bit late'};
}
// How well this shot fits this ball. line is where the ball is when it reaches the bat.
export function suitability(shot,length,line){
 if(shot==='helicopter')return 1.12;
 const side=shot==='cover'||shot==='cut'?clamp(.93+line*.45,.6,1.08):shot==='flick'||shot==='pull'?clamp(.95-line*.42,.6,1.08):clamp(1.03-Math.abs(line)*.25,.8,1.03);
 return SUITS[shot][length]*side;
}
export function adviceFor(shot,length,fit){
 if(fit>=.8||shot==='defend')return'';
 if(length==='short')return'Short ball: hit it square, left or right.';if(length==='yorker')return'Yorker: defend it or drive straight.';
 if(length==='full')return'Full ball: drive it straight or through cover.';return'Play it with the line of the ball.';
}
// Turns a swing into a ball leaving the bat. Early pulls it to leg and up, late slices it to off.
export function playShot({error,window=.165,angle=0,loft=false,defend=false,josh=false,delivery,arrival,power=1},random=Math.random){
 const shot=chooseShot(angle,{loft,defend,josh}),timing=judgeTiming(error,josh?window*1.25:window);
 if(Math.abs(arrival.x)>1.02)return{hit:false,shot,quality:0,label:'Out of reach'};
 if(!timing.hit)return{hit:false,shot,quality:0,label:timing.label};
 const fit=suitability(shot,delivery.length,arrival.x),late=error/window,label=timing.label;
 // Hitting in the air asks for much better timing than keeping it on the ground.
 const air=shot==='loft'?clamp(1-Math.max(0,Math.abs(error)-.012)/(window*.55),0,1):timing.quality,q=clamp(air*fit,0,1.06);
 if(shot==='defend'){const soft=1.2+random()*2.2,a=(random()-.5)*50;return{hit:true,shot,quality:q,fit,label:'Blocked',edge:false,...launch(a,soft,.3,arrival)};}
 // Thin edges fly off at an angle and give a catch.
 const edge=q<.20||random()<(.28-q)*.7;
 if(edge){const s=Math.sign(late||random()-.5),a=s*(24+random()*34),v=6+random()*7;return{hit:true,shot,quality:q,fit,label:late<0?'Leading edge':'Outside edge',edge:true,...launch(a,v,2.4+random()*4.6,arrival)};}
 const spray=(1-q)*13,flat=shot==='loft'||shot==='helicopter',out=angle*(flat?.21:1)+late*(flat?10:13)+wobble(random,spray*(flat?.75:1)),pace=delivery.speed/3.6;
 if(flat){
  // A clean hit carries the wall. A poor one hangs in the air for the fielders.
  const v=(josh?26:Math.max(8.5,q*33-10)+pace*.09)*power,up=josh?10.2+random()*1.2:7.2+q*3.2+(1-q)*4.6*random();
  return{hit:true,shot,quality:q,fit,label,edge:false,...launch(out,v,up,arrival)};
 }
 // The sweet spot sends it away noticeably faster.
 const v=(5.4+q*15.2+Math.max(0,q-.88)*42+pace*.12)*power,across=shot==='pull'||shot==='cut',up=q>.62?.5+random()*1.1:.8+(1-q)*(across?8.5:5)*random();
 return{hit:true,shot,quality:q,fit,label,edge:false,...launch(out,v,up,arrival)};
}
function launch(angle,speed,up,arrival){const a=clamp(angle,-72,72)*Math.PI/180;return{angle,ball:{x:clamp(arrival.x,-.9,.9),y:Math.max(.2,arrival.y),z:-.2,vx:Math.sin(a)*speed,vy:up,vz:-Math.cos(a)*speed,bounces:0,rolling:false,touched:false}};}

export const AI_BATTER={timing:.072,aggression:.45,loft:.3,read:.7,run:.5,power:1};
// Reads the ball as it arrives, picks a shot and makes a human-sized timing error.
export function computerSwing({delivery,arrival,profile=AI_BATTER,context={},familiar=0,josh=false},random=Math.random){
 const p={...AI_BATTER,...profile},{needed=null,ballsLeft=12,wicketsLeft=3}=context;
 const rate=needed===null?1.7:needed/Math.max(1,ballsLeft),press=clamp((rate-1.2)/2.6,0,1),safe=wicketsLeft<=1&&rate<1.3?.35:0;
 const attack=clamp(p.aggression+press*.5-safe,0,1),x=arrival.x+wobble(random,.14*(1.3-p.read));
 const width=Math.abs(x),onStumps=width<.42;
 if(width>.82&&random()<.55+p.read*.4)return{leave:true};
 let options={straight:1,cover:x>.02?1.2:.4,flick:x<.06?1.2:.4,pull:.2,cut:.2,defend:.55*(1-attack)};
 const read=random()<p.read?delivery.length:'good';
 if(read==='short'){options.pull=x<.2?2.2:.8;options.cut=x>.05?2.2:.4;options.straight=.3;}
 if(read==='yorker'){options.defend+=1.6*(1-attack*.6);options.straight+=1;options.cover=.2;}
 if(read==='full'){options.straight+=1.2;options.cover+=.8;}
 const total=Object.values(options).reduce((a,b)=>a+b,0);let roll=random()*total,shot='straight';for(const[k,w]of Object.entries(options)){roll-=w;if(roll<0){shot=k;break;}}
 const angle={straight:(random()-.5)*20,cover:14+random()*20,flick:-14-random()*20,pull:-38-random()*14,cut:38+random()*14,defend:0}[shot];
 const loft=shot!=='defend'&&Math.abs(angle)<34&&random()<p.loft*(.45+attack*1.0)*(read==='short'?.5:1);
 // Pace, movement, bluff and a well-released ball all make timing harder. Seeing the same ball again makes it easier.
 const hard=1+clamp((delivery.speed-70)/70,-.15,.5)+delivery.amount*.95+(delivery.kind==='slower'?.42:0)+(delivery.length==='yorker'?.30:0)+(delivery.quality-.6)*.35+(delivery.josh?.55:0)-familiar*.13;
 let error=wobble(random,p.timing*Math.max(.55,hard)*(loft?1.08:1));// Now and then the bowler simply wins: more often with yorkers, movement and a well-kept surprise.
 if(random()<clamp(.075*hard+(delivery.length==='yorker'?.09:0)+delivery.amount*.10+(delivery.josh?.16:0)-familiar*.03,.02,.45))error+=(.14+random()*.06)*(random()<.5?-1:1);
 if(width>.82&&onStumps)error*=1.2;
 return{leave:false,angle:loft?angle*.45:angle,loft,defend:shot==='defend',josh,error};
}
// How often the same kind of ball has come in the last few deliveries, 0 to 3.
export function familiarity(recent,next){return recent.slice(-3).filter(d=>d.shape===next.shape&&d.length===next.length).length;}
