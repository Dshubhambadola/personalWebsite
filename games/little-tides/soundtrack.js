export const scores=[
 {title:'Morning at Willow',file:'morning-at-willow.mp3',mood:'Warm xiao flute · plucked strings'},
 {title:'Reeds & Ripples',file:'reeds-and-ripples.mp3',mood:'Airy bamboo flute · floating strings'},
 {title:'Lanterns on the Water',file:'lanterns-on-the-water.mp3',mood:'Low flute · slow evening harmonies'}
];
export function createSoundtrack(onTrack,onError){
 let enabled=false,volume=.45,ambience=.25,index=0,active=0,fade=null,pending=false,context=null,ambientGain=null,chirpTimer=0,rainGain=null,noiseBuffer=null,rainLevel=0,dark=false;
 const decks=[new Audio(),new Audio()];decks.forEach(d=>{d.preload='none';d.volume=0;d.addEventListener('error',()=>onError?.('The music could not load. The village is still here.'));});
 const src=i=>window.__LITTLE_TIDES_AUDIO__?.[scores[i].file]||new URL('./audio/'+scores[i].file,import.meta.url).href;
 async function play(i){if(pending)return;pending=true;try{index=(i+scores.length)%scores.length;let next=fade===null?1-active:fade.to;
  if(fade){decks[fade.from].pause();fade=null;}
  const d=decks[next];d.pause();d.src=src(index);d.currentTime=0;d.volume=0;
  await d.play();fade={from:active,to:next,t:0};onTrack?.(scores[index],index);
 }finally{pending=false;}}
 function initAmbience(){if(context)return;context=new (window.AudioContext||window.webkitAudioContext)();ambientGain=context.createGain();ambientGain.gain.value=ambience*.16;ambientGain.connect(context.destination);
  let buffer=context.createBuffer(1,context.sampleRate*6,context.sampleRate),data=buffer.getChannelData(0),last=0;for(let i=0;i<data.length;i++){last=(last+(Math.random()*2-1)*.035)/1.03;data[i]=last*3;}
  let noise=context.createBufferSource();noise.buffer=buffer;noise.loop=true;let f=context.createBiquadFilter();f.type='lowpass';f.frequency.value=650;noise.connect(f).connect(ambientGain);noise.start();
  noiseBuffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate);const hiss=noiseBuffer.getChannelData(0);for(let i=0;i<hiss.length;i++)hiss[i]=Math.random()*2-1;
  rainGain=context.createGain();rainGain.gain.value=0;let rain=context.createBufferSource(),high=context.createBiquadFilter();rain.buffer=noiseBuffer;rain.loop=true;high.type='bandpass';high.frequency.value=2600;high.Q.value=.4;rain.connect(high).connect(rainGain).connect(context.destination);rain.start();
 }
 function cue(freq=659,dur=.4,gain=.025){if(!enabled||!context)return;let o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(freq,context.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.7,context.currentTime+dur);g.gain.setValueAtTime(gain,context.currentTime);g.gain.exponentialRampToValueAtTime(.001,context.currentTime+dur);o.connect(g).connect(context.destination);o.start();o.stop(context.currentTime+dur);}
 // A soft rush of filtered noise: casts, splashes and turning pages.
 function rush(frequency,dur,gain){if(!enabled||!context)return;const s=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain(),t=context.currentTime;s.buffer=noiseBuffer;f.type='bandpass';f.frequency.setValueAtTime(frequency,t);f.frequency.exponentialRampToValueAtTime(frequency*.45,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f).connect(g).connect(context.destination);s.start(t,Math.random());s.stop(t+dur);}
 const notes=(list,gap=90,gain=.03)=>list.forEach((n,i)=>setTimeout(()=>cue(n,.55,gain),i*gap));
 const effects={cast:()=>rush(1900,.3,.03),splash:(v=1)=>rush(900,.45,.07*v),nibble:()=>cue(520,.12,.02),bite:()=>notes([660,880],80),hook:()=>cue(440,.3),perfect:()=>notes([587,880,1175],70),snap:()=>notes([330,247],110),catch:()=>notes([523,659,784]),discover:()=>notes([523,659,784,1047]),treasure:()=>notes([523,659,784,988,1175,1568],110),coins:()=>notes([988,1319],70),story:()=>notes([392,523,587,784],140),cat:()=>{cue(720,.28,.03);},page:()=>rush(3200,.16,.015)};
 return {
  effect(name,...args){effects[name]?.(...args);},setScene({rain,night}){rainLevel=rain;dark=night>.5;},
  get enabled(){return enabled},get volume(){return volume},get ambience(){return ambience},get index(){return index},get title(){return scores[index].title},
  async toggle(){enabled=!enabled;if(enabled){initAmbience();await context.resume();if(decks[active].src){await decks[active].play();decks[active].volume=volume;}else await play(index);}else{decks.forEach(d=>d.pause());if(fade){active=fade.to;fade=null;}}if(ambientGain)ambientGain.gain.setTargetAtTime(enabled?ambience*.16:0,context.currentTime,.4);if(rainGain&&!enabled)rainGain.gain.value=0;return enabled;},
  async choose(i){if(!enabled){enabled=true;initAmbience();await context.resume();ambientGain.gain.value=ambience*.16;}await play(i);},
  next(){return this.choose((index+1)%scores.length)},
  setVolume(v){volume=+v;if(!fade)decks[active].volume=enabled?volume:0;},
  setAmbience(v){ambience=+v;if(ambientGain)ambientGain.gain.value=enabled?ambience*.16:0;},
  cue,
  update(dt,t){if(!enabled)return;if(fade){fade.t+=dt;let p=Math.min(fade.t/4,1);decks[fade.from].volume=volume*(1-p);decks[fade.to].volume=volume*p;if(p===1){decks[fade.from].pause();active=fade.to;fade=null;}}else{const d=decks[active];if(!pending&&Number.isFinite(d.duration)&&d.duration-d.currentTime<4)this.next().catch(onError);}
   if(ambientGain)ambientGain.gain.value=ambience*.16*(.7+Math.sin(t*.35)*.2);if(rainGain)rainGain.gain.value=rainLevel*ambience*.12;
   chirpTimer+=dt;if(dark&&chirpTimer>5){chirpTimer=0;[0,90,180].forEach(d=>setTimeout(()=>cue(2700,.05,ambience*.012),d));}else if(!dark&&rainLevel<.4&&chirpTimer>16){chirpTimer=0;cue(1600,.14,ambience*.025);setTimeout(()=>cue(1900,.12,ambience*.02),180);}
  }
 };
}
