// Plastered walls and doorways, for the rooms of any map.
import {CEIL as H} from './shared/plan.js?v=95520bc8';
// Walls, metre by metre, painted differently on each side. "bare" rooms get no skirting board.
export function walls(k,map,paints,{other='h',bare='',skip=null}={}){
  for(const w of map.WALLS){const along=w.axis==='z',a=along?w.z0+.08:w.x0+.08,b=along?w.z1-.08:w.x1-.08,at=along?(w.x0+w.x1)/2:(w.z0+w.z1)/2;
   for(let i=Math.round(a);i<Math.round(b);i++){const lo=i-(i===Math.round(a)?.08:0),hi=i+1+(i===Math.round(b)-1?.08:0),mid=(lo+hi)/2,A=along?map.cell(at-.5,i+.5):map.cell(i+.5,at-.5),B=along?map.cell(at+.5,i+.5):map.cell(i+.5,at+.5);
    if(skip?.(A,B))continue;
    for(const [part,y,h]of[[0,.575,1.15],[1,(1.15+H)/2,H-1.15]]){const paint=(nx,ny,nz)=>{const s=along?nx:nz;return paints[s<-.5?A:s>.5?B:other][part];};along?k.box('plaster',paint,at,y,mid,.16,h,hi-lo):k.box('plaster',paint,mid,y,at,hi-lo,h,.16);}
    const strip=(s,room)=>{if(room==='#'||bare.includes(room))return;along?k.box('wood','#33241a',at+s*.088,.06,mid,.02,.12,hi-lo):k.box('wood','#33241a',mid,.06,at+s*.088,hi-lo,.12,.02);k.box('plain','#2b2a26',along?at+s*.083:mid,1.15,along?mid:at+s*.083,along?.008:hi-lo,.025,along?hi-lo:.008);};strip(-1,A);strip(1,B);}}
}
// Lintels, frames and signs.
export function doorways(k,map,paints,uv0,{other='h'}={}){
  for(const o of map.OPENINGS){const z=o.axis==='z',[A,B]=o.rooms,paint=(nx,ny,nz)=>{const s=z?nx:nz;return paints[s<-.5?A:s>.5?B:other][1];};z?k.box('plaster',paint,o.x,2.53,o.z,.16,.74,1):k.box('plaster',paint,o.x,2.53,o.z,1,.74,.16);
   for(const s of[-1,1])z?k.box('wood','#432c1c',o.x,1.08,o.z+s*.45,.22,2.16,.07):k.box('wood','#432c1c',o.x+s*.45,1.08,o.z,.07,2.16,.22);z?k.box('wood','#432c1c',o.x,2.18,o.z,.22,.08,.98):k.box('wood','#432c1c',o.x,2.18,o.z,.98,.08,.22);z?k.box('stone','#77756b',o.x,.012,o.z,.24,.024,.9):k.box('stone','#77756b',o.x,.012,o.z,.9,.024,.24);
   [[A,-1],[B,1]].forEach(([from,s])=>{const to=s<0?B:A;if(!map.ROOMS[to].sign)return;const uv=uv0[to];z?k.card('sign','#fff',o.x+s*.095,2.5,o.z,1.12,.36,uv,0,s*Math.PI/2):k.card('sign','#fff',o.x,2.5,o.z+s*.095,1.12,.36,uv,0,s>0?0:Math.PI);});}
}
