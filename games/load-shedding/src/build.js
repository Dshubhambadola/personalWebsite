// A small kit for making things out of boxes and cylinders. Pieces with the same surface are merged, so the whole
// building is drawn in a handful of calls.
import {BoxGeometry,CylinderGeometry,SphereGeometry,PlaneGeometry,TorusGeometry,Color,Matrix4,Euler,Quaternion,Vector3,Float32BufferAttribute,Mesh,Group,mergeGeometries} from '../vendor/three.js?v=88828286';
import {SCALE} from './textures.js?v=88828286';
const tint=new Color(),M=new Matrix4(),E=new Euler(),Q=new Quaternion(),P=new Vector3(),S=new Vector3(1,1,1);
export class Kit{
 constructor(){this.parts=new Map();this.here=new Matrix4();}
 at(x,z,turn=0,y=0){this.here.makeRotationY(turn*Math.PI/2).setPosition(x,y,z);return this;}
 put(kind,color,geo,x,y,z,rx=0,ry=0,rz=0){
  const g=geo.index?geo.toNonIndexed():geo;const n=g.attributes.position.count,a=new Float32Array(n*3);if(typeof color==='function'){const nor=g.attributes.normal;for(let i=0;i<n;i++){tint.set(color(nor.getX(i),nor.getY(i),nor.getZ(i)));tint.toArray(a,i*3);}}else{tint.set(color);for(let i=0;i<n;i++)tint.toArray(a,i*3);}
  g.setAttribute('color',new Float32BufferAttribute(a,3));for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k);
  M.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S);g.applyMatrix4(M).applyMatrix4(this.here);if(!this.parts.has(kind))this.parts.set(kind,[]);this.parts.get(kind).push(g);return this;
 }
 box(kind,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){const g=new BoxGeometry(w,h,d),uv=g.attributes.uv,s=SCALE[kind]??1;[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]].forEach(([a,b],f)=>{const ox=(x*7.3+f*.37)%1,oy=(z*3.1+f*.21)%1;for(let i=f*4;i<f*4+4;i++)uv.setXY(i,uv.getX(i)*a/s+ox,uv.getY(i)*b/s+oy);});return this.put(kind,color,g,x,y,z,rx,ry,rz);}
 tube(kind,color,x,y,z,r0,r1,h,seg=10,rx=0,ry=0,rz=0,open=false){const g=new CylinderGeometry(r0,r1,h,seg,1,open),uv=g.attributes.uv,s=SCALE[kind]??1,c=Math.max(r0,r1)*6.28/s;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*c,uv.getY(i)*h/s);return this.put(kind,color,g,x,y,z,rx,ry,rz);}
 ball(kind,color,x,y,z,r,sx=1,sy=1,sz=1,seg=12){const g=new SphereGeometry(r,seg,Math.max(6,seg*.7|0));g.scale(sx,sy,sz);return this.put(kind,color,g,x,y,z);}
 ring(kind,color,x,y,z,r,t,rx=0,ry=0,arc=Math.PI*2){return this.put(kind,color,new TorusGeometry(r,t,6,18,arc),x,y,z,rx,ry);}
 card(kind,color,x,y,z,w,h,uv,rx=0,ry=0,rz=0){const g=new PlaneGeometry(w,h);if(uv){const a=g.attributes.uv;for(let i=0;i<4;i++)a.setXY(i,a.getX(i)?uv[2]:uv[0],a.getY(i)?uv[3]:uv[1]);}return this.put(kind,color,g,x,y,z,rx,ry,rz);}
 group(materials,{cast=true,receive=true}={}){const out=new Group();for(const [kind,list]of this.parts){const m=new Mesh(mergeGeometries(list),materials[kind]);m.castShadow=cast&&kind!=='glow'&&kind!=='decal';m.receiveShadow=receive;out.add(m);}this.parts.clear();return out;}
}
