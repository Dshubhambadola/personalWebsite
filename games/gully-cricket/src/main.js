import * as THREE from 'three';
import {createNeighbourhood,dressSurface} from './neighbourhood.js';
import {StreetAudio} from './street-audio.js';
import {CricketMatch} from './match.js';
import {SHAPES,makeDelivery,deliveryPoint,deliveryDuration,releaseQuality,computerDelivery,computerBatPlan} from './bowling.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {chooseShot,shotLabel,stepLocomotion,turnTowards,RUNUP_SECONDS,RELEASE_SECONDS} from './motion.js';
import {TOTAL_BALLS,TARGET,CONTACT_DELAY,deliveryEvent,judgeTiming,matchStatus,boundaryRuns,overLabel,outgoingVelocity} from './rules.js';
const $=id=>document.getElementById(id),clamp=THREE.MathUtils.clamp;
let renderer;try{renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:true,powerPreference:'high-performance'});}catch(e){$('load-status').textContent='WebGL is unavailable. Enable hardware acceleration and reload.';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color('#efd7ad');scene.fog=new THREE.Fog('#d8c6a3',38,100);
const camera=new THREE.PerspectiveCamera(53,innerWidth/innerHeight,.05,150);camera.position.set(2.8,4.1,8);camera.lookAt(0,1.7,-12);
scene.add(new THREE.HemisphereLight('#e2ece5','#79674e',1.85));const sun=new THREE.DirectionalLight('#ffddb0',2.5);sun.position.set(-12,18,-18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-13,right:13,top:27,bottom:-18,near:1,far:65});sun.shadow.bias=-.0003;sun.shadow.normalBias=.03;sun.target.position.set(0,0,-10);scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight('#b3d8e0',.45);fill.position.set(8,9,8);scene.add(fill);
const neighbourhood=createNeighbourhood(scene);const streetAudio=new StreetAudio();
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:'#9b9279',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.27;ground.receiveShadow=true;scene.add(ground);
let ready=false,phase='intro',paused=false,phaseTime=0,runs=0,wickets=0,history=[],angle=0,loft=false,shift=false,elapsed=0,messageTime=0;let flightDuration=1.5,lineX=0,swingTime=null,swingJudgement=null,attempted=false,outgoingTime=0,bounces=0,farthest=0,sideHits=0,bouncePlayed=false,lastFrame=performance.now(),swingAngle=0,swingLoft=false;
const velocity=new THREE.Vector3(),ball=new THREE.Mesh(new THREE.SphereGeometry(.09,16,12),new THREE.MeshStandardMaterial({color:'#daff37',emissive:'#aacb00',emissiveIntensity:.35,roughness:.7}));ball.castShadow=true;ball.visible=false;scene.add(ball);
const ballShadow=new THREE.Mesh(new THREE.CircleGeometry(.16,20),new THREE.MeshBasicMaterial({color:'#243527',transparent:true,opacity:.32,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;ballShadow.position.y=.025;ballShadow.visible=false;scene.add(ballShadow);
const trailPoints=Array.from({length:16},()=>new THREE.Vector3());const trailGeometry=new THREE.BufferGeometry().setFromPoints(trailPoints);const trail=new THREE.Line(trailGeometry,new THREE.LineBasicMaterial({color:'#eaff93',transparent:true,opacity:.45}));trail.frustumCulled=false;trail.visible=false;scene.add(trail);
let players=[],batter,bowler,fielders=[];
let firstChoice='you',match=new CricketMatch(),deliverySettings=null,planned=null,releaseInput=null,releaseScore=1,runupDuration=RUNUP_SECONDS,bowlScale=1,aiPlan=null,observations=[],aiPrevious=null;
const humanBatting=()=>match.humanBatting;
const pitchMarker=new THREE.Mesh(new THREE.RingGeometry(.20,.27,32),new THREE.MeshBasicMaterial({color:'#d8ef78',side:THREE.DoubleSide,transparent:true,opacity:.8}));pitchMarker.rotation.x=-Math.PI/2;pitchMarker.position.y=.025;pitchMarker.visible=false;scene.add(pitchMarker);
let muted=false;function sound(kind){streetAudio.play(kind);}
function activateAudio(){streetAudio.activate();}
function showMessage(title,detail,duration=2){$('message').classList.remove('hidden');$('result-title').textContent=title;$('result-detail').textContent=detail;messageTime=duration;}
function play(p,name,once=false,blend=.18){
 if(!p||!p.actions[name])return;
 if(p.current===name&&p.actions[name].isRunning()&&!once)return;
 const previous=p.actions[p.current],next=p.actions[name];
 next.stopFading().reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
 next.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);next.clampWhenFinished=once;next.play();
 if(previous&&previous!==next)next.crossFadeFrom(previous,blend,false);
 p.current=name;
}
function actorStep(p,target,dt,maxSpeed=2.6){
 const state={x:p.model.position.x,z:p.model.position.z,vx:p.velocity.x,vz:p.velocity.z,rotation:p.model.rotation.y};
 const speed=stepLocomotion(state,target,dt,maxSpeed);p.velocity.set(state.vx,0,state.vz);p.model.position.set(state.x,0,state.z);p.model.rotation.y=state.rotation;
 if(speed>.12){const gait=speed>1.3?'Run':'Walk';play(p,gait);p.actions[gait].setEffectiveTimeScale(Math.max(.35,speed/(gait==='Run'?2:.9)));}
 else{play(p,'Field');p.model.rotation.y=turnTowards(p.model.rotation.y,Math.PI,dt,5);}
 return speed;
}
let activeFielder=null,backupFielder=null,shotName='Drive',releasePoint=new THREE.Vector3(0,1.9,-17),bowlerFollow=0;
function animatePlayers(dt){
 for(const p of fielders){
  p.reaction=Math.max(0,p.reaction-dt);
  if(p.reaction>0){p.velocity.multiplyScalar(Math.exp(-12*dt));}
  else if(phase==='hit'&&outgoingTime>.18&&(p===activeFielder||p===backupFielder)){
   const backup=p===backupFielder;
   const target={x:clamp(ball.position.x+velocity.x*.18,-3.35,3.35),z:clamp(ball.position.z+velocity.z*.16+(backup?-3:0),-27.2,-2.5)};
   actorStep(p,target,dt,backup?1.8:3.0);
  }else{actorStep(p,p.home,dt,2.0);}
  p.mixer.update(dt);
 }
 if(bowler){
  if(['setup','result','ready','intro'].includes(phase)){actorStep(bowler,bowler.home,dt,2.8);}
  else if(phase==='runup'&&phaseTime<runupDuration){const speed=Math.abs(bowler.velocity.z);play(bowler,'Run');bowler.actions.Run.setEffectiveTimeScale(Math.max(.35,speed/2));}
  else if(['delivery','hit'].includes(phase)){
   bowlerFollow+=dt;
   if(bowlerFollow> .65){actorStep(bowler,{x:.15,z:-16.1},dt,1.5);}
  }
  bowler.mixer.update(dt);
 }
 if(batter)batter.mixer.update(dt);
}
function addPlayer(gltf,x,z,color,role){const model=clone(gltf.scene);model.position.set(x,0,z);if(role!=='batter')model.rotation.y=Math.PI;model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material.name==='Jersey'){o.material=o.material.clone();o.material.color.set(color);}if(role!=='batter'&&o.name.startsWith('Bat'))o.visible=false;}});scene.add(model);const mixer=new THREE.AnimationMixer(model),actions={};for(const clip of gltf.animations)actions[clip.name]=mixer.clipAction(clip);const p={model,mixer,actions,home:new THREE.Vector3(x,0,z),role,velocity:new THREE.Vector3(),reaction:0};mixer.addEventListener('finished',event=>{if(event.action===actions[p.current]&&role==='batter')play(p,'Ready',false,.28);});players.push(p);play(p,role==='batter'?'Ready':'Field');return p;}
function mergeEnvironment(root){root.updateMatrixWorld(true);const groups=new Map();root.traverse(o=>{if(!o.isMesh)return;if(/Tennis_ball|Cricket_bat|Bat_handle|Tree_crown/.test(o.name))return;const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.length!==1)return;const m=mats[0];let g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(g.index)g=g.toNonIndexed();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(!g.attributes.normal)g.computeVertexNormals();const key=m.uuid;if(!groups.has(key))groups.set(key,{material:m,geometries:[]});groups.get(key).geometries.push(g);});for(const {material,geometries}of groups.values()){const geo=mergeGeometries(geometries,false);if(!geo)throw Error('Environment batching failed');dressSurface(material,geo);const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);for(const g of geometries)g.dispose();}}
const loader=new GLTFLoader();Promise.all([loader.loadAsync('./public/assets/environment.glb'),loader.loadAsync('./public/assets/players.glb')]).then(([env,chars])=>{mergeEnvironment(env.scene);neighbourhood.addSpectators(chars.scene);batter=addPlayer(chars,-.34,0,'#368cc4','batter');bowler=addPlayer(chars,0,-22,'#ca5435','bowler');fielders=[addPlayer(chars,-2.55,-12.5,'#e1ab45','fielder'),addPlayer(chars,2.55,-17,'#b64c38','fielder'),addPlayer(chars,.7,-24,'#e1ab45','fielder')];ready=true;$('start').disabled=false;$('start').textContent='PLAY THE MATCH';$('load-status').textContent='2 overs per side • Bat and bowl against the computer';console.info('Gully loaded',chars.animations.map(c=>c.name),renderer.info);}).catch(e=>{console.error(e);$('load-status').textContent='Could not load the scene. Reload to try again.';$('start').textContent='RELOAD SCENE';$('start').disabled=false;$('start').onclick=()=>location.reload();});
function updateScore(){
 const c=match.current;runs=c.runs;wickets=c.wickets;history=c.history;
 $('runs').textContent=runs;$('wickets').textContent=wickets;$('over').textContent='OVER '+overLabel(c.balls);
 $('innings-label').textContent=(humanBatting()?'YOU BATTING':'COMPUTER BATTING')+' · '+(match.index+1)+'/2';
 $('target-label').textContent=match.target===null?'INNINGS':'TARGET';$('target').textContent=match.target===null?'1 / 2':match.target;
 $('chase').textContent=match.target===null?`${humanBatting()?'Set a total':'Restrict the computer'} · ${TOTAL_BALLS-c.balls} balls left`:`${humanBatting()?'You need':'Computer needs'} ${Math.max(0,match.target-runs)} from ${TOTAL_BALLS-c.balls} balls`;
 $('balls').replaceChildren(...Array.from({length:TOTAL_BALLS},(_,i)=>{const el=document.createElement('span');el.className='ball-chip'+(history[i]==='W'?' wicket':history[i]>=4?' boundary':'');el.textContent=history[i]??'·';return el;}));
 const score=team=>{const row=match.innings.find(i=>i.team===team);const started=match.innings.indexOf(row)<=match.index;return started?`${row.runs}/${row.wickets}`:'—';};
 $('match-scores').textContent=`YOU ${score('you')}  ·  COMPUTER ${score('computer')}`;
}
function prepareInnings(){
 camera.fov=humanBatting()?53:65;camera.updateProjectionMatrix();camera.position.copy(humanBatting()?new THREE.Vector3(.4,4.2,9):new THREE.Vector3(.8,8,-28));angle=0;loft=false;phase='ready';paused=false;phaseTime=0;shift=false;aiPlan=null;planned=null;releaseInput=null;bowler.home.z=-22;
 $('timing-dot').style.left='0%';$('release-dot').style.left='0%';$('timing-label').textContent='WATCH THE BOWLER';$('swing').dataset.timing='waiting';
 ball.visible=false;ballShadow.visible=false;trail.visible=false;swingTime=null;attempted=false;
 $('modal').classList.add('hidden');$('continue-innings').classList.add('hidden');$('intro').classList.add('hidden');$('scoreboard').classList.remove('hidden');$('instructions').classList.remove('hidden');document.body.classList.add('playing');
 for(const p of players){p.model.position.copy(p.home);p.velocity.set(0,0,0);p.reaction=0;p.model.rotation.y=p.role==='batter'?0:Math.PI;play(p,p.role==='batter'?'Ready':'Field');const own=p.role==='batter'?humanBatting():!humanBatting();p.model.traverse(o=>{if(o.isMesh&&o.material.name==='Jersey')o.material.color.set(own?'#368cc4':'#ca5435');});}
 updateScore();updateAim();updateBowlingLabels();updateSwingButton();
 $('delivery-label').textContent=humanBatting()?'YOUR BAT. YOUR INNINGS.':'YOU ARE BOWLING';
 $('delivery-readout').textContent=humanBatting()?'Read the computer’s pace and movement.':'Choose line and length, then time the release.';
 showMessage(humanBatting()?'Your innings':'Time to bowl',match.target===null?(humanBatting()?'Set a total in 12 balls.':'Restrict the computer in 12 balls.'):`${humanBatting()?'Chase':'Defend'} ${match.target-1}. Target: ${match.target}.`,3);
}

function reset(){match=new CricketMatch(firstChoice);prepareInnings();}
function updateAim(){angle=clamp(angle,-35,35);$('aim-label').textContent=Math.abs(angle)<5?'STRAIGHT':(angle<0?'LEFT ':'RIGHT ')+Math.abs(angle)+'°';$('loft').classList.toggle('active',loft||shift);$('loft').setAttribute('aria-pressed',String(loft||shift));$('shot-label').textContent=shotLabel(chooseShot(angle,loft||shift));}
function updateSwingButton(){
 const idle=phase==='ready'||phase==='result';
 $('controls').classList.toggle('hidden',!humanBatting());$('bowling-controls').classList.toggle('hidden',humanBatting());
 $('swing').innerHTML=(phase==='ready'?'FACE A BALL':phase==='result'?'NEXT BALL':attempted?'SWINGING…':'SWING')+' <kbd>SPACE</kbd>';
 $('swing').disabled=!humanBatting()||['hit','runup','setup','interval','ended'].includes(phase)||(phase==='delivery'&&attempted);
 $('bowling-settings').disabled=!idle;
 $('bowl-action').innerHTML=(idle?'START RUN-UP':phase==='runup'&&releaseInput===null?'RELEASE':'WATCH THE BATTER')+' <kbd>SPACE</kbd>';
 $('bowl-action').disabled=humanBatting()||(!idle&&!(phase==='runup'&&releaseInput===null));
 $('instructions').innerHTML=humanBatting()?'<span><kbd>←</kbd><kbd>→</kbd> Aim</span><span><kbd>SPACE</kbd> Swing</span><span><kbd>SHIFT</kbd> Loft</span><span><kbd>P</kbd> Pause</span>':'<span><kbd>SPACE</kbd> Start / release</span><span>Change delivery between balls</span><span><kbd>P</kbd> Pause</span>';
}
function bowlingSettings(){return {shape:$('bowl-shape').value,pace:Number($('bowl-pace').value),line:Number($('bowl-line').value),length:$('bowl-length').value,amount:Number($('bowl-amount').value)/100};}
function updateBowlingLabels(){
 const spin=SHAPES[$('bowl-shape').value].kind==='spin',pace=$('bowl-pace');pace.min=spin?'35':'50';pace.max=spin?'75':'110';pace.value=clamp(Number(pace.value),Number(pace.min),Number(pace.max));
 $('pace-value').textContent=pace.value+' km/h';const line=Number($('bowl-line').value);$('line-value').textContent=Math.abs(line)<.08?'Stumps':(line<0?'Leg ':'Off ')+Math.abs(line).toFixed(2)+'m';$('amount-value').textContent=$('bowl-amount').value+'%';
}
function bowlingAction(){
 if(paused||!ready||humanBatting())return;
 if(phase==='ready'||phase==='result'){startDelivery();return;}
 if(phase==='runup'&&releaseInput===null){releaseInput=phaseTime;const ideal=runupDuration+.42/bowlScale;releaseScore=releaseQuality(releaseInput-ideal);$('release-label').textContent=releaseScore>.8?'CLEAN RELEASE':releaseScore>.5?'DECENT RELEASE':'RELEASE OFF TARGET';updateSwingButton();}
}

function startDelivery(){
 if(phase!=='ready'&&phase!=='result')return;
 phase='setup';phaseTime=0;$('swing').dataset.timing='waiting';$('bowl-action').dataset.release='waiting';attempted=false;swingTime=null;swingJudgement=null;outgoingTime=0;bounces=0;sideHits=0;farthest=0;bouncePlayed=false;releaseInput=null;releaseScore=.2;aiPlan=null;observations=[];aiPrevious=null;
 deliverySettings=humanBatting()?computerDelivery(history):bowlingSettings();
 planned=makeDelivery(deliverySettings,humanBatting()?.82+Math.random()*.18:1,()=>.5);
 runupDuration=planned.kind==='spin'?.85:RUNUP_SECONDS;bowlScale=planned.kind==='spin'?.88:1;bowler.home.z=planned.kind==='spin'?-19.8:-22;
 flightDuration=deliveryDuration(planned);const sweet=document.querySelector('.sweetspot');sweet.style.left=((flightDuration-CONTACT_DELAY-.08)/flightDuration*98)+'%';sweet.style.width=(.16/flightDuration*98)+'%';
 const total=runupDuration+RELEASE_SECONDS/bowlScale,ideal=runupDuration+.42/bowlScale;document.querySelector('.release-zone').style.left=((ideal-.10)/total*98)+'%';document.querySelector('.release-zone').style.width=(.20/total*98)+'%';$('release-dot').style.left='0%';$('release-label').textContent='TIME YOUR RELEASE';
 ball.visible=false;ballShadow.visible=false;trail.visible=false;$('message').classList.add('hidden');activeFielder=null;backupFielder=null;bowlerFollow=0;play(batter,'Ready');updateSwingButton();$('timing-label').textContent='WATCH THE BOWLER';
 $('delivery-label').textContent=humanBatting()?'COMPUTER BOWLING':'YOUR DELIVERY';$('delivery-readout').textContent=planned.label+' · '+Math.round(planned.pace)+' km/h · '+planned.length;
}
function commitSwing(shotAngle,shotLoft){
 attempted=true;swingTime=phaseTime;swingJudgement=judgeTiming(swingTime+CONTACT_DELAY-flightDuration);swingAngle=shotAngle;swingLoft=shotLoft;
 const impact=deliveryPoint(planned,1,releasePoint);
 if(Math.abs(impact.x)>.78){swingJudgement={hit:false,quality:0,label:'OUTSIDE REACH'};}
 if(!humanBatting()&&swingJudgement.hit){const lineError=Math.abs(impact.x-aiPlan.estimatedLine);if(lineError>.30)swingJudgement={hit:false,quality:0,label:'BEATEN BY THE MOVEMENT'};else swingJudgement.quality*=Math.max(.4,1-lineError*1.6);}
 shotName=chooseShot(swingAngle,swingLoft);play(batter,shotName,true,.065);updateSwingButton();
}

function swing(){if(paused||!ready||!humanBatting())return;if(phase==='ready'||phase==='result'){startDelivery();return;}if(phase!=='delivery'||attempted)return;commitSwing(angle,loft||shift);}

function endBall(value,title,detail,wide=false){
 if(['result','interval','ended'].includes(phase))return;
 if((title.includes('Caught')||title.includes('One tip')||title==='Collected')&&activeFielder){activeFielder.reaction=.9;activeFielder.velocity.set(0,0,0);play(activeFielder,title==='Collected'?'Gather':'Catch',true,.08);}
 phase='result';phaseTime=0;$('swing').dataset.timing='waiting';$('timing-label').textContent='DELIVERY COMPLETE';ball.visible=false;ballShadow.visible=false;trail.visible=false;
 neighbourhood.react(value==='W'?'wicket':value>=4?'boundary':'runs',ball.position);if(value==='W')sound('wicket');match.record(value,{wide});updateScore();$('message').dataset.tone=value==='W'?'wicket':value>=4?'boundary':'normal';showMessage(value===6?'CHHAKKA!':value===4?'CHAUKA!':title,detail,3.8);updateSwingButton();
 if(match.state==='interval'){
  phase='interval';$('modal-kicker').textContent='INNINGS BREAK';$('modal-title').textContent=humanBatting()?'Time to defend.':'Your turn to bat.';
  $('modal-copy').textContent=`${humanBatting()?'You':'Computer'} scored ${runs}/${wickets}. ${humanBatting()?'Computer needs':'You need'} ${runs+1} from 12 balls.`;
  $('resume').classList.add('hidden');$('continue-innings').classList.remove('hidden');$('continue-innings').textContent=humanBatting()?'SWITCH TO BOWLING':'START YOUR CHASE';$('restart').textContent='NEW MATCH';$('modal').classList.remove('hidden');$('continue-innings').focus();
 }else if(match.state==='ended'){
  phase='ended';const result=match.result,tie=result.winner==='tie',won=result.winner==='you';$('modal-kicker').textContent=tie?'HONOURS EVEN':won?'THE LANE IS YOURS':'REMATCH AT SUNSET?';$('modal-title').textContent=tie?'Match tied.':won?'You win!':'Computer wins.';
  const your=match.innings.find(i=>i.team==='you'),cpu=match.innings.find(i=>i.team==='computer');$('modal-copy').textContent=`You ${your.runs}/${your.wickets} · Computer ${cpu.runs}/${cpu.wickets}. `+(tie?'Scores are level.':`${won?'You':'Computer'} won by ${result.margin} ${result.by}.`);
  $('resume').classList.add('hidden');$('continue-innings').classList.add('hidden');$('restart').textContent='PLAY ANOTHER MATCH';$('modal').classList.remove('hidden');$('restart').focus();
 }
}

function strike(){phase='hit';outgoingTime=0;bounces=0;sideHits=0;farthest=0;const impact=deliveryPoint(planned,1,releasePoint);ball.position.set(impact.x,impact.y,-.15);const v=outgoingVelocity(swingJudgement.quality,swingAngle,swingLoft);velocity.set(v.x,v.y,v.z);sound('hit');neighbourhood.react('hit',ball.position);const ordered=[...fielders].sort((a,b)=>a.model.position.distanceTo(new THREE.Vector3(ball.position.x+velocity.x*.45,.1,ball.position.z+velocity.z*.45))-b.model.position.distanceTo(new THREE.Vector3(ball.position.x+velocity.x*.45,.1,ball.position.z+velocity.z*.45)));activeFielder=ordered[0];backupFielder=ordered[1];showMessage(shotLabel(shotName)+' · '+swingJudgement.label,swingLoft?'Up and over — watch the balcony!':'Keep it down. Find the gap.',1.3);trailPoints.forEach(p=>p.copy(ball.position));trail.visible=true;updateSwingButton();}
function pause(){if(['intro','interval','ended'].includes(phase))return;paused=!paused;if(paused){$('continue-innings').classList.add('hidden');$('modal-kicker').textContent='TAKE A BREATHER';$('modal-title').textContent='Drinks break.';$('modal-copy').textContent='Your chase will be right here.';$('resume').classList.remove('hidden');$('restart').textContent='START A NEW CHASE';$('modal').classList.remove('hidden');$('resume').focus();}else{$('modal').classList.add('hidden');$('swing').focus();}}
$('motion').textContent=neighbourhood.reduced?'MOTION OFF':'MOTION ON';$('motion').setAttribute('aria-pressed',String(!neighbourhood.reduced));$('motion').onclick=()=>{neighbourhood.setReduced(!neighbourhood.reduced);$('motion').textContent=neighbourhood.reduced?'MOTION OFF':'MOTION ON';$('motion').setAttribute('aria-pressed',String(!neighbourhood.reduced));};
$('bat-first').onclick=()=>{firstChoice='you';$('bat-first').setAttribute('aria-pressed','true');$('bowl-first').setAttribute('aria-pressed','false');};$('bowl-first').onclick=()=>{firstChoice='computer';$('bat-first').setAttribute('aria-pressed','false');$('bowl-first').setAttribute('aria-pressed','true');};
$('continue-innings').onclick=()=>{match.nextInnings();prepareInnings();};$('bowl-action').onclick=()=>{activateAudio();bowlingAction();};
for(const id of ['bowl-shape','bowl-pace','bowl-line','bowl-length','bowl-amount'])$(id).addEventListener('input',()=>{if(id==='bowl-shape'&&SHAPES[$(id).value].kind==='spin')$('bowl-pace').value=55;updateBowlingLabels();});

$('start').onclick=()=>{if(!ready)return;activateAudio();reset();};$('swing').onclick=()=>{activateAudio();swing();};$('left').onclick=()=>{angle-=7;updateAim();};$('right').onclick=()=>{angle+=7;updateAim();};$('loft').onclick=()=>{loft=!loft;updateAim();};$('sound').onclick=()=>{activateAudio();muted=!muted;streetAudio.setMuted(muted);$('sound').textContent=muted?'SOUND OFF':'SOUND ON';};$('pause').onclick=pause;$('resume').onclick=pause;$('restart').onclick=reset;
window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(['Space','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyP'].includes(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='KeyP'){pause();return;}if(paused||['intro','interval','ended'].includes(phase))return;if(e.code==='Space'){activateAudio();if(humanBatting())swing();else bowlingAction();}if(e.code==='ArrowLeft'){angle-=7;updateAim();}if(e.code==='ArrowRight'){angle+=7;updateAim();}if(e.code.startsWith('Shift')){shift=true;updateAim();}});window.addEventListener('keyup',e=>{if(e.code.startsWith('Shift')){shift=false;updateAim();}});window.addEventListener('blur',()=>{shift=false;updateAim();if(!paused&&phase!=='intro'&&phase!=='ended')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused&&phase!=='intro'&&phase!=='ended')pause();});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
function simulate(dt){phaseTime+=dt;
 if(phase==='setup'){
  $('timing-label').textContent='FIELD RESETTING';
  if(bowler.model.position.distanceTo(bowler.home)<.12){phase='runup';phaseTime=0;play(bowler,'Run');updateSwingButton();}
 }
 if(phase==='runup'){
  if(!humanBatting()){const total=runupDuration+RELEASE_SECONDS/bowlScale,ideal=runupDuration+.42/bowlScale;$('release-dot').style.left=(clamp(phaseTime/total,0,1)*98)+'%';$('bowl-action').dataset.release=releaseInput===null&&Math.abs(phaseTime-ideal)<.08?'good':'waiting';}
  if(phaseTime<=runupDuration){
   const t=clamp(phaseTime/runupDuration,0,1),e=t*t*(3-2*t),old=bowler.model.position.z;
   bowler.model.position.z=THREE.MathUtils.lerp(bowler.home.z,-17.65,e);bowler.velocity.set(0,0,(bowler.model.position.z-old)/dt);bowler.model.rotation.y=Math.PI;
  }else if(bowler.current!=='Bowl'){bowler.velocity.set(0,0,0);play(bowler,'Bowl',true,.12);bowler.actions.Bowl.setEffectiveTimeScale(bowlScale);}
  if(phaseTime>=runupDuration+RELEASE_SECONDS/bowlScale){
   bowler.model.updateMatrixWorld(true);bowler.model.getObjectByName('HandR').getWorldPosition(releasePoint);bowlerFollow=0;
   if(!humanBatting()){planned=makeDelivery(deliverySettings,releaseInput===null?.2:releaseScore);if(releaseInput===null)$('release-label').textContent='AUTO RELEASE · LOW ACCURACY';}flightDuration=deliveryDuration(planned,releasePoint.z);lineX=deliveryPoint(planned,1,releasePoint).x;
   $('delivery-readout').textContent=planned.label+' · '+Math.round(planned.pace)+' km/h · '+planned.length;
   phase='delivery';phaseTime=0;ball.position.copy(releasePoint);ball.visible=true;ballShadow.visible=true;updateSwingButton();
  }
 }
if(phase==='delivery'){
 const u=phaseTime/flightDuration,point=deliveryPoint(planned,u,releasePoint);ball.position.set(point.x,point.y,point.z);
 if(u>=planned.bounceAt&&!bouncePlayed){sound('bounce');neighbourhood.burst(ball.position);bouncePlayed=true;}
 if(!humanBatting()){
  const vx=aiPrevious?(point.x-aiPrevious.x)/Math.max(.001,phaseTime-aiPrevious.time):0;
  const sample={time:phaseTime,x:point.x,vx};observations.push(sample);aiPrevious=sample;
  if(!aiPlan&&u>=.35){aiPlan=computerBatPlan({...sample,pace:planned.pace,kind:planned.kind,remaining:flightDuration-phaseTime,arrival:flightDuration},{target:match.target,runs,ballsLeft:TOTAL_BALLS-history.length});}
  if(aiPlan&&!attempted&&phaseTime>=aiPlan.at){const seen=[...observations].reverse().find(o=>o.time<=phaseTime-.12)||observations[0];aiPlan.estimatedLine=clamp(seen.x+seen.vx*(flightDuration-seen.time),-.65,.65);commitSwing(aiPlan.angle,aiPlan.loft);}
 }
 $('timing-dot').style.left=(clamp(u,0,1)*98)+'%';$('swing').dataset.timing=(!attempted&&phaseTime+CONTACT_DELAY-flightDuration>-.08&&phaseTime+CONTACT_DELAY-flightDuration<.04)?'good':'waiting';$('timing-label').textContent=u<.65?'WATCH THE BOUNCE':attempted?'SWING COMMITTED':'NOW — FIND YOUR TIMING';const event=deliveryEvent(phaseTime,flightDuration,swingTime,swingJudgement);if(event==='hit'){strike();}else if(event==='miss'){const impact=deliveryPoint(planned,1,releasePoint);if(Math.abs(impact.x)>.8){endBall(1,'Wide ball','One extra run. Bowl it again.',true);}else{const isBowled=Math.abs(impact.x)<.31&&impact.y<.95;endBall(isBowled?'W':0,isBowled?'Bowled!':'Dot ball',attempted?swingJudgement.label:humanBatting()?'You left that one. Swing before it reaches you.':'The computer left that delivery.');}}}
if(phase==='hit'){outgoingTime+=dt;const prev=ball.position.clone();velocity.y-=9.81*dt;ball.position.addScaledVector(velocity,dt);farthest=Math.max(farthest,-ball.position.z);if(ball.position.y<.095&&velocity.y<0){ball.position.y=.095;velocity.y*=-.54;velocity.x*=.84;velocity.z*=.84;bounces++;sound('bounce');neighbourhood.burst(ball.position);}if(Math.abs(ball.position.x)>3.78){if(ball.position.y>3.3&&ball.position.y<4.5){endBall('W','Balcony!','Local rule: upstairs is out.');return;}ball.position.x=Math.sign(ball.position.x)*3.78;velocity.x*=-.65;velocity.z*=.90;sideHits++;sound('bounce');}if(ball.position.z<=-28.8){const t=(prev.z+28.8)/(prev.z-ball.position.z);const crossingY=THREE.MathUtils.lerp(prev.y,ball.position.y,clamp(t,0,1));const value=boundaryRuns(crossingY);sound('boundary');endBall(value,value===6?'That’s six!':'Four runs!',value===6?'Over the yellow wall. The neighbours heard that.':'All the way to the yellow wall.');return;}for(const f of fielders){const dist=Math.hypot(ball.position.x-f.model.position.x,ball.position.z-f.model.position.z);if(outgoingTime>.25&&dist<.62&&ball.position.y>.25&&ball.position.y<1.9&&bounces<=1){activeFielder=f;endBall('W',bounces===1?'One tip, one hand!':'Caught!','Find the gap or keep your next shot lower.');return;}if(outgoingTime>.6&&dist<.58&&ball.position.y<.24){activeFielder=f;const value=farthest>19?3:farthest>11?2:farthest>4?1:0;endBall(value,'Collected',`${value} run${value===1?'':'s'} before the fielder gathered it.`);return;}}if(outgoingTime>4.8||(outgoingTime>.8&&Math.hypot(velocity.x,velocity.z)<2.1)){const value=farthest>19?3:farthest>11?2:farthest>4?1:0;endBall(value,value?`${value} run${value===1?'':'s'}`:'Dot ball',sideHits?'A rebound off the side wall.':'The fielder cuts it off.');}}
}
function frame(now){const dt=Math.min((now-lastFrame)/1000,.05);lastFrame=now;elapsed+=dt;neighbourhood.update(elapsed,dt,{paused});streetAudio.setPaused(paused);streetAudio.update(dt);if(!paused){animatePlayers(dt);if(!['intro','interval','ended','ready','result'].includes(phase)){const steps=Math.ceil(dt/.008);for(let i=0;i<steps;i++)simulate(dt/steps);}if(messageTime>0){messageTime-=dt;if(messageTime<=0)$('message').classList.add('hidden');}}const inIntro=phase==='intro';const pos=inIntro?new THREE.Vector3(2.6+Math.sin(elapsed*.08)*.2,4.0,7.8):humanBatting()?new THREE.Vector3(.4,4.2,9):new THREE.Vector3(.8,8,-28);camera.position.lerp(pos,Math.min(1,dt*3));const target=inIntro?new THREE.Vector3(-.6,1.8,-10):humanBatting()?new THREE.Vector3(0,0,-10):new THREE.Vector3(0,-9,-8);camera.lookAt(target);ballShadow.visible=ball.visible;ballShadow.position.set(ball.position.x,.027,ball.position.z);ballShadow.scale.setScalar(1+Math.max(0,ball.position.y)*.2);if(trail.visible){for(let i=trailPoints.length-1;i>0;i--)trailPoints[i].copy(trailPoints[i-1]);trailPoints[0].copy(ball.position);trailGeometry.setFromPoints(trailPoints);}pitchMarker.visible=!humanBatting()&&['ready','result'].includes(phase)&&!inIntro;if(pitchMarker.visible){const d=makeDelivery(bowlingSettings(),1,()=>.5);pitchMarker.position.x=d.line;pitchMarker.position.z=-17.2*(1-d.bounceAt);}renderer.render(scene,camera);requestAnimationFrame(frame);}requestAnimationFrame(frame);
