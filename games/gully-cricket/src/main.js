import * as THREE from '../vendor/three.js?v=fbdbd1ff';
import {loadAssets} from './assets.js?v=fbdbd1ff';
import {createPeople} from './people.js?v=fbdbd1ff';
import {createStreet} from './street.js?v=fbdbd1ff';
import {createLens,createReflections} from './lens.js?v=fbdbd1ff';
import {createFx} from './fx.js?v=fbdbd1ff';
import {createCameras} from './cameras.js?v=fbdbd1ff';
import {createReplay} from './replay.js?v=fbdbd1ff';
import {createAudio} from './audio.js?v=fbdbd1ff';
import {createUi} from './ui.js?v=fbdbd1ff';
import {createControls} from './controls.js?v=fbdbd1ff';
import {Game} from './game.js?v=fbdbd1ff';
import {RIVALS,dailyChallenge,rivalAt} from './league.js?v=fbdbd1ff';
import {SAVE_KEY,readSave} from './save.js?v=fbdbd1ff';
const $=id=>document.getElementById(id);
let stored=null;try{stored=localStorage.getItem(SAVE_KEY);}catch{}
const save=readSave(stored),store=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch{}};
const canvas=$('game');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('load-text').textContent='This game needs WebGL. Turn on hardware acceleration in your browser and reload.';throw e;}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,1,.08,220),lens=createLens(renderer),reflect=createReflections(renderer),audio=createAudio(save.settings),phone=matchMedia('(pointer:coarse)').matches;
let auto=phone?'medium':'high',frames=0,slowTime=0,settled=0;
const calm=()=>save.settings.motion===null?matchMedia('(prefers-reduced-motion:reduce)').matches:!save.settings.motion;
function size(){const level=save.settings.quality==='auto'?auto:save.settings.quality,w=innerWidth,h=innerHeight;lens.level=level;renderer.setPixelRatio(Math.min(devicePixelRatio,{high:1.75,medium:1.5,low:1.15}[level]));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
size();addEventListener('resize',size);
async function boot(){
 const [assets]=await Promise.all([loadAssets(v=>$('bar').style.transform=`scaleX(${v})`),document.fonts.load('600 40px Fredoka').catch(()=>{})]);
 $('load-text').textContent='Calling the neighbours…';await new Promise(r=>setTimeout(r,30));
 const people=createPeople(assets.people),street=createStreet(scene,assets.lane,people,{crowd:phone?13:18}),fx=createFx(scene,assets.lane.groups.filter(g=>g.name==='brick')),cams=createCameras(camera),replay=createReplay();
 const paintVenue=street.setMood;street.setMood=id=>{const mood=paintVenue(id);scene.environment=reflect(id,mood);scene.environmentIntensity=mood.env;return mood;};
 let last={mode:'league',index:0,first:'you'},game;
 const demo=()=>{game.demoSetup={mode:'quick',rival:rivalAt(RIVALS[1+Math.floor(Math.random()*7)],'medium'),level:'medium',overs:2,wickets:3,first:Math.random()<.5?'you':'computer',venue:game.menuVenue??'evening',demo:true};game.start(game.demoSetup);cams.set('home',{},true);};
 function play(o){
  last=o;audio.wake();audio.scene({hush:0});ui.enter();const timing=save.settings.timing;game.celebrating=null;
  if(o.mode==='nets')return game.start({mode:'nets',rival:RIVALS[0],level:timing,venue:'morning',overs:1,wickets:3}),Object.assign(game.nets,o.nets);
  if(o.mode==='daily'){const d=dailyChallenge();game.day=d.day;return game.start({mode:'daily',rival:d.rival,rivalIndex:RIVALS.findIndex(r=>r.id===d.rival.id),level:'medium',overs:d.overs,wickets:d.wickets,chase:{runs:d.runs},venue:d.venue,seed:d.seed});}
  if(o.mode==='league'){const r=RIVALS[o.index];return game.start({mode:'league',rival:r,rivalIndex:o.index,level:timing,overs:r.overs,wickets:r.wickets,first:o.first,venue:r.venue});}
  const q=save.quick;game.start({mode:'quick',rival:rivalAt(RIVALS[q.rival],q.level),rivalIndex:q.rival,level:timing,overs:q.overs,wickets:q.overs>2?4:3,first:o.first,venue:q.venue});
 }
 const applySettings=()=>{size();street.setReduced(calm());fx.setReduced(calm());cams.setCalm(calm());cams.setShake(save.settings.shake);};
 const ui=createUi({save,store,audio,onPlay:play,onNets:n=>play({mode:'nets',nets:{...n}}),onPrimary:()=>game.primary(),onRestart:()=>play(last),onQuit:()=>{game.celebrating=null;game.stop();demo();},
  onVenue:v=>{game.menuVenue=v??'evening';if(game.demo){game.venue=game.demoSetup.venue=game.menuVenue;street.setMood(game.menuVenue);audio.scene({venue:game.menuVenue});}},onSettings:applySettings,onWear:()=>{},onNextInnings:()=>{audio.scene({level:'play'});game.nextInnings();},onSuperOver:()=>{audio.scene({level:'tense'});game.celebrating=null;game.superOver();},onPause:v=>{game.paused=v;audio.scene({hush:v?1:0});}});
 game=new Game({scene,street,people,fx,cams,audio,replay,ui,save});ui.attach(game);
 const ray=new THREE.Vector3();const groundAt=(x,y)=>{ray.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(camera).sub(camera.position);if(ray.y>=-.001)return null;const t=-camera.position.y/ray.y;return{x:camera.position.x+ray.x*t,z:camera.position.z+ray.z*t};};
 const controls=createControls({canvas,game,ui,audio,groundAt});applySettings();demo();ui.home();
 // Warm up every venue-independent shader before the curtain lifts.
 let time=0;function step(real){
  time+=real;const aim=controls.update(real);if(!game.paused){game.update(real);game.idle(real);const s=game.striker?.root.position;fx.aim(aim.show,(s?.x??0)+.34,aim.angle,aim.colour);fx.update(real*game.slow,camera);ui.tick(real);}
  cams.update(game.paused?0:real);if(cams.mode==='bowl'||cams.mode==='aim')for(const f of game.fielders||[])f.root.visible=f.root.position.distanceTo(camera.position)>7;const dt=game.paused?0:real*(game.replaying?.5:game.slow);street.update(time,dt,camera.position,fx.ball.visible?fx.ball.position:null);audio.update(real);fx.resize(renderer.domElement.height,camera.fov);
 }
 let odd=0;renderer.shadowMap.autoUpdate=false;const draw=()=>{renderer.shadowMap.needsUpdate=lens.level==='high'||(odd^=1)===1;const close=cams.mode==='person'||game.replaying||cams.mode==='fixed';lens.render(scene,camera,{mood:street.mood===undefined?'evening':game.venue,focus:cams.focus,range:close?4:15,blur:close?.75:game.demo?.35:0,time});};
 step(.016);draw();step(.016);draw();document.body.dataset.ready='true';$('bar').style.transform='scaleX(1)';$('loader').classList.add('gone');setTimeout(()=>$('loader').remove(),600);
 let before=performance.now();function loop(now){
  requestAnimationFrame(loop);const gap=(now-before)/1000,real=Math.min(.1,gap);before=now;if(document.hidden||window.gully?.manual)return;for(let left=Math.min(.1,real);left>1e-4;left-=.034)step(Math.min(.034,left));draw();
  // Drop the picture quality a step if this device cannot keep up.
  if(save.settings.quality==='auto'&&auto!=='low'&&gap<.2&&(settled+=real)>4){frames++;slowTime+=real;if(slowTime>3){if(frames/slowTime<42){auto=auto==='high'?'medium':'low';size();settled=0;}frames=slowTime=0;}}
 }requestAnimationFrame(loop);
 document.addEventListener('visibilitychange',()=>{before=performance.now();if(document.hidden){if(!ui.open&&!game.demo)ui.escape();audio.suspend();}else audio.resume();});
 if(['localhost','127.0.0.1'].includes(location.hostname))window.gully={game,ui,cams,street,fx,scene,renderer,save,lens,step,draw,replay,THREE,camera,size};
}
boot().catch(e=>{console.error(e);$('load-text').textContent='The lane did not load. Check your connection and reload the page.';});
