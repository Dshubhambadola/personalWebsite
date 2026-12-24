// The ground floor of Shanti Sadan, the chawl: its walls, furniture and hiding places.
import {draw} from './plan.js?v=88828286';
const row=(s,n)=>Array(n).fill(s);
const PLAN=[
 ...row('TTTTTTTTKKKKKKKJJJJJJJSSSSSSSS',6),
 ...row('PPPPPPhhhhhhhhhhhhhhhhhhMMMMMM',2),
 ...row('PPPPPPhhcccccccccccccchhMMMMMM',3),
 ...row('WWWWWWhhcccccccccccccchhLLLLLL',3),
 ...row('WWWWWWhhhhhhhhhhhhhhhhhhLLLLLL',2),
 ...row('DDDDDDDDCCCCCCCRRRRRRRNNNNNNNN',6)];
export const ROOMS={
 T:{name:"Tailor's shop",sign:'दर्ज़ी',box:[0,0,8,6]},K:{name:'Kitchen',sign:'रसोई',box:[8,0,15,6]},
 J:{proper:true,name:"Joshi's flat",sign:'जोशी',box:[15,0,22,6]},S:{name:'Tuition class',sign:'ट्यूशन',box:[22,0,30,6]},
 P:{name:'Puja room',sign:'पूजा घर',box:[0,6,6,11]},W:{name:'Water tank',sign:'पानी की टंकी',box:[0,11,6,16]},
 M:{name:'Meter room',sign:'मीटर रूम',box:[24,6,30,11]},L:{name:'Storeroom',sign:'गोदाम',box:[24,11,30,16]},
 D:{name:'Laundry',sign:'धुलाई',box:[0,16,8,22]},C:{name:"Caretaker's office",sign:'चौकीदार',box:[8,16,15,22]},
 R:{name:'Photo studio',sign:'फोटो स्टूडियो',box:[15,16,22,22]},N:{proper:true,name:'Room 13',sign:'खोली नं. १३',box:[22,16,30,22]},
 h:{on:true,name:'Veranda',sign:'',box:[6,6,24,16]},c:{name:'Courtyard',sign:'',box:[8,8,22,14]}};
const open=c=>c==='h'||c==='c';
export const CHAWL=draw({id:'chawl',title:'Shanti Sadan',about:'an old Mumbai chawl',size:'The right size for 4 to 6 people',look:'cupboards and drawers',itself:'the house',echo:'room',weather:'rain',plan:PLAN,ROOMS,
 seam:(a,b)=>open(a)&&open(b)?'low':'wall',
 // Doorways are one metre wide. "s" is on the south edge of a cell, "e" on its east edge.
 doors:['6,5,s','3,5,s','11,5,s','18,5,s','23,5,s','26,5,s','14,3,e','5,8,e','5,13,e','23,8,e','3,15,s','6,15,s','11,15,s','18,15,s','23,15,s','14,19,e'],grille:'23,13,e',
 gaps:['14,7,s','15,7,s','14,13,s','15,13,s','7,10,e','7,11,e','21,10,e','21,11,e'],
 HEART:{x:15,z:11},CELL:{x:26.8,z:13.4,r:Math.PI/2*3},
 // Where the dead stand to listen, where a frightened neighbour runs, and where a liar says they were.
 wall:i=>({x:11.2,z:9.4+i*.8}),refuge:[{x:7,z:15},{x:23,z:7}],alibis:'TKJSPWDCRN',passage:'h',
 sky:'c',eaves:'h',wet:'c',
 // The floor plan on paper: the ground's colours, and names that need more than one line or a place of their own.
 tints:{h:'#c6b88f',c:'#9fae98'},labels:{h:{z:7.15},C:{words:["Caretaker’s",'office']}},
 things:[
 ['cupboard',1.2,.42,1.4,.6,0,'cloth cupboard'],['sewing',4,.5,1.2,.7,0,'sewing machine drawer'],['rolls',.4,3,1.8,.55,1,'cloth rolls'],['mannequin',6.7,1.1,.45,.45,0],['mannequin',7.3,2.5,.45,.45,3],['mannequin',5.5,2.6,.45,.45,1],['table',3,3,1.9,.95,0],
 ['stove',11,.42,3,.65,0,'gas cylinder shelf'],['shelf',8.4,2.2,1.5,.45,1,'masala shelf'],['fridge',14.5,.5,.72,.7,0,'old fridge'],['table',10.2,3.5,1.4,.9,0],['matka',8.6,5.35,.6,.6,0],['sacks',13.4,5.45,1.5,.6,2,'rice sacks'],
 ['bed',21,1.2,1.6,2.1,0,'mattress'],['locker',17,.38,1.1,.55,0,'steel cupboard'],['tv',21.6,4.3,1.2,.5,3,'television stand'],['chair',19.3,4,.75,.75,1],['trunk',15.5,5.3,1,.55,1,'wedding trunk'],
 ['desk',26,1.15,1.4,.65,0,"teacher's desk"],['bench',24.5,2.75,1.7,.4,2],['bench',27.3,2.75,1.7,.4,2],['bench',24.5,4.05,1.7,.4,2],['bench',27.3,4.05,1.7,.4,2],['bookcase',29.65,2.3,1.8,.4,3,'bookcase'],['bags',29.4,5.2,1,.6,3,'school bags'],
 ['altar',.55,8.5,1.9,.7,1],['trunk',4.4,10.6,1.1,.55,2,'brass trunk'],['shelf',5.25,6.35,1,.4,0,'prayer book shelf'],
 ['tank',1.3,12.5,2.1,2.2,0],['pump',4.6,11.5,.8,.6,0,'pump housing'],['drums',.7,15.2,1,1,1,'plastic drum'],['shelf',5.65,15,1.2,.4,3,'paint shelf'],
 ['meter',29.75,8.5,2.4,.3,3],['workbench',25.6,10.55,1.7,.6,2,'tool drawer'],['reel',29.3,10.3,.85,.85,0],['locker',29.2,6.4,1,.5,0,'wire locker'],
 ['crates',29.2,11.8,1.2,1.2,0],['junk',29.3,15.2,1.1,1.1,0],['cot',26.6,15.3,1.9,.85,0],['trunk',26.4,11.5,1.1,.55,0,'rusty trunk'],
 ['trough',1.3,21.5,1.9,.7,2,'wash trough'],['basket',7.4,21.3,.8,.8,3,'laundry basket'],['iron',.5,18.7,1.6,.6,1,'ironing table'],
 ['desk',11.4,20.3,1.6,.75,2,"caretaker's desk"],['cabinet',8.38,18.2,1.2,.5,1,'filing cabinet'],['cupboard',14.6,17.3,1.2,.55,3,'uniform cupboard'],['clock',8.45,21.5,.55,.45,0],
 ['tripod',18.5,19.1,.5,.5,0],['stool',18.5,20.8,.42,.42,0],['workbench',21.6,18,1.6,.6,3,'darkroom table'],['trunk',15.5,17.4,1.1,.55,1,'costume trunk'],['cabinet',20.8,21.6,1.2,.5,2,'negatives drawer'],
 ['cradle',25.2,19,.95,.55,0],['dolls',29.65,18.6,1.7,.4,3,'doll shelf'],['cupboard',26.6,21.58,1.3,.55,2,'painted cupboard'],['horse',28,20.3,.9,.4,1],['chest',22.5,20.5,1.1,.55,1,'toy chest'],
 ['shoes',9.4,6.3,1.1,.36,0,'shoe rack'],['bicycle',16.2,6.4,1.6,.4,0],['letters',20.6,15.78,1.1,.28,2,'letterboxes'],['seat',9,15.68,1.4,.42,2],
 ['tulsi',15,11,.85,.85,0],['handpump',9.6,9,.5,.5,0],['scooter',19.7,12.9,1.6,.65,0],['cot',10.6,12.9,1.9,.85,0]],
 // Bulbs: x, z, reach, strength and colour.
 BULBS:[
 [4,3,7,1,'warm'],[11.4,3,7,1,'tube'],[18.4,2.8,6.5,.95,'warm'],[26,3,7.5,1.05,'tube'],[3,8.7,5.5,.8,'warm'],[3.4,13.5,5.5,.75,'tube'],
 [27,8.5,6,1,'tube'],[27,13.5,5.5,.55,'warm'],[4,19,7,.95,'tube'],[11.5,19,6.5,.95,'warm'],[18.5,18,6.5,.85,'red'],[26,19,7,.7,'warm'],
 [7,7,6,.7,'warm'],[15,7,6.5,.75,'warm'],[23,7,6,.7,'warm'],[7,11,5,.55,'warm'],[23,11,5,.55,'warm'],[7,15,6,.7,'warm'],[15,15,6.5,.75,'warm'],[23,15,6,.7,'warm']]});
export const {W,D,say,inside,cell,roomAt,WALLS,LOWS,OPENINGS,GRILLE,PROPS,SPOTS,METER,ALTAR,HEART,CELL,circle,BULBS,free,slide,sweep,wallsBetween,sees,route}=CHAWL;
