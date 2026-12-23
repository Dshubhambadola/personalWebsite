import {FISH,SWEET,RARITY_LABEL,createFight,fishArt,pickFish,priceOf,rollSize} from './fish.js';
// Cast, wait, hook, reel, land. The rules live in fish.js; this file is what you see and press.
export function createFishing(api){
 const {THREE,scene,player,group,ball,cyl,state,conditions,castSpot,onCatch,toast,sound,splash,settings}=api;
 const $=s=>document.querySelector(s),clamp=THREE.MathUtils.clamp;
 let phase='idle',time=0,wait=0,nibbles=[],fight=null,fish=null,held=false,from=new THREE.Vector3(),spot={x:0,z:0},caught=null,cardTime=0,lastPull=false;
 const bobber=group();bobber.userData.dynamic=true;ball(.15,'#cf6f4c',0,.09,0,bobber,2);cyl(.035,.05,.34,'#f4ead0',0,.3,0,bobber,6);bobber.visible=false;
 const rod=group(.38,.75,.2,player);rod.userData.dynamic=true;rod.rotation.x=.72;cyl(.012,.04,2.6,'#8a6a3f',0,1.3,0,rod,6);ball(.07,'#5e5a45',.05,.25,0,rod);rod.visible=false;
 const thread=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(16*3),3)),new THREE.LineBasicMaterial({color:'#f4f1d8',transparent:true,opacity:.85}));thread.userData.keep=true;thread.frustumCulled=false;thread.visible=false;scene.add(thread);
 const shadow=new THREE.Mesh(new THREE.CircleGeometry(.42,14),new THREE.MeshBasicMaterial({color:'#173f46',transparent:true,opacity:0,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.visible=false;scene.add(shadow);
 const leap=group();leap.userData.dynamic=true;const leapMaterial=new THREE.MeshStandardMaterial({color:'#9fb7b4',roughness:.6});const leapBody=ball(.26,leapMaterial,0,0,0,leap,2);leapBody.scale.set(.5,.75,1.5);const leapTail=cyl(0,.22,.32,leapMaterial,0,0,-.45,leap,4);leapTail.rotation.x=Math.PI/2;leap.visible=false;leapBody.userData.dynamic=leapTail.userData.dynamic=true;
 const tip=new THREE.Vector3(),point=new THREE.Vector3();
 function hud(title,message,button,enabled=true){$('#fishphase').textContent=title;$('#fishmessage').textContent=message;$('#fishaction').textContent=button;$('#fishaction').disabled=!enabled;}
 function stop(){phase='idle';held=false;fight=null;$('#fishhud').hidden=true;$('#fishhud').classList.remove('bite');bobber.visible=rod.visible=thread.visible=shadow.visible=leap.visible=false;}
 function closeCard(){caught=null;$('#catchcard').hidden=true;}
 function cast(){
  if(caught){closeCard();return;}
  if(phase==='bite'){hook();return;}if(phase!=='idle')return;
  if(state.fish.length>=state.capacity){toast('Your basket is full. Visit a neighbour, or release a fish.');return;}
  const s=castSpot();if(!s){toast('Find a little open water first. The jetty is a good place to start.');return;}
  spot=s;player.rotation.y=Math.atan2(s.x-player.position.x,s.z-player.position.z);
  phase='cast';time=0;rod.visible=bobber.visible=thread.visible=true;from.set(player.position.x,3.2,player.position.z);bobber.position.copy(from);
  $('#tensionwrap').hidden=true;$('#fishhud').hidden=false;hud('A MOMENT OF QUIET','Out it goes…','Waiting for a nibble',false);sound('cast');
 }
 function settle(){
  phase='wait';time=0;splash(spot.x,spot.z,1);sound('splash',.5);
  const c=conditions(spot);wait=(2.4+Math.random()*3.4)*(c.hotspot?.6:1)*(1-state.lure*.1);
  nibbles=Math.random()<.65?[wait*(.4+Math.random()*.25)]:[];fish=pickFish(c);shadow.visible=true;
  hud(c.hotspot?'SOMETHING STIRS HERE':'A MOMENT OF QUIET','Watch your float…','Waiting for a nibble',false);
 }
 function bite(){phase='bite';time=0;sound('bite');splash(spot.x,spot.z,1.2);$('#fishhud').classList.add('bite');hud('A FISH SAYS HELLO','Now! Set the hook.','Hook it');}
 function hook(){
  const perfect=time<.65&&!settings.relaxed;phase='reel';time=0;lastPull=false;$('#fishhud').classList.remove('bite');
  fight=createFight(fish,{rod:state.rod,relaxed:settings.relaxed,perfect});$('#tensionwrap').hidden=false;
  hud(perfect?'A PERFECT HOOK':'A LITTLE GIVE AND TAKE','Something on the line!','Hold to reel · let go to ease');sound(perfect?'perfect':'hook');
 }
 function land(){
  phase='land';time=0;sound('splash',1);splash(bobber.position.x,bobber.position.z,1.8);from.copy(bobber.position);
  leapMaterial.color.set(FISH[fish].colors[0]);const s=clamp(.6+FISH[fish].size[1]/70,.7,2.4);leap.scale.setScalar(s);leap.visible=true;bobber.visible=thread.visible=shadow.visible=false;$('#fishhud').hidden=true;
 }
 function finish(){
  const f={name:fish,size:rollSize(fish)};const old=state.records[f.name]||0,fresh=!state.seen.includes(f.name),record=!fresh&&f.size>old;
  state.fish.push(f);if(fresh)state.seen.push(f.name);state.records[f.name]=Math.max(old,f.size);state.caught[f.name]=(state.caught[f.name]||0)+1;
  stop();caught=f;cardTime=0;const info=FISH[f.name];
  $('#catchcard').innerHTML=`<div class="eyebrow">${fresh?'A NEW DISCOVERY':record?'YOUR BIGGEST YET':'INTO THE BASKET'}</div>${fishArt(f.name)}<h2>${f.name}</h2><p>${f.size} cm · worth ◉ ${priceOf(f)}</p><span class="tag rarity-${info.rarity}">${RARITY_LABEL[info.rarity]}</span>`;
  $('#catchcard').hidden=false;sound(info.rarity==='legend'||info.rarity==='rare'?'treasure':fresh?'discover':'catch');onCatch(f,fresh);
 }
 $('#cancelfish').onclick=stop;$('#catchcard').onclick=closeCard;
 const action=$('#fishaction');
 action.onpointerdown=e=>{e.preventDefault();if(phase==='bite')hook();else if(phase==='reel'){held=true;action.setPointerCapture(e.pointerId);}};
 action.onpointerup=action.onpointercancel=action.onlostpointercapture=()=>held=false;
 return{
  cast,stop,closeCard,bobber,
  get phase(){return phase},get card(){return!!caught},get spot(){return spot},get fight(){return fight},
  press(){if(phase==='reel')held=true;else cast();},release(){held=false;},
  update(dt,t){
   if(caught&&(cardTime+=dt)>5.5)closeCard();
   if(phase==='idle')return;time+=dt;
   if(phase==='cast'){const p=Math.min(time/.65,1);rod.rotation.x=.72+Math.sin(p*Math.PI)*-.9;bobber.position.set(from.x+(spot.x-from.x)*p,from.y+(-.3-from.y)*p+Math.sin(p*Math.PI)*1.8,from.z+(spot.z-from.z)*p);if(p===1)settle();}
   else if(phase==='wait'){
    const p=Math.min(time/wait,1),r=(1-p)*2.6+.35,a=t*.9;shadow.position.set(spot.x+Math.cos(a)*r,-.392,spot.z+Math.sin(a)*r);shadow.rotation.z=-a;shadow.material.opacity=.08+p*.35;const s=clamp(.55+FISH[fish].size[1]/80,.6,2);shadow.scale.set(.5*s,1.35*s,1);
    let dip=0;if(nibbles.length&&time>nibbles[0]){if(time>nibbles[0]+.35)nibbles.shift();else{dip=.12;if(!nibbles.told){nibbles.told=true;splash(spot.x,spot.z,.5);sound('nibble');}}}
    bobber.position.y=-.3+Math.sin(t*3)*.045-dip;if(time>wait)bite();
   }else if(phase==='bite'){
    bobber.position.y=-.5+Math.sin(t*24)*.07;
    if(settings.relaxed&&time>.7)hook();else if(time>2.8){stop();toast('That one swam away. There’s always another.');}
   }else if(phase==='reel'){
    const result=fight.tick(dt,held);const {tension,progress,pulling}=fight;
    if(pulling&&!lastPull){splash(bobber.position.x,bobber.position.z,1.3);sound('splash',.35);}lastPull=pulling;
    const near=1-progress*.62,shake=pulling?.35:.08;
    bobber.position.set(player.position.x+(spot.x-player.position.x)*near+Math.sin(t*(pulling?9:2.5))*shake,-.38+Math.sin(t*14)*(pulling?.08:.02),player.position.z+(spot.z-player.position.z)*near+Math.cos(t*(pulling?7:2))*shake);
    shadow.position.set(bobber.position.x,-.392,bobber.position.z);shadow.rotation.z=t*(pulling?5:1);rod.rotation.x=.72+tension*.45+(pulling?Math.sin(t*30)*.03:0);
    $('#tension').style.width=`${tension*100}%`;$('#tension').style.background=tension>.86?'#c9694d':tension>=SWEET[0]&&tension<=SWEET[1]?'#5f9a72':'#a9b88d';$('#fishprogress').style.width=`${progress*100}%`;
    $('#fishmessage').textContent=pulling?'It’s tugging. Ease off…':'It’s resting. Reel in!';$('#fishhud').classList.toggle('pulling',pulling);
    if(result==='lost'){stop();sound('snap');toast('The fish slipped free. A softer touch next time.');}else if(result==='caught')land();
   }else if(phase==='land'){const p=Math.min(time/.75,1);leap.position.set(from.x+(player.position.x-from.x)*p,from.y+(1.6-from.y)*p+Math.sin(p*Math.PI)*2.6,from.z+(player.position.z-from.z)*p);leap.rotation.set(-1.2+p*2.6,Math.atan2(player.position.x-from.x,player.position.z-from.z),Math.sin(t*22)*.35);rod.rotation.x=.3;if(p===1)finish();}
   if(thread.visible){player.updateWorldMatrix(true,true);tip.set(0,2.6,0).applyMatrix4(rod.matrixWorld);const position=thread.geometry.attributes.position,slack=phase==='reel'?.9-fight.tension*.9:.8;for(let i=0;i<16;i++){const p=i/15;point.lerpVectors(tip,bobber.position,p);position.setXYZ(i,point.x,point.y+(p===1?.35:0)-Math.sin(p*Math.PI)*slack,point.z);}position.needsUpdate=true;}
  }
 };
}
