// Bulb light is worked out once on the floor plan: for every 12 cm of the building, which bulbs can be seen past
// the walls, how bright, and from which way. Every material reads that plan, so a room full of people costs one
// texture lookup instead of twenty lamps, and light never leaks through a wall.
import {DataTexture,LinearFilter,Vector2,Vector3,Vector4,Color,UnsignedByteType} from '../vendor/three.js?v=00f91a65';
const STEP=.125,HUE={warm:[1,.66,.34],tube:[.72,.95,.86],red:[1,.2,.13]};
const tex=(a,w,h)=>{const t=new DataTexture(a,w,h);t.type=UnsignedByteType;t.minFilter=t.magFilter=LinearFilter;t.needsUpdate=true;return t;};
export const U={uPlan:{value:null},uWay:{value:null},uGrime:{value:null},uPower:{value:1},uMoon:{value:.4},uLamp:{value:new Color(0,0,0)},uAmb:{value:new Color(.01,.014,.02)},uEye:{value:new Color(0,0,0)},uDim:{value:new Vector4(0,0,0,0)},uSize:{value:new Vector2(30,22)},uFlame:{value:new Vector3()},uTime:{value:0},uCam:{value:new Vector3()}};
export function bakePlan({W,D,BULBS,WALLS,PROPS,ALTAR,sees,skylight}){
 const NX=W/STEP,NZ=D/STEP,plan=new Uint8Array(NX*NZ*4),way=new Uint8Array(NX*NZ*4),enc=v=>Math.min(255,Math.round(Math.sqrt(v/4)*255)),blocks=[...WALLS,...PROPS],lamp=ALTAR.prop;
 // Contact shadow: how far each point is from the nearest wall or piece of furniture.
 const gap=new Float32Array(NX*NZ).fill(9);for(const b of blocks){const m=.5,i0=Math.max(0,Math.floor((b.x0-m)/STEP)),i1=Math.min(NX-1,Math.ceil((b.x1+m)/STEP)),j0=Math.max(0,Math.floor((b.z0-m)/STEP)),j1=Math.min(NZ-1,Math.ceil((b.z1+m)/STEP));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=(i+.5)*STEP,z=(j+.5)*STEP,dx=Math.max(b.x0-x,0,x-b.x1),dz=Math.max(b.z0-z,0,z-b.z1),d=Math.hypot(dx,dz),k=j*NX+i;if(d<gap[k])gap[k]=d;}}
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  const x=(i+.5)*STEP,z=(j+.5)*STEP,k=(j*NX+i)*4;let r=0,g=0,b=0,wx=0,wz=0,sum=0;
  for(const [bx,bz,reach,power,hue]of BULBS){const d=Math.hypot(bx-x,bz-z);if(d>reach||!sees(x,z,bx,bz))continue;const f=1-(d/reach)**2,v=power*f*3.1/(1+d*d*.15),c=HUE[hue];r+=v*c[0];g+=v*c[1];b+=v*c[2];wx+=(bx-x)*v;wz+=(bz-z)*v;sum+=v;}
  const shade=.4+.6*Math.min(1,gap[j*NX+i]/.42);plan[k]=enc(r*shade);plan[k+1]=enc(g*shade);plan[k+2]=enc(b*shade);
  // Open sky, reaching a little way in under a veranda, a porch or a broken roof.
  plan[k+3]=enc(Math.max(0,1-skylight(x,z)/2.6)**2*shade*1.6);
  way[k]=128+Math.max(-127,Math.min(127,(sum?wx/sum:0)*16));way[k+1]=128+Math.max(-127,Math.min(127,(sum?wz/sum:0)*16));
  const l=Math.hypot(x-lamp.x,z-lamp.z);way[k+2]=l<9&&sees(x,z,lamp.x+lamp.fx*.5,lamp.z+lamp.fz*.5)?enc(2.4*Math.max(0,1-l/9)**2/(.35+l*.28)*shade):0;way[k+3]=Math.round(shade*255);
 }
 U.uPlan.value?.dispose();U.uWay.value?.dispose();U.uPlan.value=tex(plan,NX,NZ);U.uWay.value=tex(way,NX,NZ);U.uSize.value.set(W,D);U.uFlame.value.set(lamp.x,1.15,lamp.z);
}
const VARY='varying vec3 vWorld;varying vec3 vFace;\n';
export function lit(mat,{grime=0,glowing=false}={}){
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VARY).replace('#include <project_vertex>',`#include <project_vertex>
   vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
   #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
   #endif
   vWorld=(modelMatrix*wp).xyz;vFace=normalize(mat3(modelMatrix)*wn);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+VARY+`uniform sampler2D uPlan,uWay,uGrime;uniform float uPower,uMoon,uTime;uniform vec3 uLamp,uAmb,uEye,uCam,uFlame;uniform vec4 uDim;uniform vec2 uSize;`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   ${grime?`float dirt=texture2D(uGrime,vec2(vWorld.x+vWorld.z,vWorld.y*.8)*.13).r;diffuseColor.rgb*=mix(1.,smoothstep(.62,.95,dirt)*.75+.35,${grime.toFixed(2)});diffuseColor.rgb*=mix(${(1-grime*.55).toFixed(2)},1.,smoothstep(0.,.5,vWorld.y));`:''}`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 face=vFace*(gl_FrontFacing?1.:-1.);vec2 uv=(vWorld.xz+face.xz*.2)/uSize;vec4 a=texture2D(uPlan,uv);a*=a*4.;vec4 b=texture2D(uWay,uv);
   vec3 wN=inverseTransformDirection(normal,viewMatrix);vec2 way=(b.xy*255.-128.)/16.;
   float bulb=max(dot(wN,normalize(vec3(way.x,2.5-vWorld.y,way.y))),0.)*1.55+.62;
   float dim=1.-uDim.w*smoothstep(4.5,1.5,distance(vWorld.xz,uDim.xy));
   vec3 L=a.rgb*bulb*uPower*dim;
   L+=vec3(.42,.6,.9)*a.a*uMoon*(max(wN.y,0.)*.7+max(dot(wN,normalize(vec3(-.4,.6,.35))),0.)*.5+.12);
   float flame=max(dot(wN,normalize(uFlame-vWorld)),0.)*.8+.25;L+=uLamp*b.b*b.b*4.*flame;
   float far=distance(vWorld,uCam);L+=uAmb*(.55+.45*wN.y)*b.a+uEye*exp(-far*.2)*(.35+.65*max(dot(wN,normalize(uCam-vWorld)),0.));
   reflectedLight.indirectDiffuse+=L*diffuseColor.rgb*.42;${glowing?'':''}}`);
 };
 mat.customProgramCacheKey=()=>'lit'+grime;return mat;
}
