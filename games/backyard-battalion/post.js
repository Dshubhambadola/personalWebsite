// The camera's lens: contact shadows, glow, a shallow focus and a colour grade per arena.
// Low skips all of this and draws straight to the screen.
import * as THREE from './vendor/three.module.min.js';
const VERT='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const LOOKS=[{warm:[1.02,1,.97],cool:[.95,1,1.07],sat:1.06,con:1.07,exp:1},{warm:[1.03,1,.95],cool:[.97,.98,1.06],sat:1.05,con:1.07,exp:.95},{warm:[1.02,1,1.02],cool:[.95,.99,1.07],sat:.82,con:1.06,exp:1.3},{warm:[1.02,1,.99],cool:[.94,1.01,1.05],sat:1.1,con:1.06,exp:.86},{warm:[1.03,1,.97],cool:[.93,.99,1.09],sat:1.08,con:1.06,exp:.86}];
export function createLens(renderer){
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),flat=new THREE.Scene(),eye=new THREE.OrthographicCamera(-1,1,1,-1,0,1);flat.add(quad);quad.frustumCulled=false;
 const pass=(fragmentShader,uniforms)=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:'varying vec2 vUv;\n'+fragmentShader,uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false});
 const v2=()=>new THREE.Vector2(),m4=()=>new THREE.Matrix4();
 const ao=pass(`uniform sampler2D tDepth;uniform mat4 uInv,uProj;uniform vec2 uPx;uniform float uRadius;
vec3 at(vec2 uv){vec4 p=uInv*vec4(vec3(uv,texture2D(tDepth,uv).r)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 p=at(vUv);if(p.z<-190.){gl_FragColor=vec4(1);return;}
 vec3 l=p-at(vUv-vec2(uPx.x,0)),r=at(vUv+vec2(uPx.x,0))-p,d=p-at(vUv-vec2(0,uPx.y)),u=at(vUv+vec2(0,uPx.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u));
 float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,occ=0.;
 for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,a=turn+float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*sqrt(k);vec4 c=uProj*vec4(p+vec3(o*uRadius,0.),1.);vec2 uv=c.xy/c.w*.5+.5;vec3 q=at(uv)-p;float len=length(q);occ+=max(0.,dot(q,n)/max(len,.001)-.12)*smoothstep(uRadius*2.2,uRadius*.4,len);}
 gl_FragColor=vec4(vec3(clamp(1.-occ/12.*2.3,0.,1.)),1.);}`,{tDepth:null,uInv:m4(),uProj:m4(),uPx:v2(),uRadius:.85});
 const bright=pass(`uniform sampler2D tMap;uniform vec2 uPx;void main(){vec3 s=vec3(0);for(int x=0;x<2;x++)for(int y=0;y<2;y++)s+=min(texture2D(tMap,vUv+(vec2(x,y)-.5)*uPx*2.).rgb,vec3(14.));s*=.25;float l=max(s.r,max(s.g,s.b));if(!(l<50.))s=vec3(0);gl_FragColor=vec4(s*smoothstep(1.15,2.6,l),1.);}`,{tMap:null,uPx:v2()});
 const down=pass(`uniform sampler2D tMap;uniform vec2 uPx;void main(){vec3 s=texture2D(tMap,vUv).rgb*4.;s+=texture2D(tMap,vUv+uPx).rgb+texture2D(tMap,vUv-uPx).rgb+texture2D(tMap,vUv+vec2(uPx.x,-uPx.y)).rgb+texture2D(tMap,vUv+vec2(-uPx.x,uPx.y)).rgb;gl_FragColor=vec4(s/8.,1.);}`,{tMap:null,uPx:v2()});
 const up=pass(`uniform sampler2D tMap;uniform vec2 uPx;void main(){vec3 s=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.7854;s+=texture2D(tMap,vUv+vec2(cos(a),sin(a))*uPx*1.5).rgb;}gl_FragColor=vec4(s/8.*.85,1.);}`,{tMap:null,uPx:v2()});up.transparent=true;up.blending=THREE.AdditiveBlending;
 const last=pass(`uniform sampler2D tMap,tDepth,tAO,tGlow,tSoft;uniform mat4 uInv;uniform vec2 uAO;uniform vec3 uWarm,uCool;uniform float uSat,uCon,uExp,uFocus,uRange,uBlur,uShade,uTime,uFlash;
// Keeps colours true to the paint, and only rolls off the brightest highlights.
vec3 film(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.72)return c;float d=.28,n=1.-d*d/(p+d-.72);c*=n/p;return mix(c,vec3(n),1.-1./(.18*(p-n)+1.));}
void main(){vec3 c=texture2D(tMap,vUv).rgb;if(!(c.r+c.g+c.b<1e4))c=vec3(0);float depth=texture2D(tDepth,vUv).r;vec4 v=uInv*vec4(vec3(vUv,depth)*2.-1.,1.);float z=-v.z/v.w;
 if(uShade>0.){float a=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){a+=texture2D(tAO,vUv+(vec2(x,y)+.5)*uAO).r;w+=1.;}a/=w;c*=mix(vec3(1.),mix(vec3(.30,.24,.27),vec3(1.),a),uShade);}
 if(uBlur>0.){float away=max(z-uFocus-uRange,0.)/(uRange*2.2)+max(uFocus-uRange*.8-z,0.)/(uRange*.9);c=mix(c,texture2D(tSoft,vUv).rgb,smoothstep(0.,1.,away)*uBlur);}
 c+=texture2D(tGlow,vUv).rgb*.34;c*=uExp*(1.+uFlash);c=film(c);
 float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(uCool,uWarm,smoothstep(.12,.72,l));c=mix(vec3(l),c,uSat);c=clamp((c-.42)*uCon+.42,0.,1.);
 vec2 e=vUv-.5;c*=1.-dot(e,e)*.42;c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
 c+=(fract(sin(dot(gl_FragCoord.xy+uTime,vec2(12.9898,78.233)))*43758.5453)-.5)*.016;gl_FragColor=vec4(c,1.);}`,{tMap:null,tDepth:null,tAO:null,tGlow:null,tSoft:null,uInv:m4(),uAO:v2(),uWarm:new THREE.Vector3(),uCool:new THREE.Vector3(),uSat:1,uCon:1,uExp:1,uFocus:40,uRange:9,uBlur:0,uShade:0,uTime:0,uFlash:0});
 let level='high',main=null,shade=null,soft=null,chain=[],size='';
 const target=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});
 function free(){for(const t of [main,shade,soft,...chain])t?.dispose();main?.depthTexture?.dispose();main=shade=soft=null;chain=[];size='';}
 function prepare(){const s=renderer.getDrawingBufferSize(v2()),key=`${s.x}x${s.y}${level}`;if(key===size)return;free();size=key;main=target(s.x,s.y,{depthBuffer:true,samples:4});main.depthTexture=new THREE.DepthTexture(s.x,s.y,THREE.UnsignedIntType);if(level==='high'){shade=target(s.x/2,s.y/2);soft=[target(s.x/2,s.y/2),target(s.x/4,s.y/4)];soft.dispose=()=>{soft[0].dispose();soft[1].dispose();};}for(let i=1;i<=5;i++)chain.push(target(s.x/2**i,s.y/2**i));}
 function draw(material,to,clear=true){quad.material=material;renderer.setRenderTarget(to);const auto=renderer.autoClear;renderer.autoClear=clear;renderer.render(flat,eye);renderer.autoClear=auto;}
 const px=(u,t)=>u.value.set(1/t.width,1/t.height);
 return{
  get level(){return level},set level(v){level=v;if(v==='low')free();},
  render(scene,camera,{area=0,focus=40,range=9,time=0,flash=0}={}){
   const look=LOOKS[area];if(level==='low'){renderer.toneMappingExposure=.98*look.exp;renderer.setRenderTarget(null);renderer.render(scene,camera);return;}
   prepare();renderer.setRenderTarget(main);renderer.render(scene,camera);const u=last.uniforms;
   if(level==='high'){ao.uniforms.tDepth.value=main.depthTexture;ao.uniforms.uInv.value.copy(camera.projectionMatrixInverse);ao.uniforms.uProj.value.copy(camera.projectionMatrix);px(ao.uniforms.uPx,main);draw(ao,shade);
    down.uniforms.tMap.value=main.texture;px(down.uniforms.uPx,soft[0]);draw(down,soft[0]);down.uniforms.tMap.value=soft[0].texture;px(down.uniforms.uPx,soft[1]);draw(down,soft[1]);up.blending=THREE.NoBlending;up.uniforms.tMap.value=soft[1].texture;px(up.uniforms.uPx,soft[1]);draw(up,soft[0]);up.blending=THREE.AdditiveBlending;}
   bright.uniforms.tMap.value=main.texture;px(bright.uniforms.uPx,main);draw(bright,chain[0]);for(let i=1;i<5;i++){down.uniforms.tMap.value=chain[i-1].texture;px(down.uniforms.uPx,chain[i-1]);draw(down,chain[i]);}for(let i=4;i>0;i--){up.uniforms.tMap.value=chain[i].texture;px(up.uniforms.uPx,chain[i]);draw(up,chain[i-1],false);}
   u.tMap.value=main.texture;u.tDepth.value=main.depthTexture;u.tAO.value=shade?.texture??null;u.tSoft.value=soft?.[0].texture??null;u.tGlow.value=chain[0].texture;if(shade)px(u.uAO,shade);u.uInv.value.copy(camera.projectionMatrixInverse);u.uWarm.value.set(...look.warm);u.uCool.value.set(...look.cool);u.uSat.value=look.sat;u.uCon.value=look.con;u.uExp.value=look.exp;u.uFocus.value=focus;u.uRange.value=range;u.uShade.value=level==='high'?1:0;u.uBlur.value=level==='high'?1:0;u.uTime.value=time%10;u.uFlash.value=flash;draw(last,null);
  }
 };
}
// Something for glossy things to reflect: a soft sky, a low sun and the ground.
export function createReflections(renderer){
 const maker=new THREE.PMREMGenerator(renderer),looks=[{top:[.42,.72,1],mid:[1,.95,.8],low:[.42,.4,.2],sun:[24,21,16]},{top:[.8,.68,.56],mid:[1.1,.93,.74],low:[.45,.32,.22],sun:[23,18,12]},{top:[.13,.17,.29],mid:[.36,.43,.6],low:[.15,.17,.24],sun:[12,14,19]},{top:[.75,.95,1.05],mid:[1.05,1.08,1.05],low:[.55,.6,.62],sun:[18,17,15]},{top:[.55,.7,.95],mid:[1.1,1,.92],low:[.8,.86,.95],sun:[20,16,11]}],done=[];
 return i=>done[i]??=(l=>{const s=new THREE.Scene(),g=new THREE.SphereGeometry(50,32,20),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const y=p.getY(i)/50,a=y>0?l.mid:l.low,b=y>0?l.top:l.low.map(v=>v*.6),k=Math.min(1,Math.abs(y)*(y>0?1.5:3));c.push(...a.map((v,j)=>y<0&&y>-.06?l.mid[j]*.7:v+(b[j]-v)*k));}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));s.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,toneMapped:false})));
  const panel=(x,y,z,w,h,rgb)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(...rgb),side:THREE.DoubleSide,toneMapped:false}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};panel(-24,30,24,13,13,l.sun);panel(30,16,20,9,20,l.mid.map(v=>v*2.6));panel(0,14,-34,40,7,l.mid.map(v=>v*1.7));
  const t=maker.fromScene(s,.02).texture;s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return t;})(looks[i]);
}
