import {createStage} from './stage.js?v=01a1694c';
import {createTankFactory} from './tank-models.js?v=01a1694c';
import {finish,mesh,cut,decal} from './surfaces.js?v=01a1694c';
import {WeaponFX} from './weapon-fx.js?v=01a1694c';
import {createAudio} from './audio.js?v=01a1694c';
import {Battle,SUDDEN_TURN} from './battle.js?v=01a1694c';
import {AI_LEVELS,serializeBattle,planAction} from './ai.js?v=01a1694c';
import {WORLD,WEAPONS,AREAS,CHALLENGES,clamp,launch,stepProjectile} from './physics.js?v=01a1694c';
import {TANKS,PAINTS,RIVALS,WEAPON_GROUPS} from './roster.js?v=01a1694c';
import {connect,makeCode,tidyCode,inviteLink} from './net.js?v=01a1694c';
import {SAVE_KEY,readSave,totalStars,unlocked,nextRival,record} from './progress.js?v=01a1694c';

const asked=new URLSearchParams(location.search).get('room')??'';
const $=id=>document.getElementById(id),$$=s=>[...document.querySelectorAll(s)],pick=n=>Math.floor(Math.random()*n);
const canvas=$('world');let stage;
try{stage=createStage(canvas);}catch(e){$('loading').innerHTML='<h2>We need WebGL to enter the backyard.</h2><p>Try a current Chrome, Safari, Firefox or Edge browser with hardware acceleration enabled.</p>';throw e;}
const {THREE,renderer,scene,camera,arena,terrain,props}=stage,{makeTank,face,dispose}=createTankFactory(),fx=new WeaponFX(scene,stage.overlay);

// ---------- What is remembered ----------
let stored=null;try{stored=localStorage.getItem(SAVE_KEY);}catch{}
const save=readSave(stored),{settings,custom}=save,audio=createAudio(settings),calmMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
function store(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch{}}

// ---------- State ----------
let screen='home',match=null,battle=null,players=[],weapon=0,kept=[0,0],aims=[],layout=pick(900),rivalIndex=nextRival(save);
let aiWorker=null,aiEpoch=0,aiPlan=null,aiWait=0,aiSwing=null,elapsed=0,accumulator=0,toastTime=0;
let slow=0,trauma=0,flash=0,ko=null,view='auto',zoom=1,lastBlast=null,traces=[null,null],tracing=null,coach=null,moving=0,moveClock=0;
const mode=()=>battle?.phase??'none',me=()=>match?.me??0,isComputer=()=>match?.mode==='computer'&&battle?.active===1,isAway=()=>isComputer()||!!match?.online&&battle?.active!==me();
const MODALS=['help-modal','pause-menu','handoff','result','arsenal'],isModal=()=>MODALS.some(id=>!$(id).classList.contains('hidden'));
const canAct=()=>screen==='battle'&&mode()==='aim'&&!isAway()&&!isModal();
const show=(id,on)=>$(id).classList.toggle('hidden',!on);
const press=(selector,test)=>$$(selector).forEach(b=>{const on=test(b);b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));});
function toast(text,small='',time=2){$('toast').textContent=text;if(small){const s=document.createElement('small');s.textContent=small;$('toast').append(s);}$('toast').classList.add('visible');toastTime=time;}

// ---------- Garage ----------
const garage=new THREE.Group();scene.add(garage);
// A tree stump makes a good stage.
{garage.position.set(0,0,2);const ring=n=>Array.from({length:72},(_,i)=>{const a=i/72*Math.PI*2,r=2.6+.07*Math.sin(a*5+n)+.045*Math.sin(a*13+n*2);return[Math.cos(a)*r,Math.sin(a)*r];}),bark=mesh(cut(ring(0),2,.1),finish(0x7b5638,'woodz'),garage,0,1.05,0);bark.rotation.x=Math.PI/2;const top=decal((c,w,h)=>{c.fillStyle='#d9ac6c';c.fillRect(0,0,w,h);for(let r=8;r<w*.5;r+=9+Math.sin(r)*5){c.strokeStyle=r%3<1?'#a8743f':'#bf8b50';c.globalAlpha=.55;c.lineWidth=2+Math.sin(r*.7)*1.5+1.5;c.beginPath();for(let a=0;a<=6.4;a+=.1){const k=r*(1+.03*Math.sin(a*3+r*.02)+.015*Math.sin(a*7));c.lineTo(w/2+Math.cos(a)*k,h/2+Math.sin(a)*k*1.0);}c.stroke();}c.strokeStyle='#8a5b32';c.lineWidth=5;for(const a of [.4,2.2,4.1]){c.beginPath();c.moveTo(w/2,h/2);c.lineTo(w/2+Math.cos(a)*w*.38,h/2+Math.sin(a)*h*.38);c.stroke();}},1024,1024,{transparent:false,roughness:.7});const face=mesh(new THREE.CircleGeometry(2.56,72),top,garage,0,2.155,0);face.rotation.x=-Math.PI/2;face.castShadow=false;}
let hero=null,heroKey='',heroAge=0;
function showHero(type,paint,team){const key=[type,paint,team].join();if(key===heroKey)return;heroKey=key;if(hero)dispose(hero);hero=makeTank(type,team,paint);hero.position.y=2.2;garage.add(hero);heroAge=0;}
function go(next){
 screen=next;cancelAI();if(next!=='battle'&&next!=='online')hangUp();if(next!=='battle'){battle=null;match=null;clearModels();fx.clear();audio.scene({tense:false});show('result',false);show('pause-menu',false);show('handoff',false);endCoach();}
 for(const id of ['home','campaign','custom','online','battle'])show(id,id===next);document.body.classList.toggle('is-online',!!net&&next==='battle');document.body.classList.toggle('in-battle',next==='battle');garage.visible=next==='home'||next==='campaign'||next==='online';guide.visible=ghost.visible=spotMark.visible=pointer.visible=false;zoom=1;
 if(next==='home'){setArea(0,0,true);renderHome();}if(next==='campaign'){chooseRival(rivalIndex);renderLadder();}if(next==='custom')renderCustom();if(next==='online'){setArea(0,0,true);renderOnline();}measure();
}
function setArea(area,hills=0,display=false){stage.applyArea(area,hills,display);fx.sand=stage.sand();fx.puffs.uniforms.uLit.value.setRGB(...[[1.45,1.3,1.05],[1.4,1.2,.95],[.75,.85,1.15],[1.3,1.25,1.2]][area]);document.body.classList.toggle('night',area===2);audio.scene({night:area===2});}
function renderHome(){
 const t=TANKS[save.tank],stars=totalStars(save),i=nextRival(save),done=save.stars.every(Boolean);
 press('[data-tank]',b=>+b.dataset.tank===save.tank);$('tank-name').textContent=t.name;$('tank-line').textContent=t.line;$('stat-hp').style.width=`${t.hp/1.2}%`;$('stat-fuel').style.width=`${t.fuel/6*100}%`;$('stat-guide').style.width=`${35+t.guide*9}%`;
 $('tank-ability-icon').textContent=t.ability.icon;$('tank-ability').textContent=t.ability.name;$('tank-ability-tip').textContent=t.ability.tip;
 $('campaign-label').textContent=save.stars[0]?'Continue campaign':'Play campaign';$('campaign-sub').textContent=done?`All ten rivals beaten · ${stars} of 30 stars`:`${save.stars[0]?'Next':'First'}: ${RIVALS[i].name} · ${stars} of 30 stars`;
 $('paints').replaceChildren(...PAINTS.map((p,n)=>{const b=document.createElement('button'),open=stars>=p.stars;b.style.background='#'+(p.color??[0x3a8f88,0xd5a444,0xd96f53][save.tank]).toString(16).padStart(6,'0');b.className=`${open?'':'locked'} ${save.paints[save.tank]===n?'selected':''}`;b.setAttribute('aria-label',p.name+(open?'':`, needs ${p.stars} stars`));b.onclick=()=>{audio.play('tap');if(open){save.paints[save.tank]=n;store();renderHome();}$('paint-note').textContent=open?p.name:`${p.name} unlocks at ${p.stars} stars`;};return b;}));
 showHero(save.tank,PAINTS[save.paints[save.tank]].color,0);
}
$$('[data-tank]').forEach(b=>b.onclick=()=>{save.tank=+b.dataset.tank;$('paint-note').textContent='';store();audio.play('tap');renderHome();measure();});
$$('[data-home]').forEach(b=>b.onclick=()=>{audio.play('tap');go('home');});$('brand').onclick=()=>{if(screen!=='battle')go('home');};

// ---------- Campaign ----------
const hex=n=>'#'+n.toString(16).padStart(6,'0'),rivalPaint=r=>r.paint??[0x3a8f88,0xd5a444,0xd96f53][r.tank];
function renderLadder(){
 $('ladder').replaceChildren(...RIVALS.map((r,i)=>{const b=document.createElement('button'),open=unlocked(save,i);b.className='rung'+(i===rivalIndex?' selected':'');b.disabled=!open;const n=document.createElement('span');n.className='num';n.textContent=r.boss?'♛':i+1;n.style.background=hex(rivalPaint(r));const s=document.createElement('small');s.textContent=open?'★'.repeat(save.stars[i])+'☆'.repeat(3-save.stars[i]):'Locked';b.append(n,open?r.name:'???',s);b.onclick=()=>{audio.play('tap');chooseRival(i);renderLadder();};return b;}));
 const at=$('ladder').children[rivalIndex];$('ladder').scrollLeft=at.offsetLeft-innerWidth/2+50;
}
function chooseRival(i){
 rivalIndex=i;const r=RIVALS[i],stars=save.stars[i];$('rival-number').textContent=r.boss?'The final battle':`Rival ${i+1} of ${RIVALS.length}`;$('rival-name').textContent=r.name;$('rival-title').textContent=r.title;$('rival-line').textContent=r.line;
 const list=(id,items,cls=()=>'')=>$(id).replaceChildren(...items.map((t,n)=>{const li=document.createElement('li');li.textContent=t;li.className=cls(n);return li;}));
 list('rival-facts',[TANKS[r.tank].name,AREAS[r.area].name,`${r.hp??TANKS[r.tank].hp} health`,...(r.rules==='expert'?['25-second turns']:[]),...(r.calm?['No wind']:[])]);
 list('rival-goals',['Win the battle','Keep half your health',`Win by turn ${r.par*2}`],n=>stars>n||stars===3?'got':'');setArea(r.area,0,true);showHero(r.tank,r.paint??null,1);
}
$('play-campaign').onclick=()=>{audio.play('tap');rivalIndex=nextRival(save);go('campaign');};
$('fight').onclick=()=>startCampaign(rivalIndex);
const myPaint=()=>PAINTS[save.paints[save.tank]].color;
function startCampaign(i){const r=RIVALS[i];start({campaign:i,mode:'computer',level:r.level,rules:r.rules,area:r.area,layout:r.layout,tanks:[save.tank,r.tank],paints:[myPaint(),r.paint??null],names:['You',r.name],hp:[undefined,r.hp],calm:r.calm,options:{favour:r.favour,error:r.error},boss:r.boss});}

// ---------- Quick and custom battles ----------
const COMPUTER_NAMES=['Rusty','Biscuit','Turnip','Socks','Pickle','Wobble'];
$('play-quick').onclick=()=>{const type=pick(3);start({mode:'computer',level:custom.level,rules:'tactical',area:pick(4),layout:pick(900),tanks:[save.tank,type],paints:[myPaint(),PAINTS[1+pick(5)].color],names:['You',COMPUTER_NAMES[pick(6)]],quick:true});};
$('play-custom').onclick=()=>{audio.play('tap');go('custom');};
function renderCustom(){
 for(const [key,attr] of [['mode','mode'],['level','level'],['rules','rules'],['rival','rival'],['area','area']])press(`[data-${attr}]`,b=>b.dataset[attr]===String(custom[key]));
 show('level-field',custom.mode==='computer');$('rival-label').textContent=custom.mode==='computer'?'Rival tank':'Player 2';
 $('rules-note').textContent={relaxed:'No wind, a long aim guide and endless ammo.',tactical:'Changing wind, a short guide and limited special ammo.',expert:'Strong wind, a tiny guide, scarce ammo and 25-second turns.'}[custom.rules];
 $('area-note').textContent=['Dunes and twin peaks. The classic.','Steep ridges and deep valleys.','Low gravity and tall crater rims.','Slippery bubble hills, so fuel goes further.'][custom.area];setArea(custom.area,layout);
}
for(const [attr,number] of [['mode'],['level'],['rules'],['rival',1],['area',1]])$$(`[data-${attr}]`).forEach(b=>b.onclick=()=>{custom[attr]=number?+b.dataset[attr]:b.dataset[attr];store();audio.play('tap');renderCustom();});
$('new-terrain').onclick=()=>{layout++;audio.play('tap');renderCustom();};
$('start-match').onclick=()=>{const local=custom.mode==='local';start({mode:custom.mode,level:custom.level,rules:custom.rules,area:custom.area,layout,tanks:[save.tank,custom.rival],paints:[myPaint(),null],names:local?['Player 1','Player 2']:['You',COMPUTER_NAMES[pick(6)]]});};

// ---------- Starting and finishing ----------
function clearModels(){for(const p of players)if(p.model)dispose(p.model);players=[];ko=null;}
function start(config){
 battle=null;clearModels();fx.clear();setArea(config.area,config.layout);go('battle');match=config;
 battle=new Battle({area:config.area,rules:config.rules,seed:config.seed??pick(4294967295),terrain,tanks:config.tanks,hp:config.hp??[],calm:config.calm,extras:true});battle.barrels=props.filter(p=>p.barrel).map(p=>({x:p.x,z:p.z,dead:false}));
 players=battle.players;players.forEach((p,i)=>{p.model=makeTank(config.tanks[i],i,config.paints[i]);if(config.boss&&i)p.model.scale.setScalar(1.22);p.model.rotation.y=i?Math.PI:0;p.model.position.set(p.x,p.y+3+i,0);p.view={vy:0,squash:0,spin:0};arena.add(p.model);});
 aims=[{angle:45,power:45},{angle:45,power:45}];remoteAim=null;if(config.online)battle.timer=config.limit;weapon=0;kept=[0,0];traces=[null,null];tracing=null;lastBlast=null;slow=trauma=0;accumulator=0;view='auto';straighten();turned.yaw=turned.pitch=0;lookAround(false);watched='';
 for(let i=0;i<2;i++){$(`name${i}`).textContent=config.names[i];$(`lag${i}`).style.width='100%';}
 for(const id of MODALS)show(id,false);snapCamera();sync();toast(config.campaign!=null?`${config.names[1]} rolls in!`:AREAS[config.area].name,config.campaign!=null?AREAS[config.area].name:`${TANKS[config.tanks[0]].name} against ${TANKS[config.tanks[1]].name}`,2.6);
 if(config.campaign===0&&!save.tutorial)startCoach();audio.play('turn');canvas.focus({preventScroll:true});
}
function endMatch(){
 const won=ko.winner===me(),draw=ko.winner<0,mine=players[me()],s=battle.stats[me()],local=match.mode==='local',who=local?battle.stats[Math.max(0,ko.winner)]:s;let outcome={stars:0,paints:[]};
 if(!local){outcome=record(save,match.campaign??null,{won,health:mine.hp/mine.maxHp,turns:battle.turn,best:s.best});store();}
 $('result-stars').replaceChildren(...(match.campaign!=null&&won?[0,1,2].map(i=>{const e=document.createElement('span');e.textContent='★';if(i>=outcome.stars)e.className='no';else setTimeout(()=>audio.play('star',i),300+i*300);return e;}):[]));
 $('result-title').textContent=draw?'A glorious draw!':local?`${match.names[ko.winner]} wins!`:won?(match.boss?'King of the backyard!':'You win!'):match.online?'Your friend wins':`${match.names[1]} wins`;
 $('result-detail').textContent=draw?'Mutually assured backyard chaos.':won&&match.boss?'The whole garden, from the shed to the washing line, is yours.':won||local?'The sandpit will never look the same.':players[1-me()].hp<players[1-me()].maxHp*.35?'So close to the washing line. One more go?':'Knock the sand off and have another go.';
 $('result-stats').replaceChildren(...[['Accuracy',`${Math.round(who.hits/Math.max(1,who.shots)*100)}%`],['Damage',who.dealt],['Best shot',who.best],['Turns',battle.turn]].map(([k,v])=>{const d=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;d.append(dt,dd);return d;}));
 $('result-unlock').textContent=outcome.paints.length?`New paint: ${outcome.paints.map(p=>p.name).join(', ')}`:'';
 const more=match.campaign!=null&&won&&match.campaign<RIVALS.length-1;$('result-next').textContent=match.online?'Change tanks':match.campaign!=null?(more?'Next rival':'Campaign'):'New battle';$('result-again').textContent='Rematch';$('result-again').disabled=!!match.online&&!net;if(match.online)net?.send({t:'over',id:match.startId,winner:ko.winner});show('result',true);measure();$('result-next').focus({preventScroll:true});
}
$('result-next').onclick=()=>{if(match.online){go('online');return;}if(match.campaign!=null){rivalIndex=Math.min(RIVALS.length-1,match.campaign+(ko?.winner===0?1:0));go('campaign');}else if(match.quick)$('play-quick').onclick();else go('custom');};
const again=()=>start({...match,layout:match.campaign!=null?match.layout:pick(900)});$('result-again').onclick=()=>{if(match.online){net?.send({t:'ready',on:true});$('result-again').textContent='Waiting…';$('result-again').disabled=true;return;}again();};$('restart').onclick=again;$('result-home').onclick=$('leave').onclick=()=>go('home');

// ---------- Playing with a friend online ----------
// Both browsers run the same match. The room only passes moves along, in one agreed order,
// and a move happens here when it comes back from the room.
let net=null,lobby=null,line='',why='',inbox=[],seen=0,remoteAim=null,sentAim='',aimClock=0;
const EMOTES=['👍','😂','😱','🔥','Nice shot!','Oops!'],act=a=>net?.send({t:'act',turn:battle.turn,a});
function hangUp(){net?.close();net=null;lobby=null;line='';inbox=[];if(location.search)history.replaceState(null,'',location.pathname);}
function dial(code,create){
 hangUp();why='';net=connect(code,{create,kit:()=>({tank:save.tank,paint:save.paints[save.tank]}),onMessage:hear,onState:(s,reason)=>{line=s;if(s==='closed'){why=reason;net=null;lobby=null;if(screen==='battle'){toast('Connection lost','The match could not be recovered.',3);go('online');}}
  $('line-note').textContent=s==='reconnecting'?'Reconnecting…':lobby?.seats[1-lobby.you]?.on===false?'Your friend lost connection. Holding their place…':'';if(screen==='online')renderOnline();}});
 history.replaceState(null,'',inviteLink(code));renderOnline();
}
function hear(m){
 if(m.t==='room'){
  const before=lobby;lobby=m;const them=m.seats[1-m.you];if(before&&!before.seats[1-m.you]&&them){audio.play('crate');toast('Your friend is here!');}
  $('line-note').textContent=them&&!them.on?'Your friend lost connection. Holding their place…':'';
  if(m.start&&m.phase!=='lobby'){if(m.start.id!==match?.startId){if(m.phase==='play')beginOnline(m,m.log??[]);}else if(m.log&&m.log.length>seen){inbox.push(...m.log.slice(seen));seen=m.log.length;}}
  if(screen==='online')renderOnline();if(screen==='battle'&&match?.online&&ko?.shown&&them?.ready&&!m.seats[m.you].ready)$('result-again').textContent='Accept rematch';
 }else if(m.t==='act'){if(match?.online&&m.n===seen){inbox.push(m.a);seen++;}}
 else if(m.t==='aim'){if(battle&&m.turn===battle.turn&&isAway())remoteAim=m;}
 else if(m.t==='emote'){const i=match?.order?.indexOf(m.seat);if(battle&&players[i]){fx.label(EMOTES[m.e],players[i].x,players[i].y+3.6,0xfff3cf,2.2);audio.play('tap');}}
 else if(m.t==='left'){if(screen==='battle'){if(ko?.shown){$('result-again').disabled=true;$('result-again').textContent='Friend left';}else{go('online');}}toast('Your friend left','The room is still open.',3);}
}
function beginOnline(m,log){
 const s=m.start,mine=s.order.indexOf(m.you),paint=n=>PAINTS[n].color;let paints=s.paints.map(paint);if(s.tanks[0]===s.tanks[1]&&s.paints[0]===s.paints[1])paints=[paints[0],PAINTS[s.paints[1]?0:1].color];
 inbox=[];seen=log.length;start({online:true,startId:s.id,mode:'online',me:mine,order:s.order,limit:m.turnMs/1000,seed:s.seed,area:s.area,layout:s.layout,rules:s.rules,tanks:s.tanks,paints,names:mine?['Friend','You']:['You','Friend']});
 // Coming back to a match: run every earlier move at once, without the fireworks.
 if(log.length){for(const a of log){perform(a);let guard=0;while(['flight','resolve'].includes(battle.phase)&&guard++<4000)battle.step(1/120);if(battle.phase==='handoff')battle.ready();}
  for(const e of battle.drain()){if(e.type==='blast')stage.burn(e.x,e.radius);if(e.type==='barrel'){const p=props.find(p=>p.barrel&&p.x===e.x);if(p)p.g.visible=false;}if(e.type==='won')knockout(e.winner);}
  stage.updateGround();stage.settleProps();players.forEach(p=>p.model.position.set(p.x,p.y,0));battle.timer=match.limit;accumulator=0;snapCamera();sync();}
 toast(isAway()?'Friend goes first':'You go first',AREAS[s.area].name,2.4);if(log.length)toast('Welcome back',isAway()?'Your friend is aiming.':'It’s your turn.',2.4);
}
function perform(a){
 if(a.k==='move')return battle.move(a.d*.3);if(a.k==='ability')return battle.useAbility();if(a.k==='pass')return battle.pass();
 aims[battle.active]={angle:a.angle,power:a.power};weapon=a.weapon;return battle.fire(a.angle,a.power,a.weapon)||battle.pass();
}
function onlineFrame(dt){
 while(inbox.length&&battle.phase==='aim'){const a=inbox.shift();if(a.k==='move')audio.play('move');if(a.k==='fire'||a.k==='pass'){sling=null;$('sling').classList.remove('on');show('arsenal',false);}perform(a);processEvents();if(!battle)return;sync();}
 if(mode()!=='aim')return;
 if(isAway()){if(remoteAim){const a=aims[battle.active],k=Math.min(1,dt*9);setAim(a.angle+(remoteAim.angle-a.angle)*k,a.power+(remoteAim.power-a.power)*k);}return;}
 aimClock+=dt;const a=aims[battle.active],key=`${battle.turn}/${a.angle}/${a.power}`;if(aimClock>.3&&key!==sentAim){aimClock=0;sentAim=key;net?.send({t:'aim',angle:a.angle,power:a.power});}
}
const WHY={missing:'That room has closed, or the code is wrong.',full:'Two people are already playing in that room.',taken:'That code was just taken. Please try again.',offline:'The online rooms can’t be reached right now. Everything else still works.',lost:'The connection dropped for too long.',elsewhere:'This match was opened in another tab.',bad:'That didn’t work. Please try again.'};
function renderOnline(){
 const inRoom=!!lobby,busy=!!net&&!lobby;show('online-start',!inRoom);show('online-lobby',inRoom);$('online-note').textContent=busy?'Finding the room…':why?WHY[why]??WHY.bad:'No account needed. Send the link to a friend and play from any two browsers.';for(const id of ['online-create','online-join'])$(id).disabled=busy;
 const t=save.tank;press('[data-online-tank]',b=>+b.dataset.onlineTank===t);
 if(inRoom){const mine=lobby.seats[lobby.you],them=lobby.seats[1-lobby.you],host=lobby.host===lobby.you;
  $('room-code').textContent=net.code;$('seat-you').textContent=`${TANKS[mine.tank].name} · ${mine.ready?'ready':'choosing'}`;$('seat-them').textContent=!them?'Waiting for them to join…':!them.on?'Lost connection':`${TANKS[them.tank].name} · ${them.ready?'ready':'choosing'}`;$('seat-them').parentElement.classList.toggle('here',!!them?.on);
  press('[data-room-area]',b=>+b.dataset.roomArea===lobby.config.area);press('[data-room-rules]',b=>b.dataset.roomRules===lobby.config.rules);$$('[data-room-area],[data-room-rules]').forEach(b=>b.disabled=!host);
  $('online-ready').textContent=mine.ready?'Not ready':'I’m ready';$('online-ready').disabled=line!=='open';$('lobby-note').textContent=line==='reconnecting'?'Reconnecting…':!them?'The battle starts when you are both ready.':host?'You choose the arena and rules.':'Your friend chooses the arena and rules.';
  if(screen==='online')showHero(mine.tank,PAINTS[mine.paint].color,lobby.you);
 }else if(screen==='online')showHero(t,PAINTS[save.paints[t]].color,0);
}
$('play-online').onclick=()=>{audio.play('tap');why='';go('online');};
$('online-create').onclick=()=>{audio.play('tap');dial(makeCode(),true);};
$('join-form').onsubmit=e=>{e.preventDefault();const c=tidyCode($('join-code').value);if(c.length===6)dial(c,false);else{why='missing';$('online-note').textContent='Codes have six letters and numbers.';}};
$('copy-link').onclick=async()=>{const link=inviteLink(net.code);try{await navigator.clipboard.writeText(link);toast('Link copied','Send it to your friend.');}catch{toast('Room '+net.code,'Your browser blocked copying. Share this code instead.',4);}};
if(navigator.share)$('share-link').onclick=()=>navigator.share({title:'Backyard Battalion',text:'Fancy a tank battle?',url:inviteLink(net.code)}).catch(()=>{});else show('share-link',false);
$$('[data-online-tank]').forEach(b=>b.onclick=()=>{save.tank=+b.dataset.onlineTank;store();audio.play('tap');net?.send({t:'kit',tank:save.tank,paint:save.paints[save.tank]});renderOnline();});
$$('[data-room-area],[data-room-rules]').forEach(b=>b.onclick=()=>{const c={...lobby.config};if(b.dataset.roomArea)c.area=+b.dataset.roomArea;else c.rules=b.dataset.roomRules;audio.play('tap');net?.send({t:'config',...c});});
$('online-ready').onclick=()=>{audio.play('tap');net?.send({t:'ready',on:!lobby.seats[lobby.you].ready});};$('online-leave').onclick=()=>{audio.play('tap');hangUp();renderOnline();};
$('emotes').replaceChildren(...EMOTES.map((e,i)=>{const b=document.createElement('button');b.textContent=e;b.onclick=()=>{net?.send({t:'emote',e:i});show('emotes',false);};return b;}));$('emote').onclick=()=>show('emotes',$('emotes').classList.contains('hidden'));

// ---------- Tips for a first battle ----------
const TIPS=[
 {text:'Drag back anywhere on the garden, like a slingshot, to aim over the hills.',until:'aim'},
 {text:'The dots show how the shot begins. Happy with it? Press FIRE!',until:'fire'},
 {text:'The faint line is your last shot. Nudge your aim from there and fire again.',until:'fire'},
 {text:'Drive with ◀ and ▶ to find a better angle. Parachute crates are worth a detour.',until:'move'},
 {text:'Bounce Shells never run out. Tap All to try something sillier.',until:'arsenal'}
];
function startCoach(){coach=0;$('coach-text').textContent=TIPS[0].text;show('coach',true);}
function endCoach(done=false){if(coach!==null&&done){save.tutorial=true;store();}coach=null;show('coach',false);}
function did(what){if(coach===null)return;if(TIPS[coach].until!==what&&!(what==='fire'&&coach!==0))return;coach++;if(coach>=TIPS.length){endCoach(true);return;}$('coach-text').textContent=TIPS[coach].text;}
$('coach-skip').onclick=()=>endCoach(true);

// ---------- Battle display ----------
function sync(){
 if(!battle)return;const a=battle.active,mine=canAct()||mode()==='aim'&&!isAway(),kit=TANKS[match.tanks[a]],p=players[a];
 players.forEach((p,i)=>{const w=`${p.hp/p.maxHp*100}%`;$(`hp${i}`).textContent=p.hp;$(`bar${i}`).style.width=$(`lag${i}`).style.width=w;$(`score${i}`).classList.toggle('active',i===a);$(`tag${i}`).textContent=[p.shield?`Shield ${p.shield}`:'',p.guard?'Dug in':'',!p.shield&&!p.guard?TANKS[match.tanks[i]].name:''].filter(Boolean).join(' · ');});
 const w=battle.wind;$('turn-count').textContent=`Turn ${battle.turn}`;$('wind').className=`wind ${w===0?'calm':w<0?'left':''}`;$('wind').style.setProperty('--force',Math.abs(w));$('wind-value').textContent=w===0?'No wind':Math.abs(w).toFixed(1);$('wind').title=w===0?'No wind':`Wind blowing ${w<0?'left':'right'}`;clockText();
 $('battle').classList.toggle('waiting',!mine);for(const id of ['fire','angle','power','move-left','move-right'])$(id).disabled=!mine;$$('[data-step]').forEach(b=>b.disabled=!mine);$('fire').textContent=mine?'FIRE!':mode()==='flight'||mode()==='resolve'?'…':isAway()?'Aiming':'…';
 const on=battle.encoreReady||p.guard&&mine||battle.boost>1;$('ability-icon').textContent=kit.ability.icon;$('ability-name').textContent=on?'Ready!':kit.ability.name;$('ability').title=kit.ability.tip;$('ability').classList.toggle('on',on);$('ability').disabled=!mine||!p.ability;
 $('fuel').textContent=`${battle.fuel.toFixed(1)} m`;$('fuel-bar').style.width=`${battle.fuel/p.fuelMax*100}%`;$('angle').value=aims[a].angle;$('power').value=aims[a].power;aimText();renderQuick(mine);
 const live=battle.hazards.filter(h=>['sticky','paint','plant','fortress'].includes(h.kind)&&!(h.hp<=0)),notes=new Set(live.map(h=>h.kind==='sticky'?(h.due===battle.turn?'Toffee goes off after this turn':'Toffee goes off next turn'):`${{paint:'Paint',plant:'Plant',fortress:'Foam walls'}[h.kind]}: ${h.expires-battle.turn} turn${h.expires-battle.turn===1?'':'s'} left`));
 $('hazard-status').replaceChildren(...(coach===null?[...notes]:[]).map(t=>{const s=document.createElement('span');s.textContent=t;return s;}));
}
const turnLimit=()=>match.online?match.limit:CHALLENGES[match.rules].time;
function clockText(){const timed=turnLimit();$('extra-value').textContent=timed?`${Math.ceil(battle.timer)}s`:battle.turn>=SUDDEN_TURN?'Sprinkler!':AREAS[match.area].gravity<9?'Low gravity':AREAS[match.area].slide?'Slippery':'';$('extra-value').classList.toggle('urgent',!!timed&&battle.timer<=7);show('extra-value',!!$('extra-value').textContent);}
function aimText(){$('angle-out').textContent=`${Math.round(aims[battle.active].angle)}°`;$('power-out').textContent=`${Math.round(aims[battle.active].power)}%`;}
function setAim(angle,power){const a=aims[battle.active];a.angle=clamp(angle,10,85);a.power=clamp(power,15,100);$('angle').value=a.angle;$('power').value=a.power;aimText();}
$('angle').oninput=$('power').oninput=()=>{if(!canAct())return;setAim(+$('angle').value,+$('power').value);did('aim');};
// A phone held sideways has very little height: one row of controls, and the sand gets the rest.
const slim=matchMedia('(max-height:560px) and (orientation:landscape)'),isSlim=()=>slim.matches;slim.addEventListener('change',()=>{quickKey='';if(battle)sync();measure();});
let art=[];const ammoText=n=>n===Infinity?'∞':String(n);
let quickKey='';
function renderQuick(mine){
 const ammo=players[battle.active].ammo,slots=[...new Set([0,...save.favourites,weapon])].slice(0,5);if(!slots.includes(weapon))slots[slots.length-1]=weapon;const shown=slots.slice(0,4);if(!shown.includes(weapon))shown[3]=weapon;
 const key=JSON.stringify([isSlim(),shown,shown.map(w=>ammo[w]===Infinity?-1:ammo[w]),weapon,mine]);if(key===quickKey)return;quickKey=key;
 if(isSlim()){const b=document.createElement('button'),img=new Image(),t=document.createElement('span'),n=document.createElement('small');img.src=art[weapon];img.alt='';t.textContent=WEAPONS[weapon].name;n.textContent=ammo[weapon]===Infinity?'Unlimited':`${ammo[weapon]} left`;t.append(n);b.className='one';b.append(img,t);b.disabled=!mine;b.setAttribute('aria-label',`${WEAPONS[weapon].name}. Change weapon`);b.onclick=openArsenal;$('quick').replaceChildren(b);return;}
 $('quick').replaceChildren(...shown.map(w=>{const b=document.createElement('button'),img=new Image(),n=document.createElement('span');img.src=art[w];img.alt='';n.className='ammo';n.textContent=ammoText(ammo[w]);b.append(img,WEAPONS[w].name,n);b.disabled=!mine||!ammo[w];b.className=w===weapon?'selected':'';b.setAttribute('aria-pressed',String(w===weapon));b.dataset.quick=w;b.title=WEAPONS[w].tip;b.onclick=()=>selectWeapon(w);return b;}),Object.assign(document.createElement('button'),{className:'all',innerHTML:'<strong>All</strong>20 weapons',disabled:!mine,onclick:openArsenal}));
}
function selectWeapon(w){if(!battle||isAway()||mode()!=='aim'||!players[battle.active].ammo[w])return;weapon=kept[battle.active]=w;show('arsenal',false);audio.play('tap');sync();canvas.focus({preventScroll:true});}
let group=0;
function openArsenal(){if(!canAct())return;did('arsenal');group=Math.max(0,WEAPON_GROUPS.findIndex(g=>g.items.includes(weapon)));show('arsenal',true);renderArsenal();audio.play('tap');}
function renderArsenal(){
 $('group-tabs').replaceChildren(...WEAPON_GROUPS.map((g,i)=>{const b=document.createElement('button');b.textContent=g.name;b.className=i===group?'selected':'';b.setAttribute('aria-pressed',String(i===group));b.onclick=()=>{group=i;audio.play('tap');renderArsenal();};return b;}));$('group-tip').textContent=`${WEAPON_GROUPS[group].tip}. Tap a star to keep a weapon in your quick row.`;
 $('weapon-grid').replaceChildren(...WEAPON_GROUPS[group].items.map(w=>{const d=WEAPONS[w],ammo=players[battle.active].ammo[w],card=document.createElement('div'),b=document.createElement('button'),img=new Image(),make=(tag,text,cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});card.className='weapon-card'+(w===weapon?' selected':'');img.src=art[w];img.alt='';b.className='weapon';b.disabled=!ammo;b.dataset.weapon=w;b.append(img,make('b',d.name),make('span',d.tip),make('small',`${d.damage?`Up to ${d.damage} damage`:'No damage'} · ${ammo===Infinity?'never runs out':`${ammo} left`}`,'left'));b.onclick=()=>selectWeapon(w);card.append(b);
  if(w){const on=save.favourites.includes(w),f=make('button',on?'★':'☆','fav'+(on?' on':''));f.setAttribute('aria-label',`${on?'Remove':'Add'} ${d.name} ${on?'from':'to'} quick row`);f.onclick=()=>{if(on)save.favourites=save.favourites.filter(n=>n!==w);else save.favourites=[...save.favourites,w].slice(-3);store();audio.play('tap');renderArsenal();sync();};card.append(f);}return card;}));
}
$('close-arsenal').onclick=()=>{show('arsenal',false);canvas.focus({preventScroll:true});};

// ---------- Taking a turn ----------
function drive(dir){if(!canAct())return;if(match.online){if(battle.fuel>.01)act({k:'move',d:dir});return;}const d=battle.move(dir*.3);if(d){audio.play('move');did('move');}processEvents();sync();}
function fire(){if(!canAct())return;const a=aims[battle.active];if(match.online){if(players[me()].ammo[weapon])act({k:'fire',angle:a.angle,power:a.power,weapon});return;}if(!battle.fire(a.angle,a.power,weapon)){toast('That one is empty.');return;}did('fire');processEvents();sync();}
function ability(){if(!canAct())return;if(match.online){act({k:'ability'});return;}if(battle.useAbility()){processEvents();sync();}}
$('fire').onclick=fire;$('ability').onclick=ability;
for(const [id,dir] of [['move-left',-1],['move-right',1]]){const b=$(id);b.onpointerdown=()=>{moving=dir;moveClock=0;drive(dir);};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>moving=0;b.onclick=e=>{if(e.detail===0)drive(dir);};}
let holding=null;$$('[data-step]').forEach(b=>{const [id,n]=b.dataset.step.split(','),step=()=>{if(!canAct())return;const a=aims[battle.active];setAim(a.angle+(id==='angle'?+n:0),a.power+(id==='power'?+n:0));audio.play('tick');did('aim');};b.onpointerdown=()=>{step();holding={step,t:-.35};};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>holding=null;b.onclick=e=>{if(e.detail===0)step();};});

function cancelAI(){aiEpoch++;aiWorker?.terminate();aiWorker=null;aiPlan=null;aiSwing=null;}
function thinkAhead(){
 cancelAI();const epoch=aiEpoch,snapshot=serializeBattle(battle),seed=(battle.seed+battle.turn*97)>>>0,options=match.options??{};snapshot.players=snapshot.players.map(({model,view,...p})=>p);aiWait=.9;let used=false;
 const take=plan=>{if(epoch===aiEpoch&&battle?.phase==='aim'&&battle.active===1)aiPlan=plan;};
 const fallback=()=>{if(used||epoch!==aiEpoch)return;used=true;aiWorker?.terminate();aiWorker=null;setTimeout(()=>{if(epoch!==aiEpoch)return;try{take(planAction(snapshot,match.level,seed,options));}catch{take({angle:45,power:50,weapon:0,move:0});}},0);};
 try{aiWorker=new Worker(new URL('./ai-worker.js?v=01a1694c',import.meta.url),{type:'module'});aiWorker.onmessage=({data})=>{if(data.epoch!==aiEpoch)return;data.error?fallback():take(data.action);};aiWorker.onerror=fallback;aiWorker.postMessage({epoch,snapshot,level:match.level,seed,options});}catch{fallback();}
}
// The computer drives over, swings its barrel into place, then fires.
function computerTurn(dt){
 aiWait-=dt;if(aiPlan&&aiWait<=0){const plan=aiPlan;aiPlan=null;battle.move(plan.move);if(plan.ability)battle.useAbility();weapon=plan.weapon;aiSwing={plan,from:{...aims[1]},t:0,wait:Math.abs(plan.move)/6};processEvents();sync();return;}
 if(aiSwing){const s=aiSwing;s.t+=dt;const k=clamp((s.t-s.wait)/.75,0,1),e=k*k*(3-2*k);setAim(s.from.angle+(s.plan.angle-s.from.angle)*e,s.from.power+(s.plan.power-s.from.power)*e);if(s.t>s.wait+.95){aiSwing=null;battle.fire(s.plan.angle,s.plan.power,s.plan.weapon);processEvents();sync();}}
}
function onTurn(){
 weapon=players[battle.active].ammo[kept[battle.active]]?kept[battle.active]:0;audio.scene({tense:battle.turn>=SUDDEN_TURN||players.some(p=>p.hp<p.maxHp*.3)});
 if(match.mode==='local'){$('handoff-title').textContent=`${match.names[battle.active]}, you’re up`;$('handoff-detail').textContent=`${TANKS[match.tanks[battle.active]].name} · ${players[battle.active].hp} health`;show('handoff',true);$('ready').focus({preventScroll:true});return;}
 battle.ready();if(match.online){battle.timer=match.limit;match.passed=false;remoteAim=null;toast(isAway()?'Friend’s turn':'Your turn','',1);if(!isAway())audio.play('turn');return;}
 if(battle.active===1)thinkAhead();else{audio.play('turn');toast('Your turn','',1);}
}
$('ready').onclick=()=>{show('handoff',false);battle?.ready();audio.play('turn');sync();canvas.focus({preventScroll:true});};
const SOUND={bounce:'bounce',split:'split',thunder:'thunder',magnet:'pull',gravity:'pull',punch:'spring',paint:'splat',foam:'splat',sticky:'splat',plant:'grow',fortress:'grow','drill-dig':'dig',burrow:'dig',drill:'dig',beacon:'beacon',ability:'ability','crate-open':'crate',crate:'parachute',fall:'fall','plant-break':'splat','fortress-break':'splat'};
function processEvents(){
 if(!battle)return;let ground=false,changed=false;
 for(const e of battle.drain()){
  fx.event(e);if(SOUND[e.type])audio.play(SOUND[e.type]);
  if(e.type==='terrain')ground=true;
  else if(e.type==='projectile'){if(!e.body.child&&!e.body.strike&&!e.body.rolling&&!e.body.weak&&!tracing)tracing={id:e.body.id,owner:battle.active,points:[]};}
  else if(e.type==='remove-projectile'){if(tracing?.id===e.id){traces[tracing.owner]=tracing.points;tracing.id=null;}}
  else if(e.type==='fire'){toastTime=0;$('toast').classList.remove('visible');tracing=null;lastBlast=null;const m=players[e.owner].model.userData;m.body.position.x=-.42;audio.launch(e.weapon);const a=aims[e.owner].angle*Math.PI/180,p=players[e.owner];fx.smoke(p.x+p.direction*Math.cos(a)*2,p.y+1.3+Math.sin(a)*2,0xf5ead2,6,.7);$('shot-name').textContent=WEAPONS[e.weapon].name;$('shot-description').textContent=WEAPONS[e.weapon].tip;$('shot-banner').classList.add('visible');tracing=null;
   const body=battle.bodies[0];if(body)tracing={id:body.id,owner:e.owner,points:[[body.x,body.y]]};}
  else if(e.type==='blast'||e.type==='quake'||e.type==='thunder'){const r=e.radius??3;if(e.type==='blast'){audio.play('blast',r/3);stage.burn(e.x,r);ground=true;}if(e.type==='quake')audio.play('blast',2);stage.toss(e.x,r);lastBlast={x:e.x,y:e.y,t:elapsed};trauma=Math.min(1,trauma+.18+r*.09);if(!calmMotion)flash=Math.min(.35,flash+r*.05);if((e.damage??0)>=25&&!ko)slow=.5;}
  else if(e.type==='damage'){audio.play('hit');changed=true;const p=players[e.player];p.view.hurt=1;if(p.hp<p.maxHp*.35&&!p.view.sooty){p.view.sooty=true;char(p.model,.72);}}
  else if(e.type==='barrel'){const p=props.find(p=>p.barrel&&p.x===e.x);if(p)p.g.visible=false;}
  else if(e.type==='crate')toast('Crate incoming!','Drive into it, or hit it with a blast.',2.4);
  else if(e.type==='soak'){changed=true;stage.rain.visible=true;toast(e.first?'The sprinkler is on!':'Drip, drip…',`Both tanks lose ${e.damage} health`,2.4);}
  else if(e.type==='timeout')toast('Time’s up!');
  else if(e.type==='turn'){$('shot-banner').classList.remove('visible');onTurn();changed=true;}
  else if(e.type==='won'){cancelAI();$('shot-banner').classList.remove('visible');endCoach(true);knockout(e.winner);}
  if(['shield','crate-open','ability','fall'].includes(e.type))changed=true;
 }
 if(ground){stage.updateGround();stage.settleProps();}if(changed)sync();
}
function char(model,k){model.traverse(o=>{if(o.isMesh&&o.material.color&&!o.material.emissive?.getHex()){const old=o.material;o.material=old.clone();o.material.onBeforeCompile=old.onBeforeCompile;o.material.customProgramCacheKey=old.customProgramCacheKey;o.material.color.multiplyScalar(k);}});}
function knockout(winner){
 ko={winner,t:0,shown:false};slow=1.1;for(let i=0;i<2;i++)if(winner!==i){const p=players[i],u=p.model.userData;char(p.model,.5);u.fly={vy:9,spin:5+i*2};fx.event({type:'blast',x:p.x,y:p.y+.8,weapon:0,radius:2.4});trauma=1;audio.play('blast',2);}
 setTimeout(()=>{if(ko)audio.play(match?.mode==='local'||winner===me()?'win':'lose');},900);sync();
}

// ---------- Aiming aids ----------
const overlay=stage.overlay,guide=new THREE.InstancedMesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:0xfffbe8,depthTest:false,transparent:true}),46);guide.frustumCulled=false;guide.renderOrder=4;overlay.add(guide);const dot=new THREE.Object3D();
const ghost=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xfff2c4,size:.2,transparent:true,opacity:.55,depthTest:false}));ghost.frustumCulled=false;ghost.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(200*3),3));overlay.add(ghost);
const spotMark=new THREE.Group();for(const r of [.7,-.7]){const m=new THREE.Mesh(new THREE.BoxGeometry(1.1,.17,.17),new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.85,depthTest:false}));m.rotation.z=r;m.renderOrder=4;spotMark.add(m);}overlay.add(spotMark);
const pointer=new THREE.Mesh(new THREE.ConeGeometry(.34,.6,4),new THREE.MeshBasicMaterial({color:0xffc64a}));pointer.rotation.x=Math.PI;overlay.add(pointer);for(const m of [guide,ghost,pointer,...spotMark.children])m.material.toneMapped=false;
function aids(){
 const on=canAct();guide.visible=on;pointer.visible=screen==='battle'&&mode()==='aim'&&!ko;if(pointer.visible){const m=players[battle.active].model.position;pointer.position.set(m.x,m.y+3.7+Math.sin(elapsed*4)*.14,0);pointer.rotation.y=elapsed*2;}
 const trace=on&&traces[battle.active];ghost.visible=spotMark.visible=!!trace&&trace.length>3;
 if(ghost.visible){const p=ghost.geometry.attributes.position,n=Math.min(200,trace.length),step=trace.length/n;for(let i=0;i<n;i++){const q=trace[Math.floor(i*step)];p.setXYZ(i,q[0],q[1],0);}p.needsUpdate=true;ghost.geometry.setDrawRange(0,n);const end=trace.at(-1);spotMark.position.set(end[0],end[1]+.2,.4);}
 if(!on)return;const me=players[battle.active],a=aims[battle.active],p=launch(me.x,me.y,a.angle,a.power,me.direction,weapon),n=Math.min(46,CHALLENGES[match.rules].guide+TANKS[match.tanks[battle.active]].guide+(match.campaign===0?8:0));let used=0;
 for(;used<n;used++){for(let k=0;k<3;k++)stepProjectile(p,.0175,battle.wind,battle.gravity*(weapon===7?.62:1));if(Math.abs(p.x)>WORLD.maxX||p.y<terrain.height(p.x)+.1)break;dot.position.set(p.x,p.y,.2);dot.scale.setScalar(1.15-used/n*.65);dot.updateMatrix();guide.setMatrixAt(used,dot.matrix);}
 guide.count=used;guide.instanceMatrix.needsUpdate=true;
}

// ---------- Slingshot, pinch and keys ----------
const fingers=new Map();let sling=null,pinch=0,middle=null,spinning=null;
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const stretch=()=>Math.min(innerWidth,innerHeight)*.36;
canvas.addEventListener('pointerdown',e=>{audio.wake();fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(fingers.size===2){sling=null;$('sling').classList.remove('on');const [a,b]=[...fingers.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2};spinning=null;}else if(battle&&(turning||e.button===2))spinning=e.pointerId;else if(canAct()&&e.button===0)sling={id:e.pointerId,x:e.clientX,y:e.clientY,before:{...aims[battle.active]},pulled:false};});
canvas.addEventListener('pointermove',e=>{
 const f=fingers.get(e.pointerId);if(!f)return;const px=f.x,py=f.y;f.x=e.clientX;f.y=e.clientY;if(spinning===e.pointerId){spin(f.x-px,f.y-py);return;}if(fingers.size===2){const [a,b]=[...fingers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoom=clamp(zoom*pinch/Math.max(20,d),.5,1.7);pinch=d;const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(battle&&middle)spin(m.x-middle.x,m.y-middle.y);middle=m;return;}
 if(sling?.id!==e.pointerId||!canAct())return;const dx=e.clientX-sling.x,dy=e.clientY-sling.y,len=Math.hypot(dx,dy);if(len<14&&!sling.pulled)return;sling.pulled=true;$('sling').classList.add('on');
 const line=$('sling-line');line.setAttribute('x1',sling.x);line.setAttribute('y1',sling.y);line.setAttribute('x2',e.clientX);line.setAttribute('y2',e.clientY);for(const [id,x,y] of [['sling-from',sling.x,sling.y],['sling-to',e.clientX,e.clientY]]){$(id).setAttribute('cx',x);$(id).setAttribute('cy',y);}
 setAim(Math.atan2(dy,-dx*players[battle.active].direction)*180/Math.PI,15+85*Math.min(1,len/stretch()));});
function drop(e){fingers.delete(e.pointerId);if(spinning===e.pointerId)spinning=null;if(sling?.id!==e.pointerId)return;const pulled=sling.pulled,before=sling.before;sling=null;$('sling').classList.remove('on');if(!pulled||!canAct())return;if(e.type==='pointercancel'){setAim(before.angle,before.power);return;}did('aim');if(settings.release)fire();}
canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',drop);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.5,1.7);},{passive:false});
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Escape'){if(!$('arsenal').classList.contains('hidden'))show('arsenal',false);else if(!$('help-modal').classList.contains('hidden'))show('help-modal',false);else if(!$('pause-menu').classList.contains('hidden'))show('pause-menu',false);else if(screen==='battle'&&!isModal())openPause();else if(['campaign','custom','online'].includes(screen))go('home');return;}
 if(!canAct()||(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))||(e.target.tagName==='INPUT'&&e.code.startsWith('Arrow')))return;const a=aims[battle.active];
 const act={Space:()=>!e.repeat&&fire(),ArrowUp:()=>setAim(a.angle+1,a.power),ArrowDown:()=>setAim(a.angle-1,a.power),KeyA:()=>setAim(a.angle,a.power-1),KeyD:()=>setAim(a.angle,a.power+1),ArrowLeft:()=>drive(-1),ArrowRight:()=>drive(1),KeyW:openArsenal,KeyE:ability,KeyC:cycleCamera,KeyR:()=>lookAround(!turning)}[e.code];
 if(act){act();if(/Arrow(Up|Down)|Key[AD]/.test(e.code))did('aim');e.preventDefault();}else if(/^Digit[1-4]$/.test(e.code)){const b=$('quick').children[+e.code.at(-1)-1];if(b?.dataset.quick)selectWeapon(+b.dataset.quick);}
});

// ---------- Menus ----------
for(const b of $$('[data-quality]'))b.onclick=()=>{settings.quality=b.dataset.quality;store();audio.play('tap');applyQuality();press('[data-quality]',b=>b.dataset.quality===settings.quality);};
function openPause(){$('pause-title').textContent=screen==='battle'?'Tea break':'Settings';$('resume').textContent=screen==='battle'?'Carry on':'Done';show('pause-leave',screen==='battle');show('restart',!match?.online);if(match?.online)$('pause-title').textContent='Still playing!';press('[data-quality]',b=>b.dataset.quality===settings.quality);$('opt-release').checked=settings.release;$('opt-shake').checked=settings.shake;show('pause-menu',true);$('resume').focus({preventScroll:true});}
$('pause').onclick=$('gear').onclick=openPause;$('resume').onclick=()=>{show('pause-menu',false);canvas.focus({preventScroll:true});};$('opt-release').onchange=e=>{settings.release=e.target.checked;store();};$('opt-shake').onchange=e=>{settings.shake=e.target.checked;store();};
$('help').onclick=()=>show('help-modal',true);$('close-help').onclick=()=>show('help-modal',false);$('replay-tips').onclick=()=>{save.tutorial=false;store();show('help-modal',false);rivalIndex=0;go('campaign');toast('Tips are back','They will show in the battle with Pip.',2.6);};
function soundButtons(){for(const [id,key,label,icon] of [['sound','sound','Sound effects','🔊'],['music','music','Music','♫']]){const b=$(id);b.textContent=icon;b.classList.toggle('off',!settings[key]);b.setAttribute('aria-pressed',String(settings[key]));b.title=`${label} ${settings[key]?'on':'off'}`;}}
for(const key of ['sound','music'])$(key).onclick=()=>{settings[key]=!settings[key];audio.wake();store();soundButtons();audio.play('tap');};
$('full2').onclick=()=>$('fullscreen').onclick();show('full2',!!document.fullscreenEnabled);
$('fullscreen').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen();}catch{toast('Fullscreen is unavailable here.');}};
const VIEWS={auto:'Auto',wide:'Wide',close:'Close'};function cycleCamera(){if(orbit.yaw||orbit.pitch){straighten();return;}view={auto:'wide',wide:'close',close:'auto'}[view];zoom=1;$('camera').innerHTML=`◎<span> ${VIEWS[view]}</span>`;$('camera').setAttribute('aria-label',`Camera: ${VIEWS[view]}. Change or straighten.`);if(isSlim())toast(VIEWS[view]+' view','',.9);}$('camera').onclick=cycleCamera;
// Turn the arena by hand: right-drag, two fingers, or the ⟲ button and an ordinary drag.
const orbit={yaw:0,pitch:0},turned={yaw:0,pitch:0};let turning=false;
function spin(dx,dy){orbit.yaw=clamp(orbit.yaw-dx*.0052,-1.1,1.1);orbit.pitch=clamp(orbit.pitch+dy*.0045,-.16,.95);$('camera').classList.add('moved');}
function straighten(){orbit.yaw=orbit.pitch=0;$('camera').classList.remove('moved');}
function lookAround(on){turning=on;$('orbit').classList.toggle('on',on);$('orbit').setAttribute('aria-pressed',String(on));if(on)toast('Drag to look around','Tap ⟲ again to go back to aiming.',2.2);}
$('orbit').onclick=()=>lookAround(!turning);$('camera').innerHTML='◎<span> Auto</span>';
addEventListener('pointerdown',()=>audio.wake(),{capture:true});

// ---------- Camera ----------
// The scene is framed inside whatever space the panels leave free.
let room={l:0,t:0,r:0,b:0},measured=0,portrait=false;
function measure(){
 const w=innerWidth,h=innerHeight,box=id=>$(id).getBoundingClientRect();portrait=h>w;measured=elapsed;
 if(!$('result').classList.contains('hidden')){const r=$('result').firstElementChild.getBoundingClientRect();room=portrait?{l:0,r:0,t:20,b:h-r.top}:{l:r.right,r:0,t:20,b:20};return;}
 if(screen==='battle'){const top=portrait?box('minimap').bottom+6:box('scoreboard').bottom;room={l:0,r:0,t:top,b:(h-box('dock').top)*(isSlim()?.45:1)};}
 else if(screen==='home')room=portrait?{l:0,r:0,t:120,b:h-box('tank-panel').top}:{l:w*.33,r:w-box('tank-panel').left,t:60,b:10};
 else if(screen==='campaign')room=portrait?{l:0,r:0,t:64,b:h-box('rival-panel').top}:{l:box('rival-panel').right,r:20,t:60,b:h-box('ladder').top};
 else{const id=screen==='online'?'online-panel':'custom-panel';room=portrait?{l:0,r:0,t:60,b:h-box(id).top}:{l:box(id).right,r:10,t:60,b:20};}
}
const look=new THREE.Vector3(0,3,0),wantLook=new THREE.Vector3(),offset={x:0,y:0};let distance=40,rise=.3;
function frame(){
 let width=43,height=13,up=.34;
 if(screen==='home'||screen==='campaign'||screen==='online'){wantLook.set(0,3.5,2);width=6.4;height=4.6;up=.2;}
 else if(screen==='custom'){wantLook.set(0,3.6,0);width=58;height=16;}
 else if(battle){
  const [a,b]=players,active=players[battle.active],body=battle.bodies.find(p=>!p.strike)??battle.bodies[0],mid=(a.x+b.x)/2;
  if(ko&&ko.winner>=0&&ko.t>1.3){const w=players[ko.winner];wantLook.set(w.x,w.y+1.6,0);width=11;height=8;up=.24;}
  else if(ko){const l=players[ko.winner===0?1:0];wantLook.set(l.x,l.y+1.6,0);width=13;height=9;}
  else if(view==='wide'){wantLook.set(0,4,0);width=52;height=14;}
  else if(mode()==='flight'&&body){wantLook.set(clamp(body.x,-22,22),Math.max(3.4,body.y*.78+.6),0);width=portrait?17:25;height=11;}
  else if(lastBlast&&mode()!=='aim'){wantLook.set(lastBlast.x,lastBlast.y+1.8,0);width=portrait?14:21;height=9;}
  else if(portrait||view==='close'){wantLook.set(active.x+active.direction*(portrait?4.6:6),active.y+3.2,0);width=portrait?15.5:23;height=9;}
  else{wantLook.set(mid,Math.min(4.3,Math.min(a.y,b.y)+(isSlim()?2.7:3)),0);width=Math.max(26,Math.abs(a.x-b.x)+8);height=isSlim()?10.5:12.5;}
 }
 const w=innerWidth,h=innerHeight,freeW=Math.max(120,w-room.l-room.r),freeH=Math.max(120,h-room.t-room.b),tan=Math.tan(camera.fov*Math.PI/360);
 return{distance:Math.max(width/2/(tan*freeW/freeH),height/2/tan)*h/freeH*(screen==='battle'&&!ko?zoom:1),up,x:(room.r-room.l)/2,y:(room.b-room.t)/2};
}
function place(k){const f=frame();look.lerp(wantLook,k);distance+=(f.distance-distance)*k;rise+=(f.up-rise)*k;offset.x+=(f.x-offset.x)*k;offset.y+=(f.y-offset.y)*k;turned.yaw+=(orbit.yaw-turned.yaw)*Math.min(1,k*2.5);turned.pitch+=(orbit.pitch-turned.pitch)*Math.min(1,k*2.5);const tip=Math.atan2(rise,.96)+turned.pitch,far=distance*Math.hypot(rise,.96)*(1+Math.abs(Math.sin(turned.yaw))*.2+Math.max(0,turned.pitch)*.3);camera.position.set(look.x+Math.sin(turned.yaw)*Math.cos(tip)*far,Math.max(2.5,look.y+Math.sin(tip)*far),look.z+Math.cos(turned.yaw)*Math.cos(tip)*far);camera.lookAt(look);camera.setViewOffset(innerWidth,innerHeight,offset.x,offset.y,innerWidth,innerHeight);scene.fog.near=distance+22;scene.fog.far=distance+125;}
function snapCamera(){measure();place(1);}
// Auto starts from the kind of device and steps down if frames take too long.
const LEVELS=['low','medium','high'];let level='high',ratio=1;
const best=()=>Math.min(devicePixelRatio,1.75);
function applyQuality(){level=settings.quality==='auto'?(matchMedia('(pointer:coarse)').matches?'medium':'high'):settings.quality;ratio=level==='low'?Math.min(1.25,devicePixelRatio):best();stage.setQuality(level);resize();}
function easeOff(){if(ratio>1.05){ratio=Math.max(1,ratio-.3);resize();}else if(level!=='low'&&settings.quality==='auto'){level=LEVELS[LEVELS.indexOf(level)-1];stage.setQuality(level);}else if(ratio>.8){ratio=Math.max(.8,ratio-.2);resize();}}
function resize(){renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();measure();}addEventListener('resize',resize);

// Keep the sand in front of each tank out of the way as tanks, craters and the camera move.
let watched='',watchClock=0;
function clearView(dt){if(!battle||(watchClock+=dt)<.09)return;const c=camera.position,t=players.map(p=>({x:p.model.position.x,y:Math.min(p.y,p.model.position.y)})),key=[c.x/2.5,c.y/2.5,c.z/5,...t.flatMap(p=>[p.x*3,p.y*4])].map(Math.round).join();if(key===watched)return;watched=key;watchClock=0;stage.sight.eye={x:c.x,y:c.y,z:Math.max(8,c.z)};stage.sight.tanks=t;stage.updateGround();}

// ---------- Tanks in motion ----------
function animateTanks(dt){
 const body=battle?.bodies[0];
 players.forEach((p,i)=>{
  const m=p.model,u=m.userData,v=p.view,dx=clamp(p.x-m.position.x,-dt*8,dt*8);m.position.x+=dx;if(dx){u.roll(dx*p.direction);if(m.position.y<terrain.height(m.position.x)+.1)stage.track(m.position.x-dx,m.position.x);}if(Math.abs(dx)>.02&&Math.random()<.3)fx.smoke(m.position.x-Math.sign(dx),m.position.y+.1,0xe7d5b0,1,.45);
  const floor=terrain.height(m.position.x);if(m.position.y>floor+.03){v.vy-=16*dt;m.position.y+=v.vy*dt;if(m.position.y<=floor){m.position.y=floor;if(v.vy<-3){v.squash=Math.min(.35,-v.vy*.035);fx.smoke(m.position.x,floor+.1,0xe7d5b0,5,.7);}v.vy=0;}}else{m.position.y+=(floor-m.position.y)*Math.min(1,dt*12);v.vy=0;}
  v.squash*=Math.exp(-dt*7);v.hurt=(v.hurt??0)*Math.exp(-dt*3);const s=m.scale.x;m.scale.y=s*(1-v.squash);u.body.position.x*=Math.exp(-dt*8);
  const slope=(terrain.height(m.position.x+.7)-terrain.height(m.position.x-.7))/1.4,tilt=clamp(Math.atan(slope)*p.direction,-.42,.42);u.body.rotation.z+=(tilt+Math.sin(elapsed*2+i)*.008+v.hurt*Math.sin(elapsed*38)*.07-u.body.rotation.z)*Math.min(1,dt*9);
  const aim=(aims[i]?.angle??45)*Math.PI/180-u.body.rotation.z;u.pivot.rotation.z+=(aim-u.pivot.rotation.z)*Math.min(1,dt*16);
  const lost=ko&&ko.winner!==i,won=ko?.winner===i,rival=players[1-i],threat=body&&Math.abs(body.x-p.x)<9&&body.owner!==i;if(won)m.position.y=floor+Math.abs(Math.sin(ko.t*6))*.7;
  face(m,elapsed,{mood:lost?'out':won?'happy':v.hurt>.3||threat||p.hp<p.maxHp*.25?'worried':battle?.active===i&&mode()==='aim'?'cross':'calm',look:body??rival});
  if(!lost&&p.hp<p.maxHp*.5&&Math.random()<dt*(p.hp<p.maxHp*.25?9:3.5))fx.smoke(m.position.x-p.direction*.7,m.position.y+1.6,p.hp<p.maxHp*.25?0x4d4a44:0x9a958a,1,.55);
  if(u.fly){const t=u.turret,f=u.fly;f.vy-=15*dt;t.position.y+=f.vy*dt;t.position.x-=dt*1.6;t.rotation.z+=f.spin*dt;t.rotation.x+=f.spin*.4*dt;if(t.position.y<.35&&f.vy<0){t.position.y=.35;f.vy*=-.3;f.spin*=.4;if(Math.abs(f.vy)<1){u.fly=null;}}if(Math.random()<dt*14)fx.smoke(m.position.x,m.position.y+1.2,0x55504a,1,.8);}
 });
}
const mini=$('minimap'),pen=mini.getContext('2d');
function drawMap(){
 const W=mini.width,H=mini.height,X=x=>(x+27)/54*W,Y=y=>H-6-y*7.2;pen.clearRect(0,0,W,H);pen.fillStyle=hex(AREAS[match.area].color);pen.beginPath();pen.moveTo(0,H);for(let x=-27;x<=27;x+=.5)pen.lineTo(X(x),Y(terrain.height(x)));pen.lineTo(W,H);pen.fill();
 const trace=traces[battle.active];if(canAct()&&trace){pen.fillStyle='#ffe9a8aa';trace.forEach((p,i)=>{if(i%4===0)pen.fillRect(X(p[0])-2,Y(p[1])-2,4,4);});}
 for(const c of battle.crates){pen.fillStyle='#f3d08a';pen.fillRect(X(c.x)-8,Y(terrain.height(c.x))-16,16,16);}
 players.forEach((p,i)=>{pen.fillStyle=i?'#ff8a55':'#5fd0bd';pen.beginPath();pen.arc(X(p.x),Y(p.y)-9,11,0,7);pen.fill();});pen.fillStyle='#fff';for(const b of battle.bodies){pen.beginPath();pen.arc(X(b.x),Math.max(8,Y(b.y)),7,0,7);pen.fill();}
}

// ---------- One frame ----------
let last=performance.now(),slowSum=0,slowCount=0;
function animate(now){
 requestAnimationFrame(animate);const raw=Math.min(.5,Math.max(0,(now-last)/1000)),real=Math.min(raw,.05);last=now;
 if(!document.hidden&&elapsed>2){slowSum+=raw;slowCount++;if(slowSum>2.5){if(slowSum/slowCount>1/40)easeOff();slowSum=slowCount=0;}}
 const paused=!match?.online&&isModal()&&$('result').classList.contains('hidden');slow=Math.max(0,slow-real);const dt=paused?0:real*(slow>0&&settings.shake&&!calmMotion?.32:1);elapsed+=real;if(elapsed-measured>.5)measure();
 if(toastTime>0&&(toastTime-=real)<=0)$('toast').classList.remove('visible');
 if(battle&&!paused&&!document.hidden){
  if(mode()==='aim'){if(isComputer())computerTurn(dt);if(turnLimit()&&battle.phase==='aim'&&!aiSwing){battle.timer=Math.max(0,battle.timer-dt);clockText();if(battle.timer<=0){cancelAI();sling=null;$('sling').classList.remove('on');if(match.online){if(!isAway()&&!match.passed){match.passed=true;act({k:'pass'});}}else{battle.pass();sync();}}}
   if(moving&&(moveClock+=dt)>.13){moveClock=0;drive(moving);}if(holding&&(holding.t+=dt)>.05){holding.t=0;holding.step();}}
  // Behind the other browser, perhaps after a pause? Play the shot faster until level.
  if(match.online)onlineFrame(dt);const hurry=match.online&&inbox.length&&mode()!=='aim'?5:1;accumulator+=dt*hurry;let steps=0;while(accumulator>=1/120&&steps++<8*hurry){const before=battle.phase;battle.step(1/120);accumulator-=1/120;if(tracing?.id!=null){const b=battle.bodies.find(b=>b.id===tracing.id);if(b&&steps%2)tracing.points.push([b.x,b.y]);}if(battle.phase!==before){processEvents();if(!battle)break;sync();}}
  processEvents();if(ko){ko.t+=real;if(ko.t>3.1&&!ko.shown){ko.shown=true;endMatch();}}
 }
 stage.update(elapsed,dt);fx.update(dt,battle);if(battle)animateTanks(dt);
 if(garage.visible&&hero){heroAge+=real;const pop=1.35*(1-Math.exp(-heroAge*7)*Math.cos(heroAge*11));hero.scale.setScalar(Math.max(.01,pop));hero.rotation.y=-.6+Math.sin(elapsed*.45)*.35;hero.userData.pivot.rotation.z=.3+Math.sin(elapsed*.8)*.09;face(hero,elapsed,{mood:screen==='campaign'?'cross':'calm'});}
 clearView(real);aids();place(1-Math.exp(-real*(mode()==='flight'?4.5:3)));
 trauma=Math.max(0,trauma-real*1.7);if(trauma&&settings.shake&&!calmMotion){const s=trauma*trauma*.75;camera.position.x+=Math.sin(elapsed*71)*s;camera.position.y+=Math.sin(elapsed*83+1)*s;camera.rotation.z+=Math.sin(elapsed*61+2)*s*.02;}
 if(battle&&portrait)drawMap();flash*=Math.exp(-real*9);stage.draw({focus:distance,range:screen==='battle'?9+distance*.1:screen==='custom'?16:3.4,time:elapsed,flash});
}
// Read-only view of the match, for tests and curious people.
window.__battalion=()=>({screen,mode:mode(),turn:battle?.turn,active:battle?.active,hp:players.map(p=>p.hp),x:players.map(p=>p.x),blast:lastBlast?elapsed-lastBlast.t:null,over:!!ko?.shown,code:net?.code,line,seen,waiting:inbox.length,fuel:battle?.fuel,wind:battle?.wind,sum:battle?battle.terrain.heights.reduce((a,b)=>a+b,0):0,graphics:`${level} x${ratio.toFixed(2)}`});
soundButtons();
Promise.race([Promise.all([document.fonts.load('700 40px Fredoka'),document.fonts.load('700 16px Nunito')]),new Promise(r=>setTimeout(r,1500))]).catch(()=>{}).then(()=>{art=fx.portraits(renderer);applyQuality();go('home');snapCamera();const invited=tidyCode(asked);if(invited.length===6){go('online');dial(invited,false);}show('loading',false);last=performance.now();requestAnimationFrame(animate);});
