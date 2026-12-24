// Load Shedding. This file runs the visit: menus, the connection, your own body, and what you hear and see.
import {World} from './world.js?v=7f2a83a0';
import {Sound} from './sound.js?v=7f2a83a0';
import {Voice,loud} from './voice.js?v=7f2a83a0';
import {Controls} from './controls.js?v=7f2a83a0';
import {LOOKS} from './people.js?v=7f2a83a0';
import {connect,makeCode,tidyCode} from './net.js?v=7f2a83a0';
import {solo} from './solo.js?v=7f2a83a0';
import {save,put} from './save.js?v=7f2a83a0';
import {here,MAPS,go as moveTo} from './here.js?v=7f2a83a0';
import {RULES,PACE,F_TORCH,F_RUN,F_CHOKED,ITEMS} from './shared/night.js?v=7f2a83a0';
import {goal} from './goals.js?v=7f2a83a0';
import {ease,stride,stroll,Pulse,Track} from './glide.js?v=7f2a83a0';
import {fill,unfill,canFill,filled,awake,guard} from './phone.js?v=7f2a83a0';
import * as ui from './ui.js?v=7f2a83a0';
const $=ui.$,canvas=$('view'),sound=new Sound(),ctl=new Controls(canvas),me={x:15,z:9.2,vx:0,vz:0,pace:0};
let world=null,line=null,room=null,night=null,skew=0,code=null,leaving=false,paused=false,menu='title',torch=false,flags=0,breath=1,dread=0,lampBlue=false,batt=100,holding=null,focus=null,notes={},seen={},chat=[],scare=0,sentAt=0,sentText='',lastPhase='',lastCut=0,stepAt=0,bob=0,fade=1,fadeTo=0,flash=0,thunder=[],others=new Map(),whisperAt=9,goalKey='',goalText='',tellUntil=0,rangAt=-1e9,heeded='',pulse=new Pulse(),sway=0,spectating=false,ticked=0,fps=0,outTill=0,outs=new Map(),press=0,dim=0,helloTill=0;
const voice=new Voice(sound,m=>line?.send(m),()=>{if(menu==='lobby')lobby();else if(menu==='meet')council(true);else if(line&&!line.solo)voiceNews();if(line&&!line.solo)try{voice.live?sessionStorage.setItem('ls-mic',code):sessionStorage.removeItem('ls-mic');}catch{}});voice.pushToTalk=ctl.holdToTalk=save.ptt;let micSaid='',newsAt=0,stuckSaid=new Set();
const nm=i=>(night?ui.called(room?.seats[i]):room?.seats[i]?.name)??'Somebody',kit=()=>({name:save.name,look:save.look,mic:voice.live}),playing=()=>!!night&&night.phase!=='over'&&!!night.you,alive=()=>!!night?.you?.alive,ghost=()=>playing()&&!alive(),isDark=()=>night?.phase==='dark',haunted=()=>isDark()&&!!night.you?.possessed,left=()=>night?Math.max(0,night.ends-(line?.clock?line.clock():Date.now()+skew)):0,live=()=>night?.phase==='lights'||night?.phase==='dark',choked=()=>press>=10&&isDark()&&alive(),out=()=>performance.now()<outTill||choked(),lit=()=>torch&&batt>0&&!out();

// ---- Menus
const nav={create:()=>gate(()=>enter(makeCode(),true)),join:()=>gate(()=>{menu='join';ui.join('',c=>enter(c,false),home);}),solo:()=>gate(()=>{menu='solo';ui.soloSetup(startSolo,home);}),how:()=>{menu='how';ui.how(home);},settings:()=>{menu='settings';ui.settings(home,changed);}};
function gate(then){sound.wake();sound.play('ui');save.warned?then():ui.warning(then);}
function home(){menu='title';history.replaceState(null,'',location.pathname);ui.title(nav);}
function changed(k){if(['master','voice','effects','music','rain'].includes(k))sound.setLevels({[k]:save[k]});if(k==='ptt'){voice.pushToTalk=ctl.holdToTalk=save.ptt;voice.gate();}if(k==='calm')world.calm=save.calm;}
function lobby(){menu='lobby';ui.lobby({view:room,code,voice,go:{kit:()=>line.send({t:'kit',...kit()}),mute:i=>{voice.muted.has(i)?voice.muted.delete(i):voice.muted.add(i);lobby();},mic:()=>voice.toggle(),fill:n=>line.send({t:'fill',n}),map:map=>line.send({t:'map',map}),ready:on=>{if(on)fill();line.send({t:'ready',on});},start:()=>{fill();line.send({t:'start'});},leave,how:()=>{menu='how';ui.how(lobby);},settings:()=>{menu='settings';ui.settings(lobby,changed);}}});}
function enter(c,create){
 code=c;leaving=false;menu='joining';step();awake(true);stuckSaid.clear();ui.busy(create?'Opening the room':'Finding your friends',leave);
 line=connect(c,{create,kit,onMessage:receive,onState(s,why){if(leaving)return;if(s==='open'){history.replaceState(history.state,'','?room='+c);$('toast').classList.remove('on');}else if(s==='reconnecting')ui.toast('Connection lost. Trying to get you back in.',60_000);else if(s==='closed')dropped(why,c);}});
}
const WHY={missing:['Nobody is home','That room is empty or the code is wrong. Check it with your friend, or start a room of your own.'],taken:['That room is in use','Try again to get a new code.'],full:['That room is full','Six people are already in that room.'],version:['Your copy is out of date','Refresh the page to get the latest version of the game, then join again.'],offline:['The online rooms can’t be reached','Check your connection and try again. The solo night works without them.'],lost:['The connection was lost','We tried for a while but couldn’t get you back in. Your friends can carry on; the invite link still works.'],elsewhere:['You opened this room in another tab','Carry on there. This copy has stepped out.']};
function dropped(why,c){stop();const [a,b]=WHY[why]??WHY.offline;menu='problem';ui.problem(a,b,home,'Back to the start',why==='lost'||why==='offline'?ui.h('button',{type:'button',className:'plain',onclick:()=>enter(c,false)},'Try again'):null);}
function stop(){awake(false);leaving=true;line?.close();line=null;voice.close();room=night=null;goalKey='';chat=[];notes={};seen={};others.clear();world.setPeople([]);world.scare(false);scare=0;holding=null;focus=null;paused=false;ctl.enable(false);ctl.free();torch=false;dread=press=0;lastPhase='';fadeTo=0;$('hud').hidden=true;$('touch').hidden=true;$('map').hidden=true;for(const s of world.slippers)s.visible=false;world.setSpots(here.SPOTS.map(()=>0));world.setItem(world.carry,0);}
function leave(){stop();unfill();home();}
// Back, on a phone, opens and closes the menu. Leaving a night takes a button.
const step=guard(()=>{if(!line||leaving)return false;if(ctl.map)ctl.map=false;else if(menu==='pause')resume();else if(live()&&!paused)pause();else ui.toast('Still here. Use the Leave button if you want to go.',2600);return true;});
// What changed about the microphone or the calls, for players who can't see the lobby.
function voiceNews(){
 if(performance.now()<helloTill)return; // who you are tonight comes first; this is asked again a moment later
 const s=voice.live?'on':voice.mic?'quiet':voice.state;if(s!==micSaid){micSaid=s;const said={off:'Your microphone is off. Tap Mic to talk to people near you.',on:voice.pushToTalk?'Hold the Mic button to talk.':'Microphone on. People near you can hear you.',quiet:'Microphone off. Nobody can hear you.',blocked:'Your browser is blocking the microphone. Allow it in the site settings, then tap Mic again.',missing:'No microphone found.',unsupported:ui.MIC.unsupported[1]}[s];if(said&&ctl.touch&&menu==='play'){const ms=s==='off'?4000:s==='blocked'||s==='unsupported'?6000:1900;newsAt=performance.now()+ms;ui.toast(said,ms);return;}}
 if(night&&menu==='play'&&performance.now()>newsAt)room?.seats.forEach((x,i)=>{if(x&&x.on&&!x.bot&&!stuckSaid.has(i)&&voice.trouble(i)){stuckSaid.add(i);ui.toast(`No voice with ${nm(i)}. One of you is on a network that blocks direct calls.`,5200);}});
}
async function startSolo(n,map=here.id){fill();step();awake(true);leaving=false;code=null;room=null;menu='joining';await travel(map,true);if(menu!=='joining')return;line=solo(kit(),n,receive,map);put({nights:save.nights,map});}
// Going to another place. The walls change at once and the picture is built behind a curtain, or behind the lobby's
// card. News of a night that has already begun waits until there is somewhere to stand.
let target=here.id,going=null,held=null;
function travel(id,curtain=false){
 target=id;if(curtain&&(going||world.map!==here||here.id!==id))curtains(true);
 return going??=(async()=>{while(world.map.id!==target){moveTo(target);await world.visit(here);sound.setting();}curtains(false);})().finally(()=>{going=null;const m=held;held=null;if(m&&!leaving)receive(m);});
}
function curtains(on){const b=$('black');if(on){$('loading').textContent=`Walking to ${MAPS[target].title}`;$('bar').hidden=true;b.hidden=false;b.classList.remove('off');}else{b.classList.add('off');b.hidden=true;}}
function pause(){if(!live()||paused||menu==='meet')return;paused=true;ctl.enable(false);ctl.free();line.pause(true);menu='pause';const page=()=>ui.settings(resume,changed,[canFill()&&ui.h('button',{type:'button',className:'plain',onclick:()=>{filled()?unfill(true):fill(true);resume();}},filled()?'Leave full screen':'Full screen'),ui.h('button',{type:'button',className:'plain',onclick:()=>ui.how(page)},'How to play'),ui.h('button',{type:'button',className:'plain',onclick:leave},line.solo?'End this night':'Leave room')]);page();}
// Before your first couple of nights: what you are trying to do, on one card. A solo night waits while you read.
function brief(){menu='brief';ctl.enable(false);ctl.free();if(line.solo){paused=true;line.pause(true);}ui.brief({night,solo:line.solo,who:nm(room.you),go:()=>{fill();sound.play('ui');resume();}});}
function resume(){paused=false;line?.pause(false);phase(true);}

// ---- Messages from the room
function receive(m){
 if(leaving)return;
 if(m.t==='room'&&(m.map??'chawl')!==target)travel(m.map??'chawl');if(m.t==='night'&&(m.map??'chawl')!==target)travel(m.map??'chawl');
 if(going&&(m.t==='night'||m.t==='s'||m.t==='e')){if(m.t==='night'){held=m;travel(target,true);}return;}
 switch(m.t){
  case'ice':voice.relays(m.servers);break;
  case'rtc':voice.signal(m);break;
  case'room':{const was=room?.phase,back=!room&&!line.solo&&micWasOn();room=m;if(!line.solo)voice.room(m);if(back)voice.start();if(m.phase==='lobby'){if(night||was!=='lobby'||menu==='lobby'||menu==='joining'){if(night)calm();if(menu!=='settings')lobby();}}else people();if(m.phase==='play'&&menu==='morning'&&night?.phase==='over')phase(true);break;}
  case'night':{skew=m.now-Date.now();const was=night;night=m;spectating=!m.you;batt=m.you?.batt??0;people();world.setSpots(m.spots);world.setFuses(m.fuses,m.need);world.setItem(world.carry,m.you?.alive?m.you.item:0);m.people.forEach((p,i)=>{const s=world.slippers[i];s.visible=!!p.died&&!p.alive&&m.phase!=='dark';if(p.died)s.position.set(p.died.x,.015,p.died.z);const q=world.people.get(p.seat);if(q)world.setItem(q,p.item);});phase(was?.phase!==m.phase||was?.cut!==m.cut||!was);hud();break;}
  case's':snap(m);break;
  case'fix':me.x=m.x;me.z=m.z;if(m.r!=null){ctl.yaw=m.r;ctl.pitch=0;}break;
  case'e':event(m);break;
  case'say':heard(m.from,ui.said(m.q,nm(m.who)));break;
  case'chat':heard(m.from,m.m);break;
 }
}
function heard(from,text){chat.push({from,text});if(chat.length>60)chat.shift();if(menu==='meet')council();else if(ghost()||menu!=='lobby'&&night?.phase==='verdict')ui.toast(`${nm(from)}: ${text}`,3600);sound.play('tick');}
function calm(){night=null;goalKey='';$('hud').hidden=true;$('touch').hidden=true;ctl.enable(false);ctl.free();world.setPeople([]);others.clear();voice.haunt(false);dread=0;lastPhase='';fadeTo=0;scare=0;world.scare(false);chat=[];for(const s of world.slippers)s.visible=false;world.setSpots(here.SPOTS.map(()=>0));world.setItem(world.carry,0);}
function people(){if(!room||!night)return;world.dress(room.seats[room.you]?.look??0);world.setPeople(night.people.filter(p=>p.seat!==room.you).map(p=>({seat:p.seat,look:room.seats[p.seat]?.look??0,name:nm(p.seat)})));}
function snap(m){dread=m.d;const was=choked();press=m.h??0;if(choked()&&!was&&torch&&batt>0)sound.play('blow',null,null,{vol:.5});lampBlue=!!m.b;if(alive())batt=m.e;const t=pulse.hear(performance.now()),here=new Set();for(const [seat,x,z,r,f,age=0]of m.p){if(seat===room?.you)continue;here.add(seat);let o=others.get(seat);if(!o)others.set(seat,o={x,z,r,f,track:new Track(),speed:0,flick:1});o.f=f;o.track.push(age>140?t:t-age,x,z,r);}for(const k of others.keys())if(!here.has(k))others.delete(k);}
function event(m){
 switch(m.k){
  case'cut':sound.play('cut');if(m.blown)setTimeout(()=>ui.toast('The power cut blew one of your fitted fuses.'),2600);break;
  case'lights':sound.play('lights');sound.play('bell');break;
  case'hold':holding={at:performance.now(),ms:m.ms};sound.play('rustle');break;
  case'found':{holding=null;const it=ITEMS[m.item];world.kick.z=1;sound.play(it?'got':'nothing');ui.toast({'':'Nothing here.',fuse:`A fuse. Take it to ${here.say('M')}.`,battery:'A battery. Your torch is full again.',charm:'A lemon and chilli charm. It saves you once, while you hold it.',matches:`Matches. Light the lamp in ${here.say('P')}.`}[it],it?3600:1300);break;}
  case'search':sound.play('drawer',m.x,m.z,{range:12});break;
  case'fuse':holding=null;sound.play('fuse',m.x,m.z,{range:26});ui.toast('A fuse went in.',1800);break;
  case'pulled':holding=null;sound.play('pulled',m.x,m.z,{range:20});break;
  case'lamp':holding=null;sound.play('lamp',m.x,m.z,{range:24});ui.toast(`Somebody lit the lamp in ${here.say('P')}.`,2600);break;
  case'guarded':ui.toast(m.why==='lamp'?`You can’t take anyone in ${here.say('P')} while the lamp burns.`:'Somebody else can see them. Get them alone.',2400);break;
  case'charm':sound.play('charm',m.x,m.z,{range:26});break;
  case'saved':flash=save.calm?.25:.8;ui.toast(`The charm burned up. It was ${nm(m.by)}.`,6000);break;
  case'burned':flash=save.calm?.25:.8;ui.toast('They were holding a charm. You can’t move for a moment.',RULES.stun);break;
  // Everybody hears the same scream, from nowhere in particular, so it can't tell you who it was. Whoever was taken has just had a fright of their own.
  case'scream':if(scare>0)break;sound.play('scream',null,null,{vol:save.soft?.3:1});if(alive()&&!night.you.possessed)ui.toast('A scream. Somebody has been taken.',4500);break;
  case'blown':outTill=performance.now()+m.ms;sound.play('blow');ui.toast('Something blew the torches out. Get right beside a friend!',m.ms-300);break;
  case'blew':if(!m.hit.length){ui.toast('Nobody is near enough to blow their torch out.',2400);break;}tellUntil=0;outTill=performance.now()+m.ms;outs=new Map(m.hit.map(s=>[s,outTill]));sound.play('blow');ui.toast(`You blew out ${m.hit.length===1?`${nm(m.hit[0])}’s torch`:m.hit.length+' torches'}. Quick: take anyone standing apart.`,m.ms-300);break;
  case'taken':{const o=others.get(m.by);if(o)ctl.yaw=Math.atan2(-(o.x-me.x),-(o.z-me.z));ctl.pitch=0;torch=false;holding=null;$('toast').classList.remove('on');scare=save.soft?2.2:1.5;if(save.soft)sound.play('hush');else{world.scare(true);sound.play('scare');}ctl.release();break;}
  case'knock':world.knock(m.x,m.z);sound.play('knock',m.x,m.z,{range:18,wet:.5});
   if(alive()&&!night.you.locked&&Math.hypot(m.x-me.x,m.z-me.z)<14&&heeded!==night.phase+night.cut){heeded=night.phase+night.cut;ui.toast(night.you.possessed?'A ghost is knocking to give you away. Move.':'A ghost is knocking to warn you. Danger is near that sound.',4200);}break;
  case'verdict':sound.play('vote');break;
  case'over':voice.haunt(false);break;
 }
}
// ---- What each part of the night looks like
function phase(fresh){
 if(!night||paused)return;const n=night,p=n.phase;if(p===lastPhase&&!fresh){if(p==='meet')council(true);return;}
 const first=p!==lastPhase||n.cut!==lastCut;lastPhase=p;lastCut=n.cut;if(first){outTill=0;outs.clear();}$('hud').hidden=p==='over';$('touch').hidden=!(ctl.touch&&(p==='lights'||p==='dark'));document.body.classList.toggle('touching',ctl.touch);
 $('hud').dataset.phase=p;
 if(first&&p==='lights'&&!n.cut&&!spectating&&save.nights<2){torch=false;chat=[];brief();hud();return;}
 if(p==='lights'||p==='dark'){
  menu='play';ui.hide();ctl.enable(true);ctl.lock();if(spectating){ui.toast('A night is in progress. You’ll join the next one.',6000);}
  if(first&&p==='lights'){torch=false;chat=[];if(!n.cut&&n.you){helloTill=performance.now()+3500;ui.toast(`Tonight you are ${nm(room.you)}.`,3400);}}
  // Everybody's torch comes on by itself, the host's too, or the one without would give itself away.
  if(first&&p==='dark'){torch=alive();notes={};seen={};}
 }else if(p==='meet'){if(first){torch=false;remember();chat=[];$('toast').classList.remove('on');sound.play('bell');}ctl.enable(false);ctl.free();menu='meet';council();}
 else if(p==='verdict'){ctl.enable(false);menu='verdict';ui.verdict({night,room});if(first)sound.play(n.verdict.right?'good':n.verdict.who>=0?'hush':'bell');}
 else if(p==='over'){ctl.enable(false);ctl.free();dread=0;voice.haunt(false);if(first){sound.play(n.winner==='living'?'good':'bad');if(n.you){const mine=ui.points(n.people.find(q=>q.seat===n.you.seat).score);put({nights:save.nights+1,wins:save.wins+(n.winner==='living'?1:0),best:Math.max(save.best,mine)});}}setTimeout(()=>{if(night?.phase==='over'){menu='morning';ui.morning({night,room,solo:line.solo,go:{lobby:()=>line.send({t:'lobby'}),leave,again:()=>{const c=night.people.length,map=here.id;stop();startSolo(c,map);}}});}},first?scare>0?2100:900:0);}
 hud();
}
const council=keepScroll=>ui.meeting({night,room,notes,log:chat,keepScroll,mic:ctl.touch&&line&&!line.solo?{on:voice.live,text:micText(),press:()=>ctl.fire(ctl.holdToTalk?'ptt':'mic',true)}:null,go:{vote:v=>{line.send({t:'vote',v});sound.play('vote');},say:(q,who)=>line.send({t:'say',q,who}),chat:m=>line.send({t:'chat',m}),redraw:()=>council(true)}});
// Your own memory of the dark, to help you argue. Only what you really could have seen.
function look(){if(!isDark()||!alive()||night.you.locked)return;for(const [seat,o]of others){const d=Math.hypot(o.x-me.x,o.z-me.z);if(d>(o.f&F_TORCH?11:lit()||night.you.possessed?7:3.5)||!here.sees(me.x,me.z,o.x,o.z))continue;const f=(-(Math.sin(ctl.yaw))*(o.x-me.x)-Math.cos(ctl.yaw)*(o.z-me.z))/Math.max(.1,d);if(f<.55)continue;seen[seat]={room:here.roomAt(o.x,o.z),left:left()};}}
function remember(){notes={};for(const [seat,s]of Object.entries(seen)){const r=here.say(s.room),t=Math.round(s.left/1000);notes[seat]=`Last seen near ${r}, ${t<3?'as the lights came back':t+' seconds before the lights'}.`;}}
// Somebody who refreshed, or arrived in the middle of a night, has not seen the lobby's microphone button.
const micWasOn=()=>{try{return sessionStorage.getItem('ls-mic')===code;}catch{return false;}};
const micText=()=>voice.pushToTalk&&voice.live?'Hold to talk':voice.live?'Mic on':voice.state==='blocked'?'Mic blocked':voice.state==='asking'?'Mic…':'Mic off';
function mics(){
 const b=$('tMic'),t=micText();b.hidden=!line||!!line.solo;if(b.textContent!==t){b.textContent=t;b.classList.toggle('off',!voice.live);}
 const box=$('mic'),text=voice.live?ghost()?'Only ghosts can hear you':voice.pushToTalk&&!voice.held&&!voice.haunting?'Hold V to talk':'Microphone on':{asking:'Waiting for your microphone',blocked:'Microphone blocked by your browser',missing:'No microphone found',unsupported:'No voice in this browser'}[voice.state]??'Turn on microphone';
 box.hidden=!line||!!line.solo;if(box.lastChild.textContent!==text){box.lastChild.textContent=text;box.classList.toggle('off',!voice.live);}
}

// ---- Doing things
const inFront=(x,z,min=.45)=>{const d=Math.hypot(x-me.x,z-me.z);return d<.35||(-Math.sin(ctl.yaw)*(x-me.x)-Math.cos(ctl.yaw)*(z-me.z))/d>min;};
// The nearest living neighbour a knock would reach, leaving out the one it is in.
function near(){let best=null,far=14;for(const [seat,o]of others){const p=night.people.find(q=>q.seat===seat),d=Math.hypot(o.x-me.x,o.z-me.z);if(p?.alive&&seat!==night.spirit&&d<far){far=d;best=seat;}}return best;}
// Why somebody can't be taken where they stand. The room has the last word; this only explains it in advance.
function company(seat){const v=others.get(seat);if(night.lamp&&here.roomAt(v.x,v.z)==='P')return'The lamp protects them';if(v.f&F_CHOKED)return null;const far=performance.now()<(outs.get(seat)??0)?RULES.close:RULES.alone;for(const [i,o]of others)if(i!==seat&&!night.people.find(p=>p.seat===i)?.locked&&Math.hypot(o.x-v.x,o.z-v.z)<=far&&here.sees(o.x,o.z,v.x,v.z))return`${nm(seat)} isn’t alone: ${nm(i)} is too close`;return null;}
function aim(){
 if(!playing()||!live()||paused)return null;if(!alive()){const rest=RULES.knock-(performance.now()-rangAt);if(rest>0)return{info:true,text:`You can knock again in ${Math.ceil(rest/1000)}`};const s=near();return{k:'knock',text:s==null?'Knock (nobody is near enough to hear)':`Knock to warn ${nm(s)}`};}const y=night.you;if(y.locked)return null;
 if(haunted()&&!night.done){let best=null,far=RULES.grab+.25;for(const [seat,o]of others){const d=Math.hypot(o.x-me.x,o.z-me.z);if(d<far&&night.people.find(p=>p.seat===seat)?.alive&&inFront(o.x,o.z,.5)&&here.sees(me.x,me.z,o.x,o.z)){far=d;best=seat;}}if(best!=null){const why=company(best);return{k:'grab',v:best,text:why??`Take ${nm(best)}`,cls:why?'info':'grab'};}}
 const close=p=>Math.hypot(p.x-me.x,p.z-me.z)<1.2&&here.sees(me.x,me.z,p.x,p.z);
 if(close(here.METER)&&inFront(here.METER.prop.x,here.METER.prop.z,.3)){if(y.item===1)return{k:'fit',text:'Hold to fit the fuse'};if(y.possessed&&night.fuses>0)return{k:'pull',text:'Hold to pull a fuse out'};return{info:true,text:`${night.fuses} of ${night.need} fuses fitted. Find another.`};}
 if(close(here.ALTAR)&&inFront(here.ALTAR.prop.x,here.ALTAR.prop.z,.3)&&!night.lamp)return y.item===4?{k:'lamp',text:'Hold to light the lamp'}:{info:true,text:'The lamp is out. You need matches.'};
 let best=null,score=9;for(const s of here.SPOTS){if(!close(s))continue;const st=night.spots[s.i];if(!inFront(s.prop.x,s.prop.z,.35))continue;const d=Math.hypot(s.x-me.x,s.z-me.z);if(d<score){score=d;best={s,st};}}
 if(best)return best.st===1?{info:true,text:'Empty. Somebody has been here.'}:{k:'spot',i:best.s.i,text:best.st===2?`Hold to ${y.item?'swap what’s':'take what’s'} left in the ${best.s.name}`:`Hold to search the ${best.s.name}`};
 return null;
}
ctl.fire=(what,on)=>{
 if(what==='mic'){if(line&&!line.solo)voice.toggle();return;}if(what==='ptt'){if(on&&ctl.touch){voice.open=true;if(!voice.mic)voice.start();}voice.hold(on);return;}if(what==='touch'){phase(true);return;}if(what==='pause'){pause();return;}
 if(!playing()||!live()||paused)return;if(what==='blow'){if(night.you?.blow)line.send({t:'blow'});return;}if(what==='torch'&&alive()){if(out())ui.toast(choked()?'It won’t light until you step apart.':'It won’t light yet.',1400);else if(batt<=0&&!torch)ui.toast('The battery is flat. Find another.',1800);else torch=!torch;sound.play('tick');}
 if(what==='use'&&focus?.k){if(focus.k==='grab')line.send({t:'grab',v:focus.v});else if(focus.k==='knock'){rangAt=performance.now();line.send({t:'knock'});}else line.send({t:'hold',k:focus.k,i:focus.i});}
 if(what==='drop'&&holding){holding=null;line.send({t:'stop'});}
};
function move(dt){
 const w=ctl.wish(),can=live()&&!paused&&ctl.on&&scare<=0&&!spectating;let speed=0;if(can){
  const strong=haunted(),go=Math.hypot(w.x,w.z);const run=w.run&&go>.2&&(breath>.02||strong)&&!holding;breath=Math.max(0,Math.min(1,breath+(run&&!strong?-dt/7:dt/6)));speed=ghost()?w.run?PACE.ghost:4.2:run?strong?PACE.haunt:PACE.run:strong?3.5:PACE.walk;
  const s=Math.sin(ctl.yaw),c=Math.cos(ctl.yaw),tx=(w.x*c+w.z*s)*speed,tz=(-w.x*s+w.z*c)*speed,k=ease(go>.05?13:17,dt);me.vx+=(tx-me.vx)*k;me.vz+=(tz-me.vz)*k;if(holding&&go>.35){holding=null;line.send({t:'stop'});}
  if(ghost()){me.x=Math.max(.4,Math.min(here.W-.4,me.x+me.vx*dt));me.z=Math.max(.4,Math.min(here.D-.4,me.z+me.vz*dt));}else{if(!here.free(me.x,me.z,.2)){const q=[[.3,0],[-.3,0],[0,.3],[0,-.3]].find(([a,b])=>here.free(me.x+a,me.z+b));if(q){me.x+=q[0];me.z+=q[1];}}const q=stroll(me.x,me.z,me.vx*dt,me.vz*dt,night.people.some(p=>p.locked)),went=Math.hypot(q.x-me.x,q.z-me.z)/Math.max(dt,.001);me.x=q.x;me.z=q.z;me.pace+=(Math.min(6,went)-me.pace)*ease(12,dt);}
  flags=(lit()?F_TORCH:0)|(run?F_RUN:0);
 }else{me.vx=me.vz=0;me.pace+=(0-me.pace)*ease(12,dt);flags=0;}
 // The view rises and falls with your real steps, not with the keys, so leaning on a wall is still.
 const v=ghost()?Math.hypot(me.vx,me.vz):me.pace;bob+=dt*v/stride(v)*Math.PI;sway+=(Math.min(1,v/PACE.walk)*(v>4?1.35:1)-sway)*ease(8,dt);if(v>.6&&!ghost()&&Math.floor(bob/Math.PI)!==stepAt){stepAt=Math.floor(bob/Math.PI);sound.play('step',null,null,{own:true,run:v>4,ground:here.ground(me.x,me.z)});}
 const t=performance.now();if(line&&playing()&&t-sentAt>95){const m=JSON.stringify([me.x.toFixed(2),me.z.toFixed(2),(ctl.yaw).toFixed(2),flags]);if(m!==sentText||t-sentAt>1500){sentText=m;sentAt=t;line.send({t:'p',x:+me.x.toFixed(3),z:+me.z.toFixed(3),r:+ctl.yaw.toFixed(3),f:flags});}}
 return v;
}
function drawOthers(dt){
 const at=performance.now()-pulse.delay,torches=[],talk=[];for(const [seat,p]of world.people){const o=others.get(seat);p.root.visible=!!o;if(!o)continue;const {x,z,r,vx,vz,speed}=o.track.at(at,dt);Object.assign(o,{x,z,r,speed});
  const info=night?.people.find(q=>q.seat===seat),dead=info&&!info.alive,on=!!(o.f&F_TORCH)&&!dead;p.root.position.set(x,dead?.12+Math.sin(world.time*1.4+seat)*.06:0,z);p.root.rotation.y=r+Math.PI;p.passed(!!dead);const talking=voice.peers.get(seat)?.level>.03,d=Math.hypot(x-me.x,z-me.z),vis=here.sees(me.x,me.z,x,z);
  // Whoever can see you, looks at you. All of them do it, so it says nothing about who has the spirit.
  const landed=p.animate(dt,dead?{yaw:r}:{vx,vz,yaw:r},{torch:on,busy:!!(o.f&8),talk:talking&&!isDark()?1:0,gaze:vis&&d<(isDark()?5:7)&&alive()&&!dead?{x:me.x,y:world.camera.position.y,z:me.z}:null});
  o.flick=dread>3&&Math.random()<.25?.3:1;if(on)torches.push({x,z,yaw:r,d:d+(vis?0:9),flick:o.flick});p.lens.visible=p.cone.visible=on;p.eyes.visible=night?.spirit===seat&&(ghost()||night.phase==='over');
  p.tag.visible=night?.phase!=='over'&&vis&&d<(isDark()?on?6:ghost()?12:2.6:10)&&!(isDark()&&d<.9);p.tag.material.opacity=dead?.5:1;
  if(!dead&&landed&&d<13)sound.play('step',x,z,{run:speed>4,range:speed>4?15:9,ground:here.ground(x,z)});
  if(talking&&!isDark())talk.push([seat,room.seats[seat]?.look??0]);
 }world.borrow(torches);const t=$('talk'),key=talk.map(x=>x[0]).join()+(voice.talking?'*':'');if(t.dataset.key!==key){t.dataset.key=key;t.replaceChildren(...talk.map(([s,l])=>ui.h('span',{css:{'--c':LOOKS[l].colour}},nm(s))),...(voice.talking?[ui.h('span',null,'You')]:[]));}
}
// Who can hear whom. In the lobby and the morning after, everybody is close and clear.
function hearing(seat){
 const s=room?.seats[seat];if(!s)return{mode:'none',ear:false};if(!night||night.phase==='over')return{mode:'flat',ear:true};const p=night.people.find(q=>q.seat===seat);if(!p||spectating)return{mode:'none',ear:false};const mine=alive();
 if(!mine&&!p.alive)return{mode:'flat',ear:true};if(mine&&!p.alive)return{mode:'none',ear:true};const o=others.get(seat);return o?{mode:'near',x:o.x,z:o.z,ear:mine}:{mode:'none',ear:mine};
}
function hud(){
 if(!night)return;const n=night,y=n.you;for(const [id,have,need]of[['fuse',n.fuses,n.need],['trap',n.traps,n.trapsNeeded]]){const f=$(id+'s');if(f.childElementCount!==need)f.replaceChildren(...Array.from({length:need},()=>ui.h('i')));[...f.children].forEach((c,i)=>c.classList.toggle('on',i<have));$(id+'Count').textContent=`${have} of ${need}`;}
 $('phase').textContent={lights:n.cut>=n.cuts?'until the lights fail for good':'until the lights go',dark:`Power cut ${n.cut} of ${n.cuts}`,meet:'to decide',verdict:''}[n.phase]??'';$('item').textContent=y?.alive?['Empty hands','Fuse','Battery','Lemon and chilli charm','Matches'][y.item]:'';$('hand').hidden=!y?.alive||!live();
 $('tVoice').hidden=!haunted()||line?.solo;$('tBlow').hidden=!y?.blow;
}
// The one line that says what to do next, with an arrow when there is somewhere to go. When your part changes, the
// longer version is shown for a few seconds, the first few times it happens to you.
function guide(){
 const box=$('goal'),g=menu==='play'&&!spectating&&scare<=0?goal(night,{name:nm,dread,press,batt,touch:ctl.touch}):null;box.hidden=!g;if(!g)return;const t=performance.now();
 if(g.key!==goalKey){goalKey=g.key;const seen=save.told[g.key]??0;tellUntil=g.tell&&seen<3?t+g.tell.length*3_700:0;if(tellUntil)put({told:{...save.told,[g.key]:seen+1}});}
 if(g.urgent)tellUntil=0;const long=t<tellUntil,part=long&&(innerHeight<=480||innerWidth<=640)?Math.min(g.tell.length-1,Math.floor(g.tell.length-(tellUntil-t)/3_700)):-1,text=g.title+g.now+long+part;if(text!==goalText){goalText=text;box.className=g.role;const [b,p,ul]=box.children;b.textContent=g.title;p.hidden=long;p.lastChild.textContent=g.now;ul.hidden=!long;ul.replaceChildren(...(long?part<0?g.tell:[g.tell[part]]:[]).map(x=>ui.h('li',null,x)));}
 const to=g.to==='spirit'?others.get(night.spirit):g.to,way=$('way');way.hidden=!to||long;if(to)way.style.setProperty('--turn',`${(Math.atan2((to.x-me.x)*Math.cos(ctl.yaw)-(to.z-me.z)*Math.sin(ctl.yaw),-(to.x-me.x)*Math.sin(ctl.yaw)-(to.z-me.z)*Math.cos(ctl.yaw))).toFixed(2)}rad`);
}
function hudFrame(){
 if(!night||night.phase==='over')return;$('hud').classList.toggle('stunned',scare>0);mics();guide();const s=Math.ceil(left()/1000),c=$('clock');if(s!==ticked){ticked=s;c.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;c.parentElement.classList.toggle('soon',s<=8&&night.phase!=='verdict');if(s<=5&&s>0&&(night.phase==='lights'||night.phase==='meet')&&!paused)sound.play('tick');}
 const r=here.roomAt(me.x,me.z);$('place').textContent=live()?here.ROOMS[r]?.name??'':'';const b=$('battery');b.style.setProperty('--left',batt/100);b.classList.toggle('low',batt<22);b.setAttribute('aria-label',`Torch battery ${batt} percent`);
 focus=aim();const p=$('prompt');p.hidden=!focus||menu!=='play';$('dot').hidden=menu!=='play';$('dot').classList.toggle('near',!!focus?.k);$('tUse').classList.toggle('can',!!focus?.k&&focus.cls!=='info');if(focus){p.className=focus.info?'info':focus.cls??'';if($('promptText').textContent!==focus.text)$('promptText').textContent=focus.text;}const q=holding?Math.min(1,(performance.now()-holding.at)/holding.ms):0;$('ring').style.setProperty('--done',q);$('ring').hidden=!holding;if(holding&&q<1&&Math.random()<.045)sound.play('rustle');if(q>=1&&performance.now()-holding.at>holding.ms+700)holding=null;
 const m=$('map');if(ctl.map!==!m.hidden)m.hidden=!ctl.map;if(ctl.map)ui.plan(me,ctl.yaw,ghost());
}

// The woman in the dark. Everybody's is their own: the room never hears about her, so she can't be a clue, and
// she never touches your torch, because a stuttering torch means the spirit itself. On the
// opening screen she is a little closer each time the bulbs fail.
let visits=0;function haunting(dt,lights,eye){
 const h=world.haunting,cam=world.camera;if(!night){const off=!lights&&!save.soft;if(off&&!haunting.was)visits++;haunting.was=off;const d=Math.max(2.6,6.2-visits*.9),y=cam.rotation.y,x=cam.position.x-Math.sin(y)*d,z=cam.position.z-Math.cos(y)*d;return h.update(dt,{on:off,first:.45,me:eye,yaw:y,others:[],torch:false,stay:9,glow:3,spot:here.free(x,z,.3)?{x,z}:null});}
 const host=ghost()&&isDark()&&night.spirit>=0?others.get(night.spirit):null;
 const r=h.update(dt,{on:isDark()&&alive()&&!spectating&&!night.you.possessed&&!night.you.locked&&scare<=0&&!save.soft&&!paused,first:6,me:eye,yaw:ctl.yaw,others:[...others.values()],torch:!!(flags&F_TORCH),host:host?.track.fresh===false?host:null});if(r.heard)sound.play(r.heard);
}
// ---- Every frame
let last=performance.now(),looked=0,attract=0,run=0,tilt=0;
function frame(t){
 requestAnimationFrame(frame);const raw=t-last,dt=Math.min(.1,raw/1000);last=t;if(document.hidden||going)return;world.pacing(raw);if(night)move(dt);const v=night?ghost()?Math.hypot(me.vx,me.vz):me.pace:0,cam=world.camera,dark=isDark();
 if(scare>0){scare-=dt;if(scare<=0){world.scare(false);fade=1;}}flash=Math.max(0,flash-dt*1.1);fadeTo=scare>0&&save.soft?1:0;fade+=(fadeTo-fade)*Math.min(1,dt*(fadeTo?4:1.5));
 if(night&&!spectating){const amp=ghost()||save.calm?0:sway*.026,s=Math.sin(ctl.yaw),c=Math.cos(ctl.yaw);run+=((v>4&&!ghost()?1:0)-run)*ease(5,dt);tilt+=((ghost()||save.calm?0:(me.vx*c-me.vz*s)*.0045)-tilt)*ease(8,dt);const side=Math.sin(bob)*amp*.55;cam.position.set(me.x+c*side,(ghost()?1.75:1.54)-(1-Math.abs(Math.cos(bob)))*amp*1.15+(ghost()?Math.sin(world.time*1.3)*.06:0),me.z-s*side);world.fist.position.x=.21+Math.sin(bob)*amp*.35;cam.rotation.set(ctl.pitch+(dread>5&&!save.calm?(Math.random()-.5)*.004*dread:0),ctl.yaw,Math.sin(bob)*amp*.16-tilt,'YXZ');const wide=(innerWidth<innerHeight?84:72)+(save.calm?0:run*4.5);if(Math.abs(cam.fov-wide)>.05){cam.fov=wide;cam.updateProjectionMatrix();}}
 else{attract+=dt*.055;const a=night?attract:Math.sin(attract)*.5-.75;cam.position.set(here.HEART.x+Math.sin(a)*4.6,1.72+Math.sin(attract*2)*.05,here.HEART.z+Math.cos(a)*2.4);cam.rotation.set(-.02,a*.72+(night?0:.2),0,'YXZ');if(!night){world.flicker=(world.flicker??6)-dt;}}
 if(t-looked>240){looked=t;if(night){look();if(menu==='play'&&line&&!line.solo)voiceNews();}}
 const lights=night?!dark&&!(night.phase==='over'&&night.winner==='spirit'):!(world.flicker<0&&world.flicker>-2.6);if(!night&&world.flicker<-2.6)world.flicker=9+Math.random()*9;
 const eye=night&&!spectating?me:{x:cam.position.x,z:cam.position.z},grabbing=focus?.k==='grab',clap=world.update(dt,{lights,ghost:ghost(),haunt:haunted()&&!lit(),claws:haunted()&&!lit()&&alive()&&scare<=0&&!night.done,grab:grabbing,lamp:!!night?.lamp&&live(),lampBlue,shut:!!night?.people.some(p=>p.locked)});if(clap)thunder.push(t+clap);
 haunting(dt,lights,eye);while(thunder.length&&thunder[0]<t){thunder.shift();sound.play('thunder',null,null,{vol:here.outside(me.x,me.z)<2.8?.6:here.under(me.x,me.z)?.16:.32});}
 const bad=dread>2&&Math.random()<dread*.035;dim+=(Math.max(0,isDark()?press-3:0)/7-dim)*ease(4,dt);world.light(!!(flags&F_TORCH),(.35+.65*Math.min(1,batt/22))*(1-.82*Math.min(1,dim)),bad?save.calm?.7:Math.random()*.5:1,scare>0&&!save.soft);world.carry.visible=alive()&&live();
 if(night)drawOthers(dt);const u=world.lens.u,near=dread/9,h=haunted()?1:0;u.fear.value+=((h?0:near)-u.fear.value)*Math.min(1,dt*3);u.haunt.value+=(h-u.haunt.value)*Math.min(1,dt*2.2);u.ghost.value+=((ghost()?1:0)-u.ghost.value)*Math.min(1,dt*2);u.fade.value=Math.min(1,fade);u.flash.value=flash;u.grain.value=(save.calm?.5:1)*(world.q.grain??1);
 if(sound.ctx){const ear=night&&!spectating?me:{x:cam.position.x,z:cam.position.z};sound.update(dt,{me:ear,yaw:cam.rotation.y,room:here.roomAt(ear.x,ear.z),lights,dark,dread:night?dread:0,quiet:!night,phase:night?.phase,tired:breath<.3,talking:voice.live&&voice.talking||[...voice.peers.values()].some(p=>p.level>.03),still:paused||menu==='brief'});if(dark&&alive()&&dread>=3&&!night.you.possessed){whisperAt-=dt;if(whisperAt<0){whisperAt=7+Math.random()*12;const a=Math.random()*6.3;sound.play('whisper',me.x+Math.sin(a)*1.2,me.z+Math.cos(a)*1.2,{range:40,wet:.6});}}voice.haunt(haunted()&&ctl.voice);voice.update(hearing,ear,dark);if(menu==='lobby'||menu==='meet'){$('gauge')?.style.setProperty('--v',Math.min(1,voice.level*9));for(const e of document.querySelectorAll('[data-seat]')){const i=+e.dataset.seat;e.classList.toggle('talking',i===room.you?voice.talking:(voice.peers.get(i)?.level??0)>.03);}}}
 hudFrame();world.draw();
}
// ---- Opening the doors
async function begin(){
 const say=t=>{$('loading').textContent=t;};
 try{await Promise.race([Promise.all([document.fonts.load('40px "Yatra One"','Load'),document.fonts.load('40px "Yatra One"','अ'),document.fonts.load('20px Mukta')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
  world=new World(canvas,save.quality,{calm:save.calm});const size=()=>world.resize(innerWidth,innerHeight);size();await world.build(here,p=>$('bar').style.setProperty('--done',p));addEventListener('resize',size);
 }catch(e){console.error(e);say('This browser could not start 3D graphics. Try another browser, or turn on hardware acceleration.');$('bar').hidden=true;return;}
 sound.setLevels({master:save.master,voice:save.voice,effects:save.effects,music:save.music,rain:save.rain});mics();$('black').classList.add('off');setTimeout(()=>$('black').hidden=true,900);requestAnimationFrame(t=>{last=t;frame(t);});
 const invited=tidyCode(new URLSearchParams(location.search).get('room')??'');if(invited.length===6){menu='join';ui.join(invited,c=>gate(()=>enter(c,false)),home);}else home();
}
// Coming back: from another app, a phone call, or a change of network.
const again=()=>{if(document.hidden)return;sound.rouse();voice.mend();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(line?.solo)pause();}else again();});addEventListener('online',again);navigator.connection?.addEventListener?.('change',again);addEventListener('pagehide',()=>voice.close());
// A finger only counts as permission to make sound when it is lifted, so listen for that as well.
for(const n of['pointerdown','pointerup','touchend','keydown'])addEventListener(n,()=>sound.rouse(),{capture:true,passive:true});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{if(ctl.touch&&voice.held)voice.hold(false);},{capture:true});
// In the night, the first touch after an invite or a refresh takes the whole screen.
$('touch').addEventListener('pointerup',()=>{if(live()&&!paused)fill();});canvas.addEventListener('pointerup',()=>{if(live()&&!paused)fill();});
if(['localhost','127.0.0.1'].includes(location.hostname))window.__game={RULES,get world(){return world;},get night(){return night;},get room(){return room;},me,ctl,voice,sound,others,get line(){return line;},get menu(){return menu;},get dread(){return dread;},get focus(){return focus;},get here(){return here;},travel};
begin();
