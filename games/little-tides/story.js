import {SPECIES} from './fish.js';
// The story is read from what the player has done, so older saves pick up at the right page.
const count=o=>Object.values(o).reduce((a,b)=>a+b,0);
export const LEGEND='Grandfather Tide';
export const STORY=[
 {title:'A neighbourly hello',hint:'Say hello to Mina, beside the café.',target:'Mina',coins:5,done:s=>s.met.Mina||count(s.friendships)>0},
 {title:'The old jetty',hint:'Catch something from the end of the long jetty.',target:[0,15],coins:10,done:s=>s.seen.length>0},
 {title:'A little purpose',hint:'Bring a neighbour the fish on their wish list.',coins:15,done:s=>count(s.friendships)>0},
 {title:'Tackle & tea',hint:'Cross the footbridge to Tackle & Tea.',target:[26,2.2],coins:10,done:s=>s.flags.shop||s.rod>0||s.boatUpgrade>0||s.capacity>16},
 {title:'Lights across the water',hint:'Row or ferry to Shellhaven and offer Hana a hand.',target:'Hana',coins:15,done:s=>!!s.sidequests.parcel},
 {title:'A letter for Mina',hint:'Carry Hana’s letter home to Mina.',target:'Mina',coins:15,done:s=>s.sidequests.parcel==='delivered'},
 {title:'A garland of shells',hint:'Gather five shells around Shellhaven for Mara.',target:'Mara',coins:20,done:s=>!!s.sidequests.garland},
 {title:'A light of its own',hint:'Bring Ivo a lanternfish. They glow in the bay and the cove after dark.',target:'Ivo',coins:60,seeking:'Lanternfish',done:s=>!!s.flags.beacon},
 {title:'Ten familiar shapes',hint:s=>`Discover ten kinds of fish. ${s.seen.length} so far.`,coins:50,done:s=>s.seen.length>=10},
 {title:'The lantern festival',hint:'Find Hana in Shellhaven and light the first lantern.',target:'Hana',coins:100,done:s=>!!s.flags.festival},
 {title:'The oldest fish in the bay',hint:'Cast into rippling water in Lighthouse Bay at night.',target:[-25,-3],coins:0,seeking:LEGEND,done:s=>s.seen.includes(LEGEND)}
];
export function storyIndex(state,from=0){let i=from;while(i<STORY.length&&STORY[i].done(state))i++;return i;}
export function hintFor(state){const s=STORY[state.story];return s?(typeof s.hint==='function'?s.hint(state):s.hint):'';}
export const festivalReady=state=>state.story===9;

export const BOTTLES=[
 {x:46,z:20,text:'“To whoever rows this far: well done. Turn around now and look at the village. That is what I keep the light for.”'},
 {x:-8,z:38,text:'“We used to float lanterns every autumn. One for each neighbour, and one for whoever had not arrived yet.”'},
 {x:-54,z:4,text:'“Hana’s grandmother folded the lanterns. Mara’s hung the garland. Nobody remembers who brought the soup. It was very good soup.”'},
 {x:14,z:-29,text:'“There is a fish in the bay older than the lighthouse. He came up to see the lanterns. I took off my hat to him.”'},
 {x:-13,z:-28,text:'“If the festival has stopped, start it again. It only takes one person asking. — T., keeper of the light”'}
];

// Bring any save, old or damaged, up to the current shape.
export function upgradeSave(saved){
 const s={coins:0,fish:[],seen:[],capacity:16,rod:0,boatUpgrade:0,lure:0,orders:[],position:null,shellPickups:[],shells:0,sidequests:{},friendships:{},met:{},flags:{},records:{},caught:{},bottles:[],home:[],day:1,settings:{}};
 if(saved&&typeof saved==='object')for(const [k,v] of Object.entries(saved)){
  if(k in s&&s[k]!==null&&(Array.isArray(s[k])!==Array.isArray(v)||typeof s[k]!==typeof v||v===null||(typeof v==='number'&&!Number.isFinite(v))))continue;
  s[k]=v;
 }
 const known=n=>SPECIES.includes(n);
 s.fish=s.fish.filter(f=>f&&known(f.name)&&Number.isFinite(f.size));s.seen=[...new Set(s.seen.filter(known))];
 for(const f of s.fish){s.records[f.name]=Math.max(Number(s.records[f.name])||0,f.size);}
 for(const map of [s.records,s.caught])for(const k of Object.keys(map))if(!known(k)||!Number.isFinite(map[k]))delete map[k];
 s.orders=s.orders.filter(o=>o&&known(o.fish)&&[o.qty,o.reward,o.round].every(Number.isFinite));if(s.orders.length<3)s.orders=[];
 if(!s.position||![s.position.x,s.position.z].every(Number.isFinite))s.position=null;
 s.rod=Math.min(4,s.rod);s.boatUpgrade=Math.min(4,s.boatUpgrade);
 s.story=Number.isInteger(s.story)?Math.max(0,Math.min(STORY.length,s.story)):storyIndex(s);
 return s;
}
