// Rivals, venues, objectives, unlocks and the daily challenge. Data and small rules only.
import {seededRandom,hashSeed} from './rng.js?v=fbdbd1ff';
export const VENUES={
 evening:{label:'Golden evening',note:'Dry lane, true bounce'},
 morning:{label:'Early morning',note:'Fresh air, a touch more swing'},
 monsoon:{label:'Monsoon',note:'Wet lane: the ball skids and stays low'},
 night:{label:'Under the bulbs',note:'String lights and a quick pitch'},
 diwali:{label:'Diwali night',note:'Diyas, rangoli and fireworks'}
};
export const VENUE_IDS=Object.keys(VENUES);
export const MOVES={morning:1.25};// extra swing in the morning air
export const SQUAD=[
 {name:'Raju',look:'raju'},{name:'Meena',look:'meena'},{name:'Guddu',look:'guddu'},{name:'Pinky',look:'pinky'},{name:'Babloo',look:'babloo'},{name:'Chhotu',look:'chhotu'}
];
const field=(...f)=>f;
// goal kinds: sixes, fours, concede (at most), wickets, wicketsLeft, noDrops, bonus, total
export const RIVALS=[
 {id:'chai',name:'Chai Point XI',captain:'Bunty',line:'“Loser buys the cutting chai.”',trait:'Friendly medium pace',colour:'#c65a2e',trim:'#f3d9a0',venue:'evening',overs:1,wickets:2,
  bat:{timing:.105,aggression:.35,loft:.2,read:.45,run:.3},bowl:{weights:{pace:4,slower:1},pace:[.0,.35],accuracy:.62,noball:.02},skill:.35,fields:field('balanced'),goals:[{kind:'fours',n:1},{kind:'total',n:12}]},
 {id:'cycle',name:'Patel Cycles',captain:'Hitesh',line:'“We always change gears.”',trait:'Slower balls and safe hands',colour:'#2f8f6b',trim:'#ffe08a',venue:'morning',overs:2,wickets:3,
  bat:{timing:.094,aggression:.4,loft:.24,read:.55,run:.45},bowl:{weights:{pace:2,slower:3,inswing:1,outswing:1},pace:[.1,.5],accuracy:.68,noball:.02},skill:.5,fields:field('balanced','deep'),goals:[{kind:'sixes',n:2},{kind:'concede',n:18}]},
 {id:'school',name:'School Gate Spinners',captain:'Farah',line:'“You will not read this one.”',trait:'Spin from both sides',colour:'#7b4fb0',trim:'#f0e6ff',venue:'evening',overs:2,wickets:3,
  bat:{timing:.088,aggression:.42,loft:.22,read:.65,run:.55},bowl:{weights:{offspin:4,legspin:4,slower:1},pace:[.2,.9],accuracy:.76,noball:.01},skill:.55,fields:field('attack','balanced'),goals:[{kind:'bonus',n:4},{kind:'wickets',n:2}]},
 {id:'chhat',name:'Terrace Tigers',captain:'Sunny',line:'“Straight over the wall. Every ball.”',trait:'Big hitters, brittle defence',colour:'#d99a1f',trim:'#2b2b2b',venue:'morning',overs:2,wickets:3,
  bat:{timing:.084,aggression:.85,loft:.62,read:.6,run:.4,power:1.03},bowl:{weights:{pace:3,inswing:2,outswing:2,slower:1},pace:[.3,.7],accuracy:.7,noball:.04},skill:.55,fields:field('balanced','deep'),goals:[{kind:'wickets',n:3},{kind:'sixes',n:3}]},
 {id:'monsoon',name:'Monsoon Mavericks',captain:'Lekha',line:'“Rain never stopped us.”',trait:'Skidding yorkers in the wet',colour:'#2c6fa8',trim:'#bfe6ff',venue:'monsoon',overs:2,wickets:3,
  bat:{timing:.080,aggression:.5,loft:.26,read:.7,run:.65},bowl:{weights:{pace:4,inswing:3,slower:1},pace:[.4,.8],accuracy:.8,noball:.02},skill:.62,fields:field('balanced','attack','deep'),goals:[{kind:'wicketsLeft',n:2},{kind:'concede',n:20}]},
 {id:'station',name:'Station Road Express',captain:'Dev',line:'“Blink and it’s past you.”',trait:'The fastest bowlers in town',colour:'#b3273a',trim:'#ffffff',venue:'night',overs:2,wickets:3,
  bat:{timing:.078,aggression:.55,loft:.32,read:.7,run:.7},bowl:{weights:{pace:7,outswing:2,slower:1},pace:[.75,1.1],accuracy:.8,noball:.05},skill:.68,fields:field('attack','balanced'),goals:[{kind:'total',n:24},{kind:'fours',n:2}]},
 {id:'mela',name:'Mela Ground XI',captain:'Ruhi',line:'“Tonight, we light it up.”',trait:'Tricks, swing and noise',colour:'#c2378a',trim:'#ffd34d',venue:'diwali',overs:3,wickets:4,
  bat:{timing:.073,aggression:.6,loft:.36,read:.78,run:.72},bowl:{weights:{inswing:3,outswing:3,legspin:2,offspin:2,slower:2},pace:[.4,.9],accuracy:.84,noball:.02},skill:.74,fields:field('balanced','attack','deep'),goals:[{kind:'sixes',n:4},{kind:'wickets',n:3}]},
 {id:'colony',name:'New Colony Champions',captain:'Vikram',line:'“This lane has been ours for six years.”',trait:'No weakness anyone has found',colour:'#22304f',trim:'#e6b84a',venue:'night',overs:3,wickets:4,
  bat:{timing:.066,aggression:.62,loft:.36,read:.88,run:.85},bowl:{weights:{pace:3,inswing:2,outswing:2,offspin:2,legspin:2,slower:2},pace:[.55,1],accuracy:.9,noball:.01},skill:.84,fields:field('balanced','attack','deep'),goals:[{kind:'wicketsLeft',n:2},{kind:'total',n:36}]}
];
// Quick-match strength. The rival supplies the style, this sets how good they are.
export const STRENGTH={
 easy:{timing:.108,read:.4,accuracy:.6,skill:.38,pace:.55},medium:{timing:.080,read:.68,accuracy:.76,skill:.6,pace:.85},hard:{timing:.064,read:.9,accuracy:.92,skill:.84,pace:1.05}
};
export function rivalAt(rival,level){
 if(!level)return rival;const s=STRENGTH[level];
 return{...rival,bat:{...rival.bat,timing:s.timing,read:s.read},bowl:{...rival.bowl,accuracy:s.accuracy,pace:rival.bowl.pace.map(p=>p*s.pace)},skill:s.skill};
}
const GOALS={
 sixes:[n=>`Hit ${n} ${n===1?'six':'sixes'}`,(s,n)=>s.sixes>=n],fours:[n=>`Hit ${n} ${n===1?'four':'fours'}`,(s,n)=>s.fours>=n],total:[n=>`Score ${n} or more`,(s,n)=>s.runs>=n],
 concede:[n=>`Concede ${n} or fewer`,(s,n)=>s.conceded<=n&&s.bowled>0],wickets:[n=>`Take ${n} wickets`,(s,n)=>s.wickets>=n],wicketsLeft:[n=>`Win with ${n} wickets in hand`,(s,n)=>s.wicketsLeft>=n],bonus:[n=>`Win ${n} bonus runs off the shutters or chai counter`,(s,n)=>s.bonus>=n]
};
export const goalText=g=>GOALS[g.kind][0](g.n);
export function matchSummary(match,extra={}){
 const you=match.inningsOf('you'),them=match.inningsOf('computer'),sum=k=>you.batters.reduce((n,b)=>n+b[k],0);
 return{won:match.result?.winner==='you',runs:you.runs,balls:you.balls,fours:sum('fours'),sixes:sum('sixes'),bonus:you.history.reduce((n,b)=>n+b.bonus,0),wicketsLeft:match.wicketLimit-you.wickets,wicketsLost:you.wickets,best:Math.max(...you.batters.map(b=>b.runs)),
  conceded:them.runs,wickets:match.chaseOnly?0:them.wickets,bowled:match.chaseOnly?0:them.balls,dots:match.chaseOnly?0:them.history.filter(b=>b.legal&&!b.runs&&!b.out).length,hatTrick:!match.chaseOnly&&hatTrick(them.history),streak:you.bestStreak,runouts:match.chaseOnly?0:them.history.filter(b=>b.out==='runout').length,...extra};
}
export function hatTrick(history){let run=0;for(const b of history){if(b.out&&b.out!=='runout'){if(++run>=3)return true;}else if(b.legal)run=0;}return false;}
// One star for winning and one for each objective, but objectives only count in a win.
export function starsFor(rival,summary){return summary.won?1+rival.goals.filter(g=>GOALS[g.kind][1](summary,g.n)).length:0;}
export const goalsMet=(rival,summary)=>rival.goals.map(g=>GOALS[g.kind][1](summary,g.n));

// Looks earned with stars. They change how things look, never how you play.
export const BATS=[{id:'classic',name:'Old Faithful',stars:0},{id:'tape',name:'Taped Willow',stars:3},{id:'neon',name:'Midnight Blue',stars:7},{id:'truck',name:'Truck Art',stars:12},{id:'gold',name:'Lane Legend',stars:20}];
export const BALLS=[{id:'tennis',name:'Tennis ball',stars:0},{id:'tape',name:'Red tape ball',stars:5},{id:'pink',name:'Pink ball',stars:9},{id:'comet',name:'Comet',stars:16}];
export const KITS=[{id:'blue',name:'Lane Blue',colour:'#2b72b8',trim:'#ffd36b',stars:0},{id:'green',name:'Neem Green',colour:'#2f8a57',trim:'#fff1c9',stars:2},{id:'saffron',name:'Marigold',colour:'#ee8a2a',trim:'#7a2b14',stars:6},{id:'rani',name:'Rani Pink',colour:'#cf2f7b',trim:'#ffe3a3',stars:10},{id:'black',name:'Midnight',colour:'#26283a',trim:'#f2c14e',stars:14}];

export const BADGES=[
 {id:'first',name:'Off the mark',text:'Win your first match',test:s=>s.won},
 {id:'chhakka',name:'Chhakka club',text:'Hit three sixes in a match',test:s=>s.sixes>=3},
 {id:'triple',name:'Back to back',text:'Three boundaries in a row',test:s=>s.streak>=3},
 {id:'chai',name:'Chai break',text:'Hit the chai counter',test:s=>s.chai>0},
 {id:'hattrick',name:'Hat-trick',text:'Three wickets in three balls',test:s=>s.hatTrick},
 {id:'arm',name:'Bullet arm',text:'Run a batter out',test:s=>s.runouts>0},
 {id:'hands',name:'One tip, one hand',text:'Get a wicket with a one-bounce catch',test:s=>s.tips>0},
 {id:'perfect',name:'Sweet spot',text:'Five perfectly timed shots in a match',test:s=>s.perfect>=5},
 {id:'tight',name:'Kanjoos',text:'Six dot balls bowled in a match',test:s=>s.dots>=6},
 {id:'last',name:'Last-ball drama',text:'Win a chase off the final ball',test:s=>s.lastBall},
 {id:'super',name:'Nerves of steel',text:'Win a super over',test:s=>s.won&&s.superOver},
 {id:'league',name:'Lane champions',text:'Beat every team in the league',test:(s,save)=>save.stars.every(n=>n>0)}
];

// ---- daily chase: the same balls for everyone, changing at midnight UTC ----
export const dayNumber=(now=Date.now())=>Math.floor(now/864e5);
export function dailyChallenge(day=dayNumber()){
 const random=seededRandom(hashSeed('gully-'+day)),rival=RIVALS[1+Math.floor(random()*(RIVALS.length-1))],overs=random()<.55?1:2,wickets=overs===1?2:3;
 const venue=VENUE_IDS[Math.floor(random()*VENUE_IDS.length)],balls=overs*6,runs=Math.round(balls*(1.55+random()*.75));
 return{day,number:day-20810,seed:hashSeed('balls-'+day),rival:{...rival,venue},overs,wickets,runs,venue};
}
export function shareText({number,runs,history,won,ballsLeft,wicketsLost}){
 const icon=b=>b.out?'🔴':b.extra?'⚪':b.boundary===6?'🟪':b.boundary===4?'🟩':b.runs?'🟨':'⬜';
 return`Gully Cricket daily #${number}\n${won?`Chased ${runs} with ${ballsLeft} ${ballsLeft===1?'ball':'balls'} left, ${wicketsLost} down`:`Fell short chasing ${runs}`}\n${history.map(icon).join('')}\nhttps://shubhambadola.com/games/gully-cricket/`;
}
