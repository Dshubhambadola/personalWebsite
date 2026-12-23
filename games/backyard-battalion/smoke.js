// Smoke, fire and sparks: camera-facing puffs drawn in one call. Heat makes a puff glow and add light.
import * as THREE from './vendor/three.module.min.js';
import {NOISE} from './surfaces.js?v=5a7e5bf1';
const MAX=420;
export class Puffs{
 constructor(scene){
  const g=this.geo=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);
  this.place=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.look=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.tone=new THREE.InstancedBufferAttribute(new Float32Array(MAX*3),3);for(const [k,a] of [['aPlace',this.place],['aLook',this.look],['aTone',this.tone]]){a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);}
  this.uniforms={uSun:{value:new THREE.Vector3(-.5,.75,.42)},uLit:{value:new THREE.Color(1.5,1.35,1.1)},uDark:{value:new THREE.Color(.36,.36,.44)}};
  const m=new THREE.ShaderMaterial({uniforms:this.uniforms,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
   vertexShader:`attribute vec4 aPlace,aLook;attribute vec3 aTone;varying vec2 vP;varying vec4 vLook;varying vec3 vTone;void main(){vP=position.xy;vLook=aLook;vTone=aTone;float s=sin(aLook.w*6.28),c=cos(aLook.w*6.28);vec4 p=viewMatrix*vec4(aPlace.xyz,1.);p.xy+=mat2(c,-s,s,c)*position.xy*aPlace.w;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform vec3 uSun,uLit,uDark;varying vec2 vP;varying vec4 vLook;varying vec3 vTone;${NOISE}
void main(){float d=length(vP);if(d>1.)discard;float age=vLook.y,heat=vLook.x,seed=vLook.w*31.;vec3 q=vec3(vP*1.7+seed,seed+age*1.4);float n=n3(q)*.58+n3(q*2.3)*.28+n3(q*5.)*.14;
 float body=smoothstep(.16+age*.5,.62+age*.38,n+(1.-d)*.85-.18);float a=body*smoothstep(1.,.72,d)*vLook.z;if(a<.004)discard;
 vec3 N=normalize(vec3(vP*1.1+(n-.5)*.9,sqrt(max(0.,1.-d*d))+.25));float light=clamp(dot(N,normalize(uSun))*.6+.45+(n-.5)*.5,0.,1.);vec3 smoke=vTone*mix(uDark,uLit,light);
 float hot=clamp(heat*(.55+n*1.1)-d*.35,0.,1.);vec3 fire=mix(vec3(1.05,.2,.02),mix(vec3(1.9,.82,.08),vec3(3.6,2.7,1.),smoothstep(.6,1.,hot)),smoothstep(.12,.6,hot));
 vec3 c=mix(smoke,fire,smoothstep(.04,.4,hot));gl_FragColor=vec4(c*a,a*(1.-smoothstep(.2,.8,hot)*.75));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
  this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=6;scene.add(this.mesh);this.list=[];g.instanceCount=0;
 }
 add(x,y,z,vx,vy,vz,size,color,life,{heat=0,grow=1.6,drag=1.6,rise=.7,alpha=.85,weight=0}={}){if(this.list.length>=MAX)this.list.shift();const c=new THREE.Color(color);this.list.push({x,y,z,vx,vy,vz,size,life,heat,grow,drag,rise,alpha,weight,age:0,seed:Math.random(),r:c.r,g:c.g,b:c.b});}
 update(dt){let n=0;const l=this.list;for(let i=0;i<l.length;i++){const p=l[i];p.age+=dt;if(p.age>=p.life)continue;const slow=Math.exp(-p.drag*dt);p.vx*=slow;p.vz*=slow;p.vy=p.vy*slow+(p.rise-p.weight)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;l[n++]=p;}l.length=n;
  l.forEach((p,i)=>{const k=p.age/p.life;this.place.setXYZW(i,p.x,p.y,p.z,p.size*(p.grow?.4+p.grow*Math.sqrt(k):1-k*.6));this.look.setXYZW(i,p.heat*Math.max(0,1-k*(p.weight?1:2.6)),p.weight?0:k,p.alpha*Math.min(1,k*12+.3)*(k>.5?(1-k)*2:1),p.seed);this.tone.setXYZ(i,p.r,p.g,p.b);});this.geo.instanceCount=n;this.place.needsUpdate=this.look.needsUpdate=this.tone.needsUpdate=true;}
 clear(){this.list.length=0;this.geo.instanceCount=0;}
}
// A tapering ribbon behind a projectile. The battle is side-on, so it can lie in that plane.
export class Ribbon{
 constructor(scene,color,width=.2,length=34){this.n=length;this.width=width;this.path=[];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(length*6),3));const c=new Float32Array(length*8),hot=new THREE.Color(color),tip=hot.clone().lerp(new THREE.Color(0xffffff),.45);for(let i=0;i<length;i++){const k=i/(length-1),q=hot.clone().lerp(tip,k*k);for(let s=0;s<2;s++)c.set([q.r*(1+k),q.g*(1+k),q.b*(1+k),k*k*.85],(i*2+s)*4);}g.setAttribute('color',new THREE.BufferAttribute(c,4));const x=[];for(let i=0;i<length-1;i++)x.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(x);this.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,fog:false}));this.mesh.frustumCulled=false;this.mesh.renderOrder=3;scene.add(this.mesh);}
 push(x,y){this.path.push([x,y]);if(this.path.length>this.n)this.path.shift();const p=this.mesh.geometry.attributes.position,l=this.path;for(let i=0;i<this.n;i++){const j=Math.max(0,l.length-this.n+i),a=l[j],b=l[Math.min(l.length-1,j+1)],o=l[Math.max(0,j-1)],dx=b[0]-o[0],dy=b[1]-o[1],d=Math.hypot(dx,dy)||1,w=this.width*(i/(this.n-1));p.setXYZ(i*2,a[0]-dy/d*w,a[1]+dx/d*w,-.05);p.setXYZ(i*2+1,a[0]+dy/d*w,a[1]-dx/d*w,-.05);}p.needsUpdate=true;}
 dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
