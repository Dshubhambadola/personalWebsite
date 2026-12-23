// Runs the real game against a mock page and renderer. start(save) gives a fresh harbour each time.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as RealThree from '../vendor/three.module.js';
const root=new URL('../',import.meta.url);let visits=0;
export async function start(save){
 const nodes=new Map(),events={},found=new Map();let frame,saved=null;
 const el=s=>{if(!nodes.has(s))nodes.set(s,{style:{setProperty(){}},dataset:{},hidden:false,textContent:'',innerHTML:'',open:false,addEventListener(){},classList:{add(){},remove(){},toggle(){}},remove(){},focus(){},blur(){},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:116,height:116}),click(){this.onclick?.({target:this})},showModal(){this.open=true},close(){this.open=false}});return nodes.get(s);};
 // Buttons written with innerHTML: [data-reply], [data-crossing] and friends.
 const all=s=>{const name=/^\[data-(\w+)\]$/.exec(s)?.[1];if(!name)return[];const list=[];for(const [id,n] of nodes)for(const m of String(n.innerHTML).matchAll(new RegExp(`data-${name}="([^"]*)"([^>]*)>([^<]*)`,'g'))){list.push({dataset:{[name]:m[1]},disabled:/disabled/.test(m[2]),text:m[3],classList:{toggle(){}},click(){assert.ok(!this.disabled);this.onclick({target:this});}});}found.set(name,list);return list;};
 globalThis.document={querySelector:el,querySelectorAll:all,body:el('body'),createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){},createRadialGradient:()=>({addColorStop(){}})})})};
 globalThis.window=globalThis;globalThis.innerWidth=1200;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;
 globalThis.addEventListener=(k,fn)=>events[k]=fn;globalThis.requestAnimationFrame=fn=>frame=fn;
 globalThis.setTimeout=()=>1;globalThis.setInterval=()=>1;globalThis.clearInterval=()=>{};globalThis.clearTimeout=()=>{};
 globalThis.Audio=class{addEventListener(){}pause(){}play(){return Promise.resolve()}};
 globalThis.localStorage={getItem:()=>JSON.stringify(save),setItem(_,v){saved=JSON.parse(v)}};
 globalThis.__testThree={...RealThree,WebGLRenderer:class{shadowMap={};setPixelRatio(){}setSize(){}render(){}}};
 let source=await readFile(new URL('game.js',root),'utf8');
 source=source.replace("import * as THREE from './vendor/three.module.js';",'const THREE=globalThis.__testThree;').replace(/from '\.\/([^']+)'/g,(_,name)=>"from '"+new URL(name,root).href+"'");
 await import('data:text/javascript;base64,'+Buffer.from(source+'\n//'+visits++).toString('base64'));
 const game=globalThis.__littleTides;let t=performance.now();
 const run=n=>{for(let i=0;i<n;i++){t+=50;frame(t);}},state=()=>game.getState();
 const key=(k,type='keydown')=>events[type]({key:k,preventDefault(){},target:{}});
 const until=(test,limit=2400)=>{for(let i=0;i<limit;i++){if(test())return;run(1);}assert.fail('Timed out: '+test);};
 // Steer with camera-relative keys, as a player does.
 const walkTo=(x,z,near=.6)=>{const L=Math.hypot(23,29);for(let i=0;i<1500;i++){const p=state().player,dx=x-p.x,dz=z-p.z;['w','a','s','d'].forEach(k=>key(k,'keyup'));if(Math.hypot(dx,dz)<near){run(4);return;}const up=(-dx*23-dz*29)/L,right=(dx*29-dz*23)/L;if(up>.15)key('w');if(up<-.15)key('s');if(right>.15)key('d');if(right<-.15)key('a');run(1);}assert.fail(`Could not walk to ${x},${z} from ${JSON.stringify(state().player)}`);};
 const catchOne=()=>{const before=state().fish.length;key(' ');until(()=>state().phase==='bite');key(' ');key(' ','keyup');until(()=>{if(state().phase!=='reel')return true;const resting=/resting/.test(el('#fishmessage').textContent)&&parseFloat(el('#tension').style.width||0)<72;key(' ',resting?'keydown':'keyup');return false;});key(' ','keyup');until(()=>state().phase==='idle');assert.equal(state().fish.length,before+1,'A careful player lands the fish');key('e');};
 const press=(name,test)=>{const b=(found.get(name)||[]).find(b=>test.test?test.test(b.text):b.dataset[name]===test);assert.ok(b,`No ${name} button ${test}`);b.click();};
 const talk=(name,choice)=>{run(1);assert.match(el('#interact').textContent,new RegExp(name));key('e');el('#dialogue-line').click();if(choice){press('reply',choice);el('#dialogue-line').click();}const line=el('#dialogue-line').textContent;el('#dialogue-close').onclick();run(1);return line;};
 el('#begin').onclick();run(5);
 return{game,el,run,key,until,walkTo,catchOne,press,talk,state,get saved(){key('n');key('n');return saved;}};
}
