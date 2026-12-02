export const GRAVITY = 10.5;
export const WORLD = {minX:-27,maxX:27,minZ:-7,maxZ:7,nx:216,nz:48};
export const WEAPONS = [
 {name:'Bounce Shell',kind:'bounce',radius:3.2,damage:46,color:0xf49836,icon:'●',ammo:Infinity,tip:'Two bounces, then a blast.',counter:'Watch the second bounce.'},
 {name:'Mole Rocket',kind:'mole',radius:3.5,damage:44,color:0x9363bf,icon:'◆',ammo:3,tip:'Digs 4m forward after landing.',counter:'Move away from the burrow.'},
 {name:'Foam Blob',kind:'foam',radius:2.6,damage:0,color:0x79c9ae,icon:'✿',ammo:2,tip:'Raises a soft mound of cover.',counter:'Arc over it or blast it apart.'},
 {name:'Popcorn Cluster',kind:'cluster',radius:1.8,damage:14,color:0xffcd50,icon:'✹',ammo:2,tip:'Splits into five bombs at the apex.',counter:'Spread-out hits; small individual blasts.'},
 {name:'Spring Punch',kind:'punch',radius:3.8,damage:23,color:0xf06c79,icon:'✊',ammo:2,tip:'A spring glove pushes tanks away.',counter:'Keep your distance from the landing point.'},
 {name:'Sticky Toffee',kind:'sticky',radius:3.4,damage:42,color:0xc58a49,icon:'◈',ammo:2,tip:'Detonates after your rival’s next turn.',counter:'Move away before the countdown ends.'},
 {name:'Marble Rain',kind:'marbles',radius:1.45,damage:10,color:0x6cb4ec,icon:'•••',ammo:2,tip:'Scatters five rolling explosive marbles.',counter:'High ground keeps the marbles away.'},
 {name:'Bottle Rocket',kind:'rocket',radius:2.2,damage:38,color:0xff7651,icon:'▲',ammo:3,tip:'Fast flight, flatter arc, precise impact.',counter:'Terrain and plant cover block it.'},
 {name:'Magnet Marble',kind:'magnet',radius:5,damage:7,color:0x70a9de,icon:'∩',ammo:2,tip:'Pulls nearby tanks toward its centre.',counter:'Stay outside the blue pull field.'},
 {name:'Paint Balloon',kind:'paint',radius:3.3,damage:14,color:0xe877c6,icon:'◉',ammo:2,tip:'Splashes a slippery patch for 3 turns.',counter:'Movement costs more and slides on paint.'},
 {name:'Rubber Duck Bomb',kind:'duck',radius:3.5,damage:40,color:0xffdf45,icon:'♧',ammo:2,tip:'One huge bounce. Next impact goes boom.',counter:'Aim for the bounce, not the first landing.'},
 {name:'Seedling Shell',kind:'plant',radius:1.5,damage:0,color:0x80be56,icon:'♣',ammo:2,tip:'Grows a destructible barrier for 4 turns.',counter:'Shoot through it or arc over it.'},
 {name:'Scrapquake',kind:'quake',radius:5.5,damage:30,color:0xd9aa6a,icon:'≋',ammo:1,tip:'A ground wave flattens nearby terrain.',counter:'Stay more than 5.5m from impact.'}
];
export const AREAS = [
 {id:'sandpit',name:'Backyard Sandpit',tag:'ROLLING HILLS',gravity:10.5,wind:1,color:0xd8b077,sky:0xbdd4c4,light:0xffe7bb,spawns:[-17,17]},
 {id:'toybox',name:'Toybox Ridge',tag:'HIGH CENTRAL COVER',gravity:10.5,wind:1.2,color:0xc78d61,sky:0xdcbfa5,light:0xffd7ad,spawns:[-18.5,18.5]},
 {id:'moon',name:'Moon Garden',tag:'LOW GRAVITY',gravity:7.2,wind:1.35,color:0x929eb6,sky:0x24374e,light:0xc2d9ff,spawns:[-17.5,17.5]}
];
export const CHALLENGES = {
 relaxed:{name:'Relaxed',wind:0,guide:30,ammo:WEAPONS.map(()=>Infinity),time:0},
 tactical:{name:'Tactical',wind:1.6,guide:11,ammo:WEAPONS.map(w=>w.ammo),time:0},
 expert:{name:'Expert',wind:2.8,guide:5,ammo:WEAPONS.map(w=>w.ammo===Infinity?Infinity:Math.max(1,w.ammo-1)),time:25}
};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function baseHeight(x,z,area=0){
 x=x/1.42;const roll=.14*Math.sin(x*.8+z*.4)+.12*Math.cos(z*1.5+x*.2);
 if(area===1)return .8+1.4*Math.exp(-1*((x+13)/4.8)**2)+1.4*Math.exp(-1*((x-13)/4.8)**2)+4.7*Math.exp(-1*(x/3.2)**2)+roll;
 if(area===2)return 1+1.7*Math.exp(-1*((x+12.5)/4)**2)+1.7*Math.exp(-1*((x-12.5)/4)**2)+.8*Math.cos(x*.36)**2+.23*Math.cos(z*.8)+roll;
 return .65+1.8*Math.exp(-1*((x+12)/4.9)**2)+1.9*Math.exp(-1*((x-12)/5)**2)+2.1*Math.exp(-1*(x/4.4)**2)+roll;
}
export function windForRound(seed,turn,difficulty='tactical',area=0){const round=Math.floor((turn-1)/2);let n=(seed+round*2654435761)>>>0;n=Math.imul(n^(n>>>16),2246822507)>>>0;const unit=(n%10001)/10000;return Math.round((unit*2-1)*CHALLENGES[difficulty].wind*AREAS[area].wind*10)/10||0;}
export function consumeAmmo(ammo,index){if(ammo[index]<=0)return false;if(Number.isFinite(ammo[index]))ammo[index]--;return true;}
export class Terrain {
 constructor(area=0){this.reset(area);}
 reset(area=this.area??0){this.area=area;this.heights=new Float32Array((WORLD.nx+1)*(WORLD.nz+1));for(let z=0;z<=WORLD.nz;z++)for(let x=0;x<=WORLD.nx;x++){const wx=WORLD.minX+x/WORLD.nx*54,wz=WORLD.minZ+z/WORLD.nz*14;this.heights[z*(WORLD.nx+1)+x]=baseHeight(wx,wz,area);}}
 height(x,z=0){const fx=clamp((x+27)/54*WORLD.nx,0,WORLD.nx-.00001),fz=clamp((z+7)/14*WORLD.nz,0,WORLD.nz-.00001);const ix=Math.floor(fx),iz=Math.floor(fz),u=fx-ix,v=fz-iz,n=WORLD.nx+1,h=this.heights;return h[iz*n+ix]*(1-u)*(1-v)+h[iz*n+ix+1]*u*(1-v)+h[(iz+1)*n+ix]*(1-u)*v+h[(iz+1)*n+ix+1]*u*v;}
 deform(cx,cz,r,build=false){for(let z=0;z<=WORLD.nz;z++)for(let x=0;x<=WORLD.nx;x++){const wx=-27+x/WORLD.nx*54,wz=-7+z/WORLD.nz*14,d=Math.hypot(wx-cx,wz-cz);if(d>=r)continue;const i=z*(WORLD.nx+1)+x,q=1-d/r;if(build)this.heights[i]+=1.7*q*q;else this.heights[i]=Math.max(.14,this.heights[i]-r*.65*Math.sqrt(1-(d/r)**2));}}
}
export function launch(x,y,angle,power,direction,weapon=0){const a=angle*Math.PI/180,speed=(8+power*.22)*(weapon===7?1.28:1);return {x:x+direction*Math.cos(a)*1.55,y:y+1.26+Math.sin(a)*1.55,vx:direction*Math.cos(a)*speed,vy:Math.sin(a)*speed,z:0,age:0,bounces:0};}
export function stepProjectile(p,dt,wind=0,gravity=GRAVITY){p.x+=p.vx*dt+.5*wind*dt*dt;p.vx+=wind*dt;p.y+=p.vy*dt-.5*gravity*dt*dt;p.vy-=gravity*dt;p.age+=dt;}
export function blastDamage(distance,weapon){return Math.round(weapon.damage*clamp(1-distance/(weapon.radius+1.0),0,1));}
