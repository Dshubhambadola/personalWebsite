import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as RealThree from '../dist/vendor/three.module.js';
const nodes=new Map(),events={};let frame;
function el(s){if(!nodes.has(s))nodes.set(s,{style:{setProperty(){}},dataset:{},hidden:false,textContent:'',innerHTML:'',open:false,addEventListener(){},classList:{add(){},remove(){},toggle(){}},remove(){},focus(){},click(){this.onclick?.()},showModal(){this.open=true},close(){this.open=false}});return nodes.get(s);}
globalThis.document={querySelector:el,querySelectorAll:()=>[],body:el('body'),createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){},createRadialGradient:()=>({addColorStop(){}})})})};
globalThis.window=globalThis;globalThis.innerWidth=1200;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;
globalThis.addEventListener=(k,fn)=>events[k]=fn;globalThis.requestAnimationFrame=fn=>frame=fn;
globalThis.setTimeout=()=>1;globalThis.setInterval=()=>1;globalThis.clearInterval=()=>{};globalThis.clearTimeout=()=>{};
globalThis.Audio=class{addEventListener(){}pause(){}play(){return Promise.resolve()}};
globalThis.localStorage={getItem:()=>JSON.stringify({fish:[],position:{x:6,z:-13.2}}),setItem(){}};
globalThis.__testThree={...RealThree,WebGLRenderer:class{shadowMap={};setPixelRatio(){}setSize(){}render(){}}};
const dist=new URL('../dist/',import.meta.url);let source=await readFile(new URL('game.js',dist),'utf8');
source=source.replace("import * as THREE from './vendor/three.module.js';",'const THREE=globalThis.__testThree;');
source=source.replace(/from '\.\/([^']+)'/g,(_,name)=>"from '"+new URL(name,dist).href+"'");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
el('#begin').onclick();let t=performance.now();for(let i=0;i<5;i++){t+=50;frame(t);}
assert.match(el('#interact').textContent,/Elin/,'Bakery neighbour is reachable and prompts interaction');
el('#interact').onclick();assert.equal(el('#speaker-name').textContent,'Elin');el('#dialogue-line').click();assert.match(el('#dialogue-line').textContent,/warm bread/);assert.match(el('#dialogue-choices').innerHTML,/quiet afternoon/);
el('#dialogue-close').onclick();el('#time-toggle').onclick();
for(let i=0;i<120;i++){t+=50;frame(t);}
const world=globalThis.__littleTides.scene;const atmosphere=world.getObjectByName('Harbour atmosphere');assert.ok(atmosphere);
assert.ok(atmosphere.children.filter(o=>o.isInstancedMesh)[1].visible,'Reflections appear at night');
assert.equal(el('#weather-icon').textContent,'☾');
el('#time-toggle').onclick();for(let i=0;i<120;i++){t+=50;frame(t);}
assert.equal(el('#weather-icon').textContent,'☀');
console.log('Game smoke passed: complete scene startup, bakery conversation, day/night toggles, atmosphere integration. WebGL output and audio are not tested by these mocks.');
