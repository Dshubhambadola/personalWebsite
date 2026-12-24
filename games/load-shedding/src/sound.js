// Every sound except the music is made here, from noise and oscillators.
import {wallsBetween} from './shared/house.js?v=c4be09a9';
import {place} from './voice.js?v=c4be09a9';
import {Music,mix} from './music.js?v=c4be09a9';
export class Sound{
 // Phones get the cheaper kind of stereo and a shorter echo, which keeps voices from crackling, and louder voices.
 constructor(){this.small=matchMedia('(pointer:coarse)').matches;this.pan=this.small?'equalpower':'HRTF';this.ctx=null;this.levels={master:.8,voice:1,effects:.9,music:.7,rain:.4};this.beat=0;this.nextHouse=9;this.nextDrip=2;this.nextBreath=0;this.me={x:15,z:9};}
 async wake(){
  if(!this.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;const c=this.ctx=new C({latencyHint:this.small?'balanced':'interactive'});
   this.master=c.createGain();const limit=c.createDynamicsCompressor();limit.threshold.value=-9;limit.ratio.value=9;limit.attack.value=.003;this.master.connect(limit).connect(c.destination);this.fx=c.createGain();this.voices=c.createGain();this.fx.connect(this.master);this.voices.connect(this.master);this.tunes=c.createGain();this.tunes.connect(this.master);this.music=new Music(c,this.tunes);
   const n=c.sampleRate*2;this.noise=c.createBuffer(1,n,c.sampleRate);const d=this.noise.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
   const sides=this.small?1:2,len=c.sampleRate*(this.small?.7:1.5)|0,ir=c.createBuffer(sides,len,c.sampleRate);for(let k=0;k<sides;k++){const a=ir.getChannelData(k);for(let i=0;i<len;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.4)*(i<700?i/700:1);}this.hall=c.createConvolver();this.hall.buffer=ir;const wet=c.createGain();wet.gain.value=.75;this.hall.connect(wet).connect(this.voices);this.hallFx=c.createConvolver();this.hallFx.buffer=ir;const w2=c.createGain();w2.gain.value=.5;this.hallFx.connect(w2).connect(this.fx);
   this.beds();this.setLevels(this.levels);this.music.load();}
  await this.rouse();return this.ctx;
 }
 // Phones stop the sound for calls, other apps and a locked screen, and some never start it again by themselves.
 async rouse(){if(this.ctx&&this.ctx.state!=='running'&&this.ctx.state!=='closed')await this.ctx.resume().catch(()=>{});}
 setLevels(l){Object.assign(this.levels,l);if(!this.ctx)return;const t=this.ctx.currentTime;this.master.gain.setTargetAtTime(this.levels.master,t,.03);this.fx.gain.setTargetAtTime(this.levels.effects,t,.03);this.tunes.gain.setTargetAtTime(this.levels.music*.62,t,.03);this.voices.gain.setTargetAtTime(this.levels.voice*(this.small?1.9:1.25),t,.03);}
 loop(rate=1){const s=this.ctx.createBufferSource();s.buffer=this.noise;s.loop=true;s.playbackRate.value=rate;s.start(0,Math.random()*2);return s;}
 filter(type,f,q=.7){const b=this.ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b;}
 beds(){
  const c=this.ctx,g=()=>{const x=c.createGain();x.gain.value=0;x.connect(this.fx);return x;};
  // Rain a long way up, over the roof: soft and low, and it comes and goes. The drips are separate (see drip).
  this.rain=g();this.rainTone=this.filter('lowpass',800);const hp=this.filter('highpass',160),gust=c.createGain();gust.gain.value=.75;this.loop(.7).connect(hp).connect(this.rainTone).connect(gust).connect(this.rain);const sway=c.createOscillator(),sg=c.createGain();sway.frequency.value=.045;sg.gain.value=.25;sway.connect(sg).connect(gust.gain);sway.start();
  this.hum=g();for(const [f,v]of[[100,.5],[200,.22],[300,.12],[700,.03]]){const o=c.createOscillator(),q=c.createGain();o.type=f>250?'sawtooth':'sine';o.frequency.value=f;q.gain.value=v;o.connect(q).connect(this.hum);o.start();}
  // A tanpura that is not quite in tune with itself.
  this.drone=g();const low=this.droneTone=this.filter('lowpass',260,3);low.connect(this.drone);for(const [f,v]of[[55,.5],[55.6,.45],[82.1,.28],[110.7,.2],[58.4,.18]]){const o=c.createOscillator(),q=c.createGain();o.type='sawtooth';o.frequency.value=f;q.gain.value=v*.5;o.connect(q).connect(low);o.start();const l=c.createOscillator(),lg=c.createGain();l.frequency.value=.03+Math.random()*.07;lg.gain.value=f*.006;l.connect(lg).connect(o.frequency);l.start();}
  this.dreadBed=g();const b=this.filter('bandpass',340,7);this.loop(.35).connect(b).connect(this.dreadBed);const wob=c.createOscillator(),wg=c.createGain();wob.frequency.value=.21;wg.gain.value=130;wob.connect(wg).connect(b.frequency);wob.start();
 }
 // A place in the house for one sound; walls dull it just as they do voices.
 at(x,z,{range=16,wet=.25}={}){
  const c=this.ctx,out=c.createGain();if(x==null){out.connect(this.fx);return out;}const d=Math.hypot(x-this.me.x,z-this.me.z),n=Math.min(3,wallsBetween(this.me.x,this.me.z,x,z)),f=Math.max(0,1-d/range);out.gain.value=f*f*[1,.55,.32,.2][n]*1.2;const low=this.filter('lowpass',[14000,1500,800,500][n]);const p=c.createPanner();p.panningModel=this.pan;p.rolloffFactor=0;place(p,x,1,z,c.currentTime);if(p.positionX){p.positionX.value=x;p.positionY.value=1;p.positionZ.value=z;}out.connect(low).connect(p).connect(this.fx);const w=c.createGain();w.gain.value=wet;low.connect(w).connect(this.hallFx);return out;
 }
 burst(out,{type='bandpass',f=900,to,q=1,len=.1,vol=.5,when=0,attack=.002,rate=1}){const c=this.ctx,t=c.currentTime+when,s=c.createBufferSource(),b=this.filter(type,f,q),g=c.createGain();s.buffer=this.noise;s.loop=true;s.playbackRate.value=rate;if(to)b.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(g).connect(out);s.start(t,Math.random()*1.5,len+.05);}
 note(out,{type='sine',f=220,to,len=.3,vol=.3,when=0,attack=.004}){const c=this.ctx,t=c.currentTime+when,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(out);o.start(t);o.stop(t+len+.05);}
 play(k,x,z,o={}){if(!this.ctx||this.ctx.state!=='running')return;const out=this.at(x,z,o);({
  step:()=>{const v=(o.run?.34:.17)*(o.own?.6:1),w=o.wet2;this.burst(out,{type:'lowpass',f:o.run?340:240,len:.09,vol:v*1.5});this.burst(out,{f:w?2600:1500,q:.7,len:.05,vol:v*(w?.6:.3),when:.012});},
  search:()=>{for(let i=0;i<4;i++)this.burst(out,{f:900+Math.random()*2200,q:1.4,len:.07+Math.random()*.1,vol:.15,when:i*.09});},rustle:()=>this.burst(out,{f:700+Math.random()*2600,q:1.2,len:.12,vol:.11,attack:.03}),
  drawer:()=>{this.burst(out,{type:'lowpass',f:420,to:900,len:.22,vol:.3,attack:.05});this.burst(out,{type:'lowpass',f:260,len:.1,vol:.6,when:.2});},
  got:()=>{this.note(out,{f:520,len:.35,vol:.13});this.note(out,{f:780,len:.5,vol:.11,when:.09});},nothing:()=>this.note(out,{f:150,to:110,len:.2,vol:.14,type:'triangle'}),
  fuse:()=>{this.burst(out,{type:'highpass',f:2500,len:.05,vol:.5});this.burst(out,{type:'lowpass',f:500,len:.12,vol:.7,when:.03});this.note(out,{type:'sawtooth',f:100,len:.8,vol:.09,when:.05,attack:.2});this.note(out,{f:660,len:.7,vol:.1,when:.15});},
  pulled:()=>{this.burst(out,{type:'highpass',f:3200,len:.09,vol:.5});this.note(out,{type:'sawtooth',f:140,to:40,len:.5,vol:.16});},
  cut:()=>{this.burst(out,{type:'lowpass',f:220,len:.35,vol:1});this.burst(out,{type:'highpass',f:2600,len:.06,vol:.4});this.note(out,{type:'sawtooth',f:200,to:22,len:1.9,vol:.2});this.note(out,{f:48,to:30,len:3,vol:.5,attack:.05});},
  lights:()=>{for(const w of[0,.32,.5,.92]){this.burst(out,{type:'lowpass',f:700,len:.06,vol:.6,when:w});this.note(out,{type:'square',f:100,len:.12,vol:.06,when:w});}},
  thunder:()=>{const v=o.vol??1;this.burst(out,{type:'lowpass',f:190,to:50,len:3.4,vol:.9*v,attack:.07,rate:.5});this.burst(out,{type:'lowpass',f:520,to:90,len:1.1,vol:.45*v,attack:.02,rate:.7});},
  scream:()=>{const c=this.ctx,t=c.currentTime,s=c.createOscillator(),s2=c.createOscillator(),g=c.createGain(),f1=this.filter('bandpass',1150,5),f2=this.filter('bandpass',2700,6),m=c.createGain();for(const [q,d]of[[s,0],[s2,17]]){q.type='sawtooth';q.frequency.setValueAtTime(420+d,t);q.frequency.linearRampToValueAtTime(940+d,t+.13);q.frequency.linearRampToValueAtTime(820+d,t+.7);q.frequency.exponentialRampToValueAtTime(190,t+1.35);q.connect(m);q.start(t);q.stop(t+1.4);}const l=c.createOscillator(),lg=c.createGain();l.frequency.value=31;lg.gain.value=42;l.connect(lg);lg.connect(s.frequency);lg.connect(s2.frequency);l.start(t);l.stop(t+1.4);m.connect(f1).connect(g);m.connect(f2).connect(g);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(1.5,t+.05);g.gain.setValueAtTime(1.3,t+.75);g.gain.exponentialRampToValueAtTime(.0001,t+1.35);g.connect(out);this.burst(out,{f:2300,q:1,len:1,vol:.3,attack:.04});},
  scare:()=>{const c=this.ctx,q=c.currentTime,g=c.createGain(),l=c.createOscillator(),lg=c.createGain();l.frequency.value=23;lg.gain.value=.4;g.gain.value=.6;l.connect(lg).connect(g.gain);g.connect(out);l.start(q);l.stop(q+1.9);
   for(const f of[1180,1251,1330,1487,2090])this.note(g,{type:'sawtooth',f:f*.8,to:f*1.22,len:1.7,vol:.085,attack:.012});for(const f of[92,97,184,391])this.note(out,{type:'sawtooth',f,to:f*.6,len:1.7,vol:.17});this.burst(out,{f:1700,q:.5,len:1.2,vol:1});this.burst(out,{type:'highpass',f:3000,len:.5,vol:.35});this.note(out,{f:46,to:26,len:2.3,vol:1});},
  // One soft anklet step: a handful of tiny bells that never land together.
  payal:()=>{const v=o.vol??.05;for(let i=0;i<7;i++){const f=3600+Math.random()*3900;this.note(out,{f,len:.07+Math.random()*.16,vol:v*(.4+Math.random()*.6),when:Math.random()*.085,attack:.001});}this.burst(out,{type:'lowpass',f:210,len:.07,vol:v*2});},
  // Somebody humming an old lullaby two rooms away, sliding between the notes of raga Bhairav.
  hum:()=>{const c=this.ctx,q=c.currentTime,s=c.createOscillator(),s2=c.createOscillator(),e=c.createGain(),f1=this.filter('lowpass',620,2),f2=this.filter('bandpass',260,1.4),vib=c.createOscillator(),vg=c.createGain(),tunes=[[0,1,0,-1,0,4,1,0],[7,8,7,5,4,1,0],[0,4,5,7,8,7,5,4],[12,11,8,7,8,5,4,1,0]],tune=tunes[Math.floor(Math.random()*tunes.length)],root=247;s.type='triangle';s2.type='sawtooth';vib.frequency.value=4.7;vg.gain.value=4;vib.connect(vg);vg.connect(s.frequency);vg.connect(s2.frequency);let w=0;e.gain.setValueAtTime(.0001,q);
   tune.forEach((n,i)=>{const f=root*2**(n/12),len=.62+Math.random()*.5+(i===tune.length-1?1.1:0);for(const x of[s,s2])i?x.frequency.setTargetAtTime(f,q+w,.075):x.frequency.setValueAtTime(f,q);e.gain.setTargetAtTime(1,q+w,.09);e.gain.setTargetAtTime(.45,q+w+len*.7,.1);w+=len;});e.gain.setTargetAtTime(.0001,q+w-.4,.3);const mixd=c.createGain();mixd.gain.value=.12;s2.connect(mixd);s.connect(e);mixd.connect(e);const v=c.createGain();v.gain.value=o.vol??.2;e.connect(f1).connect(v);e.connect(f2).connect(v);v.connect(out);for(const x of[s,s2,vib]){x.start(q);x.stop(q+w+1.5);}},
  // Old wood taking somebody's weight.
  creak:()=>{const c=this.ctx,q=c.currentTime,s=c.createOscillator(),b=this.filter('bandpass',820,5),b2=this.filter('bandpass',1700,7),g=c.createGain(),len=.7+Math.random()*.8;s.type='sawtooth';let f=70+Math.random()*50;for(let k=0;k<len;k+=.045){f*=.93+Math.random()*.17;s.frequency.setValueAtTime(Math.max(40,Math.min(210,f)),q+k);g.gain.setValueAtTime((o.vol??.3)*(.25+Math.random()*.75)*Math.sin(Math.PI*k/len),q+k);}g.gain.setValueAtTime(0,q+len);s.connect(b).connect(g);s.connect(b2).connect(g);g.connect(out);s.start(q);s.stop(q+len+.05);},
  // A dog somewhere over the wall that knows.
  dog:()=>{const c=this.ctx,q=c.currentTime,s=c.createOscillator(),b=this.filter('lowpass',880,3),g=c.createGain();s.type='sawtooth';for(const [k,f]of[[0,260],[.35,470],[1.1,505],[2,430],[2.7,250]])k?s.frequency.linearRampToValueAtTime(f,q+k):s.frequency.setValueAtTime(f,q);g.gain.setValueAtTime(.0001,q);g.gain.linearRampToValueAtTime(o.vol??.05,q+.5);g.gain.setValueAtTime(o.vol??.05,q+1.8);g.gain.exponentialRampToValueAtTime(.0001,q+2.8);s.connect(b).connect(g).connect(out);s.start(q);s.stop(q+2.9);},
  groan:()=>{this.note(out,{f:66,to:43,len:3.2,vol:.3,attack:.9});this.burst(out,{f:230,to:120,q:6,len:2.6,vol:.35,attack:.8,rate:.4});},
  shut:()=>{this.burst(out,{type:'lowpass',f:300,len:.22,vol:.9});this.note(out,{f:74,to:46,len:.3,vol:.6});this.burst(out,{f:1500,q:3,len:.05,vol:.2,when:.03});},
  drip:()=>{const f=700+Math.random()*900;this.note(out,{f,to:f*1.9,len:.05,vol:.09});this.note(out,{f:f*.7,to:f*1.2,len:.09,vol:.05,when:.045});},
  sigh:()=>{this.burst(out,{f:1250,to:820,q:1.6,len:.62,vol:.13,attack:.26});this.burst(out,{f:760,to:480,q:1.4,len:.8,vol:.15,attack:.2,when:.78});},
  gone:()=>{this.burst(out,{f:300,to:2400,q:2,len:.5,vol:.22,attack:.4});this.note(out,{f:58,to:32,len:1.1,vol:.45,attack:.02});},
  hush:()=>{this.note(out,{f:70,to:34,len:2.4,vol:.5,attack:.2});this.burst(out,{f:500,to:160,len:1.8,vol:.25,attack:.3});},
  knock:()=>{for(let i=0;i<3;i++){this.burst(out,{type:'lowpass',f:260,len:.12,vol:1.3,when:i*.19});this.note(out,{f:88,len:.12,vol:.6,when:i*.19});}for(let i=0;i<9;i++)this.burst(out,{f:2100,q:3,len:.03,vol:.16,when:.6+i*.045});},
  charm:()=>{this.burst(out,{type:'highpass',f:1800,len:.9,vol:.6});this.note(out,{f:1400,to:2600,len:.8,vol:.16});this.note(out,{f:933,to:1866,len:1,vol:.14});},
  lamp:()=>{this.burst(out,{f:3200,q:.8,len:.35,vol:.4});this.bell(out,.2);},bell:()=>this.bell(out,.34),tick:()=>this.burst(out,{f:3000,q:5,len:.025,vol:.3}),vote:()=>{this.burst(out,{type:'lowpass',f:700,len:.06,vol:.5});},ui:()=>this.burst(out,{f:1800,q:2,len:.03,vol:.13}),
  good:()=>{[220,277,330,440,554].forEach((f,i)=>this.note(out,{type:'triangle',f,len:3,vol:.13,when:i*.16,attack:.05}));this.bell(out,.3);},bad:()=>{for(const f of[55,58.3,82,87])this.note(out,{type:'sawtooth',f,to:f*.8,len:4.5,vol:.13,attack:.3});this.burst(out,{type:'lowpass',f:300,to:60,len:3.5,vol:.5,attack:.2});},
  whisper:()=>{let w=0;for(let i=0;i<9;i++){const l=.08+Math.random()*.17,f=[620,880,1250,1900,2300][Math.floor(Math.random()*5)];this.burst(out,{f,to:f*(.8+Math.random()*.5),q:7,len:l,vol:.42,attack:.03,when:w});this.burst(out,{f:2700+Math.random()*1900,q:4,len:l*.7,vol:.16,attack:.02,when:w});w+=l*(.75+Math.random()*.5);}},heart:()=>{const v=o.vol??.5;this.note(out,{f:62,to:38,len:.16,vol:v});this.note(out,{f:54,to:34,len:.18,vol:v*.75,when:.2});}
 })[k]?.();}
 bell(out,v){for(const [f,a,l]of[[523,1,3],[1046,.5,2.2],[1570,.38,1.5],[2230,.22,1],[2890,.12,.7]])this.note(out,{f:f*1.21,len:l,vol:v*a*.5});}
 update(dt,s){
  this.me=s.me;const c=this.ctx;if(!c)return;const t=c.currentTime,l=c.listener,fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw);if(l.positionX){for(const [p,v]of[[l.positionX,s.me.x],[l.positionY,1.55],[l.positionZ,s.me.z],[l.forwardX,fx],[l.forwardY,0],[l.forwardZ,fz],[l.upX,0],[l.upY,1],[l.upZ,0]])p.setTargetAtTime(v,t,.02);}else{l.setPosition(s.me.x,1.55,s.me.z);l.setOrientation(fx,0,fz,0,1,0);}
  const dx=Math.max(8-s.me.x,0,s.me.x-22),dz=Math.max(8-s.me.z,0,s.me.z-14),o=Math.hypot(dx,dz),room=!'hc'.includes(s.room),wet=this.levels.rain*2.5;this.rain.gain.setTargetAtTime((room?.012:.034)*wet*Math.max(.3,1-o*.12),t,.4);this.rainTone.frequency.setTargetAtTime(room?320:950,t,.4);
  this.hum.gain.setTargetAtTime(s.lights?.014:0,t,.05);this.drone.gain.setTargetAtTime((s.quiet?.035:s.dark?.085+s.dread*.012:.018)*(this.music.has(s.dark?'dark':'still')?.35:1),t,.8);this.droneTone.frequency.setTargetAtTime(170+s.dread*60,t,.5);this.dreadBed.gain.setTargetAtTime(s.dread*.028,t,.3);
  if(s.dread>1){this.beat-=dt;if(this.beat<=0){this.beat=1.15-s.dread*.078;this.play('heart',null,null,{vol:.16+s.dread*.055});}}
  this.music.update(mix({night:!s.quiet,lights:!s.dark,dread:s.dread,phase:s.phase}),!!s.talking);if(!s.still)this.house(dt,s,wet);
 }
 // The building's own noises. They are only for you, they are never where the spirit is, and they mean nothing.
 house(dt,s,wet){
  const near=(a,b)=>{const q=Math.random()*6.283,d=a+Math.random()*(b-a);return[Math.max(1,Math.min(29,s.me.x+Math.sin(q)*d)),Math.max(1,Math.min(21,s.me.z+Math.cos(q)*d))];};
  if((this.nextDrip-=dt)<0){this.nextDrip=.5+Math.random()*2.6;if(wet>.02)this.play('drip',9+Math.random()*12,9+Math.random()*4,{range:13,wet:.5});}
  if(s.dark&&(s.dread>=5||s.tired)&&(this.nextBreath-=dt)<0){this.nextBreath=s.tired?1.7:2.5;this.play('sigh');}
  if((this.nextHouse-=dt)>0)return;this.nextHouse=s.dark?5+Math.random()*7:11+Math.random()*16;const r=Math.random(),[x,z]=near(5,10);
  if(!s.dark){r<.4?this.play('creak',x,z,{range:18,wet:.5,vol:.16}):r<.6?this.play('dog',null,null,{vol:.016}):r<.8?this.play('groan',x,z,{range:22,wet:.6}):this.play('shut',x,z,{range:20,wet:.8});return;}
  if(r<.3){const [a,b]=near(4,8),steps=4+Math.floor(Math.random()*5);for(let i=0;i<steps;i++)setTimeout(()=>this.play('payal',x+(a-x)*i/steps,z+(b-z)*i/steps,{range:20,wet:.7,vol:.075}),i*560+(i%2)*110);}
  else if(r<.48)this.play('hum',x,z,{range:24,wet:.9,vol:.34});else if(r<.68)this.play('creak',x,z,{range:18,wet:.6,vol:.34});else if(r<.78)this.play('dog',null,null,{vol:.03});else if(r<.9)this.play('groan',x,z,{range:22,wet:.7});else this.play('shut',x,z,{range:22,wet:.9});
 }
}
