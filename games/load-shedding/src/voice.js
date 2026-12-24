// Voice chat. Every pair of players has a direct, encrypted call; the room server only passes along the notes that
// set it up. Each voice is then placed where its owner stands, dulled by the walls between you, and lost with
// distance. The dead can hear the living, but their own microphone is never sent to anyone alive.
import {here} from './here.js?v=7f2a83a0';
const STUN=[{urls:'stun:stun.cloudflare.com:3478'}],now=()=>performance.now();
// Browsers refuse port 53, and waiting for it only slows a call down.
export const usable=servers=>[servers].flat().filter(s=>s?.urls).map(s=>({...s,urls:[s.urls].flat().filter(u=>!/:53(\?|$)/.test(u))})).filter(s=>s.urls.length);
// How long to wait before trying a broken call again. It never gives up: a phone may be back on Wi-Fi in a minute.
export const patience=tries=>Math.min(8000,300*2**tries);
export const SLOW=12_000;
export class Voice{
 constructor(sound,send,changed){this.sound=sound;this.send=send;this.changed=changed;this.peers=new Map();this.ice=STUN;this.me=-1;this.mic=null;this.open=true;this.talking=false;this.pushToTalk=false;this.held=false;this.haunting=false;this.muted=new Set();this.state='off';this.level=0;}
 get supported(){return!!(navigator.mediaDevices?.getUserMedia&&window.RTCPeerConnection);}
 relays(servers){const s=usable(servers);if(s.length)this.ice=s;}
 // A call that has had time to connect and has not. Usually one of the two networks blocks direct calls.
 trouble(seat){const p=this.peers.get(seat);return!!p&&p.pc.connectionState!=='connected'&&now()-p.since>=SLOW;}
 async start(){
  if(this.mic)return true;if(!this.supported){this.set('unsupported');return false;}this.set('asking');
  if(navigator.audioSession)try{navigator.audioSession.type='play-and-record';}catch{}
  try{this.mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});}catch(e){this.set(e.name==='NotAllowedError'?'blocked':'missing');return false;}
  const c=await this.sound.wake();this.mic.getAudioTracks()[0].addEventListener('ended',()=>this.stop('missing'));
  const src=c.createMediaStreamSource(this.mic),cut=c.createBiquadFilter();cut.type='highpass';cut.frequency.value=90;this.meter=c.createAnalyser();this.meter.fftSize=512;this.plain=c.createGain();this.cursed=c.createGain();this.cursed.gain.value=0;this.out=c.createMediaStreamDestination();
  src.connect(cut);cut.connect(this.meter);cut.connect(this.plain).connect(this.out);this.source=src;this.cut=cut;haunted(c,cut).connect(this.cursed);this.track=this.out.stream.getAudioTracks()[0];this.set('on');this.gate();this.send({t:'mic',on:this.live});for(const p of this.peers.values())this.feed(p);return true;
 }
 stop(why='off'){this.mic?.getTracks().forEach(t=>t.stop());this.source?.disconnect();this.mic=this.track=this.source=null;for(const p of this.peers.values())this.feed(p);this.set(why);this.send({t:'mic',on:false});}
 set(s){this.state=s;this.changed();}
 get live(){return!!this.mic&&this.open;}
 toggle(){if(!this.mic){this.start();return;}this.open=!this.open;this.gate();this.send({t:'mic',on:this.live});this.changed();}
 gate(){if(!this.mic)return;const c=this.sound.ctx,on=this.open&&(!this.pushToTalk||this.held),t=c.currentTime;this.plain.gain.setTargetAtTime(on&&!this.haunting?1:0,t,.015);this.cursed.gain.setTargetAtTime(this.open&&this.haunting?1.7:0,t,.03);
  // The second voice is costly to make, so it only runs while it is needed.
  clearTimeout(this.hush);if(this.haunting)this.cursed.connect(this.out);else{const x=this.cursed;this.hush=setTimeout(()=>x.disconnect(),300);}}
 hold(on){if(this.held!==on){this.held=on;this.gate();}}
 haunt(on){if(this.haunting!==on){this.haunting=on;this.gate();}}
 // Keep one call per connected friend. "vid" changes when somebody reconnects, which means calling again.
 room(view){
  this.me=view.you;const mine=view.seats[view.you]?.vid,want=new Map();view.seats.forEach((s,i)=>{if(s&&!s.bot&&s.on&&i!==view.you&&s.vid)want.set(i,s.vid);});
  for(const [i,p]of this.peers)if(want.get(i)!==p.vid||p.mine!==mine)this.drop(i);
  if(this.supported)for(const [i,vid]of want)if(!this.peers.has(i))this.call(i,vid,mine);
 }
 call(seat,vid,mine){
  const pc=new RTCPeerConnection({iceServers:this.ice,bundlePolicy:'max-bundle'}),p={seat,vid,mine,pc,caller:this.me<seat,waiting:[],sender:null,ear:true,tries:0,level:0,since:now()};this.peers.set(seat,p);p.check=setTimeout(()=>this.changed(),SLOW+100);const send=d=>this.send({t:'rtc',to:seat,vid,d});p.say=send;
  pc.onicecandidate=e=>{if(e.candidate)send({ice:e.candidate.toJSON()});};pc.ontrack=e=>this.receive(p,e.track);
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='connected'){p.tries=0;p.good=true;}else if(p.good){p.good=false;p.since=now();clearTimeout(p.check);p.check=setTimeout(()=>this.changed(),SLOW+100);}this.changed();if(pc.connectionState==='failed')this.retry(p);if(pc.connectionState==='disconnected'){clearTimeout(p.timer);p.timer=setTimeout(()=>{if(pc.connectionState==='disconnected')this.retry(p);},2500);}};
  if(p.caller){p.sender=pc.addTransceiver('audio',{direction:'sendrecv'}).sender;this.feed(p);this.offer(p);}
 }
 async offer(p,restart=false){try{await p.pc.setLocalDescription(await p.pc.createOffer({iceRestart:restart}));p.say({sdp:{type:'offer',sdp:p.pc.localDescription.sdp}});}catch(e){console.warn('Voice offer failed',e.name);}}
 retry(p){if(this.peers.get(p.seat)!==p||p.waits)return;p.waits=setTimeout(()=>{p.waits=null;if(this.peers.get(p.seat)!==p||p.pc.connectionState==='connected')return;if(p.caller)this.offer(p,true);else p.say({again:1});},patience(p.tries++));}
 // Back from another app, or from Wi-Fi to mobile data: mend whatever broke in the meantime.
 mend(){for(const p of this.peers.values())if(['failed','disconnected'].includes(p.pc.connectionState)){p.tries=0;this.retry(p);}}
 async signal(m){
  const p=this.peers.get(m.from);if(!p||p.vid!==m.vid)return;const d=m.d,pc=p.pc;
  try{
   if(d.again&&p.caller)this.retry(p);
   else if(d.sdp?.type==='offer'&&!p.caller){await pc.setRemoteDescription(d.sdp);const t=pc.getTransceivers()[0];if(t){t.direction='sendrecv';p.sender=t.sender;p.fed=undefined;await this.feed(p);}await pc.setLocalDescription(await pc.createAnswer());p.say({sdp:{type:'answer',sdp:pc.localDescription.sdp}});await this.flush(p);}
   else if(d.sdp?.type==='answer'&&p.caller&&pc.signalingState==='have-local-offer'){await pc.setRemoteDescription(d.sdp);await this.flush(p);}
   else if(d.ice){if(pc.remoteDescription)await pc.addIceCandidate(d.ice);else p.waiting.push(d.ice);}
  }catch(e){console.warn('Voice set-up problem',e.name);}
 }
 async flush(p){for(const c of p.waiting.splice(0))await p.pc.addIceCandidate(c).catch(()=>{});}
 // Send my voice to this person only if they may hear it.
 async feed(p){const t=p.ear?this.track??null:null;if(!p.sender||p.fed===t)return;p.fed=t;try{await p.sender.replaceTrack(t);}catch{}}
 receive(p,track){
  const c=this.sound.ctx;if(!c)return;const stream=new MediaStream([track]);
  // Chrome only lets a remote voice into the sound graph while some element is playing it.
  p.tap=new Audio();p.tap.muted=true;p.tap.srcObject=stream;p.tap.play().catch(()=>{});
  p.src=c.createMediaStreamSource(stream);p.meter=c.createAnalyser();p.meter.fftSize=512;p.tone=c.createBiquadFilter();p.tone.type='lowpass';p.tone.frequency.value=9000;p.gain=c.createGain();p.gain.gain.value=0;p.pan=c.createPanner();p.pan.panningModel=this.sound.pan;p.pan.distanceModel='linear';p.pan.rolloffFactor=0;p.flat=c.createGain();p.flat.gain.value=0;p.room=c.createGain();p.room.gain.value=0;
  p.src.connect(p.meter);p.src.connect(p.tone);p.tone.connect(p.gain).connect(p.pan).connect(this.sound.voices);p.tone.connect(p.flat).connect(this.sound.voices);p.gain.connect(p.room).connect(this.sound.hall);
 }
 drop(i){const p=this.peers.get(i);if(!p)return;this.peers.delete(i);clearTimeout(p.timer);clearTimeout(p.check);clearTimeout(p.waits);p.pc.onconnectionstatechange=p.pc.onicecandidate=p.pc.ontrack=null;p.pc.close();for(const n of[p.src,p.tone,p.gain,p.pan,p.flat,p.room])n?.disconnect();if(p.tap){p.tap.pause();p.tap.srcObject=null;}}
 status(seat){const p=this.peers.get(seat);return p?p.pc.connectionState:'none';}
 // Called every frame. where(seat) gives {x,z,mode,ear}: "near" is placed in the house, "flat" is clear and close, "none" is silent.
 update(where,me,dark){
  const c=this.sound.ctx;if(!c)return;const t=c.currentTime;this.level=this.live?loud(this.meter):0;this.talking=this.level>.035&&(!this.pushToTalk||this.held||this.haunting);
  for(const p of this.peers.values()){
   const w=where(p.seat);if(p.ear!==w.ear){p.ear=w.ear;}this.feed(p);if(!p.gain)continue;p.level=loud(p.meter);const off=this.muted.has(p.seat)||w.mode==='none';let near=0,flat=0,tone=9000,echo=0;
   if(!off&&w.mode==='flat')flat=1;
   if(!off&&w.mode==='near'){const d=Math.hypot(w.x-me.x,w.z-me.z),cave=here.under(me.x,me.z)&&here.under(w.x,w.z),reach=(dark?13:15)*(cave?1.45:1),n=Math.min(3,here.wallsBetween(me.x,me.z,w.x,w.z)),fall=Math.max(0,1-d/reach);
    // In a long corridor a voice comes round corners, but as more and more echo: you hear somebody, not where they are.
    near=1.25*fall*fall/(1+d*.12)*(cave?[1,.55,.36,.24]:[1,.5,.26,.14])[n];tone=(cave?[9000,2300,1400,900]:[9000,1100,600,380])[n]*(1-.35*d/reach);echo=cave?Math.min(1.5,.3+d*.06+n*.25):Math.min(.55,.08+d*.035)*(dark?1.5:1)*(here.echo==='cave'?.5:1);place(p.pan,w.x,1.5,w.z,t);}
   p.gain.gain.setTargetAtTime(near,t,.06);p.flat.gain.setTargetAtTime(flat,t,.06);p.tone.frequency.setTargetAtTime(tone,t,.09);p.room.gain.setTargetAtTime(echo,t,.1);
  }
 }
 close(){for(const i of [...this.peers.keys()])this.drop(i);this.mic?.getTracks().forEach(t=>t.stop());this.source?.disconnect();this.mic=this.track=null;this.haunting=false;this.state='off';clearTimeout(this.hush);}
}
const buf=new Float32Array(512);
export function loud(a){if(!a)return 0;a.getFloatTimeDomainData(buf);let s=0;for(let i=0;i<buf.length;i++)s+=buf[i]*buf[i];return Math.sqrt(s/buf.length);}
export function place(p,x,y,z,t){if(p.positionX){p.positionX.setTargetAtTime(x,t,.03);p.positionY.setTargetAtTime(y,t,.03);p.positionZ.setTargetAtTime(z,t,.03);}else p.setPosition(x,y,z);}
// The voice of the thing: pitched down by two sliding delays that take turns, then doubled and shaken.
function haunted(c,input){
 const len=.11,rate=c.sampleRate,n=Math.floor(len*rate),mix=c.createGain(),drop=(ratio,gain)=>{const ramp=c.createBuffer(1,n,rate),win=c.createBuffer(1,n,rate),a=ramp.getChannelData(0),b=win.getChannelData(0);for(let i=0;i<n;i++){a[i]=i/n*len*(1-ratio);b[i]=Math.sin(i/n*Math.PI)**2;}
  for(const off of[0,len/2]){const d=c.createDelay(.2),g=c.createGain();g.gain.value=0;d.delayTime.value=0;for(const [buffer,param]of[[ramp,d.delayTime],[win,g.gain]]){const s=c.createBufferSource();s.buffer=buffer;s.loop=true;s.connect(param);s.start(0,off);}const v=c.createGain();v.gain.value=gain;input.connect(d).connect(g).connect(v).connect(mix);}};
 drop(.66,1);drop(.5,.55);const shake=c.createGain();shake.gain.value=.75;const lfo=c.createOscillator(),amt=c.createGain();lfo.frequency.value=23;amt.gain.value=.25;lfo.connect(amt).connect(shake.gain);lfo.start();const low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=2300;const echo=c.createDelay(.5),back=c.createGain();echo.delayTime.value=.17;back.gain.value=.38;mix.connect(shake).connect(low);low.connect(echo).connect(back).connect(echo);const out=c.createGain();low.connect(out);back.connect(out);return out;
}
