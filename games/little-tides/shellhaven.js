export function buildShellhaven(api){
 const {THREE,scene,group,box,cyl,ball,line,house,tree,path,roof,label,person,dock,lamp}=api;
 const collisions=[],residents=[],shells=[];
 const homes=[[-41,18,3.1,3,'#e2d6b5','#7f9b95'],[-36,16,3.5,3.2,'#e7d5b5','#b28572'],[-31,18,3.1,3,'#d0d8bd','#80938b'],[-41,23,3,2.7,'#d9ccac','#a38d70'],[-36,23,3.5,3.1,'#e9dab6','#829790'],[-31,24,3.1,3,'#d3d8bc','#a77e68']];
 for(let [x,z,w,d,c,r] of homes){house(x,z,w,d,c,r,'');collisions.push([x,z,w,d]);for(let dx of [-1,1]){cyl(.18,.13,.3,'#b98c71',x+dx,1.25,z+d/2+.5);ball(.24,'#96a979',x+dx,1.55,z+d/2+.5);ball(.1,'#e0bb88',x+dx,1.8,z+d/2+.5);}}
 path(-36,21,14,1.7);path(-34,26,1.7,12);path(-39,26,9,1.5);dock(-34,28,8);dock(-28,-9,7);dock(29,5,8);
 label('SHELLHAVEN',-34,2,29.1,{width:3.5,size:48});label('SOUP & SEA STORIES',-36,3.7,24.6,{width:3.1,size:34});label('JUN’S BOATSHED',-31,3.7,25.6,{width:2.8,size:36});
 lamp(-36,23);lamp(-41,18);lamp(-31,24);lamp(-28,-11);
 // Tea garden, a little shrine, and lantern bunting across the lane.
 for(let x of [-40,-38]){cyl(.48,.48,.1,'#ac9674',x,1.8,26);cyl(.07,.1,.7,'#7e7f64',x,1.4,26);for(let z of [25.3,26.7])cyl(.25,.26,.4,'#b6a382',x,1.3,z);}
 for(let x of [-43,-29])cyl(.065,.08,3,'#8d8061',x,2.5,21);line([-43,4,21],[-29,4,21],'#72765d');
 for(let i=0;i<10;i++){let x=-42+i*1.35;cyl(.12,.12,.28,['#cbac80','#bca78f','#9aaf94'][i%3],x,3.65+Math.sin(i*.3)*.2,21);}
 box(.85,.7,.7,'#9c9d85',-44,1.4,21);roof(1.2,.4,1.1,'#81978a',-44,1.8,21);ball(.17,'#d9c18b',-44,1.55,21.4);
 for(let [x,z] of [[-44,17],[-45,24],[-39,14],[-29,16],[-28,22],[-38,28]])tree(x,z,.7);
 // The lighthouse island has a keeper’s home and a reason to go ashore.
 house(-32,-17,2.7,2.8,'#e1d9b9','#879a94','KEEPER’S COTTAGE');collisions.push([-32,-17,2.7,2.8]);path(-30,-12,1.5,7);path(-30,-13,5,1.4);
 const add=(id,name,shop,x,z,color,greeting,options)=>{let r={id,name,shop,x,z,color,greeting,options,kind:'neighbour',model:person(x,z,color,false)};residents.push(r);return r;};
 add('hana','Hana','The little tea garden',-39,26,'#ae967e','Welcome to Shellhaven. Sit a moment—the kettle has only just begun to sing.',[
  {label:'Shall we light the lanterns?',when:api.festivalReady,farewell:'Let’s light the first one.',reply:()=>api.festival()},
  {label:'Could I help with anything?',reply:()=>api.parcel()},
  {label:'Tell me about this place.',reply:'Six cottages, a boat shed, and more stories than we have teacups. Mara gathers shells by the western shore. Jun can mend almost anything that floats.'}
 ]);
 add('jun','Jun','Boatshed & repairs',-30.5,26,'#819b93','A good boat doesn’t have to be new. It just needs someone who listens to it.',[
  {label:'Could you improve my boat?',action:()=>api.upgrades()},
  {label:'Any advice for the crossing?',reply:'Keep the lighthouse on your right when you head home. After dusk, its beam will find you long before you find the shore.'}
 ]);
 add('mara','Mara','Shell collector',-43,23.5,'#ba9b7e','Every shell is a little house the sea has left behind. I’m making a garland for the village.',[
  {label:'I can help gather shells.',reply:'Look for the pale shells scattered along our paths. The tide leaves new ones each morning. Five will make a lovely garland. Bring them back and I’ll give you 25 coins.'},
  {label:'I brought some shells.',reply:()=>api.tradeShells()}
 ]);
 add('ivo','Ivo','Lighthouse keeper',-29.8,-11.5,'#879b8c','The sea looks empty until you learn what to look for. A little light can mean a great deal out there.',[
  {label:'I brought you a lanternfish.',when:api.hasLanternfish,reply:()=>api.beacon()},
  {label:'The light looks a little tired.',when:api.beaconDim,reply:'Aye, the lens has lost its heart. If I could study how a lanternfish carries its glow, I could mend it. They rise in the bay and the cove, once it’s properly dark.'},
  {label:'May I see the beacon at night?',reply:()=>api.night()},
  {label:'What’s the safest way home?',reply:'The long jetty at Willow is southeast of here. You can also take a ferry from the harbour chart. Our skiffs are always tied up for a neighbour.'}
 ]);
 const spots=[[-43,20],[-40,21.8],[-40.5,27.8],[-33,21.1],[-29.5,22],[-37,28.1]];
 spots.forEach(([x,z],i)=>{let g=group(x,1.16,z);g.userData.dynamic=true;let s=ball(.16,'#eee1bf',0,.07,0,g);s.scale.set(1,.3,.8);for(let j=0;j<3;j++)line([-.11+j*.07,.13,-.09],[0,.13,.1],'#ad9f7f',g);shells.push({id:'shell-'+i,x,z,g});});
 return {collisions,residents,shells,update(t,collected){shells.forEach((s,i)=>{s.g.visible=!collected.includes(s.id);s.g.position.y=1.16+Math.sin(t*1.2+i)*.015;});}};
}
