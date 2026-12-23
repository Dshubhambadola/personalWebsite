import {sin,cos,exp,hypot} from './exact.js?v=5a7e5bf1';
const square=v=>v*v;
export const GRAVITY = 10.5;
export const WORLD = {minX:-27,maxX:27,minZ:-7,maxZ:7,nx:216,nz:48};
export const WEAPONS = [
 {name:'Bounce Shell',kind:'bounce',radius:3.2,damage:46,color:0xf49836,icon:'●',ammo:Infinity,tip:'Two bounces, then a blast.',counter:'Watch the second bounce.'},
 {name:'Mole Rocket',kind:'mole',radius:3.5,damage:44,color:0x9363bf,icon:'◆',ammo:3,tip:'Digs 4m forward after landing.',counter:'Move away from the burrow.'},
 {name:'Foam Blob',kind:'foam',radius:2.6,damage:0,color:0x79c9ae,icon:'✿',ammo:2,tip:'Raises a soft mound of cover.',counter:'Arc over it or blast it apart.'},
 {name:'Popcorn Cluster',kind:'cluster',radius:1.8,damage:18,color:0xffcd50,icon:'✹',ammo:2,tip:'Splits into five bombs at the apex.',counter:'Spread-out hits; small individual blasts.'},
 {name:'Spring Punch',kind:'punch',radius:3.8,damage:31,color:0xf06c79,icon:'✊',ammo:2,tip:'A spring glove pushes tanks away.',counter:'Keep your distance from the landing point.'},
 {name:'Sticky Toffee',kind:'sticky',radius:3.4,damage:42,color:0xc58a49,icon:'◈',ammo:2,tip:'Detonates after your rival’s next turn.',counter:'Move away before the countdown ends.'},
 {name:'Marble Rain',kind:'marbles',radius:1.45,damage:10,color:0x6cb4ec,icon:'•••',ammo:2,tip:'Scatters five rolling explosive marbles.',counter:'High ground keeps the marbles away.'},
 {name:'Bottle Rocket',kind:'rocket',radius:2.4,damage:46,color:0xff7651,icon:'▲',ammo:3,tip:'Fast flight, flatter arc, precise impact.',counter:'Terrain and plant cover block it.'},
 {name:'Magnet Marble',kind:'magnet',radius:5,damage:17,color:0x70a9de,icon:'∩',ammo:2,tip:'Pulls nearby tanks toward its centre.',counter:'Stay outside the blue pull field.'},
 {name:'Paint Balloon',kind:'paint',radius:3.3,damage:23,color:0xe877c6,icon:'◉',ammo:2,tip:'Splashes a slippery patch for 3 turns.',counter:'Movement costs more and slides on paint.'},
 {name:'Rubber Duck Bomb',kind:'duck',radius:3.5,damage:46,color:0xffdf45,icon:'♧',ammo:2,tip:'One huge bounce. Next impact goes boom.',counter:'Aim for the bounce, not the first landing.'},
 {name:'Seedling Shell',kind:'plant',radius:1.5,damage:0,color:0x80be56,icon:'♣',ammo:2,tip:'Grows a destructible barrier for 4 turns.',counter:'Shoot through it or arc over it.'},
 {name:'Scrapquake',kind:'quake',radius:5.5,damage:30,color:0xd9aa6a,icon:'≋',ammo:1,tip:'A ground wave flattens nearby terrain.',counter:'Stay more than 5.5m from impact.'},
 {name:'Firefly Cluster',kind:'firefly',radius:1.65,damage:22,color:0xffa82e,icon:'✺',ammo:2,tip:'Five fireflies split, land and burst in sequence.',counter:'Wide spread; each small blast has short reach.'},
 {name:'Burrow Rocket',kind:'drill',radius:3.2,damage:43,color:0xb58af2,icon:'»',ammo:2,tip:'Drills 8m through a ridge, then erupts.',counter:'The eruption is 8m beyond the entry point.'},
 {name:'Skyfall Beacon',kind:'beacon',radius:1.9,damage:26,color:0xff6c60,icon:'⌖',ammo:2,tip:'Marks a spot for three descending strikes.',counter:'The three target rings show the impact zone.'},
 {name:'Ricochet Disc',kind:'disc',radius:2.8,damage:46,color:0x39d4c5,icon:'◎',ammo:3,tip:'Skips off slopes up to three times, then bursts.',counter:'Use a low angle to skip along the terrain.'},
 {name:'Gravity Marble',kind:'gravity',radius:5,damage:30,color:0xa475ff,icon:'✧',ammo:2,tip:'Pulls tanks inward, then collapses into a blast.',counter:'Stay outside its purple pull field.'},
 {name:'Foam Fortress',kind:'fortress',radius:2.8,damage:0,color:0x9eeac7,icon:'▥',ammo:2,tip:'Builds three foam walls for 3 turns.',counter:'Blast the walls apart or lob over their tops.'},
 {name:'Thunder Thread',kind:'thunder',radius:3.4,damage:42,color:0x75ddff,icon:'ϟ',ammo:2,tip:'An electrical strike can chain to a nearby rival.',counter:'Keep tanks more than 7m apart to stop a chain.'},
 {name:'Garden Gnome',kind:'gnome',radius:3,damage:40,color:0xe2503f,icon:'▲',ammo:2,tip:'Lands, then marches 9m towards your rival and bangs.',counter:'Put a hill or a wall in its way.'},
 {name:'Water Balloon',kind:'mud',radius:3.6,damage:31,color:0x4fa8e8,icon:'●',ammo:2,tip:'A splash of mud. Driving through it costs double.',counter:'Drive out early, or fight from where you stand.'},
 {name:'Wasp Nest',kind:'wasps',radius:8,damage:36,color:0xf2b632,icon:'✶',ammo:2,tip:'Angry wasps sting whoever is nearest, within 8m.',counter:'Stay more than 8m away. They sting their owner too.'},
 {name:'Sprinkler',kind:'sprinkler',radius:1.5,damage:11,color:0x37b8b0,icon:'✳',ammo:2,tip:'Spins on landing and flings out eight drops.',counter:'The drops fall within about 7m.'},
 {name:'Boomerang',kind:'boomerang',radius:2.8,damage:42,color:0xc9772e,icon:'❮',ammo:3,tip:'Curls back after its highest point. Hits behind hills.',counter:'Hug the side of the hill that faces your rival.'},
 {name:'Party Balloon',kind:'balloon',radius:3.4,damage:52,color:0xef5fa0,icon:'◯',ammo:2,tip:'Floats slowly and the wind pushes it four times harder.',counter:'It is slow. Watch which way the wind blows.'},
 {name:'Triple Straw',kind:'triple',radius:1.9,damage:19,color:0xff7f5c,icon:'⋮',ammo:3,tip:'Three quick shots in a narrow fan.',counter:'Steep ground splits them up.'},
 {name:'Jelly Cube',kind:'jelly',radius:2,damage:26,color:0x6fd06a,icon:'■',ammo:2,tip:'Bounces four times and pops at every landing.',counter:'Stay out of its line, not just its landing spot.'},
 {name:'Anvil',kind:'anvil',radius:2.8,damage:58,color:0x6d7787,icon:'▼',ammo:2,tip:'Stops at its highest point, then drops straight down.',counter:'Keep moving. It has to be right above you.'}
];
export const AREAS = [
 {id:'sandpit',name:'Backyard Sandpit',tag:'DUNES & TWIN PEAKS',gravity:10.5,wind:1,color:0xd8b077,sky:0xbdd4c4,light:0xffe7bb,spawns:[-17,17]},
 {id:'toybox',name:'Toybox Ridge',tag:'STEEP RIDGES & VALLEYS',gravity:10.5,wind:1.2,color:0xc78d61,sky:0xdcbfa5,light:0xffd7ad,spawns:[-18.5,18.5]},
 {id:'moon',name:'Moon Garden',tag:'CRATER RIMS · LOW GRAVITY',gravity:7.2,wind:1.35,color:0x929eb6,sky:0x24374e,light:0xc2d9ff,spawns:[-17.5,17.5]},
 {id:'bath',name:'Bathtub Bay',tag:'BUBBLE HILLS · SLIPPERY',gravity:10.5,wind:.8,slide:1.5,color:0xf0c9d4,sky:0xbfe0e6,light:0xfff3df,spawns:[-17.5,17.5]},
 {id:'snow',name:'Snowy Lawn',tag:'SNOWMEN & ICY GROUND',gravity:10.5,wind:1.1,slide:1.3,color:0xe8eef4,sky:0xc4d6e6,light:0xfff1dc,spawns:[-17.5,17.5]}
];
export const CHALLENGES = {
 relaxed:{name:'Relaxed',wind:0,guide:30,ammo:WEAPONS.map(()=>Infinity),time:0},
 tactical:{name:'Tactical',wind:1.6,guide:11,ammo:WEAPONS.map(w=>w.ammo),time:0},
 expert:{name:'Expert',wind:2.8,guide:5,ammo:WEAPONS.map(w=>w.ammo===Infinity?Infinity:Math.max(1,w.ammo-1)),time:25}
};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Three authored silhouettes per arena, with reproducible small ridge offsets.
// Spawn shelves stay level so every layout is playable from either side.
export function baseHeight(x,z,area=0,layout=0){
 const variant=((layout%3)+3)%3,jitter=sin(Math.floor(layout/3)*12.9898)*.65;
 const dune=(cx,h,width)=>h*exp(-square((x-cx-jitter*sin(cx))/width));
 const roll=.13*sin(x*.95+z*.4)+.1*cos(z*1.1+x*.3);
 let h;
 if(area===1){
  const profiles=[[[0,7.8,3],[-10,4.9,2.8],[10,4.9,2.8]],[[0,8,2.8],[-7,5.5,2.5],[8,6,2.5]],[[0,7.6,2.5],[-11,5.4,3],[11,5.4,3]]];
  h=.8+profiles[variant].reduce((sum,[c,a,w])=>sum+dune(c,a,w),0)+.3*cos(z*.7+x*.2)+roll;
 }else if(area===2){
  const shift=[0,1.2,-1.2][variant];h=1.1;
  for(const c of [-10+shift,9+shift])h+=dune(c-3,4.6,2.1)+dune(c+3,4.6,2.1);
  h+=dune(0,2.8,2.6)+.35*cos(z*.65)+roll;
 }else if(area===3){
  const profiles=[[[0,5.2,4.2],[-8.5,3.2,2.2],[8.5,3.2,2.2]],[[-4,5.6,2.6],[4,5.6,2.6],[-11,3.4,2],[11,3.4,2]],[[0,3.2,2],[-7,5.4,3.2],[7,5.4,3.2]]];
  h=.8+profiles[variant].reduce((sum,[c,a,w])=>sum+dune(c,a,w),0)+.3*cos(z*.8+x*.9)*sin(x*.7)+roll;
 }else if(area===4){
  const profiles=[[[0,5,5],[-9,3.4,2.2],[9,3.4,2.2]],[[-5,4.9,2.7],[5,4.9,2.7],[0,1.5,1.6]],[[0,6.2,2.4],[-10,3.8,3],[10,3.8,3]]];
  h=.9+profiles[variant].reduce((sum,[c,a,w])=>sum+dune(c,a,w),0)+.34*sin(x*.8+z*.35)*cos(x*.33)+roll; }else{
  const profiles=[[[0,4.4,3],[-10,4.7,3.1],[10,4.7,3.1]],[[0,5.4,3.5],[-9,3.9,2.6],[10,4.3,2.9]],[[0,3.7,2.7],[-11,5.3,3.4],[9,5.2,3.2]]];
  h=.7+profiles[variant].reduce((sum,[c,a,w])=>sum+dune(c,a,w),0)+.24*cos(z*.55+x*.18)+roll;
 }
 for(const spawn of AREAS[area].spawns){const blend=exp(-square(square((x-spawn)/2.6)));h=h*(1-blend)+(2.1+.05*cos(z*.6))*blend;}
 return Math.max(.5,h);
}
export function windForRound(seed,turn,difficulty='tactical',area=0){const round=Math.floor((turn-1)/2);let n=(seed+round*2654435761)>>>0;n=Math.imul(n^(n>>>16),2246822507)>>>0;const unit=(n%10001)/10000;return Math.round((unit*2-1)*CHALLENGES[difficulty].wind*AREAS[area].wind*10)/10||0;}
export function consumeAmmo(ammo,index){if(ammo[index]<=0)return false;if(Number.isFinite(ammo[index]))ammo[index]--;return true;}
export class Terrain {
 constructor(area=0,layout=0){this.reset(area,layout);}
 reset(area=this.area??0,layout=this.layout??0){this.area=area;this.layout=layout;this.heights=new Float32Array((WORLD.nx+1)*(WORLD.nz+1));for(let z=0;z<=WORLD.nz;z++)for(let x=0;x<=WORLD.nx;x++){const wx=WORLD.minX+x/WORLD.nx*54,wz=WORLD.minZ+z/WORLD.nz*14;this.heights[z*(WORLD.nx+1)+x]=baseHeight(wx,wz,area,layout);}}
 height(x,z=0){const fx=clamp((x+27)/54*WORLD.nx,0,WORLD.nx-.00001),fz=clamp((z+7)/14*WORLD.nz,0,WORLD.nz-.00001);const ix=Math.floor(fx),iz=Math.floor(fz),u=fx-ix,v=fz-iz,n=WORLD.nx+1,h=this.heights;return h[iz*n+ix]*(1-u)*(1-v)+h[iz*n+ix+1]*u*(1-v)+h[(iz+1)*n+ix]*(1-u)*v+h[(iz+1)*n+ix+1]*u*v;}
 deform(cx,cz,r,build=false){const x0=Math.max(0,Math.floor((cx-r+27)*4)),x1=Math.min(WORLD.nx,Math.ceil((cx+r+27)*4)),kz=WORLD.nz/14,z0=Math.max(0,Math.floor((cz-r+7)*kz)),z1=Math.min(WORLD.nz,Math.ceil((cz+r+7)*kz));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const wx=-27+x/WORLD.nx*54,wz=-7+z/WORLD.nz*14,d=hypot(wx-cx,wz-cz);if(d>=r)continue;const i=z*(WORLD.nx+1)+x,q=1-d/r;if(build)this.heights[i]+=1.7*q*q;else this.heights[i]=Math.max(.14,this.heights[i]-r*.65*Math.sqrt(1-square(d/r)));}}
}
export function launch(x,y,angle,power,direction,weapon=0){const a=angle*Math.PI/180,speed=(8+power*.22)*(weapon===7?1.15:weapon===25?.62:1);return {x:x+direction*cos(a)*1.55,y:y+1.26+sin(a)*1.55,vx:direction*cos(a)*speed,vy:sin(a)*speed,z:0,age:0,bounces:0,dir:direction};}
// Some weapons bend the usual rules of flight. The aim guide and the battle both use this.
export function fly(p,dt,wind,gravity,kind){
 if(kind==='rocket')gravity*=.8;else if(kind==='balloon'){gravity*=.34;wind*=4;}
 else if(kind==='boomerang'&&p.vy<gravity*.12)p.vx-=(p.dir??1)*gravity*1.05*dt;
 else if(kind==='anvil'&&p.vy<=0){p.vx=0;wind=0;gravity*=2.6;}
 stepProjectile(p,dt,wind,gravity);
}
export function stepProjectile(p,dt,wind=0,gravity=GRAVITY){p.x+=p.vx*dt+.5*wind*dt*dt;p.vx+=wind*dt;p.y+=p.vy*dt-.5*gravity*dt*dt;p.vy-=gravity*dt;p.age+=dt;}
export function blastDamage(distance,weapon){return Math.round(weapon.damage*clamp(1-distance/(weapon.radius+1.0),0,1));}
