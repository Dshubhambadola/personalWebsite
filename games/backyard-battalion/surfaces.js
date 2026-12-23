// What things are made of. Every finish is worked out per pixel from the object's own shape,
// so there are no texture files and nothing needs unwrapping.
import * as THREE from './vendor/three.module.min.js';
export const NOISE=`
float h31(vec3 p){p=fract(p*vec3(127.1,311.7,74.7));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}
vec3 bump(vec3 N,float h,vec3 s,float face){vec3 dx=dFdx(s),dy=dFdy(s),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1)*face;vec3 v=abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2);float l=length(v);return l>1e-9?v/l:N;}`;
const wood=q=>`vec3 g=${q};float warp=n3(g*vec3(.35,1.6,1.6))*2.6;float ring=fract(length(g.yz+vec2(.37,.21))*3.4+warp);float line=smoothstep(.0,.5,ring)*smoothstep(1.,.72,ring);float fibre=n3(g*vec3(2.2,42.,42.));
 diffuseColor.rgb*=mix(.7,1.08,line)*(.86+.24*fibre)*(.9+.2*n3(floor(g*vec3(.12,1.1,1.1))+3.));relief=(line*.5+fibre)*.012;gloss=.12-fibre*.1;`;
// color: changes diffuseColor. relief: bump height in metres. gloss: subtracted from roughness.
const KINDS={
 plain:{rough:.55,code:`relief=n3(vObj*9.)*.002;`},
 plastic:{rough:.3,code:`diffuseColor.rgb*=.96+.06*n3(vObj*2.);relief=n3(vObj*22.)*.0012;gloss=(n3(vObj*5.)-.5)*.14;`},
 enamel:{rough:.27,metal:.12,code:`float wear=n3(vObj*vec3(3.,4.,3.));float scratch=smoothstep(.8,.86,n3(vObj*vec3(7.,55.,55.)+4.))*smoothstep(.45,.7,wear);diffuseColor.rgb*=.93+.12*n3(vObj*1.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.52,.46),scratch*.7);relief=-scratch*.004+n3(vObj*26.)*.0009;gloss=-scratch*.3-(wear-.5)*.16;`},
 dusty:{rough:.29,metal:.12,code:`float wear=n3(vObj*vec3(3.,4.,3.));float scratch=smoothstep(.79,.86,n3(vObj*vec3(7.,55.,55.)+4.))*smoothstep(.42,.7,wear);float dust=smoothstep(1.02,.12,vObj.y+n3(vObj*5.)*.34)*.62;diffuseColor.rgb*=.93+.12*n3(vObj*1.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.52,.46),scratch*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.41,.24),dust);relief=-scratch*.004+dust*n3(vObj*40.)*.005;gloss=-dust*.6-scratch*.2;`},
 metal:{rough:.34,metal:.92,code:`float brushed=n3(vObj*vec3(4.,70.,70.));diffuseColor.rgb*=.8+.3*brushed;float grime=smoothstep(.5,.8,n3(vObj*4.));diffuseColor.rgb*=1.-grime*.35;gloss=(brushed-.5)*.2-grime*.3;relief=brushed*.0012;`},
 rubber:{rough:.82,code:`float dust=n3(vObj*7.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.3,.19),smoothstep(.45,.85,dust)*.4);relief=n3(vObj*34.)*.004;`},
 clay:{rough:.86,code:`float bloom=smoothstep(.5,.8,n3(vObj*2.3));diffuseColor.rgb*=.86+.2*n3(vObj*6.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.66,.53),bloom*.28);relief=n3(vObj*30.)*.006+sin(vObj.y*46.)*.0016;`},
 stone:{rough:.9,code:`diffuseColor.rgb*=.72+.5*n3(vObj*7.)*n3(vObj*19.)+.2*n3(vObj*31.);relief=n3(vObj*13.)*.03;`},
 leaf:{rough:.6,code:`diffuseColor.rgb*=.75+.45*n3(vObj*4.);`},
 lawn:{rough:1,code:`float patch_=n3(vec3(vObj.xz*.22,1.));float fine=n3(vec3(vObj.xz*vec2(9.,5.),2.));diffuseColor.rgb*=.62+.5*patch_*.8+.38*fine;relief=fine*.05;`},
 glazed:{rough:.1,code:`gloss=(n3(vObj*3.)-.5)*.06;relief=n3(vObj*1.4)*.004;`},
 cloth:{rough:.95,code:`diffuseColor.rgb*=.94+.1*n3(vObj*vec3(3.,14.,3.));relief=n3(vObj*4.)*.006;`},
 woodx:{rough:.62,code:wood('vObj')},woody:{rough:.62,code:wood('vObj.yxz')},woodz:{rough:.62,code:wood('vObj.zyx')}
};
const cache=new Map();
function build(kind,params){
 const k=KINDS[kind],m=new THREE.MeshStandardMaterial({roughness:k.rough,metalness:k.metal??0,...params});m.userData.kind=kind;
 m.customProgramCacheKey=()=>'surface-'+kind;
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>','#include <begin_vertex>\nvObj=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vObj;'+NOISE)
   .replace('#include <color_fragment>','#include <color_fragment>\nfloat relief=0.,gloss=0.;{'+k.code+'}')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-gloss,.05,1.);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=bump(normal,relief,-vViewPosition,faceDirection);');
 };return m;
}
export function finish(color,kind='plain',extra){const key=[color,kind,JSON.stringify(extra??0)].join();if(!cache.has(key))cache.set(key,build(kind,{color,...extra}));return cache.get(key);}
export const shine=(color,strength=2)=>{const key='glow'+color+strength;if(!cache.has(key))cache.set(key,new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:strength,roughness:.4}));return cache.get(key);};

// Flat faces with properly rounded edges.
export function rounded(w,h,d,r=.05,s=2){
 r=Math.min(r,w*.45,h*.45,d*.45);const n=s*2+1,g=new THREE.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,q=g.attributes.normal,half=.5/n,v=new THREE.Vector3(),e=[w/2-r,h/2-r,d/2-r];
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const sx=Math.sign(v.x),sy=Math.sign(v.y),sz=Math.sign(v.z);v.x-=sx*half;v.y-=sy*half;v.z-=sz*half;v.normalize();p.setXYZ(i,e[0]*sx+v.x*r,e[1]*sy+v.y*r,e[2]*sz+v.z*r);q.setXYZ(i,v.x,v.y,v.z);}
 return g;
}
// A turned shape from [radius,height] pairs. Repeat a pair for a crisp edge.
export const lathe=(points,n=40)=>new THREE.LatheGeometry(points.map(([x,y])=>new THREE.Vector2(x,y)),n);
export function drum(rt,rb,h,n=32){const b=Math.min(.05,h*.22,Math.max(rt,rb)*.25),y=h/2,k=b*.3,t=Math.max(rt,.0001),u=Math.max(rb,.0001);
 return lathe([[0,-y],[Math.max(0,u-b),-y],[Math.max(0,u-b),-y],[u-k,-y+k],[u,-y+b],[u,-y+b],[t,y-b],[t,y-b],[Math.max(0,t-k),y-k],[Math.max(0,t-b),y],[Math.max(0,t-b),y],[0,y]],n);}
export function cut(points,depth,bevel=.02){const s=new THREE.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:8});g.translate(0,0,-depth/2);return g;}
export const starPoints=(R,r=R*.45,n=5)=>Array.from({length:n*2},(_,i)=>{const a=i*Math.PI/n+Math.PI/2,k=i%2?r:R;return[Math.cos(a)*k,Math.sin(a)*k];});
export function mesh(geo,material,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent?.add(m);return m;}
export const node=(parent,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);parent?.add(g);return g;};
// Wood grain follows the longest side.
export const material=(c,kind)=>typeof c==='number'?finish(c,kind):c;
export function box(p,x,y,z,w,h,d,c,kind='plain',r){if(kind==='wood')kind=w>=h&&w>=d?'woodx':h>=d?'woody':'woodz';const small=Math.max(w,h,d)<.35;return mesh(rounded(w,h,d,r??Math.min(.07,Math.min(w,h,d)*.22),small?1:2),material(c,kind),p,x,y,z);}
export const cyl=(p,x,y,z,rt,rb,h,c,n=28,kind='plain')=>mesh(drum(rt,rb,h,n),material(c,kind),p,x,y,z);
export const sphere=(p,x,y,z,r,c,n=20,kind='plain')=>mesh(new THREE.SphereGeometry(r,n,Math.ceil(n*.7)),material(c,kind),p,x,y,z);
export function decal(draw,w=256,h=256,extra={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshStandardMaterial({map:t,roughness:.35,transparent:true,...extra});}

// Join everything that never moves on its own. Mark moving parts with userData.live.
export function merge(root){
 const inverse=new THREE.Matrix4(),local=new THREE.Matrix4(),normal=new THREE.Matrix3(),v=new THREE.Vector3();
 (function visit(parent){
  parent.updateWorldMatrix(true,true);inverse.copy(parent.matrixWorld).invert();const batches=new Map(),spent=[],inner=[];
  (function walk(p){for(const o of p.children){if(o.userData.live){inner.push(o);continue;}walk(o);if(!o.isMesh||o.isInstancedMesh||o.material.isShaderMaterial)continue;const kind=o.material.userData.kind,key=(kind?`${kind}/${o.material.roughness}/${o.material.metalness}/${o.material.emissive.getHex()}/${o.material.side}`:o.material.uuid)+o.castShadow+o.receiveShadow;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);spent.push(o);}})(parent);
  for(const list of batches.values()){
   const first=list[0],kind=first.material.userData.kind,mapped=!!first.material.map;let count=0;for(const o of list)count+=o.geometry.index?.count??o.geometry.attributes.position.count;
   const P=new Float32Array(count*3),N=new Float32Array(count*3),C=kind?new Float32Array(count*3):null,U=mapped?new Float32Array(count*2):null;let at=0;
   for(const o of list){const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,x=g.index,c=o.material.color;local.multiplyMatrices(inverse,o.matrixWorld);normal.getNormalMatrix(local);const flip=local.determinant()<0,total=x?x.count:p.count;
    for(let i=0;i<total;i++){const j=flip?i-i%3+[0,2,1][i%3]:i,k=x?x.getX(j):j;v.fromBufferAttribute(p,k).applyMatrix4(local).toArray(P,at*3);v.fromBufferAttribute(n,k).applyMatrix3(normal).normalize().toArray(N,at*3);if(C)c.toArray(C,at*3);if(U){U[at*2]=u.getX(k);U[at*2+1]=u.getY(k);}at++;}g.dispose();}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));if(C)g.setAttribute('color',new THREE.BufferAttribute(C,3));if(U)g.setAttribute('uv',new THREE.BufferAttribute(U,2));
   const f=first.material,m=new THREE.Mesh(g,kind?finish(0xffffff,kind,{vertexColors:true,roughness:f.roughness,metalness:f.metalness,side:f.side}):f);m.castShadow=first.castShadow;m.receiveShadow=first.receiveShadow;m.userData.live=true;m.userData.merged=true;parent.add(m);
  }
  for(const o of spent){for(const c of [...o.children])if(c.userData.live)parent.attach(c);o.removeFromParent();}
  for(const o of inner)if(!o.userData.merged)visit(o);
 })(root);return root;
}
