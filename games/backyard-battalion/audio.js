import {WEAPONS} from './physics.js?v=5a7e5bf1';
// Every sound is made here from noise and simple waves; there are no audio files.
export function createAudio(settings){
 let ctx=null,out=null,musicGain=null,noise=null,timer=null,beat=0,nextAt=0,night=false,tense=false;
 function wake(){
  if(!settings.sound&&!settings.music)return false;
  try{
   if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();out=ctx.createDynamicsCompressor();out.threshold.value=-16;out.connect(ctx.destination);musicGain=ctx.createGain();musicGain.gain.value=0;musicGain.connect(out);
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
   if(ctx.state==='suspended')ctx.resume();
   musicGain.gain.setTargetAtTime(settings.music?.15:0,ctx.currentTime,.4);
   if(settings.music&&!timer){nextAt=ctx.currentTime+.15;timer=setInterval(schedule,120);}
   if(!settings.music&&timer){clearInterval(timer);timer=null;}
   return true;
  }catch{return false;}
 }
 function tone(f,d,{to=f,type='sine',gain=.12,at=0,into=out}={}){const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(into);o.start(t);o.stop(t+d+.02);}
 function hiss(f,d,{to=f,gain=.2,at=0,type='lowpass',q=.7}={}){const t=ctx.currentTime+at,s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(Math.max(30,to),t+d);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d);}
 const sounds={
  tap:()=>tone(520,.07,{to:700,gain:.05}),
  tick:()=>tone(1200,.03,{gain:.02,type:'square'}),
  move:()=>{hiss(500,.12,{gain:.06});tone(90,.1,{gain:.05,type:'triangle'});},
  blast:(size=1)=>{hiss(2600,.5+size*.12,{to:90,gain:.3+size*.06});tone(120,.45+size*.1,{to:32,gain:.4});hiss(5200,.09,{gain:.16,type:'highpass'});hiss(700,1.1,{to:120,gain:.09,at:.12});},
  hit:()=>{tone(210,.16,{to:90,type:'square',gain:.07});tone(680,.1,{to:300,type:'triangle',gain:.08,at:.02});},
  bounce:()=>tone(240,.18,{to:520,type:'triangle',gain:.13}),
  split:()=>{for(let i=0;i<5;i++)tone(600+i*140,.09,{to:300,gain:.06,at:i*.035});},
  thunder:()=>{hiss(6500,.28,{to:900,gain:.35,type:'bandpass'});tone(1500,.22,{to:60,type:'sawtooth',gain:.1});hiss(400,.9,{to:60,gain:.25,at:.08});},
  pull:()=>{tone(110,1.2,{to:460,type:'triangle',gain:.12});tone(165,1.2,{to:690,gain:.07});},
  spring:()=>{for(let i=0;i<5;i++)tone(170+i%2*140,.12,{to:360-i*30,type:'triangle',gain:.13,at:i*.07});},
  splat:()=>{hiss(900,.22,{to:200,gain:.25});tone(300,.16,{to:120,gain:.12});},
  grow:()=>[262,330,392,523].forEach((f,i)=>tone(f,.2,{gain:.08,at:i*.07,type:'triangle'})),
  dig:()=>hiss(320,.16,{to:140,gain:.12}),
  beacon:()=>[0,.18,.36].forEach(at=>tone(980,.1,{gain:.07,type:'square',at})),
  ability:()=>[392,523,659,784].forEach((f,i)=>tone(f,.22,{gain:.1,at:i*.05,type:'triangle'})),
  crate:()=>[659,784,1047].forEach((f,i)=>tone(f,.25,{gain:.09,at:i*.08})),
  parachute:()=>hiss(1500,.7,{to:500,gain:.05,type:'bandpass'}),
  fall:()=>{tone(520,.3,{to:130,gain:.1,type:'triangle'});hiss(300,.25,{gain:.18,at:.25});},
  turn:()=>{tone(523,.12,{gain:.07});tone(784,.18,{gain:.07,at:.1});},
  win:()=>[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.34,{gain:.12,at:i*.12,type:'triangle'})),
  lose:()=>[392,370,349,294].forEach((f,i)=>tone(f,.4,{gain:.1,at:i*.2,type:'triangle'})),
  star:i=>tone(784*2**((i*4)/12),.4,{gain:.12,type:'triangle'})
 ,pop:()=>{hiss(3000,.08,{gain:.2,type:'highpass'});tone(900,.12,{to:1700,gain:.08});},boing:()=>{for(let i=0;i<4;i++)tone(200+i*60,.16,{to:480-i*40,type:'triangle',gain:.14,at:i*.06});},buzz:()=>{for(let i=0;i<8;i++)tone(170+i%3*22,.24,{to:190,type:'sawtooth',gain:.05,at:i*.26});},spray:()=>hiss(4200,1.5,{to:2600,gain:.1,type:'highpass'}),march:()=>{for(let i=0;i<9;i++)tone(i%2?210:260,.06,{type:'square',gain:.05,at:i*.2});},cheer:()=>[523,659,784].forEach((f,i)=>tone(f,.16,{gain:.09,type:'square',at:i*.07})),aww:()=>tone(330,.4,{to:200,type:'triangle',gain:.1}),pick:()=>{tone(620,.09,{gain:.08,type:'triangle'});tone(930,.14,{gain:.08,type:'triangle',at:.06});},unlock:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.4,{gain:.12,type:'triangle',at:i*.09}))
 };
 const LAUNCH={rocket:()=>hiss(900,.7,{to:3800,gain:.2,type:'bandpass'}),duck:()=>{tone(700,.12,{to:430,type:'sawtooth',gain:.07});tone(640,.16,{to:360,type:'sawtooth',gain:.07,at:.13});},thunder:()=>tone(1300,.25,{to:300,type:'sawtooth',gain:.06}),disc:()=>tone(500,.4,{to:1300,gain:.08}),gravity:()=>tone(500,.5,{to:90,gain:.12}),magnet:()=>tone(300,.4,{to:150,gain:.12})};
 // A shuffling toy band: plucked melody, bass and a brushed box. Quieter chords at night.
 const CHORDS=[[0,4,7],[5,9,12],[-3,0,4],[7,11,14]],LINE=[0,2,1,2,0,1,2,1];
 function schedule(){
  if(document.hidden||ctx.state!=='running'){nextAt=ctx.currentTime+.2;return;}
  while(nextAt<ctx.currentTime+.3){
   const at=nextAt-ctx.currentTime,step=beat%8,chord=CHORDS[Math.floor(beat/8)%4],root=night?220:261.6,f=n=>root*2**(n/12),swing=beat%2?.03:0;
   if((beat*7)%5!==0)tone(f(chord[LINE[step]]+(beat%16>11?12:0)),.3,{gain:.3,type:'triangle',at:at+swing,into:musicGain});
   if(step===0||step===4)tone(f(chord[step?2:0]-24),.36,{gain:.6,at,into:musicGain});
   if(tense&&step%2===0)tone(f(chord[0]-12),.12,{gain:.25,type:'square',at,into:musicGain});
   if(beat%32===28)tone(f(chord[2]+12),.7,{gain:.22,at,into:musicGain});
   nextAt+=night?.27:.21;beat++;
  }
 }
 return{wake,play(name,...args){if(settings.sound&&wake())sounds[name]?.(...args);},launch(w){if(settings.sound&&wake()){hiss(1100,.14,{to:200,gain:.22});tone(190,.16,{to:60,gain:.22});LAUNCH[WEAPONS[w].kind]?.();}},scene(o){night=o.night??night;tense=o.tense??tense;}};
}
