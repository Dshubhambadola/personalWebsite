import {createStage} from './stage.js?v=5a7e5bf1';
import {createTankFactory} from './tank-models.js?v=5a7e5bf1';
import {finish,mesh,cut,decal} from './surfaces.js?v=5a7e5bf1';
import {WeaponFX} from './weapon-fx.js?v=5a7e5bf1';
import {createAudio} from './audio.js?v=5a7e5bf1';
import {Battle,SUDDEN_TURN} from './battle.js?v=5a7e5bf1';
import {AI_LEVELS,serializeBattle,planAction} from './ai.js?v=5a7e5bf1';
import {WORLD,WEAPONS,AREAS,CHALLENGES,clamp,launch,fly} from './physics.js?v=5a7e5bf1';
import {TANKS,PAINTS,RIVALS,WEAPON_GROUPS} from './roster.js?v=5a7e5bf1';
import {createDraft,daily,dayNumber,medal,shareText,recordDaily,achieve,progressOf,generator,ACHIEVEMENTS,HATS,FLAGS,TRAILS} from './modes.js?v=5a7e5bf1';
import {connect,makeCode,tidyCode,inviteLink} from './net.js?v=5a7e5bf1';
import {SAVE_KEY,readSave,totalStars,unlocked,nextRival,record} from './progress.js?v=5a7e5bf1';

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
const MODALS=['help-modal','pause-menu','handoff','result','arsenal','wardrobe'],isModal=()=>MODALS.some(id=>!$(id).classList.contains('hidden'));
const canAct=()=>screen==='battle'&&mode()==='aim'&&!isAway()&&!isModal();
const show=(id,on)=>$(id).classList.toggle('hidden',!on);
const press=(selector,test)=>$$(selector).forEach(b=>{const on=test(b);b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));});
function toast(text,small='',time=2){$('toast').textContent=text;if(small){const s=document.createElement('small');s.textContent=small;$('toast').append(s);}$('toast').classList.add('visible');toastTime=time;}

// ---------- Garage ----------
const garage=new THREE.Group();scene.add(garage);
// A tree stump makes a good stage.
{garage.position.set(0,0,2);const ring=n=>Array.from({length:72},(_,i)=>{const a=i/72*Math.PI*2,r=2.6+.07*Math.sin(a*5+n)+.045*Math.sin(a*13+n*2);return[Math.cos(a)*r,Math.sin(a)*r];}),bark=mesh(cut(ring(0),2,.1),finish(0x7b5638,'woodz'),garage,0,1.05,0);bark.rotation.x=Math.PI/2;const top=decal((c,w,h)=>{c.fillStyle='#d9ac6c';c.fillRect(0,0,w,h);for(let r=8;r<w*.5;r+=9+Math.sin(r)*5){c.strokeStyle=r%3<1?'#a8743f':'#bf8b50';c.globalAlpha=.55;c.lineWidth=2+Math.sin(r*.7)*1.5+1.5;c.beginPath();for(let a=0;a<=6.4;a+=.1){const k=r*(1+.03*Math.sin(a*3+r*.02)+.015*Math.sin(a*7));c.lineTo(w/2+Math.cos(a)*k,h/2+Math.sin(a)*k*1.0);}c.stroke();}c.strokeStyle='#8a5b32';c.lineWidth=5;for(const a of [.4,2.2,4.1]){c.beginPath();c.moveTo(w/2,h/2);c.lineTo(w/2+Math.cos(a)*w*.38,h/2+Math.sin(a)*h*.38);c.stroke();}},1024,1024,{transparent:false,roughness:.7});const face=mesh(new THREE.CircleGeometry(2.56,72),top,garage,0,2.155,0);face.rotation.x=-Math.PI/2;face.castShadow=false;}
let hero=null,heroKey='',heroAge=0;
function showHero(type,paint,team,wear={}){const key=[type,paint,team,wear.hat,wear.flag].join();if(key===heroKey)return;heroKey=key;if(hero)dispose(hero);hero=makeTank(type,team,paint,wear);hero.position.y=2.2;garage.add(hero);heroAge=0;}
function go(next){
 screen=next;cancelAI();if(!['battle','online','draft'].includes(next))hangUp();if(next!=='battle'){battle=null;match=null;clearModels();fx.clear();audio.scene({tense:false});show('result',false);show('pause-menu',false);show('handoff',false);endCoach();}
 for(const id of ['home','campaign','custom','online','draft','battle'])show(id,id===next);if(next!=='draft')draft=null;if(next!=='battle')endReplay(true);document.body.classList.toggle('is-online',!!net&&next==='battle');document.body.classList.toggle('in-battle',next==='battle');garage.visible=next==='home'||next==='campaign'||next==='online';guide.visible=ghost.visible=spotMark.visible=pointer.visible=false;zoom=1;
 if(next==='home'){setArea(0,0,true);renderHome();}if(next==='campaign'){chooseRival(rivalIndex);renderLadder();}if(next==='custom')renderCustom();if(next==='online'){setArea(0,0,true);renderOnline();}measure();
}
function setArea(area,hills=0,display=false){stage.applyArea(area,hills,display);fx.sand=stage.sand();fx.puffs.uniforms.uLit.value.setRGB(...[[1.45,1.3,1.05],[1.4,1.2,.95],[.75,.85,1.15],[1.3,1.25,1.2],[1.4,1.4,1.45]][area]);document.body.classList.toggle('night',area===2);audio.scene({night:area===2});}
function renderHome(){
 const t=TANKS[save.tank],stars=totalStars(save),i=nextRival(save),done=save.stars.every(Boolean);
 press('[data-tank]',b=>+b.dataset.tank===save.tank);$('tank-name').textContent=t.name;$('tank-line').textContent=t.line;$('stat-hp').style.width=`${t.hp/1.2}%`;$('stat-fuel').style.width=`${t.fuel/6*100}%`;$('stat-guide').style.width=`${35+t.guide*9}%`;
 $('tank-ability-icon').textContent=t.ability.icon;$('tank-ability').textContent=t.ability.name;$('tank-ability-tip').textContent=t.ability.tip;
 $('campaign-label').textContent=save.stars[0]?'Continue campaign':'Play campaign';$('campaign-sub').textContent=done?`All ten rivals beaten · ${stars} of 30 stars`:`${save.stars[0]?'Next':'First'}: ${RIVALS[i].name} · ${stars} of 30 stars`;
 $('paints').replaceChildren(...PAINTS.map((p,n)=>{const b=document.createElement('button'),open=stars>=p.stars;b.style.background='#'+(p.color??[0x3a8f88,0xd5a444,0xd96f53][save.tank]).toString(16).padStart(6,'0');b.className=`${open?'':'locked'} ${save.paints[save.tank]===n?'selected':''}`;b.setAttribute('aria-label',p.name+(open?'':`, needs ${p.stars} stars`));b.onclick=()=>{audio.play('tap');if(open){save.paints[save.tank]=n;store();renderHome();}$('paint-note').textContent=open?p.name:`${p.name} unlocks at ${p.stars} stars`;};return b;}));
 showHero(save.tank,PAINTS[save.paints[save.tank]].color,0,myWear());
 const today=save.daily.day===dayNumber();$('play-daily').querySelector('small').textContent=today?`${save.daily.shots.reduce((a,b)=>a+b,0)} points today`:save.daily.streak&&save.daily.day===dayNumber()-1?`${save.daily.streak} day streak`:'New puzzle';
}
const myWear=()=>({hat:save.wear.hat,flag:FLAGS[save.wear.flag].color});
// ---------- Things to wear, and how to earn them ----------
function renderWardrobe(){
 $('wear').replaceChildren(...[['hat','Hat',HATS],['flag','Flag',FLAGS],['trail','Shot trail',TRAILS]].map(([key,title,all])=>{const row=document.createElement('div'),h=document.createElement('b'),list=document.createElement('div');row.className='wear-row';h.textContent=title;list.className='chips';
  list.append(...all.map((x,n)=>{const b=document.createElement('button'),open=!x.need||save.earned.includes(x.need);b.className=(save.wear[key]===n?'selected ':'')+(open?'':'locked');b.textContent=x.name;if(typeof x.color==='number'){const dot=document.createElement('i');dot.style.background=hex(x.color);b.prepend(dot);}b.setAttribute('aria-pressed',String(save.wear[key]===n));b.onclick=()=>{audio.play('tap');if(open){save.wear[key]=n;store();renderWardrobe();renderHome();}else $('wear-note').textContent=`${x.name}: ${ACHIEVEMENTS.find(a=>a.id===x.need).text.toLowerCase()} to unlock it.`;};return b;}));row.append(h,list);return row;}));
 $('badges').replaceChildren(...ACHIEVEMENTS.map(a=>{const li=document.createElement('li'),got=save.earned.includes(a.id),b=document.createElement('b'),n=progressOf(save,a);li.className=got?'got':'';b.textContent=a.name;li.append(b,a.text+(n!=null&&!got?` (${n} of ${a.goal})`:''));return li;}));$('badge-count').textContent=`${save.earned.length} of ${ACHIEVEMENTS.length}`;
}
$('open-wardrobe').onclick=()=>{audio.play('tap');$('wear-note').textContent='Achievements unlock new things to wear.';renderWardrobe();show('wardrobe',true);};$('close-wardrobe').onclick=()=>show('wardrobe',false);
let prizes=[];
function earn(what){const fresh=achieve(save,what);if(!fresh.length)return;store();prizes.push(...fresh);audio.play('unlock');const a=fresh[0],prize=[...HATS,...FLAGS,...TRAILS].find(x=>x.need===a.id);setTimeout(()=>toast(a.name,prize?`Unlocked: ${prize.name}`:a.text,3),500);}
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
$('play-quick').onclick=()=>{const type=pick(3);start({mode:'computer',level:custom.level,rules:'tactical',area:pick(5),layout:pick(900),tanks:[save.tank,type],hats:[save.wear.hat,pick(3)?0:1+pick(5)],paints:[myPaint(),PAINTS[1+pick(5)].color],names:['You',COMPUTER_NAMES[pick(6)]],quick:true});};
$('play-custom').onclick=()=>{audio.play('tap');go('custom');};
function renderCustom(){
 for(const [key,attr] of [['mode','mode'],['level','level'],['rules','rules'],['rival','rival'],['area','area'],['game','game']])press(`[data-${attr}]`,b=>b.dataset[attr]===String(custom[key]));
 show('level-field',custom.mode==='computer');$('rival-label').textContent=custom.mode==='computer'?'Rival tank':'Player 2';
 $('rules-note').textContent=(custom.game==='classic'?'Draft ten weapons each, fire them all, highest score wins. ':'')+(custom.game==='classic'?{relaxed:'No wind and a long aim guide.',tactical:'Changing wind and a short guide.',expert:'Strong wind, a tiny guide and 25-second turns.'}:{relaxed:'No wind, a long aim guide and endless ammo.',tactical:'Changing wind, a short guide and limited special ammo.',expert:'Strong wind, a tiny guide, scarce ammo and 25-second turns.'})[custom.rules];
 $('area-note').textContent=['Dunes and twin peaks. The classic.','Steep ridges, and a jack-in-the-box in the middle.','Low gravity and bouncy mushrooms.','Slippery bubble hills. Floating bubbles deflect shots.','Icy ground, and snowmen to hide behind.'][custom.area];setArea(custom.area,layout);
}
for(const [attr,number] of [['mode'],['level'],['rules'],['game'],['rival',1],['area',1]])$$(`[data-${attr}]`).forEach(b=>b.onclick=()=>{custom[attr]=number?+b.dataset[attr]:b.dataset[attr];store();audio.play('tap');renderCustom();});
$('new-terrain').onclick=()=>{layout++;audio.play('tap');renderCustom();};
$('start-match').onclick=()=>{const local=custom.mode==='local';(custom.game==='classic'?startDraft:start)({mode:custom.mode,level:custom.level,rules:custom.rules,area:custom.area,layout,tanks:[save.tank,custom.rival],paints:[myPaint(),null],names:local?['Player 1','Player 2']:['You',COMPUTER_NAMES[pick(6)]]});};

$('play-classic').onclick=()=>{audio.play('tap');custom.game='classic';store();go('custom');};
$('play-daily').onclick=()=>{const today=dayNumber(),d=daily(today);start({mode:'computer',level:'easy',rules:'tactical',area:d.area,layout:d.layout,seed:d.seed,tanks:[d.tank,(d.tank+1)%3],paints:[myPaint(),0xf2e6c8],names:['You','Target'],hands:[d.weapons,[]],solo:3,daily:today,shift:d.move});};
$('play-practice').onclick=()=>practice();
const practice=()=>start({mode:'computer',level:'easy',rules:'relaxed',area:pick(5),layout:pick(900),tanks:[save.tank,pick(3)],paints:[myPaint(),0xf2e6c8],names:['You','Target'],solo:Infinity,practice:true,shift:pick(14)-7});

// ---------- Drafting weapons for a Classic match ----------
let draft=null;
function startDraft(config){
 drawArt(); const seed=config.seed??pick(4294967295);setArea(config.area,config.layout);go('draft');match={...config,seed};draft={...createDraft(seed),config:match,choice:-1,clock:0,sent:false,random:generator(seed+5)};
 // createDraft uses getters, so keep the original object for turn and done.
 draft.rules=createDraft(seed);renderDraft();measure();nextPick();
}
const draftMine=()=>match.mode==='local'||draft.rules.turn===me();
function nextPick(){if(!draft)return;draft.clock=0;draft.sent=false;if(match.mode==='computer'&&!draft.rules.done&&draft.rules.turn===1){const d=draft;setTimeout(()=>{if(draft===d&&!d.rules.done&&d.rules.turn===1)takeWeapon(d.rules.suggest(match.level,d.random));},650);}}
function takeWeapon(w){if(!draft||draft.rules.done)return;const by=draft.rules.turn;draft.rules.pick(w);draft.choice=-1;audio.play('pick');renderDraft();if(draft.rules.done){const d=draft;setTimeout(()=>{if(draft===d)start({...d.config,hands:d.rules.hands(),classic:true});},900);}else nextPick();}
function pumpDraft(){while(draft&&!draft.rules.done&&inbox[0]?.k==='pick')takeWeapon(inbox.shift().w);}
function renderDraft(){
 const d=draft.rules,mine=!d.done&&draftMine(),n=d.taken.length,hands=d.hands(),who=match.names[d.turn];
 $('draft-title').textContent=d.done?'Ready to roll!':match.mode==='local'?`${who}, choose a weapon`:mine?'Your pick':`${who} is choosing…`;$('draft-count').textContent=`Pick ${Math.min(20,n+1)} of 20`;
 $('draft-pool').replaceChildren(...d.pool.map(w=>{const b=document.createElement('button'),img=new Image(),s=document.createElement('span'),owner=hands.findIndex(h=>h.includes(w));img.src=art[w];img.alt='';s.textContent=WEAPONS[w].name;b.append(img,s);b.className=owner>=0?`taken by${owner}`:w===draft.choice?'selected':'';b.disabled=owner>=0||!mine;if(owner>=0)b.setAttribute('aria-label',`${WEAPONS[w].name}, taken by ${match.names[owner]}`);b.onclick=()=>{if(draft.choice===w){sendPick(w);return;}draft.choice=w;audio.play('tap');renderDraft();};return b;}));
 const c=WEAPONS[draft.choice];$('draft-name').textContent=c?`${c.name} · up to ${c.damage}`:mine?'Tap a weapon to see what it does':'';$('draft-tip').textContent=c?c.tip:mine?'You each fire all ten of yours. The highest score wins.':'';$('draft-take').disabled=!c||!mine;
 for(let i=0;i<2;i++){$(`draft-who${i}`).textContent=match.names[i];$(`draft-hand${i}`).replaceChildren(...hands[i].map(w=>{const m=new Image();m.src=art[w];m.alt=WEAPONS[w].name;m.title=WEAPONS[w].name;return m;}));$(`draft-side${i}`).classList.toggle('active',!d.done&&d.turn===i);}
}
function sendPick(w){if(!draft||draft.sent||!draftMine())return;if(match.online){draft.sent=true;net?.send({t:'act',turn:0,a:{k:'pick',w}});}else takeWeapon(w);}
$('draft-take').onclick=()=>sendPick(draft.choice);$('draft-leave').onclick=()=>{audio.play('tap');go(match?.online?'home':'custom');};

// ---------- Starting and finishing ----------
function clearModels(){for(const p of players)if(p.model)dispose(p.model);players=[];ko=null;}
function start(config){
 drawArt(); if(config.classic&&!config.hands){startDraft(config);return;}prizes=[];reel=best=shotInfo=null;
 battle=null;clearModels();fx.clear();setArea(config.area,config.layout);go('battle');match=config;
 battle=new Battle({area:config.area,rules:config.rules,seed:config.seed??pick(4294967295),terrain,tanks:config.tanks,hp:config.hp??[],calm:config.calm,extras:!config.solo,classic:config.hands??null,solo:config.solo??null});if(config.shift){const p=battle.players[1];p.x=clamp(p.x+config.shift,...battle.bounds);p.y=terrain.height(p.x);}match.points=!!(config.classic||config.solo);match.shots=[];const mineAt=config.me??0,hats=config.hats??[save.wear.hat,config.boss?3:0],flags=config.flags??[FLAGS[save.wear.flag].color,null];fx.trails={[mineAt]:TRAILS[save.wear.trail].color};battle.barrels=props.filter(p=>p.barrel).map(p=>({x:p.x,z:p.z,dead:false}));
 players=battle.players;players.forEach((p,i)=>{p.look={hat:hats[i],flag:flags[i]};p.model=makeTank(config.tanks[i],i,config.paints[i],p.look);if(config.boss&&i)p.model.scale.setScalar(1.22);p.model.rotation.y=i?Math.PI:0;p.model.position.set(p.x,p.y+3+i,0);p.view={vy:0,squash:0,spin:0,cheer:0,sulk:0};arena.add(p.model);});
 aims=[{angle:45,power:45},{angle:45,power:45}];remoteAim=null;if(config.online)battle.timer=config.limit;weapon=ready1(battle.active);kept=[0,0].map((_,i)=>ready1(i));traces=[null,null];tracing=null;lastBlast=null;slow=trauma=0;accumulator=0;view='auto';straighten();turned.yaw=turned.pitch=0;lookAround(false);watched='';
 for(let i=0;i<2;i++){$(`name${i}`).textContent=config.names[i];$(`lag${i}`).style.width='100%';}
 for(const id of MODALS)show(id,false);snapCamera();sync();toast(config.campaign!=null?`${config.names[1]} rolls in!`:AREAS[config.area].name,config.campaign!=null?AREAS[config.area].name:`${TANKS[config.tanks[0]].name} against ${TANKS[config.tanks[1]].name}`,2.6);
 if(config.campaign===0&&!save.tutorial)startCoach();audio.play('turn');canvas.focus({preventScroll:true});
}
const ready1=i=>Math.max(0,battle.players[i].ammo.findIndex(n=>n>0));
function endMatch(){
 if(match.daily!=null){endDaily();return;}
 {const won=ko.winner===me(),s=battle.stats[me()],did=[];if(match.mode!=='local'){if(won){did.push('win1');if(match.classic)did.push('classic');if(match.boss)did.push('boss');if(s.shots>=3&&s.hits===s.shots)did.push('accurate');}if(match.online)did.push('online');earn({did});}}
 const won=ko.winner===me(),draw=ko.winner<0,mine=players[me()],s=battle.stats[me()],local=match.mode==='local',who=local?battle.stats[Math.max(0,ko.winner)]:s;let outcome={stars:0,paints:[]};
 if(!local){outcome=record(save,match.campaign??null,{won,health:mine.hp/mine.maxHp,turns:battle.turn,best:s.best});store();}
 $('result-stars').replaceChildren(...(match.campaign!=null&&won?[0,1,2].map(i=>{const e=document.createElement('span');e.textContent='★';if(i>=outcome.stars)e.className='no';else setTimeout(()=>audio.play('star',i),300+i*300);return e;}):[]));
 $('result-title').textContent=draw?'A glorious draw!':local?`${match.names[ko.winner]} wins!`:won?(match.boss?'King of the backyard!':'You win!'):match.online?'Your friend wins':`${match.names[1]} wins`;
 $('result-detail').textContent=draw?'Mutually assured backyard chaos.':won&&match.boss?'The whole garden, from the shed to the washing line, is yours.':won||local?'The sandpit will never look the same.':players[1-me()].hp<players[1-me()].maxHp*.35?'So close to the washing line. One more go?':'Knock the sand off and have another go.';
 $('result-stats').replaceChildren(...[['Accuracy',`${Math.round(who.hits/Math.max(1,who.shots)*100)}%`],['Damage',who.dealt],['Best shot',who.best],['Turns',battle.turn]].map(([k,v])=>{const d=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;d.append(dt,dd);return d;}));
 $('result-unlock').textContent=[...outcome.paints.map(p=>`New paint: ${p.name}`),...prizes.map(a=>`Achievement: ${a.name}`)].join(' · ');if(match.classic){const [a,b]=battle.scores;$('result-detail').textContent=`${match.names[0]} ${a} · ${match.names[1]} ${b}`;}
 const more=match.campaign!=null&&won&&match.campaign<RIVALS.length-1;$('result-next').textContent=match.online?'Change tanks':match.campaign!=null?(more?'Next rival':'Campaign'):'New battle';$('result-again').textContent='Rematch';$('result-again').disabled=!!match.online&&!net;if(match.online)net?.send({t:'over',id:match.startId,winner:ko.winner});show('result',true);measure();$('result-next').focus({preventScroll:true});
}
$('result-next').onclick=()=>{if(match.daily!=null){shareDaily();return;}if(match.online){go('online');return;}if(match.campaign!=null){rivalIndex=Math.min(RIVALS.length-1,match.campaign+(ko?.winner===0?1:0));go('campaign');}else if(match.quick)$('play-quick').onclick();else go('custom');};
function endDaily(){
 const shots=match.shots.slice(0,3),total=shots.reduce((a,b)=>a+b,0),counted=recordDaily(save,match.daily,shots);store();if(counted)earn({});$('result-stars').textContent=medal(total);$('result-title').textContent=`${total} points`;$('result-detail').textContent=counted?`Best ${save.daily.best} · ${save.daily.streak} day${save.daily.streak===1?'':'s'} in a row. A new puzzle comes tomorrow.`:`Just for fun: today’s first try, ${save.daily.shots.reduce((a,b)=>a+b,0)} points, is the one that counts.`;
 $('result-stats').replaceChildren(...shots.map((v,i)=>{const d=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=`Shot ${i+1}`;dd.textContent=v;d.append(dt,dd);return d;}));
 $('result-unlock').textContent=prizes.map(a=>`Achievement: ${a.name}`).join(' · ');$('result-again').textContent='Try again';$('result-again').disabled=false;$('result-next').textContent='Share';show('result',true);measure();
}
async function shareDaily(){const text=`${shareText(save.daily.day,save.daily.shots)}\n${location.origin}${location.pathname}`;if(navigator.share&&matchMedia('(pointer:coarse)').matches){navigator.share({text}).catch(()=>{});return;}try{await navigator.clipboard.writeText(text);toast('Copied!','Paste it to your friends.');}catch{toast('Copying is blocked here',shareText(save.daily.day,save.daily.shots).split('\n')[1],3);}}
const again=()=>match.practice?practice():(match.classic?startDraft:start)({...match,hands:match.classic?null:match.hands,seed:match.daily!=null?match.seed:undefined,layout:match.campaign!=null||match.daily!=null?match.layout:pick(900)});$('result-again').onclick=()=>{if(match.online){net?.send({t:'ready',on:true});$('result-again').textContent='Waiting…';$('result-again').disabled=true;return;}again();};$('restart').onclick=again;$('result-home').onclick=$('leave').onclick=()=>go('home');

// ---------- Playing with a friend online ----------
// Both browsers run the same match. The room only passes moves along, in one agreed order,
// and a move happens here when it comes back from the room.
let net=null,lobby=null,line='',why='',inbox=[],seen=0,remoteAim=null,sentAim='',aimClock=0;
const EMOTES=['👍','😂','😱','🔥','Nice shot!','Oops!'],act=a=>net?.send({t:'act',turn:battle.turn,a});
function hangUp(){net?.close();net=null;lobby=null;line='';inbox=[];if(location.search)history.replaceState(null,'',location.pathname);}
function dial(code,create){
 hangUp();why='';net=connect(code,{create,kit:()=>({v:2,tank:save.tank,paint:save.paints[save.tank],hat:save.wear.hat,flag:save.wear.flag}),onMessage:hear,onState:(s,reason)=>{line=s;if(s==='closed'){why=reason;net=null;lobby=null;if(screen==='battle'||screen==='draft'){toast('Connection lost','The match could not be recovered.',3);go('online');}}
  $('line-note').textContent=s==='reconnecting'?'Reconnecting…':lobby?.seats[1-lobby.you]?.on===false?'Your friend lost connection. Holding their place…':'';if(screen==='online')renderOnline();}});
 history.replaceState(null,'',inviteLink(code));renderOnline();
}
function hear(m){
 if(m.t==='room'){
  const before=lobby;lobby=m;const them=m.seats[1-m.you];if(before&&!before.seats[1-m.you]&&them){audio.play('crate');toast('Your friend is here!');}
  $('line-note').textContent=them&&!them.on?'Your friend lost connection. Holding their place…':'';
  if(m.start&&m.phase!=='lobby'){if(m.start.id!==match?.startId){if(m.phase==='play')beginOnline(m,m.log??[]);}else if(m.log&&m.log.length>seen){inbox.push(...m.log.slice(seen));seen=m.log.length;pumpDraft();}}
  if(screen==='online')renderOnline();if(screen==='battle'&&match?.online&&ko?.shown&&them?.ready&&!m.seats[m.you].ready)$('result-again').textContent='Accept rematch';
 }else if(m.t==='act'){if(match?.online&&m.n===seen){inbox.push(m.a);seen++;pumpDraft();}}
 else if(m.t==='aim'){if(battle&&m.turn===battle.turn&&isAway())remoteAim=m;}
 else if(m.t==='emote'){const i=match?.order?.indexOf(m.seat);if(battle&&players[i]){fx.label(EMOTES[m.e],players[i].x,players[i].y+3.6,0xfff3cf,2.2);players[i].view[[2,5].includes(m.e)?'sulk':'cheer']=1.6;audio.play(m.e===5?'aww':'cheer');}}
 else if(m.t==='left'){if(screen==='draft')go('online');if(screen==='battle'){if(ko?.shown){$('result-again').disabled=true;$('result-again').textContent='Friend left';}else{go('online');}}toast('Your friend left','The room is still open.',3);}
}
function beginOnline(m,log){
 const s=m.start,mine=s.order.indexOf(m.you),paint=n=>PAINTS[n].color;let paints=s.paints.map(paint);if(s.tanks[0]===s.tanks[1]&&s.paints[0]===s.paints[1])paints=[paints[0],PAINTS[s.paints[1]?0:1].color];
 inbox=[];seen=log.length;const hat=n=>HATS[n]?n:0,flag=n=>FLAGS[n]?.color??null,config={online:true,classic:s.game==='classic',hats:s.hats.map(hat),flags:s.flags.map(flag),pickLimit:m.pickMs/1000,startId:s.id,mode:'online',me:mine,order:s.order,limit:m.turnMs/1000,seed:s.seed,area:s.area,layout:s.layout,rules:s.rules,tanks:s.tanks,paints,names:mine?['Friend','You']:['You','Friend']};
 if(config.classic){const picks=log.filter(a=>a.k==='pick');if(picks.length<20){startDraft(config);for(const a of picks)takeWeapon(a.w);return;}const d=createDraft(s.seed);for(const a of picks)d.pick(a.w);config.hands=d.hands();log=log.slice(20);}
 start(config);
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
const WHY={version:'One of you has an older copy of the game. Both refresh the page, then try again.',missing:'That room has closed, or the code is wrong.',full:'Two people are already playing in that room.',taken:'That code was just taken. Please try again.',offline:'The online rooms can’t be reached right now. Everything else still works.',lost:'The connection dropped for too long.',elsewhere:'This match was opened in another tab.',bad:'That didn’t work. Please try again.'};
function renderOnline(){
 const inRoom=!!lobby,busy=!!net&&!lobby;show('online-start',!inRoom);show('online-lobby',inRoom);$('online-note').textContent=busy?'Finding the room…':why?WHY[why]??WHY.bad:'No account needed. Send the link to a friend and play from any two browsers.';for(const id of ['online-create','online-join'])$(id).disabled=busy;
 const t=save.tank;press('[data-online-tank]',b=>+b.dataset.onlineTank===t);
 if(inRoom){const mine=lobby.seats[lobby.you],them=lobby.seats[1-lobby.you],host=lobby.host===lobby.you;
  $('room-code').textContent=net.code;$('seat-you').textContent=`${TANKS[mine.tank].name} · ${mine.ready?'ready':'choosing'}`;$('seat-them').textContent=!them?'Waiting for them to join…':!them.on?'Lost connection':`${TANKS[them.tank].name} · ${them.ready?'ready':'choosing'}`;$('seat-them').parentElement.classList.toggle('here',!!them?.on);
  press('[data-room-area]',b=>+b.dataset.roomArea===lobby.config.area);press('[data-room-rules]',b=>b.dataset.roomRules===lobby.config.rules);press('[data-room-game]',b=>b.dataset.roomGame===lobby.config.game);$$('[data-room-area],[data-room-rules],[data-room-game]').forEach(b=>b.disabled=!host);
  $('online-ready').textContent=mine.ready?'Not ready':'I’m ready';$('online-ready').disabled=line!=='open';$('lobby-note').textContent=line==='reconnecting'?'Reconnecting…':!them?'The battle starts when you are both ready.':host?'You choose the arena and rules.':'Your friend chooses the arena and rules.';
  if(screen==='online')showHero(mine.tank,PAINTS[mine.paint].color,lobby.you,myWear());
 }else if(screen==='online')showHero(t,PAINTS[save.paints[t]].color,0,myWear());
}
$('play-online').onclick=()=>{audio.play('tap');why='';go('online');};
$('online-create').onclick=()=>{audio.play('tap');dial(makeCode(),true);};
$('join-form').onsubmit=e=>{e.preventDefault();const c=tidyCode($('join-code').value);if(c.length===6)dial(c,false);else{why='missing';$('online-note').textContent='Codes have six letters and numbers.';}};
$('copy-link').onclick=async()=>{const link=inviteLink(net.code);try{await navigator.clipboard.writeText(link);toast('Link copied','Send it to your friend.');}catch{toast('Room '+net.code,'Your browser blocked copying. Share this code instead.',4);}};
if(navigator.share)$('share-link').onclick=()=>navigator.share({title:'Backyard Battalion',text:'Fancy a tank battle?',url:inviteLink(net.code)}).catch(()=>{});else show('share-link',false);
$$('[data-online-tank]').forEach(b=>b.onclick=()=>{save.tank=+b.dataset.onlineTank;store();audio.play('tap');net?.send({t:'kit',tank:save.tank,paint:save.paints[save.tank],hat:save.wear.hat,flag:save.wear.flag});renderOnline();});
$$('[data-room-area],[data-room-rules],[data-room-game]').forEach(b=>b.onclick=()=>{const c={...lobby.config};if(b.dataset.roomArea)c.area=+b.dataset.roomArea;else if(b.dataset.roomGame)c.game=b.dataset.roomGame;else c.rules=b.dataset.roomRules;audio.play('tap');net?.send({t:'config',...c});});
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
 const top=Math.max(80,...battle.scores),shotsLeft=i=>players[i].ammo.reduce((x,y)=>x+(y===Infinity?0:y),0);
 players.forEach((p,i)=>{const pts=match.points,target=match.solo&&i===1,w=target?'0%':pts?`${battle.scores[i]/top*100}%`:`${p.hp/p.maxHp*100}%`;$(`hp${i}`).textContent=target?'':pts?battle.scores[i]:p.hp;$(`bar${i}`).style.width=$(`lag${i}`).style.width=w;$(`score${i}`).classList.toggle('active',i===a);$(`tag${i}`).textContent=[p.shield?`Shield ${p.shield}`:'',p.guard?'Dug in':'',match.classic?`${shotsLeft(i)} shot${shotsLeft(i)===1?'':'s'} left`:'',!p.shield&&!p.guard&&!match.classic?(target?'Hit it for points':match.practice?'Points so far':TANKS[match.tanks[i]].name):''].filter(Boolean).join(' · ');});
 const w=battle.wind;$('turn-count').textContent=match.practice?'Practice':match.daily!=null?`Shot ${Math.min(3,battle.stats[0].shots+(mode()==='aim'?1:0))} of 3`:match.classic?`Shot ${Math.ceil(battle.turn/2)} of 10`:`Turn ${battle.turn}`;$('wind').className=`wind ${w===0?'calm':w<0?'left':''}`;$('wind').style.setProperty('--force',Math.abs(w));$('wind-value').textContent=w===0?'No wind':Math.abs(w).toFixed(1);$('wind').title=w===0?'No wind':`Wind blowing ${w<0?'left':'right'}`;clockText();
 $('battle').classList.toggle('waiting',!mine);for(const id of ['fire','angle','power','move-left','move-right'])$(id).disabled=!mine;$$('[data-step]').forEach(b=>b.disabled=!mine);$('fire').textContent=mine?'FIRE!':mode()==='flight'||mode()==='resolve'?'…':isAway()?'Aiming':'…';
 const on=battle.encoreReady||p.guard&&mine||battle.boost>1;$('ability-icon').textContent=kit.ability.icon;$('ability-name').textContent=on?'Ready!':kit.ability.name;$('ability').title=kit.ability.tip;$('ability').classList.toggle('on',on);$('ability').disabled=!mine||!p.ability;
 $('fuel').textContent=`${battle.fuel.toFixed(1)} m`;$('fuel-bar').style.width=`${battle.fuel/p.fuelMax*100}%`;$('angle').value=aims[a].angle;$('power').value=aims[a].power;aimText();renderQuick(mine);
 const live=battle.hazards.filter(h=>['sticky','paint','plant','fortress','mud'].includes(h.kind)&&!(h.hp<=0)),notes=new Set(live.map(h=>h.kind==='sticky'?(h.due===battle.turn?'Toffee goes off after this turn':'Toffee goes off next turn'):`${{paint:'Paint',plant:'Plant',fortress:'Foam walls',mud:'Mud'}[h.kind]}: ${h.expires-battle.turn} turn${h.expires-battle.turn===1?'':'s'} left`));
 $('hazard-status').replaceChildren(...(coach===null?[...notes]:[]).map(t=>{const s=document.createElement('span');s.textContent=t;return s;}));
}
const turnLimit=()=>match.online?match.limit:CHALLENGES[match.rules].time;
function clockText(){const timed=turnLimit();$('extra-value').textContent=timed?`${Math.ceil(battle.timer)}s`:battle.turn>=SUDDEN_TURN&&!match.points?'Sprinkler!':AREAS[match.area].gravity<9?'Low gravity':AREAS[match.area].slide?'Slippery':'';$('extra-value').classList.toggle('urgent',!!timed&&battle.timer<=7);show('extra-value',!!$('extra-value').textContent);}
function aimText(){$('angle-out').textContent=`${Math.round(aims[battle.active].angle)}°`;$('power-out').textContent=`${Math.round(aims[battle.active].power)}%`;}
function setAim(angle,power){const a=aims[battle.active];a.angle=clamp(angle,10,85);a.power=clamp(power,15,100);$('angle').value=a.angle;$('power').value=a.power;aimText();}
$('angle').oninput=$('power').oninput=()=>{if(!canAct())return;setAim(+$('angle').value,+$('power').value);did('aim');};
// A phone held sideways has very little height: one row of controls, and the sand gets the rest.
const slim=matchMedia('(max-height:560px) and (orientation:landscape)'),isSlim=()=>slim.matches;slim.addEventListener('change',()=>{quickKey='';if(battle)sync();measure();});
// Weapon portraits are drawn shortly after the garage appears, or at once if they are needed sooner.
let art=[];function drawArt(){if(art.length)return;art=fx.portraits(renderer);resize();}
const ammoText=n=>n===Infinity?'∞':String(n);
let quickKey='';
function renderQuick(mine){
 const ammo=players[battle.active].ammo,held=match.hands?ammo.map((n,w)=>n?w:-1).filter(w=>w>=0):null,slots=held?[weapon,...held.filter(w=>w!==weapon)].slice(0,4):[...new Set([0,...save.favourites,weapon])].slice(0,5);if(!slots.includes(weapon))slots[slots.length-1]=weapon;const shown=slots.slice(0,4);if(!shown.includes(weapon))shown[3]=weapon;
 const key=JSON.stringify([isSlim(),shown,shown.map(w=>ammo[w]===Infinity?-1:ammo[w]),weapon,mine]);if(key===quickKey)return;quickKey=key;
 if(isSlim()){const b=document.createElement('button'),img=new Image(),t=document.createElement('span'),n=document.createElement('small');img.src=art[weapon];img.alt='';t.textContent=WEAPONS[weapon].name;n.textContent=ammo[weapon]===Infinity?'Unlimited':`${ammo[weapon]} left`;t.append(n);b.className='one';b.append(img,t);b.disabled=!mine;b.setAttribute('aria-label',`${WEAPONS[weapon].name}. Change weapon`);b.onclick=openArsenal;$('quick').replaceChildren(b);return;}
 $('quick').replaceChildren(...shown.map(w=>{const b=document.createElement('button'),img=new Image(),n=document.createElement('span');img.src=art[w];img.alt='';n.className='ammo';n.textContent=ammoText(ammo[w]);b.append(img,WEAPONS[w].name,n);b.disabled=!mine||!ammo[w];b.className=w===weapon?'selected':'';b.setAttribute('aria-pressed',String(w===weapon));b.dataset.quick=w;b.title=WEAPONS[w].tip;b.onclick=()=>selectWeapon(w);return b;}),Object.assign(document.createElement('button'),{className:'all',innerHTML:`<strong>All</strong>${held?held.length:WEAPONS.length} weapon${held?.length===1?'':'s'}`,disabled:!mine,onclick:openArsenal}));
}
function selectWeapon(w){if(!battle||isAway()||mode()!=='aim'||!players[battle.active].ammo[w])return;weapon=kept[battle.active]=w;show('arsenal',false);audio.play('tap');sync();canvas.focus({preventScroll:true});}
let group=0;
function openArsenal(){if(!canAct())return;did('arsenal');group=Math.max(0,WEAPON_GROUPS.findIndex(g=>g.items.includes(weapon)));show('arsenal',true);renderArsenal();audio.play('tap');}
function renderArsenal(){
 const mine=match.hands?[...new Set(match.hands[battle.active])]:null;show('group-tabs',!mine);
 $('group-tabs').replaceChildren(...WEAPON_GROUPS.map((g,i)=>{const b=document.createElement('button');b.textContent=g.name;b.className=i===group?'selected':'';b.setAttribute('aria-pressed',String(i===group));b.onclick=()=>{group=i;audio.play('tap');renderArsenal();};return b;}));$('group-tip').textContent=mine?'Every weapon here fires once. Faded ones are spent.':`${WEAPON_GROUPS[group].tip}. Tap a star to keep a weapon in your quick row.`;
 $('weapon-grid').replaceChildren(...(mine??WEAPON_GROUPS[group].items).map(w=>{const d=WEAPONS[w],ammo=players[battle.active].ammo[w],card=document.createElement('div'),b=document.createElement('button'),img=new Image(),make=(tag,text,cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});card.className='weapon-card'+(w===weapon?' selected':'');img.src=art[w];img.alt='';b.className='weapon';b.disabled=!ammo;b.dataset.weapon=w;b.append(img,make('b',d.name),make('span',d.tip),make('small',`${d.damage?`Up to ${d.damage} damage`:'No damage'} · ${ammo===Infinity?'never runs out':`${ammo} left`}`,'left'));b.onclick=()=>selectWeapon(w);card.append(b);
  if(w&&!mine){const on=save.favourites.includes(w),f=make('button',on?'★':'☆','fav'+(on?' on':''));f.setAttribute('aria-label',`${on?'Remove':'Add'} ${d.name} ${on?'from':'to'} quick row`);f.onclick=()=>{if(on)save.favourites=save.favourites.filter(n=>n!==w);else save.favourites=[...save.favourites,w].slice(-3);store();audio.play('tap');renderArsenal();sync();};card.append(f);}return card;}));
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
 cancelAI();const epoch=aiEpoch,snapshot=serializeBattle(battle),seed=(battle.seed+battle.turn*97)>>>0,options=match.options??{};snapshot.players=snapshot.players.map(({model,view,look,...p})=>p);aiWait=.9;let used=false;
 const take=plan=>{if(epoch===aiEpoch&&battle?.phase==='aim'&&battle.active===1)aiPlan=plan;};
 const fallback=()=>{if(used||epoch!==aiEpoch)return;used=true;aiWorker?.terminate();aiWorker=null;setTimeout(()=>{if(epoch!==aiEpoch)return;try{take(planAction(snapshot,match.level,seed,options));}catch{take({angle:45,power:50,weapon:0,move:0});}},0);};
 try{aiWorker=new Worker(new URL('./ai-worker.js?v=5a7e5bf1',import.meta.url),{type:'module'});aiWorker.onmessage=({data})=>{if(data.epoch!==aiEpoch)return;data.error?fallback():take(data.action);};aiWorker.onerror=fallback;aiWorker.postMessage({epoch,snapshot,level:match.level,seed,options});}catch{fallback();}
}
// The computer drives over, swings its barrel into place, then fires.
function computerTurn(dt){
 aiWait-=dt;if(aiPlan&&aiWait<=0){const plan=aiPlan;aiPlan=null;battle.move(plan.move);if(plan.ability)battle.useAbility();weapon=plan.weapon;aiSwing={plan,from:{...aims[1]},t:0,wait:Math.abs(plan.move)/6};processEvents();sync();return;}
 if(aiSwing){const s=aiSwing;s.t+=dt;const k=clamp((s.t-s.wait)/.75,0,1),e=k*k*(3-2*k);setAim(s.from.angle+(s.plan.angle-s.from.angle)*e,s.from.power+(s.plan.power-s.from.power)*e);if(s.t>s.wait+.95){aiSwing=null;battle.fire(s.plan.angle,s.plan.power,s.plan.weapon);processEvents();sync();}}
}
function onTurn(){
 weapon=players[battle.active].ammo[kept[battle.active]]?kept[battle.active]:ready1(battle.active);audio.scene({tense:battle.turn>=SUDDEN_TURN||match.classic&&battle.turn>16||players.some(p=>p.hp<p.maxHp*.3)});
 if(match.mode==='local'&&!match.solo){$('handoff-title').textContent=`${match.names[battle.active]}, you’re up`;$('handoff-detail').textContent=`${TANKS[match.tanks[battle.active]].name} · ${players[battle.active].hp} health`;show('handoff',true);$('ready').focus({preventScroll:true});return;}
 battle.ready();if(match.online){battle.timer=match.limit;match.passed=false;remoteAim=null;toast(isAway()?'Friend’s turn':'Your turn','',1);if(!isAway())audio.play('turn');return;}
 if(battle.active===1)thinkAhead();else{audio.play('turn');if(!match.solo)toast('Your turn','',1);}
}
$('ready').onclick=()=>{show('handoff',false);battle?.ready();audio.play('turn');sync();canvas.focus({preventScroll:true});};
const SOUND={bounce:'bounce',split:'split',thunder:'thunder',magnet:'pull',gravity:'pull',punch:'spring',paint:'splat',foam:'splat',sticky:'splat',plant:'grow',fortress:'grow','drill-dig':'dig',burrow:'dig',drill:'dig',beacon:'beacon',ability:'ability','crate-open':'crate',crate:'parachute',fall:'fall','plant-break':'splat','fortress-break':'splat','snowman-break':'splat',gnome:'march',mud:'splat',wasps:'buzz',sprinkler:'spray'};
const buzz=p=>{if(settings.buzz)navigator.vibrate?.(p);};
// What made this shot special? Worked out as it flies, announced when the dust settles.
let shotInfo=null,reel=null,best=null;
function callOut(text){const c=$('callout');c.textContent=text;c.classList.remove('show');void c.offsetWidth;c.classList.add('show');}
function judge(){
 const s=shotInfo;shotInfo=null;if(!s||!players.length)return;match.shots.push(battle.scores[0]-s.score);const v=players[s.by].view,mine=s.by===me()&&match.mode!=='local';
 if(!s.hurt){if(!s.helped){v.sulk=1.3;}return;}
 v.cheer=1.5;players[1-s.by].view.sulk=1.2;const words=[s.far>=30&&'FROM WAY BACK!',s.trick&&'TRICK SHOT!',s.bounced&&s.hurt>=15&&'OFF THE BOUNCE!',s.top>=24&&'OUT OF THE CLOUDS!',s.hurt>=45&&'SMASHED IT!'].filter(Boolean);if(words[0]){callOut(words[0]);audio.play('cheer');}
 if(mine)earn({did:[...(s.far>=30?['long']:[]),...(s.bounced?['bounce']:[])]});
 if(reel){reel.hurt=s.hurt;if(!best||s.hurt>best.hurt)best=reel;}
}
function processEvents(){
 if(!battle)return;let ground=false,changed=false;
 for(const e of battle.drain()){
  record1(e);
  fx.event(e);if(SOUND[e.type])audio.play(SOUND[e.type]);
  if(e.type==='terrain')ground=true;
  else if(e.type==='projectile'){if(!e.body.child&&!e.body.strike&&!e.body.rolling&&!e.body.weak&&!tracing)tracing={id:e.body.id,owner:battle.active,points:[]};}
  else if(e.type==='remove-projectile'){if(tracing?.id===e.id){traces[tracing.owner]=tracing.points;tracing.id=null;}}
  else if(e.type==='fire'){toastTime=0;const from=players[e.owner];shotInfo={by:e.owner,x:from.x,far:0,hurt:0,top:0,bounced:false,trick:false,helped:[2,11,18].includes(e.weapon),score:battle.scores[0]};if(e.owner===me()&&match.mode!=='local')earn({fired:e.weapon,count:match.practice?{practice:1}:{}});$('toast').classList.remove('visible');tracing=null;lastBlast=null;const m=players[e.owner].model.userData;m.body.position.x=-.42;audio.launch(e.weapon);const a=aims[e.owner].angle*Math.PI/180,p=players[e.owner];fx.smoke(p.x+p.direction*Math.cos(a)*2,p.y+1.3+Math.sin(a)*2,0xf5ead2,6,.7);$('shot-name').textContent=WEAPONS[e.weapon].name;$('shot-description').textContent=WEAPONS[e.weapon].tip;$('shot-banner').classList.add('visible');tracing=null;
   const body=battle.bodies[0];if(body)tracing={id:body.id,owner:e.owner,points:[[body.x,body.y]]};}
  else if(e.type==='blast'||e.type==='quake'||e.type==='thunder'){const r=e.radius??3;buzz(Math.round(12+r*8));if(e.type==='blast'){audio.play('blast',r/3);stage.burn(e.x,r);ground=true;}if(e.type==='quake')audio.play('blast',2);stage.toss(e.x,r);lastBlast={x:e.x,y:e.y,t:elapsed};trauma=Math.min(1,trauma+.18+r*.09);if(!calmMotion)flash=Math.min(.35,flash+r*.05);if((e.damage??0)>=25&&!ko)slow=.5;}
  else if(e.type==='bounce'){if(shotInfo)shotInfo.bounced=true;}
  else if(e.type==='feature'){if(shotInfo)shotInfo.trick=true;audio.play({jack:'boing',mushroom:'boing',bubble:'pop'}[e.kind]);}
  else if(e.type==='damage'){audio.play('hit');changed=true;const p=players[e.player];p.view.hurt=1;if(shotInfo&&e.player!==shotInfo.by){shotInfo.hurt+=e.damage;shotInfo.far=Math.max(shotInfo.far,Math.abs(p.x-shotInfo.x));if(reel)reel.last=reel.t;}if(e.player===me()&&match.mode!=='local'&&!match.solo)buzz([50,40,90]);if(!match.points&&p.hp<p.maxHp*.35&&!p.view.sooty){p.view.sooty=true;char(p.model,.72);}}
  else if(e.type==='barrel'){const p=props.find(p=>p.barrel&&p.x===e.x);if(p)p.g.visible=false;}
  else if(e.type==='crate')toast('Crate incoming!','Drive into it, or hit it with a blast.',2.4);
  else if(e.type==='soak'){changed=true;stage.rain.visible=true;toast(e.first?'The sprinkler is on!':'Drip, drip…',`Both tanks lose ${e.damage} health`,2.4);}
  else if(e.type==='timeout')toast('Time’s up!');
  else if(e.type==='crate-open'){if(e.player===me()&&match.mode!=='local')earn({count:{crates:1}});}
  else if(e.type==='turn'){$('shot-banner').classList.remove('visible');judge();if(battle)onTurn();changed=true;}
  else if(e.type==='won'){cancelAI();$('shot-banner').classList.remove('visible');endCoach(true);judge();e.points?final(e.winner):knockout(e.winner);}
  if(['shield','crate-open','ability','fall'].includes(e.type))changed=true;
 }
 if(ground){stage.updateGround();stage.settleProps();}if(changed)sync();
}
function char(model,k){model.traverse(o=>{if(o.isMesh&&o.material.color&&!o.material.emissive?.getHex()){const old=o.material;o.material=old.clone();o.material.onBeforeCompile=old.onBeforeCompile;o.material.customProgramCacheKey=old.customProgramCacheKey;o.material.color.multiplyScalar(k);}});}
// Points matches end with a cheer rather than a bang.
function final(winner){ko={winner,t:0,shown:false,points:true};players.forEach((p,i)=>p.view[winner===i||match.solo?'cheer':'sulk']=9);audio.play(match.mode==='local'||winner===me()?'win':winner<0?'turn':'lose');sync();}
// ---------- Action replay ----------
// While a shot flies we keep what was on screen; the best one is shown again from the side.
let replay=null;
function record1(e){if(e.type==='fire')reel={t:0,frames:[],events:[],start:null,last:null};if(!reel||['turn','won','crate','soak','timeout','move'].includes(e.type))return;if(reel.events.length<900)reel.events.push({t:reel.t,e:e.type==='terrain'?{type:'terrain',heights:terrain.heights.slice()}:e.type==='projectile'?{type:'projectile',body:{...e.body}}:e});}
function film(dt){if(!reel||!battle)return;if(!reel.start)reel.start={heights:ground0??terrain.heights.slice()};if(!['flight','resolve'].includes(battle.phase)){return;}reel.t+=dt;if(reel.frames.length<1400)reel.frames.push({t:reel.t,b:battle.bodies.map(b=>({...b})),p:players.map(p=>[p.x,p.y])});}
let ground0=null;
function beginReplay(tape,done){
 if(!tape?.last||calmMotion||!settings.shake||tape.frames.length<20){done();return;}
 const from=Math.max(0,tape.last-2.3),end=tape.last+1.5;replay={tape,t:from,end,done,i:0,shown:false,kept:{heights:terrain.heights.slice(),p:players.map(p=>[p.x,p.y])}};
 fx.clear();terrain.heights.set(tape.start.heights);while(replay.i<tape.events.length&&tape.events[replay.i].t<from){const e=tape.events[replay.i++].e;if(e.type==='terrain')terrain.heights.set(e.heights);}
 const f=tape.frames.find(f=>f.t>=from)??tape.frames[0];for(const b of f.b)fx.addProjectile(b);
 players.forEach((p,i)=>{dispose(p.model);p.model=makeTank(match.tanks[i],i,match.paints[i],p.look);if(match.boss&&i)p.model.scale.setScalar(1.22);p.model.rotation.y=i?Math.PI:0;[p.x,p.y]=f.p[i];p.model.position.set(p.x,p.y,0);Object.assign(p.view,{vy:0,cheer:0,sulk:0,hurt:0,sooty:false});arena.add(p.model);});
 stage.updateGround();document.body.classList.add('replaying');$('replay-note').textContent=ko?.points?'Best shot of the match · tap to skip':'Action replay · tap to skip';
}
function runReplay(dt){
 const r=replay,{tape}=r;r.t+=dt*.5;let ground=false;while(r.i<tape.events.length&&tape.events[r.i].t<=r.t){const {e}=tape.events[r.i++];if(e.type==='terrain'){terrain.heights.set(e.heights);ground=true;}else{fx.event(e);if(e.type==='blast'){audio.play('blast',(e.radius??3)/3);trauma=Math.min(1,trauma+.4);}if(SOUND[e.type])audio.play(SOUND[e.type]);if(e.type==='damage')players[e.player].view.hurt=1;}}
 if(ground)stage.updateGround();let f=tape.frames[0];for(const x of tape.frames)if(x.t<=r.t)f=x;else break;players.forEach((p,i)=>[p.x,p.y]=f.p[i]);r.bodies=f.b;
 if(!r.shown&&!ko.points&&r.t>=tape.last){r.shown=true;explodeLoser(ko.winner);}
 if(r.t>=r.end)endReplay();
}
function endReplay(quiet=false){const r=replay;if(!r)return;replay=null;document.body.classList.remove('replaying');if(quiet)return;terrain.heights.set(r.kept.heights);players.forEach((p,i)=>[p.x,p.y]=r.kept.p[i]);fx.clear();stage.updateGround();if(ko?.points)players.forEach((p,i)=>p.view[ko.winner===i?'cheer':'sulk']=9);r.done();}
function explodeLoser(winner){for(let i=0;i<2;i++)if(winner!==i){const p=players[i],u=p.model.userData;char(p.model,.5);u.fly={vy:9,spin:5+i*2};fx.event({type:'blast',x:p.x,y:p.y+.8,weapon:0,radius:2.4});trauma=1;audio.play('blast',2);}}
function knockout(winner){
 ko={winner,t:0,shown:false};slow=1.1;explodeLoser(winner);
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
 for(;used<n;used++){for(let k=0;k<3;k++)fly(p,.0175,battle.wind,battle.gravity,WEAPONS[weapon].kind);if(Math.abs(p.x)>WORLD.maxX||p.y<terrain.height(p.x)+.1)break;dot.position.set(p.x,p.y,.2);dot.scale.setScalar(1.15-used/n*.65);dot.updateMatrix();guide.setMatrixAt(used,dot.matrix);}
 guide.count=used;guide.instanceMatrix.needsUpdate=true;
}

// ---------- Slingshot, pinch and keys ----------
const fingers=new Map();let sling=null,pinch=0,middle=null,spinning=null;
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const stretch=()=>Math.min(innerWidth,innerHeight)*.36;
canvas.addEventListener('pointerdown',e=>{audio.wake();if(replay){endReplay();return;}fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(fingers.size===2){sling=null;$('sling').classList.remove('on');const [a,b]=[...fingers.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2};spinning=null;}else if(battle&&(turning||e.button===2))spinning=e.pointerId;else if(canAct()&&e.button===0)sling={id:e.pointerId,x:e.clientX,y:e.clientY,before:{...aims[battle.active]},pulled:false};});
canvas.addEventListener('pointermove',e=>{
 const f=fingers.get(e.pointerId);if(!f)return;const px=f.x,py=f.y;f.x=e.clientX;f.y=e.clientY;if(spinning===e.pointerId){spin(f.x-px,f.y-py);return;}if(fingers.size===2){const [a,b]=[...fingers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoom=clamp(zoom*pinch/Math.max(20,d),.5,1.7);pinch=d;const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(battle&&middle)spin(m.x-middle.x,m.y-middle.y);middle=m;return;}
 if(sling?.id!==e.pointerId||!canAct())return;const dx=e.clientX-sling.x,dy=e.clientY-sling.y,len=Math.hypot(dx,dy);if(len<14&&!sling.pulled)return;sling.pulled=true;$('sling').classList.add('on');
 const line=$('sling-line');line.setAttribute('x1',sling.x);line.setAttribute('y1',sling.y);line.setAttribute('x2',e.clientX);line.setAttribute('y2',e.clientY);for(const [id,x,y] of [['sling-from',sling.x,sling.y],['sling-to',e.clientX,e.clientY]]){$(id).setAttribute('cx',x);$(id).setAttribute('cy',y);}
 setAim(Math.atan2(dy,-dx*players[battle.active].direction)*180/Math.PI,15+85*Math.min(1,len/stretch()));});
function drop(e){fingers.delete(e.pointerId);if(spinning===e.pointerId)spinning=null;if(sling?.id!==e.pointerId)return;const pulled=sling.pulled,before=sling.before;sling=null;$('sling').classList.remove('on');if(!pulled||!canAct())return;if(e.type==='pointercancel'){setAim(before.angle,before.power);return;}did('aim');if(settings.release)fire();}
canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',drop);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.5,1.7);},{passive:false});
addEventListener('keydown',e=>{
 if(replay&&['Space','Escape','Enter'].includes(e.code)){e.preventDefault();endReplay();return;}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Escape'){if(!$('arsenal').classList.contains('hidden'))show('arsenal',false);else if(!$('help-modal').classList.contains('hidden'))show('help-modal',false);else if(!$('pause-menu').classList.contains('hidden'))show('pause-menu',false);else if(screen==='battle'&&!isModal())openPause();else if(!$('wardrobe').classList.contains('hidden'))show('wardrobe',false);else if(['campaign','custom','online'].includes(screen))go('home');return;}
 if(!canAct()||(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))||(e.target.tagName==='INPUT'&&e.code.startsWith('Arrow')))return;const a=aims[battle.active];
 const act={Space:()=>!e.repeat&&fire(),ArrowUp:()=>setAim(a.angle+1,a.power),ArrowDown:()=>setAim(a.angle-1,a.power),KeyA:()=>setAim(a.angle,a.power-1),KeyD:()=>setAim(a.angle,a.power+1),ArrowLeft:()=>drive(-1),ArrowRight:()=>drive(1),KeyW:openArsenal,KeyE:ability,KeyC:cycleCamera,KeyR:()=>lookAround(!turning)}[e.code];
 if(act){act();if(/Arrow(Up|Down)|Key[AD]/.test(e.code))did('aim');e.preventDefault();}else if(/^Digit[1-4]$/.test(e.code)){const b=$('quick').children[+e.code.at(-1)-1];if(b?.dataset.quick)selectWeapon(+b.dataset.quick);}
});

// ---------- Menus ----------
for(const b of $$('[data-quality]'))b.onclick=()=>{settings.quality=b.dataset.quality;store();audio.play('tap');applyQuality();press('[data-quality]',b=>b.dataset.quality===settings.quality);};
function openPause(){$('pause-title').textContent=screen==='battle'?'Tea break':'Settings';$('resume').textContent=screen==='battle'?'Carry on':'Done';show('pause-leave',screen==='battle');show('restart',!match?.online);if(match?.online)$('pause-title').textContent='Still playing!';press('[data-quality]',b=>b.dataset.quality===settings.quality);$('opt-release').checked=settings.release;$('opt-shake').checked=settings.shake;$('opt-buzz').checked=settings.buzz;$('restart').textContent=match?.practice?'New spot':'Restart';show('pause-menu',true);$('resume').focus({preventScroll:true});}
$('pause').onclick=$('gear').onclick=openPause;$('resume').onclick=()=>{show('pause-menu',false);canvas.focus({preventScroll:true});};$('opt-release').onchange=e=>{settings.release=e.target.checked;store();};$('opt-buzz').onchange=e=>{settings.buzz=e.target.checked;store();buzz(60);};$('opt-shake').onchange=e=>{settings.shake=e.target.checked;store();};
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
 else{const id={online:'online-panel',draft:'draft-panel'}[screen]??'custom-panel';room=portrait?{l:0,r:0,t:60,b:h-box(id).top}:{l:box(id).right,r:10,t:60,b:20};}
}
const look=new THREE.Vector3(0,3,0),wantLook=new THREE.Vector3(),offset={x:0,y:0};let distance=40,rise=.3;
function frame(){
 let width=43,height=13,up=.34;
 if(screen==='home'||screen==='campaign'||screen==='online'){wantLook.set(0,3.5,2);width=6.4;height=4.6;up=.2;}
 else if(screen==='custom'||screen==='draft'){wantLook.set(0,3.6,0);width=58;height=16;}
 else if(replay){const t=players[1-(replay.tape.events.find(x=>x.e.type==='fire')?.e.owner??0)],b=replay.bodies?.[0]??null,k=clamp((replay.t-replay.tape.last+1.3)/1.3,0,1);wantLook.set(b?b.x+(t.x-b.x)*k:t.x,(b?b.y+(t.y+1-b.y)*k:t.y+1.4)+.4,0);width=portrait?12:17;height=7.5;up=.16;const s=clamp((replay.t-replay.tape.last+2.3)/3.6,0,1);orbit.yaw=(t.x>0?1:-1)*(.95-s*.55);orbit.pitch=.02+s*.1;}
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
const sharpest=()=>Math.min(devicePixelRatio,1.75);
function applyQuality(){level=settings.quality==='auto'?(matchMedia('(pointer:coarse)').matches?'medium':'high'):settings.quality;ratio=level==='low'?Math.min(1.25,devicePixelRatio):sharpest();stage.setQuality(level);resize();}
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
  const lost=ko&&!ko.points&&ko.winner!==i&&(!replay||replay.shown),won=!ko?.points&&ko?.winner===i,rival=players[1-i],threat=body&&Math.abs(body.x-p.x)<9&&body.owner!==i;if(won)m.position.y=floor+Math.abs(Math.sin(ko.t*6))*.7;
  // Cheering tanks hop and wiggle; sulking ones droop and shake their turret.
  v.cheer=Math.max(0,(v.cheer??0)-dt);v.sulk=Math.max(0,(v.sulk??0)-dt);const hop=Math.min(1,v.cheer*2),gloom=Math.min(1,v.sulk*2);u.body.position.y=Math.abs(Math.sin(elapsed*8))*.45*hop;m.rotation.y=(i?Math.PI:0)+Math.sin(elapsed*8)*.16*hop;if(!u.fly&&!lost)u.turret.rotation.y=Math.sin(elapsed*11)*.32*gloom;
  face(m,elapsed,{mood:v.cheer>0&&!lost?'happy':v.sulk>0&&!lost?'worried':lost?'out':won?'happy':v.hurt>.3||threat||p.hp<p.maxHp*.25?'worried':battle?.active===i&&mode()==='aim'?'cross':'calm',look:body??rival});
  if(!lost&&!match.points&&p.hp<p.maxHp*.5&&Math.random()<dt*(p.hp<p.maxHp*.25?9:3.5))fx.smoke(m.position.x-p.direction*.7,m.position.y+1.6,p.hp<p.maxHp*.25?0x4d4a44:0x9a958a,1,.55);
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
 requestAnimationFrame(animate);const raw=Math.min(.5,Math.max(0,(now-last)/1000)),real=Math.min(raw,.05);last=now;if(!art.length&&elapsed>1.2)drawArt();
 if(!document.hidden&&elapsed>2){slowSum+=raw;slowCount++;if(slowSum>2.5){if(slowSum/slowCount>1/40)easeOff();slowSum=slowCount=0;}}
 const paused=!match?.online&&isModal()&&$('result').classList.contains('hidden');slow=Math.max(0,slow-real);const dt=paused?0:real*(slow>0&&settings.shake&&!calmMotion?.32:1);elapsed+=real;if(elapsed-measured>.5)measure();
 if(toastTime>0&&(toastTime-=real)<=0)$('toast').classList.remove('visible');
 if(draft&&match?.online&&draftMine()&&!draft.sent&&(draft.clock+=real)>match.pickLimit)sendPick(-1);
 if(replay)runReplay(dt);
 if(battle&&!paused&&!replay&&!document.hidden){
  if(mode()==='aim')ground0=null;
  if(mode()==='aim'){if(isComputer())computerTurn(dt);if(turnLimit()&&battle.phase==='aim'&&!aiSwing){battle.timer=Math.max(0,battle.timer-dt);clockText();if(battle.timer<=0){cancelAI();sling=null;$('sling').classList.remove('on');if(match.online){if(!isAway()&&!match.passed){match.passed=true;act({k:'pass'});}}else{battle.pass();sync();}}}
   if(moving&&(moveClock+=dt)>.13){moveClock=0;drive(moving);}if(holding&&(holding.t+=dt)>.05){holding.t=0;holding.step();}}
  // Behind the other browser, perhaps after a pause? Play the shot faster until level.
  if(match.online)onlineFrame(dt);const hurry=match.online&&inbox.length&&mode()!=='aim'?5:1;accumulator+=dt*hurry;let steps=0;while(accumulator>=1/120&&steps++<8*hurry){const before=battle.phase;battle.step(1/120);accumulator-=1/120;if(tracing?.id!=null){const b=battle.bodies.find(b=>b.id===tracing.id);if(b&&steps%2)tracing.points.push([b.x,b.y]);}if(battle.phase!==before){processEvents();if(!battle)break;sync();}}
  processEvents();film(dt);if(ko){ko.t+=real;if(ko.t>(ko.points?1.9:2.7)&&!ko.shown){ko.shown=true;beginReplay(match.daily!=null?null:ko.points?best:reel,()=>{straighten();endMatch();});}}
 }
 stage.update(elapsed,dt);fx.update(replay?dt*.5:dt,replay?{bodies:replay.bodies??[],hazards:[],crates:[],features:battle.features,players,terrain}:battle);if(shotInfo&&battle?.bodies[0])shotInfo.top=Math.max(shotInfo.top,battle.bodies[0].y);if(battle)animateTanks(dt);
 if(garage.visible&&hero){heroAge+=real;const pop=1.35*(1-Math.exp(-heroAge*7)*Math.cos(heroAge*11));hero.scale.setScalar(Math.max(.01,pop));hero.rotation.y=-.6+Math.sin(elapsed*.45)*.35;hero.userData.pivot.rotation.z=.3+Math.sin(elapsed*.8)*.09;face(hero,elapsed,{mood:screen==='campaign'?'cross':'calm'});}
 clearView(real);aids();place(1-Math.exp(-real*(mode()==='flight'?4.5:3)));
 trauma=Math.max(0,trauma-real*1.7);if(trauma&&settings.shake&&!calmMotion){const s=trauma*trauma*.75;camera.position.x+=Math.sin(elapsed*71)*s;camera.position.y+=Math.sin(elapsed*83+1)*s;camera.rotation.z+=Math.sin(elapsed*61+2)*s*.02;}
 if(battle&&portrait)drawMap();flash*=Math.exp(-real*9);stage.draw({focus:distance,range:screen==='battle'?9+distance*.1:screen==='custom'?16:3.4,time:elapsed,flash});
}
// Read-only view of the match, for tests and curious people.
window.__battalion=()=>({screen,mode:mode(),turn:battle?.turn,active:battle?.active,hp:players.map(p=>p.hp),x:players.map(p=>p.x),blast:lastBlast?elapsed-lastBlast.t:null,over:!!ko?.shown&&!replay,replay:!!replay,draft:draft?.rules.taken.length,scores:battle?.scores,code:net?.code,line,seen,waiting:inbox.length,fuel:battle?.fuel,wind:battle?.wind,sum:battle?battle.terrain.heights.reduce((a,b)=>a+b,0):0,graphics:`${level} x${ratio.toFixed(2)}`});
soundButtons();
Promise.race([Promise.all([document.fonts.load('700 40px Fredoka'),document.fonts.load('700 16px Nunito')]),new Promise(r=>setTimeout(r,1500))]).catch(()=>{}).then(()=>{applyQuality();go('home');snapCamera();const invited=tidyCode(asked);if(invited.length===6){go('online');dial(invited,false);}show('loading',false);last=performance.now();requestAnimationFrame(animate);});
