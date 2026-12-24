// Clay for people: smooth shapes drawn through a few rings, a head pushed into shape feature by feature, and cloth
// stretched between two edges. Every point knows which bones carry it, so knees, elbows and saris bend as one piece.
import {BufferGeometry,Float32BufferAttribute,BufferAttribute,SkinnedMesh,Skeleton,Bone,Mesh,Group,Matrix4,Color,mergeGeometries} from '../vendor/three.js?v=95520bc8';
import {bend,CHIN,TOP,SKIN} from './faces.js?v=95520bc8';
const tint=new Color(),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const curve=(p0,p1,p2,p3,k)=>.5*(2*p1+(p2-p0)*k+(2*p0-5*p1+4*p2-p3)*k*k+(3*p1-p0-3*p2+p3)*k*k*k);
export function through(list,sub){const out=[],n=list.length;for(let i=0;i<n-1;i++)for(let j=0;j<sub;j++){const k=j/sub,a=list[Math.max(0,i-1)],b=list[i],c=list[i+1],d=list[Math.min(n-1,i+2)];out.push(b.map((_,m)=>curve(a[m]??0,b[m]??0,c[m]??0,d[m]??0,k)));}out.push([...list[n-1]]);return out;}
export class Clay{
 constructor(detail=1){this.parts=new Map();this.detail=detail;}
 n(v,min=5){return Math.max(min,Math.round(v*this.detail));}
 // Rows of points become a surface. "wrap" joins the shading where the last column meets the first.
 skin(kind,rows,{weigh,turn,flip=false,wrap=false,both=false}){
  const cols=rows[0].length,p=[],uv=[],c=[],idx=[];for(const row of rows)for(const v of row){p.push(v[0],v[1],v[2]);uv.push(v[3],v[4]);c.push(v[5],v[6],v[7]);}
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<cols-1;j++){const a=i*cols+j,b=a+1,d=a+cols,e=d+1;flip?idx.push(a,e,b,a,d,e):idx.push(a,b,e,a,e,d);}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setAttribute('color',new Float32BufferAttribute(c,3));g.setIndex(idx);if(turn)g.applyMatrix4(turn);g.computeVertexNormals();
  if(wrap){const n=g.attributes.normal;for(let i=0;i<rows.length;i++){const a=i*cols,b=a+cols-1,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;for(const k of[a,b])n.setXYZ(k,x/l,y/l,z/l);}}
  this.add(kind,g,weigh);
  if(both){const h=g.clone(),n=h.attributes.normal,q=h.attributes.position;for(let i=0;i<n.count;i++){q.setXYZ(i,q.getX(i)-n.getX(i)*.004,q.getY(i)-n.getY(i)*.004,q.getZ(i)-n.getZ(i)*.004);n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));}const a=h.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t;}this.add(kind,h,weigh,true);}
  return this;
 }
 add(kind,g,weigh,done=false){
  if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color','skinIndex','skinWeight'].includes(k))g.deleteAttribute(k);
  if(weigh&&!done){const p=g.attributes.position,n=p.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){const w=weigh(p.getX(i),p.getY(i),p.getZ(i));let sum=0;for(let k=0;k<8;k+=2)sum+=w[k+1]??0;for(let k=0;k<4;k++){si[i*4+k]=w[k*2]??0;sw[i*4+k]=(w[k*2+1]??0)/(sum||1);}}g.setAttribute('skinIndex',new BufferAttribute(si,4));g.setAttribute('skinWeight',new BufferAttribute(sw,4));}
  if(!this.parts.has(kind))this.parts.set(kind,[]);this.parts.get(kind).push(g);return this;
 }
 // A ready-made shape (sphere, ring, box) in one colour.
 put(kind,color,g,x,y,z,weigh,rx=0,ry=0,rz=0){const m=new Matrix4().makeRotationZ(rz).premultiply(new Matrix4().makeRotationY(ry)).premultiply(new Matrix4().makeRotationX(rx)).setPosition(x,y,z);g.applyMatrix4(m);tint.set(color);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)tint.toArray(a,i*3);g.setAttribute('color',new Float32BufferAttribute(a,3));if(kind==='face'){const u=g.attributes.uv;for(let i=0;i<n;i++)u.setXY(i,.1+u.getX(i)*.3,.03+u.getY(i)*.18);}return this.add(kind,g,weigh);}
 // Rings are [height, half width, half depth, sideways, forward]. Angle 0 is the front.
 loft(kind,rings,{seg=16,sub=3,color='#fff',fold,shade,weigh,turn,open,scale=.7,hem}={}){
  const list=through(rings,Math.max(1,Math.round(sub*(this.detail<1?.67:1)))),n=this.n(seg),up=list[list.length-1][0]>list[0][0],rows=[],mean=rings.reduce((s,r)=>s+r[1]+r[2],0)/rings.length/2,flesh=kind==='face';
  list.forEach((r,i)=>{const t=i/(list.length-1),[y,rx,rz,cx=0,cz=0]=r,gap=open?open(y):0,row=[];for(let j=0;j<=n;j++){const a=open?gap+(Math.PI*2-gap*2)*j/n:-Math.PI+Math.PI*2*j/n,f=fold?fold(a,y,t):1,yy=hem?y+hem(a,t):y;
   tint.set(typeof color==='function'?color(t,a,y):color);const d=shade?shade(a,y,t):1;const w=Math.abs(((yy*2.3)%2+2)%2-1);
   row.push([cx+rx*Math.sin(a)*f,yy,cz+rz*Math.cos(a)*f,flesh?.06+.88*j/n:a*mean/scale,flesh?.02+.2*w:yy/scale,tint.r*d,tint.g*d,tint.b*d]);}rows.push(row);});
  return this.skin(kind,rows,{weigh,turn,flip:!up,wrap:!open,both:!!open});
 }
 // Cloth between two edges, each a list of points.
 sheet(kind,A,B,{n=6,sub=4,color='#fff',puff=.012,ripple=0,weigh,scale=.7}={}){
  const a=through(A,sub),b=through(B,sub),rows=a.map((p,i)=>{const q=b[i],p2=a[Math.min(i+1,a.length-1)],p1=a[Math.max(0,i-1)],d=[p2[0]-p1[0],p2[1]-p1[1],p2[2]-p1[2]],e=[q[0]-p[0],q[1]-p[1],q[2]-p[2]];let nx=e[1]*d[2]-e[2]*d[1],ny=e[2]*d[0]-e[0]*d[2],nz=e[0]*d[1]-e[1]*d[0];const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const out=nx*(p[0]+q[0])+nz*(p[2]+q[2])<0?-1:1,t=i/(a.length-1),row=[];
   for(let j=0;j<=n;j++){const k=j/n,o=out*(puff*Math.sin(Math.PI*k)+ripple*Math.sin(k*17+t*5));tint.set(typeof color==='function'?color(t,k):color);const f=.86+.14*Math.cos(k*17+t*5);row.push([p[0]+e[0]*k+nx*o,p[1]+e[1]*k+ny*o,p[2]+e[2]*k+nz*o,k*Math.hypot(...e)/scale,(p[1]+t)/scale,tint.r*f,tint.g*f,tint.b*f]);}return row;});
  return this.skin(kind,rows,{weigh,both:true});
 }
 skinned(bones,materials){
  const at=new Map(),list=bones.map(([name,parent,x,y,z])=>{const b=new Bone();b.name=name;b.at=[x,y,z];const p=at.get(parent);p?(p.add(b),b.position.set(x-p.at[0],y-p.at[1],z-p.at[2])):b.position.set(x,y,z);at.set(name,b);return b;}),out=new Group();out.add(list[0]);out.updateMatrixWorld(true);const sk=new Skeleton(list);
  for(const [kind,parts]of this.parts){const g=mergeGeometries(parts),m=new SkinnedMesh(g,materials[kind]);g.computeBoundingSphere();g.boundingSphere.center.set(0,.9,0);g.boundingSphere.radius=1.7;m.boundingSphere=g.boundingSphere;m.castShadow=kind!=='eye';m.receiveShadow=true;out.add(m);m.bind(sk,m.matrixWorld);}
  this.parts.clear();return{group:out,bones:Object.fromEntries(at),skeleton:sk};
 }
 still(materials){const out=new Group();for(const [kind,parts]of this.parts)out.add(new Mesh(mergeGeometries(parts),materials[kind]));this.parts.clear();return out;}
}
// ---- Heads. x and y are measured from the middle of the head, in metres, and z comes out towards you.
const hill=(x,y,x0,y0,sx,sy)=>Math.exp(-(((x-x0)/sx)**2)-((y-y0)/sy)**2);
export function headPoint(a,lat,L){
 const dead=L.dead?1:0,cl=Math.pow(Math.max(0,Math.cos(lat)),.86),sl=Math.sin(lat);let y=sl*(sl>0?.127:.117),x=Math.sin(a)*cl*.0765*(L.wide??1),z=Math.cos(a)*cl*(Math.cos(a)>0?.09:.104);
 const low=smooth(-.012,-.112,y),front=clamp(Math.cos(a)*1.6);x*=1-low*(.34-(L.jaw??0)*.12);z*=Math.cos(a)>0?1-low*.1:1-low*.42;if(front<=0)return[x,y,z];
 const s=Math.abs(x),nose=L.nose??1;let q=0;
 const t=clamp((.03-y)/.06),ridge=(.004+.021*Math.pow(t,1.35))*(y<-.03?Math.exp(-(((y+.03)/.0065)**2)):1)*(y>.03?Math.exp(-(((y-.03)/.014)**2)):1);
 q+=ridge*nose*Math.exp(-((x/(.0062+.0056*t))**2));q+=hill(s,y,.0118,-.0315,.0058,.0062)*.0078*nose;
 q+=hill(s,y,.027,.0415,.022,.009)*(.0062+(L.browbone??0)*.003);q-=hill(s,y,.0315,.0165,.0165,.0112)*(.0125+dead*.008);
 q+=hill(s,y,.047,-.008,.018,.015)*(.0052+dead*.003);q-=hill(s,y,.046,-.052,.015,.023)*(.0025+(L.old??0)*.006+dead*.013);
 q+=hill(x,y,0,-.056,.029,.023)*.0065;q+=hill(x,y,0,-.0525,.0185,.0042)*.0046;q+=hill(x,y,0,-.0652,.0165,.0048)*.0052;q-=hill(x,y,0,-.0583,.021,.0019)*.0026;q-=hill(x,y,0,-.0785,.018,.0052)*.0035;q+=hill(x,y,0,-.1,.021,.014)*(.0075+(L.jaw??0)*.003);
 return[x,y,z+q*front];
}
export function head(clay,L,cy,cz,weigh){
 const n=clay.n(52),m=clay.n(42),rows=[];for(let i=0;i<=m;i++){const lat=-Math.PI/2+Math.PI*i/m,row=[];for(let j=0;j<=n;j++){const s=-1+2*j/n,[x,y,z]=headPoint(bend(s),lat,L),d=1-.28*smooth(-.07,-.115,y);row.push([x,y+cy,z+cz,(s+1)/2,SKIN+(1-SKIN)*clamp((y-CHIN)/(TOP-CHIN)),d,d,d]);}rows.push(row);}
 clay.skin('face',rows,{weigh,wrap:true});
}
// How far forward the face is at a point, to seat the eyes and the spectacles.
export function depth(L,x0,y0){let best=9,z0=0;for(let i=30;i<100;i++)for(let j=0;j<60;j++){const [x,y,z]=headPoint(j/60*1.5,-Math.PI/2+Math.PI*i/120,L),d=(x-x0)**2+(y-y0)**2;if(d<best){best=d;z0=z;}}return z0;}
// Hair, or a scarf: a second skin just above the head, wherever cover(angle, height) says so.
export function shell(clay,kind,L,cy,cz,{off=.012,cover,color,weigh,strand=.22,scale=.12}){
 const n=clay.n(60),m=clay.n(34),rows=[];for(let i=0;i<=m;i++){const lat=-Math.PI/2+Math.PI*(.12+.88*i/m),row=[];for(let j=0;j<=n;j++){const a=-Math.PI+2*Math.PI*j/n,[x,y,z]=headPoint(a,lat,{...L,nose:0}),k=cover(Math.abs(a),y),h=off*k*(1+strand*(Math.sin(a*41+Math.sin(y*70)*1.5)*.6+Math.sin(a*17+y*30)*.4))-.013*(1-k),cl=Math.cos(lat);
   tint.set(color);const d=.62+.38*k;row.push([x+Math.sin(a)*cl*h,y+cy+Math.sin(lat)*h,z+cz+Math.cos(a)*cl*h,a*.08/scale,(y+.2)/scale*.35,tint.r*d,tint.g*d,tint.b*d]);}rows.push(row);}
 clay.skin(kind,rows,{weigh,wrap:true});
}
