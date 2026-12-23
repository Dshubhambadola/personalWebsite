// Tanks, paints and campaign rivals: plain data, shared by the rules, the computer and the page.
export const TANKS=[
 {name:'Scrap Scout',line:'A little wonky. A lot of heart.',hp:114,fuel:3.4,guide:7,ability:{name:'Double Tap',icon:'✌',tip:'Your next shot fires twice. The second hits at 60% strength.'}},
 {name:'Garden Bruiser',line:'Flowerpot armour. Backyard muscle.',hp:108,fuel:2.6,guide:0,ability:{name:'Dig In',icon:'⛨',tip:'Blocks 40% of damage and all pushes until your next turn.'}},
 {name:'Soda Speedster',line:'Shaken up and ready to roll.',hp:85,fuel:6,guide:0,ability:{name:'Fizz Boost',icon:'↯',tip:'Refills your fuel. Your next shot hits 20% harder.'}}
];
export const PAINTS=[
 {name:'Factory fresh',stars:0,color:null},{name:'Pool party',stars:3,color:0x3f9fd0},{name:'Bubblegum',stars:7,color:0xe37fa8},
 {name:'Midnight',stars:12,color:0x3c4468},{name:'Lime soda',stars:18,color:0x9cc244},{name:'Royal gold',stars:26,color:0xe8b62c}
];
// favour: weapon numbers this rival likes. error: multiplies the skill level's aiming mistakes.
export const RIVALS=[
 {name:'Pip',title:'First day out',tank:0,area:0,layout:0,level:'easy',rules:'tactical',calm:true,favour:[0],error:1.2,hp:70,paint:0x7aa86a,par:8,line:'“Is this the front bit? Is this where it comes out?”'},
 {name:'Marigold',title:'Grows her own cover',tank:1,area:0,layout:1,level:'easy',rules:'tactical',favour:[11,2],error:1,hp:95,paint:0xdf9a3d,par:9,line:'“Mind the flowerbeds. I won’t ask twice.”'},
 {name:'Fizz',title:'Shaken, then stirred up',tank:2,area:0,layout:2,level:'medium',rules:'tactical',favour:[7],error:1.5,par:9,line:'“Too slow! Too slow! Wait, not yet. Now you’re too slow!”'},
 {name:'Captain Quack',title:'Terror of the tub',tank:0,area:3,layout:0,level:'medium',rules:'tactical',favour:[10],error:1.2,paint:0xe9c53a,par:9,line:'“Every duck in this bath answers to me.”'},
 {name:'Dozer Dot',title:'Goes under, not over',tank:1,area:1,layout:0,level:'medium',rules:'tactical',favour:[1,14],error:1,paint:0x9a6fc2,par:10,line:'“Lovely hill you’ve got there. Shame about the inside of it.”'},
 {name:'Bubbles',title:'Leaves a mess',tank:2,area:3,layout:1,level:'medium',rules:'tactical',favour:[9,6,3],error:.9,paint:0xe37fa8,par:10,line:'“Oops! Was that your clean bit?”'},
 {name:'Professor Pull',title:'Finds you attractive',tank:0,area:2,layout:0,level:'medium',rules:'tactical',favour:[8,17],error:.7,paint:0x7667c9,par:10,line:'“In low gravity, everything is a hypothesis. Including you.”'},
 {name:'Sparks',title:'Short fuse, long reach',tank:2,area:1,layout:1,level:'hard',rules:'tactical',favour:[19,13],error:4,paint:0x3f9fd0,par:10,line:'“You might feel a tingle.”'},
 {name:'Old Rusty',title:'Has seen every trick',tank:1,area:2,layout:2,level:'hard',rules:'expert',favour:[15,5],error:3,paint:0xa65f3c,par:11,line:'“I was flattening sandcastles before you were a tin can.”'},
 {name:'General Mayhem',title:'King of the backyard',tank:1,area:1,layout:2,level:'hard',rules:'tactical',favour:[12,17,15],error:2,hp:140,paint:0x3b3f46,boss:true,par:14,line:'“This whole garden, from the shed to the washing line, is mine.”'}
];
export const WEAPON_GROUPS=[
 {name:'Blast',tip:'Straightforward trouble',items:[0,7,28,24,25,16,5,19]},
 {name:'Scatter',tip:'Several small bangs',items:[3,26,27,23,6,15]},
 {name:'Critters',tip:'They have minds of their own',items:[10,20,22,13]},
 {name:'Dig',tip:'Through or under the hills',items:[1,14,12]},
 {name:'Move',tip:'Push, pull and slip',items:[4,8,17,9,21]},
 {name:'Defend',tip:'Something to hide behind',items:[2,11,18]}
];
