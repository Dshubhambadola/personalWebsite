// Lambi Dehar Mines, near Mussoorie: abandoned limestone mines on a ridge above the Doon valley. The yard, the block with
// the outside staircase, the roofless administrative building with a passage straight through it, the long ruin and the
// flat-roofed shed stand where they really stand, taken from satellite pictures and drawn smaller, the yard most of
// all. The quarry, the temple and the tea stall are real too, but nearer here than on the hill. The tunnels
// under the hillside to the north are invented, what each room was for is a guess, and everything that happens is made up.
import {draw} from './plan.js?v=00f91a65';
const PLAN=[
 '......................###################.',
 '......................###################.',
 '.....ccccccccccc......###VVVVV###########.',
 'TTTTTccccccccccc......##VVVVVVV##########.',
 'TTTTTccccccccccc......##VVV#VVVEEEEEEE###.',
 'TTTTTccccccccccc......##VVVVVVVEEEEEEE###.',
 'TTTTTccccccccccc......###VVVVV####EE#####.',
 'TTTTTccccccccccc......####UU######EE#####.',
 'TTTTTccccccccccc......##UUUUUUUUUUUU#####.',
 'TTTTTccccccccccc......##UUUUUUUUUUUU#####.',
 'TTTTTccccccccccc......##UU####UU##UU#####.',
 'TTTTTccccccccccc......##UU####UU##UU#####.',
 'RRRRRccccccccccc......##UU########UU#####.',
 'RRRRRccccccccccc......##UU##.....#UU#.....',
 'RRRRRcccccccccccFFFFFFFFFFFFKKKKKFFFFPPPPP',
 'RRRRRcccccccccccFFFFFFFFFFFFKKKKKFFFFPPPPP',
 'RRRRRcccccccccccFFFFFFFFFFFFKKKKKFFFFPPPPP',
 'RRRRRcccccccccccFFFFFFFFFFFFKKKKKFFFFPPPPP',
 'RRRRRcccccccccccFFFFFFFFFFFFcccccFFFFPPPPP',
 'RRRRRcccccccccccccccccccccccccccccFFFFFFFF',
 'RRRRRcccccccccccccccccccccccccccccFFFFFFFF',
 'RRRRRcccccccccccccccccccccccccccccFFFFFFFF',
 '.....cccccccccccccccccccccccccccccFFFFFFFF',
 '.....ccMMMMSSSccccccccccccccccccccFFFFFFFF',
 '.....ccMMMMSSScccOOOOOOOhhDDDDAAAAFFFFFFFF',
 '.....ccMMMMSSScccOOOOOOOhhDDDDAAAAFFFFFFFF',
 '.....ccMMMMSSScccOOOOOOOhhDDDDAAAAFFFFFFFF',
 '.....ccMMMMSSScccOOOOOOOhhDDDDAAAAFFFFFFFF',
 '.....ccMMMMSSSccchhhhhhhhhhhhhhhhhFFFFFFFF',
 '#####cc#######.FFhhhhhhhhhhhhhhhhhFFWWWWWW',
 '#BBBBBBBBBBBBB.FFQQQQGGGhhLLLNNNNNFFWWWWWW',
 '#BBBBBBBBBBBBB.FFQQQQGGGhhLLLNNNNNFFWWWWWW',
 '#BBBBBBBBBBBBB.FFQQQQGGGhhLLLNNNNNFFWWWWWW',
 '#BBBBBBBBBBBBB.FFQQQQGGGhhLLLNNNNNFFWWWWWW',
 '#BBBBBBBBBBBBBFFFFFFFFFFFFFFFFFFFFFF......',
 '#BBBBBBBBBBBBBFFFFFFFFFFFFFFFFFFFFFF......',
 '..........................................'];
export const ROOMS={
 c:{name:'Mine yard',sign:'',box:[5,2,16,22],open:true},F:{name:'Forest',sign:'',box:[34,19,42,28],open:true},B:{name:'Quarry',sign:'',box:[1,30,14,36],open:true},
 T:{name:'Long ruin',sign:'',box:[0,3,5,12],open:true},R:{name:'Broken hall',sign:'',box:[0,12,5,22],open:true},
 h:{name:'Long corridor',sign:'',box:[17,28,34,30],under:true},M:{name:'Power room',sign:'बिजली घर',box:[7,23,11,29],under:true},S:{name:'Stair block',sign:'भंडार',box:[11,23,14,29],under:true},
 O:{name:"Manager's office",sign:'प्रबंधक',box:[17,24,24,28],under:true},D:{name:'Clinic',sign:'दवाखाना',box:[26,24,30,28],under:true},A:{name:'Accounts office',sign:'लेखा',box:[30,24,34,28],under:true},
 Q:{name:'Staff room',sign:'कर्मचारी',box:[17,30,21,34],under:true},G:{name:'Record room',sign:'अभिलेख',box:[21,30,24,34],under:true},L:{name:'Strong room',sign:'मालखाना',box:[26,30,29,34],under:true},N:{name:'Survey office',sign:'सर्वेक्षण',box:[29,30,34,34],under:true},
 U:{name:'Mine tunnel',sign:'',box:[24,8,36,10],under:true},V:{name:'Cavern',sign:'',box:[24,2,31,7],under:true},E:{proper:true,name:'Tunnel 13',sign:'',box:[31,4,38,6],under:true},
 K:{name:'Tea stall',sign:'चाय',box:[28,14,33,18]},W:{name:'Old shed',sign:'गोदाम',box:[36,29,42,34]},P:{name:'Hill temple',sign:'देवी मंदिर',box:[37,14,42,19]}};
const SKY='cFBTR.',yard=c=>'cFB'.includes(c),ruin=c=>'TR'.includes(c),dug=c=>'UVE'.includes(c);
const pines=[[17.4,17.6],[20.3,16.1],[26.9,17.9],[22.8,15.2],[33.5,15.5],[35,19.2],[36.3,22.2],[38.9,23.8],[36,25.6],[40.4,21],[40.8,25.5],[37.4,27.1],[20.3,21.4],[29.6,21.2],[32.4,21.5],[16,35.4]];
const posts=[[5.4,4.6,1],[15.5,8.6,3],[5.4,12.2,1],[15.5,14.7,3],[5.4,20,1],[15.5,21.3,3],[18.9,19.4,0],[33.4,20,3],[36.9,20,0],[39.6,22.2,0],[35.4,28.4,0],[20.8,35.6,2],[31.6,35.6,2],[9.8,35.6,2],[2.6,30.6,0],[7.4,30.5,0],[15.4,31.4,1],[22.2,14.4,0]];
export const MINE=draw({id:'mine',title:'Lambi Dehar Mines',about:'abandoned limestone mines near Mussoorie',size:'Bigger, with fog outside and tunnels under the hill',
 // It takes longer to walk, so there is more light, more to find and more to fit. Four people are the most stretched, so more turns up.
 rules:{first:84_000,lights:88_000,hidden:7,more:people=>people<5?2:1,need:people=>people===5?1:2},
 look:'desks, crates and cupboards',itself:'the mine',echo:'cave',weather:'wind',plan:PLAN,ROOMS,beyond:'.',
 // The open places run into each other. Low stones stand where the hill falls away and where the ruin's front wall was.
 // The way in under the porch is as wide as the passage, and the tunnels have no doors at all.
 seam(a,b,x,z){
  if((yard(a)||dug(a))&&(yard(b)||dug(b)))return null;const s=yard(a)?b:yard(b)?a:null;if(s==='.'||s&&ruin(s))return'low';if(s==='K'&&z===18)return'low';if(s==='h'&&z===24)return null;return'wall';},
 doors:['2,11,s','8,22,s','10,25,e','13,26,e','16,28,e','33,29,e','24,33,s','19,27,s','23,25,e','27,27,s','32,27,s','18,29,s','22,29,s','31,29,s','33,31,e','27,16,e','36,16,e','39,18,s','38,28,s','35,31,e'],grille:'27,29,s',
 gaps:['4,7,e','4,8,e','4,16,e','4,17,e','31,17,s'],
 HEART:{x:10.5,z:15.5},CELL:{x:27.6,z:32,r:Math.PI},
 wall:i=>({x:6.4,z:12.2+i*.9}),refuge:[{x:25,z:29},{x:9,z:20},{x:24,z:20.6}],alibis:'BTRMSODAQGNWKPFVE',passage:'hcU',
 sky:SKY,eaves:'h',wet:'',grit:'cFBTRUVE',holes:[[20,25,22,27],[31,31,33,33],[19,31,20,33],[28,26,29,27],[26,28,28,29]],
 tints:{'#':'#a89a78','.':'#8b9674',h:'#cdbf97',B:'#c9c4b2',c:'#c0b78f',T:'#b9b096',R:'#b9b096',F:'#9fae88',U:'#d3c7a4',V:'#c9bc98',E:'#d3c7a4'},
 labels:{T:{words:['Long','ruin']},R:{words:['Broken','hall']},M:{words:['Power','room']},S:{words:['Stair','block'],size:.8},O:{words:["Manager’s",'office']},D:{words:['Clinic'],size:.86},A:{words:['Accounts'],size:.76},Q:{words:['Staff','room']},G:{words:['Records'],size:.62},L:{words:['Strong','room'],size:.72},N:{words:['Survey','office']},K:{words:['Tea stall']},W:{words:['Old shed']},P:{words:['Hill','temple']},h:{x:29.5,z:29},c:{x:10.5,z:12.4},F:{x:38,z:21.2},B:{x:7.6,z:33.6},U:{x:29.8,z:9,words:['Mine tunnel']},V:{x:27.4,z:5.7,words:['Cavern'],size:.86},E:{x:34.4,z:5,words:['Tunnel 13'],size:.86}},
 things:[
 ['fire',10.5,15.5,.9,.9,0],['jeep',14.7,6.4,3.3,1.5,3,'jeep'],['logs',7.6,2.62,1.8,.7,0,'firewood pile'],['rubble',12.6,2.9,1.5,1,0],['bicycle',10.4,2.5,1.6,.4,0],['drums',15.2,17.9,1,1,3,'water drum'],['handpump',12.6,10.2,.5,.5,0],['seat',7.2,19.6,1.4,.42,1],['stairs',11.95,22.5,3.5,.8,0],['basket',6.45,24.4,.8,.8,3,'coal basket'],['crates',7.2,9.8,1.2,1.2,1,'broken crate'],
 ['pillar',22.8,21.7,.44,.44,0],['pillar',27.2,21.7,.44,.44,0],['pillar',22.8,23.5,.44,.44,0],['pillar',27.2,23.5,.44,.44,0],['seat',18.8,23.6,1.4,.42,2],['trunk',33.3,22.4,1.1,.55,3,'left suitcase'],
 ['tools',2.6,3.34,1.6,.45,0,'tool rack'],['trunk',.5,6.2,1.1,.55,1,'rusty trunk'],['drums',.75,9.6,1,1,1,'rusty drum'],['rubble',3.9,10.9,1.4,1,0],['reel',.75,4.2,.85,.85,0],['sacks',4.6,5.4,1.5,.6,3],
 ['workbench',1.05,12.4,1.7,.6,0,"mechanic's bench"],['sacks',2,21.6,1.5,.6,2,'cement sacks'],['locker',3.7,12.38,1.1,.55,0,"driver's locker"],['rubble',3.8,20.9,1.5,1.1,0],['drums',.75,17,1,1,1,'oil drum'],['rubble',.9,20,1.2,1.2,0],
 ['meter',9,28.74,2.4,.3,2],['genset',7.76,26.4,2.2,1.1,1],['workbench',10.6,27.6,1.5,.6,3,'spanner drawer'],['locker',10.2,23.38,1.1,.55,0,'wire locker'],
 ['crates',13.2,23.8,1.2,1.2,0],['drums',11.7,23.7,1,1,0,'diesel drum'],['shelf',12.5,28.7,1.5,.4,2,'tool shelf'],['sacks',11.42,27.4,1.5,.6,1,'lime sacks'],
 ['desk',20.6,24.46,1.6,.75,0,"manager's desk"],['bookcase',17.32,26,1.8,.4,1,'ledger shelf'],['cabinet',22.2,27.64,1.2,.5,2,'wages cabinet'],['cupboard',18.4,24.38,1.3,.55,0,'key cupboard'],['clock',23.6,24.34,.55,.45,0],
 ['cabinet',26.9,24.36,1.2,.5,0,'medicine cabinet'],['cot',28.9,24.56,1.9,.85,0],['desk',29.56,26.8,1.4,.65,3,"doctor's desk"],['shelf',26.32,26.6,1.2,.4,1,'bandage shelf'],
 ['desk',31.1,24.46,1.4,.65,0,'accounts desk'],['locker',33.2,24.38,1.1,.55,0,'cash locker'],['bookcase',33.7,26.6,1.5,.4,3,'file rack'],
 ['table',18.7,31.9,1.5,.8,0],['trunk',20.6,31.2,1.1,.55,3,'tin trunk'],['cupboard',18.1,33.62,1.2,.55,2,'broken cupboard'],['matka',17.45,30.5,.6,.6,0],['shoes',20.2,33.7,1.1,.36,2,'boot rack'],
 ['bookcase',21.3,32.2,1.8,.4,1,'record rack'],['bookcase',23.7,32,1.8,.4,3,'mining register'],['trunk',22.5,33.62,1.1,.55,2,'paper trunk'],
 ['cot',28.48,32.6,1.9,.85,3],['trunk',26.4,33,1.1,.55,1,'iron strongbox'],
 ['desk',30.6,33.52,1.6,.7,2,'survey desk'],['tripod',29.6,30.7,.6,.6,0],['shelf',32.9,33.7,1.4,.4,2,'map shelf'],['trunk',29.4,32.1,1.1,.55,1,'rock sample box'],
 ['letters',22.2,28.24,1.1,.3,0,'pigeonholes'],['bench',29.6,29.7,1.4,.42,2],['bags',17.5,29.35,1,.6,1,'forgotten bags'],
 ['stove',30.4,14.42,3,.65,0,'gas ring shelf'],['shelf',32.68,16,1.3,.4,3,'biscuit jar shelf'],['matka',28.5,17.5,.6,.6,0],['table',29.9,16.7,1.5,.7,0],
 ['altar',41.4,16.5,1.9,.7,3],['chest',39.4,14.4,1.1,.55,0,'offering box'],['shelf',41.1,18.7,1.1,.4,2,'oil lamp shelf'],
 ['powder',41.5,30.6,1.1,.7,3,'gunpowder crate'],['shelf',40.6,29.34,1.5,.45,0,'sand bucket shelf'],['sacks',41,33.58,1.5,.6,2,'sandbags'],['cupboard',37.2,33.62,1.2,.55,2,'fuse wire cupboard'],['crates',39.2,33.2,1.2,1.2,0],
 ['crusher',4.6,31.3,2.6,1.7,0,'crusher hopper'],['rubble',2.2,34.7,1.6,1.2,0],['rubble',8.6,30.9,1.4,1,0],['rubble',12.8,34.9,1.6,1.1,0],['tools',11.4,30.5,1.6,.45,0,'hammer rack'],['drums',1.9,32.8,1,1,1,'tar drum'],['powder',7.4,35.4,1.1,.7,2,'blasting box'],
 ['logs',41.4,22.1,1.8,.7,3,'fallen log'],['stump',38.6,20.4,.8,.7,0,'hollow stump'],['tent',39.6,26.9,2.2,1.6,0,'torn tent'],['bags',22.3,16.6,1,.6,0,'lost rucksack'],['stump',18.4,15,.8,.7,0,'rotten stump'],['logs',23.4,35.52,1.8,.7,2,'log pile'],['basket',33.6,35.4,.8,.8,2,'picnic basket'],
 ['cart',30.9,8.62,1.5,.8,0,'ore cart'],['crates',30.7,11.3,1.2,1.2,2,'lamp crate'],['tools',24.4,11.2,1.6,.45,1,'pickaxe rack'],['drums',35.4,11.1,1,1,3,'carbide drum'],
 ['sacks',27,2.42,1.5,.6,0,'ore sacks'],['locker',24.42,4,1.1,.55,1,'lamp locker'],['rubble',28.9,6.3,1.4,1,0],['reel',29.3,2.56,.85,.85,0],
 ['basket',31.7,4.52,.8,.8,0,'helmet basket'],['powder',33.3,4.47,1.1,.7,0,'dynamite crate'],['trunk',36.1,5.6,1.1,.55,2,"foreman's trunk"],['rubble',37.35,5,1.1,1.7,0],
 ...pines.map(([x,z])=>['pine',x,z,.5,.5,0]),...posts.map(([x,z,r])=>['post',x,z,.18,.18,r])],
 BULBS:[
 [8.3,2.9,6,.7,'warm'], [5.8,4.6,7.5,.75,'warm'],[15.1,8.6,8,.8,'tube'],[5.8,12.2,7.5,.75,'warm'],[15.1,14.7,8,.85,'tube'],[5.8,20,7.5,.75,'warm'],[15.1,21.3,8,.85,'tube'],[18.9,19.8,7,.75,'warm'],[33,20,7.5,.75,'warm'],[25,22.6,6,.8,'warm'],
 [36.9,20.4,7,.5,'warm'],[39.6,22.6,7,.5,'warm'],[35.4,28.8,6.5,.5,'warm'],[20.8,35.2,7,.55,'warm'],[31.6,35.2,7,.55,'warm'],[9.8,35.2,7,.65,'warm'],[2.6,31,6,.6,'warm'],[7.4,30.9,7,.75,'warm'],[15.8,31.4,6,.55,'warm'],[22.2,14.8,7,.55,'warm'],
 [2.4,7.4,6,.6,'warm'],[2.4,17,6.5,.65,'warm'],[9,26,6,1,'tube'],[12.5,26,5,.7,'warm'],
 [20.4,26.2,6.5,.85,'warm'],[28,26.2,5.5,.95,'tube'],[32,26.2,5.5,.8,'warm'],[19,32,5.5,.8,'warm'],[22.5,32,5,.6,'red'],[27.5,31.8,4.5,.6,'tube'],[31.4,32,6,.85,'warm'],[19.6,29,6,.6,'warm'],[25,29,6,.7,'warm'],[31,29,6,.6,'warm'],[25,32.4,4.5,.45,'warm'],[25,26,4.5,.5,'warm'],
 [30.6,16.2,6,.9,'warm'],[39.4,16.5,6,.85,'warm'],[39,31.6,6.5,.8,'warm'],
 [25,12.7,5.5,.7,'warm'],[25.2,9.2,6,.7,'warm'],[30.9,9.5,6.5,.75,'warm'],[34.8,9.2,6,.6,'warm'],[35,12.7,5.5,.7,'warm'],[25.8,4.6,6.5,.95,'warm'],[29.4,4.6,6,.75,'tube'],[32.7,5.1,5.5,.55,'warm'],[35.4,5,5.5,.6,'red']]});
