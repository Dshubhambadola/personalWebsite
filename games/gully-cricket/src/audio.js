// Every sound is made here from noise and simple waves. There are no audio files or downloads.
export function createAudio(settings){
 let ctx=null,out,sfx,crowd,air,band,noise,brown,timer=null,beat=0,nextAt=0,venue='evening',level='menu',birds=3,bell=14,rainNode=null,hush=0;const r=Math.random;
 function gain(v,into){const g=ctx.createGain();g.gain.value=v;g.connect(into);return g;}
 function wake(){
  if(!settings.sound&&!settings.music)return false;
  try{
   if(!ctx){
    ctx=new(window.AudioContext||window.webkitAudioContext)();const limit=ctx.createDynamicsCompressor();limit.threshold.value=-14;limit.ratio.value=5;limit.attack.value=.004;limit.release.value=.18;limit.connect(ctx.destination);out=gain(0,limit);sfx=gain(.9,out);crowd=gain(.8,out);air=gain(.5,out);band=gain(0,out);
    const make=(s,f)=>{const b=ctx.createBuffer(1,ctx.sampleRate*s,ctx.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<d.length;i++)d[i]=last=f(last);return b;};noise=make(2,()=>r()*2-1);brown=make(4,l=>(l+(r()*2-1)*.04)/1.03);
    const wind=ctx.createBufferSource(),low=ctx.createBiquadFilter();wind.buffer=brown;wind.loop=true;low.type='lowpass';low.frequency.value=520;wind.connect(low).connect(gain(.10,air));wind.start();
    const wet=ctx.createBufferSource(),hp=ctx.createBiquadFilter();wet.buffer=noise;wet.loop=true;hp.type='bandpass';hp.frequency.value=2600;hp.Q.value=.35;rainNode=gain(0,air);wet.connect(hp).connect(rainNode);wet.start();
   }
   if(ctx.state==='suspended')ctx.resume();mix();return true;
  }catch{return false;}
 }
 function mix(){if(!ctx)return;const t=ctx.currentTime;out.gain.setTargetAtTime(settings.volume**1.6*.95,t,.05);for(const g of[sfx,crowd])g.gain.setTargetAtTime(settings.sound?.9:0,t,.05);air.gain.setTargetAtTime(settings.sound?(hush?.12:.5):0,t,.3);rainNode.gain.setTargetAtTime(venue==='monsoon'?.34:0,t,.6);
  band.gain.setTargetAtTime(settings.music?(hush?.05:{menu:.26,play:.10,tense:.17,party:.32}[level]??.12):0,t,.5);if(settings.music&&!timer){nextAt=ctx.currentTime+.15;timer=setInterval(schedule,110);}if(!settings.music&&timer){clearInterval(timer);timer=null;}}
 function tone(f,d,{to=f,type='sine',v=.12,at=0,into=sfx,attack=.006}={}){const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(into);o.start(t);o.stop(t+d+.03);}
 function hiss(f,d,{to=f,v=.2,at=0,type='lowpass',q=.7,into=sfx,attack=.003}={}){const t=ctx.currentTime+at,s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(Math.max(30,to),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(into);s.start(t,r()*1.2);s.stop(t+d+.02);}
 // Voices: a buzzy source through two vowel-shaped filters. Many slightly different ones make a crowd.
 function voices(n,{from=190,to=250,d=1.1,vowel=[780,1250],v=.05,spread=.5,at=0}={}){const t=ctx.currentTime+at,bus=ctx.createGain();bus.gain.value=v;for(const[i,f]of vowel.entries()){const b=ctx.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=4.5;const g=ctx.createGain();g.gain.value=i?.7:1;bus.connect(b).connect(g).connect(crowd);}
  for(let i=0;i<n;i++){const o=ctx.createOscillator(),g=ctx.createGain(),p=(r()<.5?1:1.7)*(1+(r()-.5)*.28),s=t+r()*.16,e=d*(1-r()*.3);o.type='sawtooth';o.frequency.setValueAtTime(from*p,s);o.frequency.linearRampToValueAtTime(to*p,s+e*.35);o.frequency.linearRampToValueAtTime(to*p*(1-spread*.2),s+e);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.5+r()*.5,s+.07);g.gain.setValueAtTime(.5,s+e*.55);g.gain.exponentialRampToValueAtTime(.0001,s+e);o.connect(g).connect(bus);o.start(s);o.stop(s+e+.05);}
  hiss(1600,d,{v:v*1.3,type:'bandpass',q:.5,into:crowd,attack:.1,at});}
 const claps=(n,len,v=.10)=>{for(let i=0;i<n;i++)hiss(900+r()*1500,.045+r()*.03,{v:v*(.4+r()*.6),type:'bandpass',q:1.3,at:r()*len,into:crowd});};
 const dhol=(at,open,v=1,into=sfx)=>{if(open){tone(118,.24,{to:62,type:'sine',v:.42*v,at,into});hiss(260,.08,{v:.12*v,at,into});}else{tone(330,.07,{to:240,type:'triangle',v:.16*v,at,into});hiss(1900,.035,{v:.12*v,type:'highpass',at,into});}};
 const roll=(n=8,step=.105)=>{for(let i=0;i<n;i++)dhol(i*step,i%4===0||i%4===3,.8);};
 const sounds={
  tap:()=>{tone(520,.06,{to:760,v:.06,type:'triangle'});},back:()=>tone(520,.07,{to:330,v:.05,type:'triangle'}),tick:()=>tone(1300,.025,{v:.025,type:'square'}),arm:()=>[392,587,784].forEach((f,i)=>tone(f,.2,{v:.09,type:'triangle',at:i*.05})),
  step:()=>hiss(420,.05,{v:.045}),whoosh:()=>hiss(700,.17,{to:2600,v:.10,type:'bandpass',q:1.1,attack:.05}),
  // The better the hit, the lower and fuller the crack of the bat.
  bat:(q=.5)=>{const p=.95+r()*.1;hiss(2600+q*1600,.03,{v:.22+q*.28,type:'highpass'});tone((430-q*150)*p,.09+q*.05,{to:150-q*60,type:'triangle',v:.26+q*.3});if(q>.75)tone(92,.17,{to:52,v:.42});},
  edge:()=>{hiss(3800,.025,{v:.2,type:'highpass'});tone(880,.05,{to:500,type:'triangle',v:.09});},block:()=>{tone(210,.07,{to:120,type:'triangle',v:.22});hiss(900,.03,{v:.12});},
  bounce:(v=.5,wet=false)=>{tone(165,.07,{to:80,v:.05+v*.10});hiss(wet?1700:900,wet?.10:.04,{v:.05+v*.08});},
  bricks:()=>{for(let i=0;i<9;i++){const at=i*.035+r()*.05,v=.26*(1-i*.08);tone((520+r()*420),.05,{to:200,type:'triangle',v:v*.5,at});hiss(1300+r()*900,.05,{v,type:'bandpass',q:2,at});}tone(130,.18,{to:55,v:.35});},
  wall:(v=.6)=>{tone(120,.12,{to:60,v:.32*v});hiss(800,.07,{v:.22*v});},shutter:()=>{for(let i=0;i<4;i++){tone([310,467,628,913][i]*(1+r()*.02),.5-i*.07,{v:.09,type:'square'});hiss(2300,.05,{v:.14,type:'bandpass',q:3,at:i*.045});}hiss(1200,.3,{v:.16,type:'bandpass'});},
  glass:()=>{for(let i=0;i<6;i++)tone(1900+r()*2600,.10+r()*.12,{v:.05,at:r()*.12});},catch:()=>{hiss(620,.05,{v:.34});tone(190,.06,{to:110,v:.2,type:'triangle'});},drop:()=>{hiss(500,.06,{v:.2});tone(240,.14,{to:150,v:.08,type:'triangle',at:.03});},throw:()=>hiss(900,.16,{to:2200,v:.07,type:'bandpass'}),
  cheer:(big=1)=>{voices(6+Math.round(big*7),{d:.9+big*.8,v:.035+big*.03});claps(18+big*30,1+big*1.3,.09);if(big>.8)hiss(2500,.4,{to:3400,v:.03,type:'bandpass',q:12,at:.25});},
  groan:()=>voices(7,{from:240,to:165,d:1.0,vowel:[430,780],v:.05,spread:1.2}),ooh:()=>voices(8,{from:200,to:300,d:.8,vowel:[360,820],v:.05,spread:1.6}),
  six:()=>{sounds.cheer(1.5);roll(12,.1);},four:()=>{sounds.cheer(.9);roll(6,.11);},wicket:()=>{sounds.cheer(1.2);roll(8,.095);},bonus:()=>[659,784,988,1319].forEach((f,i)=>tone(f,.22,{v:.08,type:'triangle',at:i*.06})),
  whistle:()=>{tone(2350,.28,{to:2300,v:.05});tone(2420,.28,{to:2380,v:.04});},cracker:()=>{hiss(1500,.5,{to:200,v:.22});tone(90,.3,{to:40,v:.3});for(let i=0;i<8;i++)hiss(4200,.02,{v:.05,type:'highpass',at:.15+r()*.6});},
  coin:()=>{for(let i=0;i<9;i++)tone(2500+i%2*620,.05,{v:.05,at:i*.085});tone(3100,.5,{v:.05,at:.8});},star:(i=0)=>tone(784*2**(i*4/12),.45,{v:.12,type:'triangle'}),unlock:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.4,{v:.11,type:'triangle',at:i*.08})),
  win:()=>{[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.34,{v:.12,at:i*.12,type:'triangle'}));roll(20,.105);sounds.cheer(1.5);},lose:()=>{[392,370,349,294].forEach((f,i)=>tone(f,.42,{v:.1,at:i*.2,type:'triangle'}));}
 };
 // An original little street band: plucked strings over a dholak groove that builds as the match tightens.
 const RIFFS=[[0,null,4,7,null,9,7,4],[2,null,7,9,null,12,9,7],[0,null,4,9,12,9,7,4],[-3,null,2,4,null,7,4,2]],BOLS='x..o.x.ox..o.xoo';
 const pluck=(f,at,v)=>{tone(f,.42,{v,type:'triangle',at,into:band});tone(f*2.003,.2,{v:v*.35,type:'sawtooth',at,into:band});};
 function schedule(){
  if(!ctx||document.hidden||ctx.state!=='running'){if(ctx)nextAt=ctx.currentTime+.2;return;}
  while(nextAt<ctx.currentTime+.3){
   const at=nextAt-ctx.currentTime,bar=Math.floor(beat/8)%4,s=beat%8,low=venue==='night'||venue==='diwali'?220:venue==='monsoon'?196:246.9,f=n=>low*2**(n/12),swing=beat%2?.022:0,busy=level!=='play',n=RIFFS[bar][s];
   if(n!==null&&(busy||s%2===0)&&!(level==='play'&&bar%2))pluck(f(n),at+swing,.30);if(s===0)tone(f([0,-5,0,-3][bar]-12),.8,{v:.34,at,into:band,type:'triangle'});
   const hit=BOLS[beat%16];if(hit!=='.')dhol(at+swing,hit==='x',level==='play'?.35:.6,band);if(level==='tense'||level==='party')hiss(6500,.03,{v:.10,type:'highpass',at:at+swing,into:band});
   nextAt+={menu:.205,play:.215,tense:.172,party:.165}[level]??.2;beat++;
  }
 }
 return{wake,mix,play(name,...args){if(settings.sound&&wake())sounds[name]?.(...args);},scene(o){venue=o.venue??venue;level=o.level??level;hush=o.hush??hush;mix();},
  suspend(){ctx?.suspend();},resume(){if(ctx&&(settings.sound||settings.music))ctx.resume();},
  update(dt){if(!ctx||!settings.sound||ctx.state!=='running'||hush)return;birds-=dt;bell-=dt;const dark=venue==='night'||venue==='diwali';
   if(birds<=0){if(dark){birds=.9+r()*1.3;for(let i=0;i<5;i++)tone(4300,.03,{v:.010,at:i*.05,into:air});}else if(venue!=='monsoon'){birds=4+r()*7;const f=1900+r()*900;for(let i=0;i<2+r()*3;i++)tone(f*(1+r()*.2),.10,{to:f*1.35,v:.04,at:i*.15,into:air});}else birds=5;}
   if(bell<=0){bell=16+r()*24;if(r()<.5){tone(1370,.4,{v:.03,into:air});tone(1840,.3,{v:.022,at:.13,into:air});}else{tone(392,.16,{v:.02,type:'square',into:air});tone(392,.22,{v:.02,type:'square',at:.22,into:air});}if(venue==='diwali')sounds.cracker();}}
 };
}
