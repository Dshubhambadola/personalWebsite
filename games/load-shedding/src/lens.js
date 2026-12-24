// The last step of every frame: tone, grain, and what fear, death and possession do to your sight.
import {WebGLRenderTarget,HalfFloatType,LinearFilter,Scene,OrthographicCamera,Mesh,PlaneGeometry,ShaderMaterial,DepthTexture} from '../vendor/three.js?v=7f2a83a0';
export class Lens{
 constructor(renderer,samples){this.renderer=renderer;this.target=new WebGLRenderTarget(4,4,{type:HalfFloatType,minFilter:LinearFilter,magFilter:LinearFilter,samples});
  this.u={map:{value:this.target.texture},time:{value:0},fear:{value:0},haunt:{value:0},ghost:{value:0},fade:{value:0},flash:{value:0},gain:{value:1.2},aspect:{value:1},grain:{value:1}};
  this.scene=new Scene();this.camera=new OrthographicCamera(-1,1,1,-1,0,1);
  this.scene.add(new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
  varying vec2 v;uniform sampler2D map;uniform float time,fear,haunt,ghost,fade,flash,gain,aspect,grain;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 c=v-.5,p=v;float r=dot(c*vec2(aspect,1.)*.85,c*vec2(aspect,1.)*.85);
   p+=c*r*(-.03*haunt)+vec2(n(vec2(v.y*7.,time*2.))-.5,n(vec2(v.x*7.,time*2.+9.))-.5)*(.006*fear+.012*ghost)*(.3+r);
   float ab=(.0012+.006*fear+.004*haunt)*(.4+r*3.);vec3 col=vec3(texture2D(map,p+c*ab).r,texture2D(map,p).g,texture2D(map,p-c*ab).b)*gain*(1.+.5*ghost);
   col*=1.-smoothstep(.12,.95,r)*(.72+.2*fear-.45*ghost);col=aces(col);
   float l=dot(col,vec3(.3,.59,.11));col=mix(col,vec3(l),.1+.5*ghost+.45*haunt);col=mix(col,col*vec3(.72,.95,1.12),.35*(1.-l)+.5*ghost);
   if(haunt>.001){float vein=n(c*vec2(aspect,1.)*9.+n(c*21.+time*.1)*2.2);float rim=smoothstep(.1,.62,r+vein*.16);col=mix(col,vec3(l*1.15,l*.42,l*.34),.62*haunt);col*=1.-rim*.85*haunt;col.r+=rim*.035*haunt;}
   float g=h(gl_FragCoord.xy+fract(time*7.31)*vec2(517.,389.))-.5;col+=g*(.021+.04*fear+.006*ghost)*grain*(1.-l*.6);
   col=mix(col,vec3(.85,.9,.88),flash);col*=1.-fade;gl_FragColor=vec4(pow(max(col,0.),vec3(1./2.2)),1.);}`})));}
 size(w,h){this.target.setSize(w,h);this.u.aspect.value=w/h;}
 render(scene,camera){this.renderer.setRenderTarget(this.target);this.renderer.render(scene,camera);this.renderer.setRenderTarget(null);this.renderer.render(this.scene,this.camera);}
}
