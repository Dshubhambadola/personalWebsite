import assert from 'node:assert/strict';
import {start} from './harness.mjs';
import {SPECIES} from '../fish.js';
const fish=(name,n=1,size=20)=>Array.from({length:n},()=>({name,size}));
// Chapters 3-5: a wish, the tackle shop and Hana's letter.
{
 const g=await start({fish:[...fish('Sardine',3,14),...fish('Sardine',1,22)],seen:['Sardine'],met:{Mina:true},story:2,coins:0,position:{x:-6,z:3}});
 g.talk('Mina',/brought your fish/);assert.equal(g.state().story,3);assert.deepEqual(g.state().fish,[{name:'Sardine',size:22}],'The best catch stays in the basket');assert.equal(g.state().coins,42+15);
 g.walkTo(4,4);g.walkTo(12,1);g.walkTo(24.6,1);g.walkTo(26,2.2);g.key('e');assert.equal(g.state().story,4);assert.match(g.el('#modalbody').innerHTML,/bamboo rod/);g.el('#modal').close();
 g.key('m');g.press('crossing','1');g.run(3);assert.ok(g.state().player.z>30,'The ferry reaches Shellhaven');
 g.walkTo(-34,27);g.walkTo(-38,27.4,.5);g.talk('Hana',/help with anything/);assert.equal(g.state().story,5);
 g.key('m');g.press('crossing','0');g.run(3);g.walkTo(0,5);g.walkTo(-5.5,2.8);assert.match(g.talk('Mina'),/letter from Hana/);assert.equal(g.state().story,6);
 assert.equal(g.saved.sidequests.parcel,'delivered');
}
// Chapters 6-9: shells on the shore, Ivo's lamp, ten species and the festival.
{
 const g=await start({fish:fish('Lanternfish',1,15),seen:SPECIES.slice(0,10),friendships:{Mina:1},sidequests:{parcel:'delivered'},story:6,shells:4,coins:0,position:{x:-37,z:27.6}});
 assert.match(g.el('#interact').textContent,/shell/);g.key('e');g.walkTo(-41.6,24.9,.4);g.talk('Mara',/brought some shells/);assert.equal(g.state().story,7);
 g.key('m');g.press('crossing','2');g.run(3);g.walkTo(-28.2,-10.2,.5);assert.match(g.talk('Ivo',/lanternfish/),/keeps the glow/);assert.equal(g.state().story,9,'Ten species were already known');assert.equal(g.state().fish.length,0);
 g.key('m');g.press('crossing','1');g.run(3);g.walkTo(-34,27);g.walkTo(-38,27.4,.5);g.talk('Hana',/light the lanterns/);assert.equal(g.state().story,10);g.run(200);
 assert.match(g.el('#clock').textContent,/^2[123]:/,'The festival is held at night');
}
// Bottles, the cat, home and the end of the tale.
{
 const g=await start({fish:fish('Goby',1,8),seen:SPECIES,flags:{festival:true},friendships:{Mina:1},story:10,coins:500,position:{x:-8.6,z:8.3}});
 assert.equal(g.state().story,11,'The legend closes the book');
 assert.match(g.el('#interact').textContent,/cat/);g.key('e');assert.equal(g.state().fish.length,0);
 g.walkTo(-10,7.6,.5);g.key('e');g.press('comfort','garden');assert.equal(g.state().coins,440);g.key('j');g.el('#modal').close();
 g.walkTo(-9.4,8.4);g.walkTo(0,8.4);g.walkTo(0,14.8);g.key('e');assert.ok(g.state().onBoat);const s=g.saved;assert.ok(s.flags.cat);assert.deepEqual(s.home,['garden']);
}
console.log('Story passed: all eleven chapters, ferry, shells, beacon, festival, cat and cottage.');
