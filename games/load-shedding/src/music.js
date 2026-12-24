// The three recorded pieces (see music/CREDITS.txt): one for menus and lit rooms, one for the dark, and one that
// rises when the spirit is close. They load after the game has opened, and the game plays on without them.
export const TRACKS={still:{every:45,fade:3},dark:{every:90,fade:6},close:{every:44.651,fade:1.2}}; // seconds between passes, and how long they overlap
// How loud each piece is in each part of the night, from 0 to 1. Pure, so the tests can read it.
export function mix({night=false,lights=true,dread=0,phase=''}={}){
 if(!night)return{still:.8,dark:0,close:0};
 if(phase==='over')return{still:.7,dark:0,close:0};
 if(lights)return{still:phase==='meet'||phase==='verdict'?.42:.3,dark:0,close:0};
 const near=Math.max(0,Math.min(1,(dread-1)/6));return{still:0,dark:.62-.22*near,close:near*.85};
}
export class Music{
 constructor(ctx,out){this.ctx=ctx;this.tracks=new Map();const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=9000;this.duck=ctx.createGain();this.duck.connect(low).connect(out);}
 async load(names=Object.keys(TRACKS)){
  for(const n of names){if(this.tracks.has(n))continue;const t={buffer:null,next:0,quiet:0,level:0,playing:null,gain:this.ctx.createGain()};t.gain.gain.value=0;t.gain.connect(this.duck);this.tracks.set(n,t);
   // A file that is missing on the site comes back as the home page, so look at what was sent.
   try{const r=await fetch(new URL(`../music/${n}.mp3`,import.meta.url));if(!r.ok||!/audio/.test(r.headers.get('content-type')??''))throw Error('no music');t.buffer=await this.decode(await r.arrayBuffer());}catch{t.failed=true;}}
 }
 // Half the usual sample rate is plenty for these, and takes half the memory on a phone.
 async decode(data){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;try{return await new O(2,1,24000).decodeAudioData(data.slice(0));}catch{return this.ctx.decodeAudioData(data);}}
 has(n){return!!this.tracks.get(n)?.buffer;}
 pass(name,t){const c=this.ctx,{every,fade}=TRACKS[name],s=c.createBufferSource(),g=c.createGain(),at=Math.max(c.currentTime+.03,t.next),len=Math.min(t.buffer.duration,every+fade);s.buffer=t.buffer;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+fade);g.gain.setValueAtTime(1,at+len-fade);g.gain.linearRampToValueAtTime(0,at+len);s.connect(g).connect(t.gain);s.start(at,0,len);t.playing=s;t.next=at+every;}
 // Called every frame. Voices come first: the music steps back while somebody is speaking.
 update(levels,talking){
  const now=this.ctx.currentTime;if(talking!==this.talking){this.talking=talking;this.duck.gain.setTargetAtTime(talking?.38:1,now,talking?.12:.9);}
  for(const [n,t]of this.tracks){if(!t.buffer)continue;const v=levels[n]??0;if(Math.abs(v-t.level)>.004||v===0&&t.level){t.gain.gain.setTargetAtTime(v,now,v<t.level?1.1:n==='close'?.7:1.6);t.level=v;}
   if(v>0){t.quiet=now+7;if(now>t.next-.25)this.pass(n,t);}else if(t.playing&&now>t.quiet){t.playing.stop();t.playing=null;t.next=0;}}
 }
}
