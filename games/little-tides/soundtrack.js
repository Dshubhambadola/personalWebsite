export const scores=[
 {title:'Morning at Willow',file:'morning-at-willow.mp3',mood:'Warm xiao flute · plucked strings'},
 {title:'Reeds & Ripples',file:'reeds-and-ripples.mp3',mood:'Airy bamboo flute · floating strings'},
 {title:'Lanterns on the Water',file:'lanterns-on-the-water.mp3',mood:'Low flute · slow evening harmonies'}
];
export function createSoundtrack(onTrack,onError){
 let enabled=false,volume=.45,ambience=.25,index=0,active=0,fade=null,pending=false,context=null,ambientGain=null,chirpTimer=0;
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
 }
 function cue(freq=659,dur=.4,gain=.025){if(!enabled||!context)return;let o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(freq,context.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.7,context.currentTime+dur);g.gain.setValueAtTime(gain,context.currentTime);g.gain.exponentialRampToValueAtTime(.001,context.currentTime+dur);o.connect(g).connect(context.destination);o.start();o.stop(context.currentTime+dur);}
 return {
  get enabled(){return enabled},get volume(){return volume},get ambience(){return ambience},get index(){return index},get title(){return scores[index].title},
  async toggle(){enabled=!enabled;if(enabled){initAmbience();await context.resume();if(decks[active].src){await decks[active].play();decks[active].volume=volume;}else await play(index);}else{decks.forEach(d=>d.pause());if(fade){active=fade.to;fade=null;}}if(ambientGain)ambientGain.gain.setTargetAtTime(enabled?ambience*.16:0,context.currentTime,.4);return enabled;},
  async choose(i){if(!enabled){enabled=true;initAmbience();await context.resume();ambientGain.gain.value=ambience*.16;}await play(i);},
  next(){return this.choose((index+1)%scores.length)},
  setVolume(v){volume=+v;if(!fade)decks[active].volume=enabled?volume:0;},
  setAmbience(v){ambience=+v;if(ambientGain)ambientGain.gain.value=enabled?ambience*.16:0;},
  cue,
  update(dt,t){if(!enabled)return;if(fade){fade.t+=dt;let p=Math.min(fade.t/4,1);decks[fade.from].volume=volume*(1-p);decks[fade.to].volume=volume*p;if(p===1){decks[fade.from].pause();active=fade.to;fade=null;}}else{const d=decks[active];if(!pending&&Number.isFinite(d.duration)&&d.duration-d.currentTime<4)this.next().catch(onError);}
   if(ambientGain)ambientGain.gain.value=ambience*.16*(.7+Math.sin(t*.35)*.2);chirpTimer+=dt;if(chirpTimer>16){chirpTimer=0;cue(1600,.14,ambience*.025);setTimeout(()=>cue(1900,.12,ambience*.02),180);}
  }
 };
}
