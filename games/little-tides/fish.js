// Fish, weather and line-tension rules. No DOM or Three.js here, so Node can test it directly.
export const ZONES={HARBOUR:'Willow Harbour',CREEK:'Reedwater Creek',BAY:'Lighthouse Bay',COVE:'Shell Cove'};
const {HARBOUR,CREEK,BAY,COVE}=ZONES;

// when: [startHour,endHour) and may wrap midnight. "only" species never bite outside their conditions.
// pull: how hard it fights (0-1). lively: how quickly it changes its mind.
export const FISH={
 'Goby':{price:6,size:[6,12],rarity:'common',zones:[HARBOUR,CREEK],pull:.1,lively:.8,tip:'They nose around every jetty post in Willow and Reedwater.',colors:['#b59a6c','#e6d2a0'],shape:'slim'},
 'Sardine':{price:8,size:[12,22],rarity:'common',zones:[HARBOUR],pull:.12,lively:.9,tip:'Try the end of our old jetty. Watch for little silver shadows near the posts.',colors:['#7f9fae','#dfe8e2'],shape:'slim'},
 'Mullet':{price:12,size:[20,40],rarity:'common',zones:[HARBOUR,CREEK,COVE],pull:.25,lively:.6,tip:'They like the quiet harbour water. You might find a few among the creek reeds, too.',colors:['#8c9a8c','#d9dcc4'],shape:'long'},
 'Perch':{price:15,size:[15,32],rarity:'common',zones:[CREEK],pull:.3,lively:.8,tip:'The reed island is lovely this time of day. Perch like the shelter there.',colors:['#8f9a56','#e3c583'],shape:'round',stripes:true},
 'Trout':{price:18,size:[20,42],rarity:'common',zones:[CREEK],pull:.4,lively:1,tip:'Cross the little bridge and look at the reeds. Or take your boat into the creek.',colors:['#a98a62','#e8c9a4'],shape:'long',spots:true},
 'Flounder':{price:20,size:[22,44],rarity:'uncommon',zones:[HARBOUR,COVE],pull:.35,lively:.4,tip:'They lie flat on the sand by the jetty and in Shell Cove. Be patient.',colors:['#a18e6d','#d8c79d'],shape:'flat',spots:true},
 'Mackerel':{price:22,size:[25,45],rarity:'common',zones:[BAY,COVE],pull:.5,lively:1.1,tip:'Row around the west side of the island towards the lighthouse. Follow the gulls.',colors:['#4f8289','#d5e0cf'],shape:'slim',stripes:true},
 'Garfish':{price:26,size:[40,70],rarity:'uncommon',zones:[BAY],when:[4,11],pull:.45,lively:1.3,tip:'Lighthouse Bay, early in the morning, just under the surface.',colors:['#5f9a8c','#dbe8d2'],shape:'needle'},
 'Pufferfish':{price:28,size:[12,26],rarity:'uncommon',zones:[COVE],when:[8,18],pull:.2,lively:1.4,tip:'Shell Cove in broad daylight. Do not make it cross.',colors:['#c9a55d','#f3ead0'],shape:'puffer',spots:true},
 'Sea bass':{price:30,size:[30,65],rarity:'uncommon',zones:[HARBOUR,BAY,COVE],pull:.6,lively:.8,tip:'Try the lighthouse water or Shell Cove. The bigger shadows are worth a cast.',colors:['#66808a','#dcdfd0'],shape:'long'},
 'Eel':{price:32,size:[40,85],rarity:'uncommon',zones:[CREEK,HARBOUR],when:[19,5],only:true,pull:.65,lively:1.2,tip:'After dark, among the reeds. Hold on tight.',colors:['#59674f','#a9ac7c'],shape:'eel'},
 'Squid':{price:35,size:[18,35],rarity:'uncommon',zones:[BAY,COVE],when:[17,6],pull:.5,lively:.9,tip:'You’ll want the deeper water beyond the lighthouse, or the quiet cove. They rise as the light goes.',colors:['#c48f86','#efd3c4'],shape:'squid'},
 'Catfish':{price:40,size:[45,90],rarity:'uncommon',zones:[CREEK],weather:['rain'],only:true,pull:.75,lively:.5,tip:'Reedwater Creek, when the rain stirs up the mud.',colors:['#6f6a5c','#b9ad8c'],shape:'whisker'},
 'Red bream':{price:44,size:[28,55],rarity:'uncommon',zones:[COVE,BAY],pull:.65,lively:.9,tip:'A flash of red in the cove. They follow the rippling water.',colors:['#c2705c','#f0cbb0'],shape:'round'},
 'Golden carp':{price:58,size:[30,62],rarity:'rare',zones:[CREEK],when:[6,18],only:true,pull:.7,lively:.7,tip:'A glint of gold in the creek on a bright day. Try where the water ripples.',colors:['#d39b3c','#f5dc97'],shape:'round'},
 'Lanternfish':{price:64,size:[10,22],rarity:'rare',zones:[BAY,COVE],when:[19,5],only:true,pull:.4,lively:1.4,tip:'It carries its own little light. Look around the lighthouse or the cove after dark.',colors:['#38566f','#8fd3c6'],shape:'lantern'},
 'Moonfish':{price:80,size:[50,95],rarity:'rare',zones:[BAY],when:[20,4],only:true,pull:.8,lively:.6,tip:'Lighthouse Bay, deep in the night, round as the moon above it.',colors:['#a8b6c9','#eef0e6'],shape:'moon'},
 'Sturgeon':{price:95,size:[80,150],rarity:'rare',zones:[HARBOUR,BAY],weather:['mist','rain'],only:true,pull:.9,lively:.5,tip:'An old, old fish. It only visits when mist or rain hides the harbour.',colors:['#5d6b6d','#b7bfb2'],shape:'whisker'},
 'Grandfather Tide':{price:300,size:[160,210],rarity:'legend',zones:[BAY],when:[20,4],only:true,needs:'festival',pull:1,lively:.9,tip:'They say he rises to look at the festival lanterns, where the bay ripples at night.',colors:['#2f5561','#d9b765'],shape:'round',spots:true}
};
export const SPECIES=Object.keys(FISH);
const WEIGHT={common:10,uncommon:4.5,rare:1.3,legend:.5};
export const RARITY_LABEL={common:'Common',uncommon:'Uncommon',rare:'Rare',legend:'Legend of the bay'};

export function inHours(hour,[from,to]){return from<to?hour>=from&&hour<to:hour>=from||hour<to;}
export function favourable(fish,{hour,weather}){return(!fish.when||inHours(hour,fish.when))&&(!fish.weather||fish.weather.includes(weather));}

// lure: 0-3. seeking: a species the story currently needs, so it turns up sooner.
export function biteTable({zone,hour,weather='clear',hotspot=false,lure=0,festival=false,seeking=null}){
 const table=[];
 for(const [name,f] of Object.entries(FISH)){
  if(!f.zones.includes(zone)||(f.needs==='festival'&&!festival))continue;
  const good=favourable(f,{hour,weather});if(!good&&f.only)continue;
  let weight=WEIGHT[f.rarity]*(good?1:.25);
  if(f.when&&good)weight*=1.5;if(f.weather&&good)weight*=2;
  if(f.rarity!=='common')weight*=(1+lure*.25)*(hotspot?1.8:1);
  if(name===seeking)weight*=5;
  if(f.rarity==='legend'&&!hotspot)continue;
  table.push({name,weight});
 }
 return table;
}
export function pickFish(conditions,random=Math.random){
 const table=biteTable(conditions);let roll=random()*table.reduce((n,f)=>n+f.weight,0);
 for(const f of table){roll-=f.weight;if(roll<=0)return f.name;}
 return table.at(-1).name;
}
export function rollSize(name,random=Math.random){
 const [min,max]=FISH[name].size;return Math.round(min+(max-min)*(random()+random())/2);
}
export function priceOf({name,size}){
 const {price,size:[min,max]}=FISH[name],q=Math.max(0,Math.min(1,(size-min)/(max-min)));
 return Math.max(1,Math.round(price*(.75+q*.6)));
}

// A fight alternates between resting and tugging. Reeling in the sweet band is quickest.
export const SWEET=[.42,.76];
export function createFight(name,{rod=0,relaxed=false,perfect=false,random=Math.random}={}){
 const f=FISH[name],give=1-Math.min(rod,4)*.1;
 let tension=.25,progress=perfect?.18:0,pulling=false,timer=1.1+random()*.6;
 return{
  get tension(){return tension},get progress(){return progress},get pulling(){return pulling},
  tick(dt,held){
   timer-=dt;
   if(timer<=0){pulling=!pulling;timer=(pulling?.5+f.pull*.7:1+(1-f.pull)*.8)*(.75+random()*.6)/(.7+f.lively*.35);}
   const reel=relaxed?!pulling&&tension<.74:held;
   tension+=dt*(reel?(pulling?.33+f.pull*.4:.17+f.pull*.1)*give:-(pulling?.3:.5));
   tension=Math.max(.05,Math.min(1,tension));
   const sweet=tension>=SWEET[0]&&tension<=SWEET[1];
   if(reel)progress+=dt*(pulling?.06:.2)*(sweet?1.6:1)*(1.15-f.pull*.45);
   else if(!relaxed&&pulling)progress=Math.max(0,progress-dt*.025);
   if(tension>=1&&!relaxed)return'lost';
   return progress>=1?'caught':'fighting';
  }
 };
}

// Weather holds for a six-hour stretch and is derived from the date, so it never needs saving.
export const WEATHER={clear:{label:'Clear skies',icon:'☀'},breeze:{label:'A fresh breeze',icon:'≈'},mist:{label:'Sea mist',icon:'〰'},rain:{label:'Soft rain',icon:'☂'}};
export function weatherAt(day,minutes){
 const block=day*4+Math.floor(minutes/360);if(block<=7)return'clear';
 let h=Math.imul(block^0x9e3779b9,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;
 const roll=(h>>>0)%100;return roll<48?'clear':roll<65?'breeze':roll<82?'mist':'rain';
}

const WISHES={
 Mina:['Sardine','Mullet','Perch','Flounder','Sea bass'],
 Bram:['Mackerel','Sea bass','Squid','Garfish','Eel'],
 Nori:['Mullet','Trout','Sardine','Flounder','Red bream'],
 Aya:['Trout','Perch','Mackerel','Catfish','Pufferfish']
};
export function nextWish(name,round){
 const list=WISHES[name],fish=list[round%list.length],qty=FISH[fish].rarity==='common'?2+round%2:1+round%2;
 return{fish,qty,reward:Math.round(qty*FISH[fish].price*1.35+16)};
}
export const hearts=visits=>Math.min(5,visits>=12?5:visits>=8?4:visits>=5?3:visits>=2?2:visits>=1?1:0);

// Small storybook drawings for the journal and catch card.
export function fishArt(name,hidden=false){
 const {colors:[back,belly],shape,stripes,spots}=FISH[name],b=hidden?'#b9bfa6':back,l=hidden?'#b9bfa6':belly,ink=hidden?'#a4ac93':'#3c5148';
 const body={slim:[34,10],long:[36,14],round:[29,20],needle:[40,6],flat:[31,22],puffer:[23,22],eel:[42,6],squid:[25,11],whisker:[37,13],lantern:[25,14],moon:[26,25]}[shape];
 const [rx,ry]=body,cx=54,cy=30,tail=cx+rx-3;
 let extra='';
 if(!hidden){
  if(stripes)for(let i=0;i<4;i++)extra+=`<path d="M${cx-10+i*9} ${cy-ry*.8}q4 ${ry*.6} 0 ${ry*1.1}" stroke="${ink}" stroke-opacity=".4" stroke-width="2.4" fill="none"/>`;
  if(spots)for(let i=0;i<6;i++)extra+=`<circle cx="${cx-9+i*6}" cy="${cy-ry*.35+(i%2)*ry*.35}" r="1.7" fill="${ink}" fill-opacity=".4"/>`;
 }
 if(shape==='whisker')extra+=`<path d="M${cx-rx+3} ${cy+3}q-8 3-10 10M${cx-rx+6} ${cy+6}q-3 6-1 11" stroke="${ink}" fill="none" stroke-width="1.4"/>`;
 if(shape==='needle')extra+=`<path d="M${cx-rx+4} ${cy}h-12" stroke="${ink}" stroke-width="2"/>`;
 if(shape==='lantern')extra+=`<path d="M${cx-10} ${cy-ry+2}q-14-16-22-2" stroke="${ink}" fill="none" stroke-width="1.5"/><circle cx="${cx-32}" cy="${cy-ry+3}" r="4" fill="${hidden?b:'#ffe08a'}"/>`;
 if(shape==='puffer')for(let i=0;i<12;i++){const a=i/12*Math.PI*2;extra+=`<path d="M${(cx+Math.cos(a)*rx).toFixed(1)} ${(cy+Math.sin(a)*ry).toFixed(1)}l${(Math.cos(a)*5).toFixed(1)} ${(Math.sin(a)*5).toFixed(1)}" stroke="${ink}" stroke-width="1.4"/>`;}
 const fin=shape==='squid'
  ?`<path d="M${tail-4} ${cy-5}q12-6 20-2M${tail-3} ${cy-1}q12-2 22 2M${tail-3} ${cy+3}q12 2 20 6M${tail-5} ${cy+6}q9 6 16 9" stroke="${b}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M${cx-rx+2} ${cy}l12-13v26z" fill="${b}"/>`
  :`<path d="M${tail} ${cy}l15-${Math.max(8,ry*.75)}q-5 ${Math.max(8,ry*.75)} 0 ${Math.max(16,ry*1.5)}z" fill="${b}" stroke="${ink}" stroke-width="1.2"/><path d="M${cx-8} ${cy-ry+2}q9-9 20 1z" fill="${b}" stroke="${ink}" stroke-width="1.2"/>`;
 return `<svg class="fishart" viewBox="0 0 116 60" aria-hidden="true">${fin}<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${b}" stroke="${ink}" stroke-width="1.4"/><path d="M${cx-rx+3} ${cy+2}q${rx-3} ${ry*1.6} ${rx*2-6} 0q-${rx-3} ${ry*.5}-${rx*2-6} 0z" fill="${l}"/>${extra}${hidden?'':`<circle cx="${cx-rx*.68}" cy="${cy-ry*.18}" r="2.6" fill="#fffbe9"/><circle cx="${cx-rx*.68-.4}" cy="${cy-ry*.18}" r="1.5" fill="#26352f"/>`}</svg>`;
}
