import assert from 'node:assert/strict';
import {start} from './harness.mjs';
{
 const {game,el,run,key,walkTo,catchOne,state}=await start({fish:[],position:{x:6,z:-13.2}});
 assert.match(el('#interact').textContent,/Elin/,'Bakery neighbour is reachable and prompts interaction');
 el('#interact').onclick();assert.equal(el('#speaker-name').textContent,'Elin');el('#dialogue-line').click();assert.match(el('#dialogue-line').textContent,/warm bread/);assert.match(el('#dialogue-choices').innerHTML,/quiet afternoon/);el('#dialogue-close').onclick();
 el('#time-toggle').onclick();run(120);
 const atmosphere=game.scene.getObjectByName('Harbour atmosphere');assert.ok(atmosphere.children.filter(o=>o.isInstancedMesh)[1].visible,'Reflections appear at night');assert.equal(el('#weather-icon').textContent,'☾');
 el('#time-toggle').onclick();run(120);assert.equal(el('#time-toggle').ariaLabel,'Wait for moonlight');assert.equal(state().day,2,'Waiting for daylight begins a new day');
 assert.ok(game.drawn.after<game.drawn.before/3,`Still scenery is joined: ${game.drawn.before} to ${game.drawn.after}`);
 walkTo(6.4,-9.4);walkTo(4,-7.5);walkTo(4,4);
 const p={...state().player};key('w');run(12);key('w','keyup');run(6);const q=state().player,side=(q.x-p.x)*29-(q.z-p.z)*23,ahead=-(q.x-p.x)*23-(q.z-p.z)*29;assert.ok(ahead>0&&Math.abs(side)<ahead*.05,'Up walks straight up the screen');
 walkTo(-5.5,2.8);assert.match(el('#interact').textContent,/Mina/);key('e');el('#dialogue-line').click();el('#dialogue-close').onclick();assert.equal(state().story,1);
 walkTo(0,5);walkTo(0,14.6);catchOne();assert.equal(state().story,2);catchOne();
 key('e');assert.equal(state().onBoat,true);key('s');run(60);key('s','keyup');run(40);catchOne();assert.equal(state().fish.length,3);
}
console.log('Game smoke passed: startup, conversation, day and night, camera-relative walking, fishing from jetty and boat. WebGL output and audio are not tested by these mocks.');
