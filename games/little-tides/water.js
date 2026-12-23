// The sea: pale shallows, foam that breathes along each shore, drifting light and rain rings.
export function createWater(THREE,islands){
 const uniforms={uTime:{value:0},uNight:{value:0},uRain:{value:0},uWind:{value:0},uIslands:{value:islands.map(a=>new THREE.Vector4(a.x,a.z,a.rx,a.rz))}};
 const material=new THREE.MeshStandardMaterial({color:'#79b9b4',roughness:1});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vSea;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSea=(modelMatrix*vec4(position,1.)).xz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vSea;uniform float uTime,uNight,uRain,uWind;uniform vec4 uIslands[${islands.length}];
float seaHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float seaNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(seaHash(i),seaHash(i+vec2(1,0)),f.x),mix(seaHash(i+vec2(0,1)),seaHash(i+1.),f.x),f.y);}
float shoreDistance(vec2 p){float d=1e3;for(int i=0;i<${islands.length};i++){vec4 a=uIslands[i];vec2 q=p-a.xy;vec2 e=q/a.zw;float t=atan(e.y,e.x);float edge=1.05*(1.+.035*sin(t*3.)+.025*cos(t*5.)+.02*sin(t*8.));d=min(d,(length(e)-edge)*min(a.z,a.w));}return d;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
float shore=shoreDistance(vSea);vec2 drift=vec2(uTime*.12,uTime*.07);
float broad=seaNoise(vSea*.09+drift*.25);float ripple=seaNoise(vSea*vec2(.55,1.5)+drift*2.+broad*3.);
vec3 deep=diffuseColor.rgb*mix(.86,1.,broad);
vec3 shallow=mix(vec3(.33,.63,.55),vec3(.045,.17,.21),uNight);
diffuseColor.rgb=mix(shallow,deep,smoothstep(.0,5.5,shore+(broad-.5)*2.));
diffuseColor.rgb*=1.+(ripple-.5)*(.09+uWind*.12);
float lines=smoothstep(.84,.90,seaNoise(vSea*vec2(.5,4.6)+vec2(drift.x*2.,drift.y*7.)));
diffuseColor.rgb+=lines*(.06+uWind*.12)*(1.-uNight*.65);
float edge=seaNoise(vSea*1.6+drift*2.)*.55;
float wash=1.-smoothstep(.0,.22,abs(shore-.28-edge-sin(uTime*.7+vSea.x*.12)*.14));
float outer=(1.-smoothstep(.0,.10,abs(shore-1.35-edge-sin(uTime*.55+1.7)*.3)))*.45;
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.95,.95,.86),vec3(.22,.34,.40),uNight),clamp((wash*.75+outer)*step(-.6,shore),0.,1.));
if(uRain>.01){vec2 cell=floor(vSea*1.3),spot=fract(vSea*1.3)-.5;float age=fract(uTime*.9+seaHash(cell)*7.);vec2 off=(vec2(seaHash(cell+3.),seaHash(cell+9.))-.5)*.4;float ring=1.-smoothstep(.0,.035,abs(length(spot-off)-age*.3));diffuseColor.rgb+=ring*(1.-age)*uRain*.22;}`);
 };
 return{material,update(t,{night,rain,wind}){uniforms.uTime.value=t;uniforms.uNight.value=night;uniforms.uRain.value=rain;uniforms.uWind.value=wind;}};
}
