// The playable lane in metres. The batter stands at z=0 and faces -z, towards the yellow wall.
export const LANE={kerb:3.86,house:4.86,wallZ:-28.72,wallTop:3.28,slabLow:2.98,slabTop:3.26,roof:7.2,backZ:6.5,strikerZ:0,bowlerZ:-17.7,ballRadius:.075};
export const BRICKS={x:.31,top:.85,z:.6};
// Painted shutters pay bonus runs when the ball hits them. So does the loose tin sheet, and the chai counter pays extra.
export const TARGETS=[
 {id:'shutter',side:-1,z0:-13.1,z1:-9.7,y0:.12,y1:2.6,runs:2},
 {id:'shutter',side:1,z0:-8.7,z1:-7.05,y0:.12,y1:2.6,runs:2},
 {id:'shutter',side:1,z0:-25.7,z1:-22.3,y0:.12,y1:2.6,runs:2},
 {id:'tin',side:-1,z0:-6.5,z1:-4.5,y0:.1,y1:1.7,runs:2},
 {id:'chai',side:1,z0:-6.9,z1:-4.9,y0:.1,y1:1.75,runs:3}
];
const GRAVITY=9.81,DRAG=.0095;
// drag: how much a bounce scrubs off, in proportion to how hard it lands.
export const DRY={bounce:.60,drag:.42,roll:1.7},WET={bounce:.46,drag:.24,roll:1.0};
// Moves the ball by one small step and reports what it touched.
export function stepBall(b,dt,surface=DRY){
 const events=[],r=LANE.ballRadius,speed=Math.hypot(b.vx,b.vy,b.vz);
 if(!b.rolling){b.vy-=GRAVITY*dt;const k=Math.max(0,1-DRAG*speed*dt);b.vx*=k;b.vy*=k;b.vz*=k;}
 else{const flat=Math.hypot(b.vx,b.vz),next=Math.max(0,flat-surface.roll*dt),k=flat>0?next/flat:0;b.vx*=k;b.vz*=k;}
 const oldX=b.x,oldY=b.y,oldZ=b.z;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
 // End wall: over it is six, any touch is four.
 if(b.z<=LANE.wallZ){const t=(oldZ-LANE.wallZ)/(oldZ-b.z||1),y=oldY+(b.y-oldY)*t;events.push({type:y>LANE.wallTop?'six':'four',y});return events;}
 if(b.z>=LANE.backZ){events.push({type:'behind'});return events;}
 const side=Math.sign(b.x),ax=Math.abs(b.x),wasInside=Math.abs(oldX)<LANE.kerb;
 if(ax>=LANE.kerb&&wasInside){
  if(b.y>LANE.slabTop&&b.y<LANE.roof){events.push({type:'balcony',side});return events;}
  if(b.y>=LANE.slabLow&&b.y<=LANE.slabTop){b.x=side*(LANE.kerb-.01);b.vx*=-.5;events.push({type:'slab',side,speed});}
  else if(b.y<.2){b.x=side*(LANE.kerb-.01);b.vx*=-.45;b.touched=true;events.push({type:'kerb',side,speed});}
 }
 if(Math.abs(b.x)>=LANE.house){
  if(b.y>=LANE.roof){events.push({type:'roof',side});return events;}
  b.x=side*(LANE.house-.01);b.vx*=-.55;b.vz*=.88;b.touched=true;
  const target=TARGETS.find(t=>t.side===side&&b.z>=t.z0&&b.z<=t.z1&&b.y>=t.y0&&b.y<=t.y1);
  events.push({type:'wall',side,speed,target:target||null});
 }
 const floor=(Math.abs(b.x)>=LANE.kerb?.13:0)+r;
 if(b.y<=floor&&b.vy<=0){
  b.y=floor;
  if(!b.rolling){const hit=-b.vy;b.vy=hit*surface.bounce;const flat=Math.hypot(b.vx,b.vz),keep=flat>0?Math.max(.6,1-surface.drag*(1+surface.bounce)*hit/flat):1;b.vx*=keep;b.vz*=keep;b.bounces=(b.bounces||0)+1;if(b.vy<.7){b.vy=0;b.rolling=true;}events.push({type:'bounce',speed:hit});}
 }
 return events;
}
export const STEP=1/120;
// The full path of a hit ball if nobody touches it.
export function predict(ball,surface=DRY,seconds=6){
 const b={...ball},path=[{t:0,x:b.x,y:b.y,z:b.z,speed:Math.hypot(b.vx,b.vy,b.vz),bounces:b.bounces||0,touched:!!b.touched}];let end='stop',t=0;
 while(t<seconds){
  t+=STEP;const events=stepBall(b,STEP,surface),last=events.find(e=>['six','four','balcony','roof','behind'].includes(e.type));
  const speed=Math.hypot(b.vx,b.vy,b.vz);
  path.push({t,x:b.x,y:b.y,z:b.z,speed,bounces:b.bounces||0,touched:!!b.touched});
  if(last){end=last.type;break;}
  if(b.rolling&&speed<.25)break;
 }
 return{path,end,time:t};
}
