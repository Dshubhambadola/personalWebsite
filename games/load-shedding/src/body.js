// One body, dressed: flesh, hair and clothes in clay, hung on a skeleton. The neighbours and the woman both use it.
import {SphereGeometry,TorusGeometry,BoxGeometry,Matrix4} from '../vendor/three.js?v=88828286';
import {Clay,smooth,head,shell,depth} from './sculpt.js?v=88828286';
const HY=1.575,HZ=.008,EX=.0315,EY=.0165,ER=.0136;
export const BONES=ez=>[['hips',null,0,.92,0],['spine','hips',0,1.06,0],['chest','spine',0,1.2,0],['neck','chest',0,1.42,-.008],['head','neck',0,1.49,-.004],['jaw','head',0,HY-.006,.012],['lid','head',0,HY+EY,ez],['eyeL','head',EX,HY+EY,ez],['eyeR','head',-EX,HY+EY,ez],['mane','chest',0,1.43,-.02],
 ...[['L',1],['R',-1]].flatMap(([k,s])=>[['arm'+k,'chest',.168*s,1.365,0],['fore'+k,'arm'+k,.2*s,1.095,0],['hand'+k,'fore'+k,.212*s,.866,0],['knu'+k,'hand'+k,.214*s,.784,0],['tip'+k,'knu'+k,.214*s,.748,0],['leg'+k,'hips',.083*s,.9,0],['shin'+k,'leg'+k,.09*s,.485,0],['foot'+k,'shin'+k,.092*s,.075,-.008]])];
const I=Object.fromEntries(BONES(0).map(([n],i)=>[n,i]));
// Which bones carry a point at this height, blending from one to the next.
const down=list=>(x,y)=>{if(y>=list[0][0])return[I[list[0][1]],1];for(let i=0;i<list.length-1;i++){const [a,p]=list[i],[b,q]=list[i+1];if(y>=b){if(p===q)return[I[p],1];const k=smooth(b,a,y);return[I[p],k,I[q],1-k];}}return[I[list.at(-1)[1]],1];};
const trunk=down([[1.5,'head'],[1.455,'neck'],[1.4,'chest'],[1.24,'chest'],[1.1,'spine'],[.96,'hips']]);
const arm=k=>down([[1.4,'chest'],[1.33,'arm'+k],[1.15,'arm'+k],[1.05,'fore'+k],[.9,'fore'+k],[.852,'hand'+k],[.794,'hand'+k],[.772,'knu'+k],[.756,'knu'+k],[.74,'tip'+k]]);
const leg=k=>down([[.96,'hips'],[.85,'leg'+k],[.55,'leg'+k],[.42,'shin'+k],[.13,'shin'+k],[.06,'foot'+k]]);
// A skirt or a long shirt hangs between the legs and follows both.
const hang=(x,y)=>{if(y>=.95)return trunk(x,y);const go=smooth(.95,.66,y)*.8,low=smooth(.52,.2,y)*.5,k=smooth(-.1,.1,x);return[I.hips,1-go,I.legL,go*k*(1-low),I.legR,go*(1-k)*(1-low),k>.5?I.shinL:I.shinR,go*low];};
const one=n=>()=>[I[n],1],crown=(x,y,z)=>{const t=y-HY,j=(1-smooth(-.071,-.056,t))*smooth(-.005,.035,z);return j>0?[I.jaw,j,I.head,1-j]:[I.head,1];};
// Where hair starts, by how far round the head you are (0 is the nose, 1.6 an ear, 3.1 the back).
const edge=pts=>a=>{for(let i=1;i<pts.length;i++)if(a<=pts[i][0]){const k=(a-pts[i-1][0])/(pts[i][0]-pts[i-1][0]);return pts[i-1][1]+(pts[i][1]-pts[i-1][1])*k*k*(3-2*k);}return pts.at(-1)[1];};
const MAN=edge([[0,.079],[.55,.083],[.85,.062],[1.12,.05],[1.3,-.012],[1.42,-.02],[1.55,.028],[1.9,.018],[2.3,-.052],[3.15,-.075]]),WOMAN=edge([[0,.092],[.4,.078],[.8,.05],[1.15,.022],[1.4,.006],[1.7,.012],[2,-.02],[2.5,-.07],[3.15,-.085]]);
const crease=(k,n=5)=>(a,y)=>1+k*Math.sin(a*n+y*23)+k*.7*Math.sin(a*(n+4)-y*37+1.3);
export function dress(L,mats,detail=1){
 const c=new Clay(detail),S='#fff',lady=!!(L.skirt||L.lady),dead=!!L.dead,ez=HZ+depth(L,EX,EY)-ER*(dead?.5:.36),g=L.girth??1,scale=a=>a.map(([y,rx,rz,x=0,z=0])=>[y,rx*g,rz*g,x,z]),pit=(a,y)=>1-.3*Math.pow(Math.abs(Math.sin(a)),6)*smooth(1.08,1.2,y)*(1-smooth(1.3,1.36,y));
 // Head, neck, ears and eyes.
 head(c,L,HY,HZ,crown);c.loft('face',[[1.34,.075,.05],[1.4,.06,.055],[1.45,.052,.054],[1.53,.052,.06,0,-.008]],{seg:14,sub:2,weigh:trunk,shade:(a,y)=>1-.3*smooth(1.45,1.52,y)*Math.max(0,Math.cos(a))});
 for(const s of[1,-1]){const e=new SphereGeometry(1,c.n(12,8),c.n(9,6));e.scale(.008,.032,.018);c.put('face',S,e,s*.0765*(L.wide??1),HY-.004,HZ-.012,one('head'),0,s*-.38);
  // An eye is rings round a line pointing forward: pupil, iris, then white.
  const T=dead?[[.02,'#ffffff'],[.1,'#e8ead8'],[.13,'#0a0808'],[1.7,'#070505']]:[[.02,'#050304'],[.24,'#050304'],[.27,L.iris??'#3a2113'],[.52,L.iris??'#3a2113'],[.6,'#1d120c'],[.68,'#cfc5b6'],[1,'#c6b8a8'],[1.7,'#94776a']];
  c.loft('eye',T.map(([t])=>[ER*Math.cos(t),ER*Math.sin(t),ER*Math.sin(t)]),{seg:14,sub:1,color:t=>T[Math.round(t*(T.length-1))][1],weigh:one(s>0?'eyeL':'eyeR'),turn:new Matrix4().makeRotationX(Math.PI/2).setPosition(s*EX,HY+EY,ez)});
  if(!dead){const lid=(th,tilt,bone,up)=>{const R=ER*1.13,T=[0.03,.4,.75,1.05,th-.1,th],m=new Matrix4().makeRotationX(tilt);if(!up)m.multiply(new Matrix4().makeRotationX(Math.PI));m.setPosition(s*EX,HY+EY,ez);c.loft('face',T.map(t=>[R*Math.cos(t),R*Math.sin(t),R*Math.sin(t)]),{seg:14,sub:1,color:t=>t>.97?'#1c0f0c':t>.75?'#b39a8c':'#d9c6ba',weigh:one(bone),turn:m});};
   lid(1.08,.1+(L.old??0)*.1,'lid',true);lid(1.12,-.16,'head',false);}
 }
 // Hair.
 const cover=(line,top)=>(a,y)=>smooth(line(a)-.004,line(a)+.012,y)*(top?1-smooth(top(a)-.012,top(a)+.012,y):1);
 if(L.bald)shell(c,'hair',L,HY,HZ,{off:.007,cover:cover(MAN,edge([[0,-.2],[1.1,-.2],[1.35,.03],[1.7,.052],[3.15,.05]])),color:L.hair,weigh:crown});
 else if(!dead)shell(c,'hair',L,HY,HZ,{off:L.cap?.007:lady?.011:.019,cover:cover(lady?WOMAN:MAN),color:L.hair,weigh:crown,strand:lady?.16:.42});
 if(L.bun){c.loft('hair',[[-.055,.008,.008],[-.044,.034,.036],[-.012,.05,.05],[.02,.046,.046],[.042,.026,.026],[.048,.006,.006]],{seg:16,color:L.hair,scale:.12,fold:(a,y)=>1+.05*Math.sin(a*6+y*120),weigh:one('head'),turn:new Matrix4().makeRotationX(-1.2).setPosition(0,HY+.005,-.135)});if(L.flowers)for(let i=0;i<13;i++){const a=i/13*6.28;c.put('plain','#e9e2cc',new SphereGeometry(.0085,6,5),Math.sin(a)*.052,HY+.012+Math.cos(a)*.05,-.112,one('head'));}}
 if(L.braids)for(const s of[1,-1]){const r=[];for(let i=0;i<=26;i++){const t=i/26,y=1.55-t*.46,w=.0205*(1-t*.4)*(.72+.4*Math.abs(Math.sin(t*26)));r.push([y,w,w*.85,s*(.082+.03*Math.sin(t*2.6)),-.035+smooth(0,.5,t)*.142-smooth(.6,1,t)*.01]);}const w=down([[1.5,'head'],[1.38,'mane']]);c.loft('hair',r,{seg:8,sub:1,color:L.hair,scale:.12,weigh:w});c.loft('cloth',[[1.108,.017,.017,s*.099,.098],[1.098,.022,.022,s*.099,.098],[1.085,.017,.017,s*.099,.098]],{seg:8,color:'#b8303a',weigh:w});c.loft('hair',[[1.09,.012,.012,s*.099,.098],[1.05,.017,.016,s*.099,.098],[1.0,.003,.003,s*.1,.097]],{seg:8,color:L.hair,scale:.12,weigh:w});}
 if(dead){mane(c,L);
  // Teeth, long and none of them straight. Half stay with the skull and half go down with the jaw.
  for(const [up,n]of[[1,9],[-1,8]])for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.0051,q=.0088+((i*37)%5)*.0011,y0=up>0?-.0515:-.0745,z=HZ+depth(L,Math.abs(x),up>0?-.053:-.071)-.0012;c.loft('plain',[[0,.0023,.0019],[-up*q*.6,.0021,.0016,((i*13)%3-1)*.0005],[-up*q,.0009,.0008,((i*13)%3-1)*.001]],{seg:6,sub:2,color:t=>t<.2?'#4a2a22':'#a89a78',weigh:one(up>0?'head':'jaw'),turn:new Matrix4().makeTranslation(x,HY+y0,z)});}}
 // Shirt, blouse or kurta.
 const top=lady?[[.9,.15,.112],[.97,.139,.104],[1.06,.127,.093],[1.14,.137,.1,0,.002],[1.215,.15,.121,0,.01],[1.27,.155,.111,0,.005],[1.325,.15,.094],[1.365,.122,.078],[1.394,.084,.064],[1.42,.06,.057],[1.413,.05,.048]]:[[.9,.152,.108],[.98,.151,.11],[1.08,.153,.11],[1.18,.166,.116],[1.27,.178,.118],[1.335,.172,.105],[1.375,.142,.087],[1.405,.1,.071],[1.436,.065,.062],[1.43,.054,.052]];
 const tail=L.long?[[.55,.212,.172],[.62,.2,.16],[.74,.18,.14],[.83,.166,.126]]:[],bare=L.midriff&&(y=>y<1.13&&y>.99),seen=a=>Math.abs(a)<.035;
 c.loft('cloth',scale([...tail,...top]),{seg:26,color:(t,a,y)=>L.placket&&seen(a)&&y>L.placket?L.trim:L.long&&y<.575?L.hem??L.top:L.top,fold:(a,y)=>crease(.011)(a,y)*(y<.9?1+(.9-y)*.13*Math.sin(a*8+1):1),shade:(a,y)=>pit(a,y)*(1-.16*smooth(.75,.5,y)),weigh:L.long?hang:trunk});
 if(L.collar)for(const s of[1,-1])c.sheet('cloth',[[s*.004,1.418,.06],[s*.04,1.442,.05],[s*.064,1.45,.0],[s*.03,1.455,-.055]],[[s*.034,1.372,.092],[s*.075,1.4,.066],[s*.088,1.412,.0],[s*.04,1.422,-.074]],{n:3,color:L.collar,puff:.006,weigh:trunk});
 if(L.buttons)for(let i=0;i<5;i++)c.put('plain',L.buttons,new SphereGeometry(.0072,7,5),0,1.36-i*.085,[.1,.119,.119,.113,.111][i]*g+.001,trunk);
 // Arms and hands.
 for(const [k,s]of[['L',1],['R',-1]]){
  const w=arm(k),x=l=>l.map(([y,rx,rz,cx,cz=0])=>[y,rx*(y>.9?g:1),rz*(y>.9?g:1),cx*s,cz]),thin=dead?.8:lady?.88:1;
  c.loft('face',x([[1.28,.043*thin,.045*thin,.186],[1.18,.039*thin,.042*thin,.194],[1.1,.036*thin,.039*thin,.2],[1.03,.039*thin,.04*thin,.204],[.95,.032*thin,.032*thin,.209],[.885,.0235*thin,.0215*thin,.212,.001],[.86,.0165,.026,.213,.002],[.835,.0155,.036,.213,.003],[.805,.0145,.042,.213,.002],[.785,.0125,.0415,.213,.001],[.776,.007,.034,.213,.001]]),{seg:14,weigh:w});
  const far=dead?1.75:1;for(const [i,[z,len,r]]of[[-.0285,.058,.0074],[-.0095,.07,.0083],[.0098,.074,.0085],[.0288,.066,.0081]].entries()){const y=.788,l=len*far,q=dead?.0055:r;c.loft('face',[[y,q*.98,q,s*.213,z],[y-l*.35,q*.96,q*.96,s*.212,z*1.04],[y-l*.68,q*.9,q*.9,s*.209,z*1.06],[y-l*.93,q*.68,q*.7,s*.205,z*1.06],[y-l*1.01,q*.2,q*.2,s*.204,z*1.06]],{seg:7,sub:2,weigh:w});if(dead)c.loft('plain',[[y-l*.95,.0044,.0044,s*.2048,z*1.06],[y-l*1.18,.0026,.0032,s*.2,z*1.08],[y-l*1.3,.0004,.0004,s*.197,z*1.09]],{seg:5,sub:1,color:'#1a1512',weigh:w});}
  c.loft('face',[[.848,.009,.011,s*.21,.028],[.822,.0095,.0105,s*.207,.045],[.795,.0088,.0095,s*.203,.056],[.77,.0068,.0072,s*.2,.06],[.763,.002,.002,s*.2,.06]],{seg:8,sub:2,weigh:down([[1,'hand'+k],[0,'hand'+k]])});
  const cuff=L.sleeve??(lady?1.2:1.14),full=[[1.404,.012,.03,.116],[1.394,.03,.046,.121],[1.374,.048,.055,.135],[1.346,.0565,.059,.154],[1.305,.057,.057,.173],[1.22,.0515,.052,.19],[1.14,.047,.049,.196],[1.09,.0445,.047,.2],[1.03,.044,.045,.204],[.95,.04,.039,.209],[.885,.036,.033,.212]].filter(r=>r[0]>cuff+.02),f=full.at(-1),lastw=lady&&!L.long?1:1.05,cx=f[3]+.004;
  c.loft('cloth',x([...full,[cuff,f[1]*lastw,f[2]*lastw,cx],[cuff+.004,f[1]*.8,f[2]*.8,cx]]),{seg:18,color:(t,a,y)=>L.cuff&&y<cuff+.02?L.cuff:L.top,fold:(a,y)=>1+.022*Math.sin(y*92+a*2)*smooth(1.32,1.12,y)+.014*Math.sin(a*4+y*40),shade:a=>1-.22*Math.max(0,-Math.sin(a)*s),weigh:w});
  if(L.bangles)for(let i=0;i<5;i++)c.put('metal',i%2?'#c9a24d':L.bangles,new TorusGeometry(.0275,.0022,5,16),s*.2125,.899+i*.0085,.001,w,Math.PI/2);
  if(L.epaulet)c.sheet('cloth',[[s*.088,1.417,-.02],[s*.13,1.408,-.022],[s*.168,1.386,-.022]],[[s*.088,1.417,.022],[s*.13,1.408,.024],[s*.168,1.386,.024]],{n:2,sub:2,color:L.epaulet,puff:.004,weigh:trunk});
 }
 // Trousers, or bare shins under a sari.
 const shoe=L.shoe;
 for(const [k,s]of[['L',1],['R',-1]]){
  const w=leg(k),ww=L.slim?.86:1;
  if(L.legs)c.loft('cloth',[[.97,.06,.09,s*.07],[.9,.082,.106,s*.078],[.82,.085,.102,s*.083],[.68,.074,.084,s*.087],[.53,.061,.067,s*.09],[.46,.058,.063,s*.09,.003],[.36,.058,.065,s*.091,-.008],[.22,.054,.058,s*.092,-.006],[.1,.055,.061,s*.092],[.075,.056,.066,s*.092,.004],[.082,.044,.05,s*.092]].map(([y,a,b,x,z])=>[y,a*ww*g,b*ww*g,x,z]),{seg:18,color:L.legs,fold:(a,y)=>1+.03*Math.sin(y*78+a)*Math.exp(-(((y-.47)/.09)**2))+.035*Math.sin(y*110+a*2)*(1-smooth(.1,.24,y)),shade:a=>1-.25*Math.max(0,-Math.sin(a)*s),weigh:w});
  else c.loft('face',[[.24,.036,.04,s*.092,-.008],[.18,.033,.036,s*.092,-.008],[.1,.028,.034,s*.092,-.006],[.05,.03,.042,s*.092]],{seg:10,sub:2,weigh:w});
  // Her feet are on backwards. You are meant to notice it a second too late.
  const m=new Matrix4().makeRotationX(Math.PI/2);if(dead)m.premultiply(new Matrix4().makeRotationY(Math.PI));m.setPosition(s*.092,0,0);const foot=(kind,col,q,u=0)=>c.loft(kind,[[-.068,.008,.01,0,-.03],[-.06,.028*q,.03,0,-.036-u],[-.03,.034*q,.04,0,-.043-u],[.02,.036*q,.042,0,-.046-u],[.07,.041*q,.03,0,-.034-u],[.115,.045*q,.022,0,-.025-u],[.15,.038*q,.016,0,-.018-u],[.17,.018,.007,0,-.012-u]],{seg:12,sub:2,color:col,weigh:one('foot'+k),turn:m});
  if(shoe)foot('plain',shoe,1.16);else{foot('face',S,1,.008);c.loft('plain',[[-.07,.02,.006,0,-.007],[-.055,.036,.008,0,-.007],[.05,.043,.008,0,-.007],[.12,.05,.008,0,-.007],[.165,.03,.007,0,-.007],[.178,.004,.003,0,-.007]],{seg:10,sub:2,color:'#2b1b13',weigh:one('foot'+k),turn:m});if(!dead)c.put('plain',L.strap??'#4a2a1a',new TorusGeometry(.043,.007,6,14,Math.PI),s*.092,.012,.075,one('foot'+k),0,0,0);}
 }
 if(L.legs)c.loft('cloth',scale([[1.0,.147,.106],[.95,.156,.113],[.88,.158,.118],[.82,.13,.112],[.79,.05,.06]]),{seg:22,color:L.legs,weigh:(x,y)=>y>.88?trunk(x,y):[I.hips,.6,x>0?I.legL:I.legR,.4]});
 // Sari: pleats at the front, a border at the floor, and the loose end over the shoulder.
 if(L.skirt){
  const rag=dead?(a,t)=>t>.9?(t-.9)*10*(.09*Math.sin(a*9+2)*Math.sin(a*23)+.05*Math.sin(a*51)):0:null;
  c.loft('cloth',scale([[1.02,.142,.107],[.95,.158,.121],[.86,.172,.136],[.66,.178,.15],[.42,.19,.164],[.2,.212,.184],[.075,.236,.206],[.05,.232,.2],[.07,.215,.185]]),{seg:64,color:(t,a,y)=>y<.135?L.trim:y>.165&&y<.18?L.trim:L.skirt,fold:(a,y)=>{const d=smooth(1,.1,y),f=Math.exp(-((a/.55)**2));return 1+(.012+.058*d*f)*Math.sin(a*27)+(.008+.03*d)*(1-f)*Math.sin(a*8+y*2.4)+.012*Math.sin(a*3+y*9);},shade:(a,y)=>{const d=smooth(1,.1,y),f=Math.exp(-((a/.55)**2));return .84+.16*Math.sin(a*27)*f*d+.1*Math.sin(a*8+y*2.4)*(1-f)*d-(dead?.3*smooth(.35,.05,y):.1*smooth(.2,.05,y));},weigh:hang,hem:rag});
  const col=(t,k)=>k<.1||k>.92?L.trim:k>.14&&k<.165?L.trim:L.drape,A=[[-.148,1.06,.05],[-.085,1.2,.134],[-.012,1.315,.128],[.052,1.392,.078],[.07,1.432,.0],[.06,1.408,-.072],[.01,1.28,-.134],[-.03,1.1,-.134],[-.05,.88,-.16],[-.055,.62,-.186]],B=[[-.13,.94,.104],[-.012,1.035,.14],[.09,1.175,.15],[.156,1.31,.106],[.176,1.405,.0],[.166,1.37,-.078],[.15,1.24,-.124],[.156,1.08,-.134],[.176,.87,-.156],[.186,.6,-.178]];
  if(L.hood){
   c.loft('cloth',[[1.722,.012,.014,0,-.02],[1.716,.052,.06,0,-.014],[1.69,.083,.098,0,-.008],[1.645,.1,.121,0,-.005],[1.58,.105,.127,0,-.01],[1.5,.104,.122,0,-.02],[1.43,.13,.118,0,-.022],[1.375,.182,.13,0,-.014],[1.28,.208,.146,0,-.012],[1.12,.212,.156,0,-.014],[.95,.2,.16,0,-.02]],{seg:34,open:y=>y>1.69?.0001:y>1.4?.62+.34*smooth(1.69,1.6,y)-.3*smooth(1.52,1.42,y):.66+(1.4-y)*1.7,color:(t,a,y)=>L.drape,fold:(a,y)=>1+.02*Math.sin(a*11+y*18)*smooth(1.66,1.4,y),shade:a=>1-.1*Math.sin(a*11),weigh:(x,y)=>y>1.55?[I.head,1]:trunk(x,y)});
   c.sheet('cloth',A.slice(0,5),B.slice(0,5),{color:col,ripple:.003,weigh:trunk});
  }else c.sheet('cloth',A,B,{n:9,color:col,ripple:.004,weigh:(x,y)=>y<.95?hang(x*.3,y):trunk(x,y)});
 }
 extras(c,L,g,ez);
 return{...c.skinned(BONES(ez),mats),ez};
}
// The small things that tell you who somebody is before you can see the face.
function extras(c,L,g,ez){
 const H=one('head'),box=(kind,col,x,y,z,w,h,d,weigh,rx=0,ry=0,rz=0)=>c.put(kind,col,new BoxGeometry(w,h,d),x,y,z,weigh,rx,ry,rz);
 if(L.cap){c.loft('cloth',[[1.632,.088,.108],[1.655,.0915,.111],[1.668,.0915,.111],[1.7,.108,.122,0,.006],[1.72,.11,.122,0,.006],[1.732,.09,.1,0,.004],[1.736,.01,.01]],{seg:22,color:(t,a,y)=>y<1.668?'#3a2f1c':L.cap,weigh:H});c.sheet('plain',[[-.088,1.637,.05],[-.05,1.637,.1],[0,1.637,.115],[.05,1.637,.1],[.088,1.637,.05]],[[-.09,1.63,.055],[-.06,1.618,.14],[0,1.612,.162],[.06,1.618,.14],[.09,1.63,.055]],{n:3,color:'#15100c',puff:.004,weigh:H});c.put('metal','#d8b45a',new SphereGeometry(.013,8,6),0,1.684,.129,H);}
 if(L.belt){c.loft('plain',[[.925,.1555*g,.114*g],[.93,.16*g,.119*g],[.962,.16*g,.119*g],[.967,.1555*g,.114*g]],{seg:22,sub:1,color:L.belt,weigh:trunk});box('metal','#c9a24d',0,.946,.121*g,.045,.036,.006,trunk);}
 if(L.pockets)for(const s of[1,-1]){c.sheet('cloth',[[s*.045,1.27,.119*g],[s*.045,1.185,.119*g]],[[s*.118,1.27,.094*g],[s*.112,1.185,.096*g]],{n:3,sub:2,color:L.pockets,puff:.004,weigh:trunk});c.sheet('cloth',[[s*.042,1.282,.122*g],[s*.042,1.256,.124*g]],[[s*.121,1.282,.096*g],[s*.119,1.262,.099*g]],{n:3,sub:1,color:L.pockets,puff:.004,weigh:trunk});}
 if(L.whistle){c.sheet('plain',[[.09,1.4,.07],[.088,1.33,.112],[.08,1.265,.124]],[[.095,1.4,.07],[.094,1.33,.112],[.086,1.265,.124]],{n:1,color:'#a3271b',puff:0,weigh:trunk});box('metal','#d9d2bf',.083,1.255,.128,.012,.03,.012,trunk);}
 if(L.vest){const r=[[.96,.16,.119],[1.08,.161,.12],[1.18,.173,.125],[1.27,.182,.126],[1.335,.166,.113],[1.375,.137,.094],[1.402,.098,.077]].map(([y,a,b])=>[y,a*g,b*g]);c.loft('cloth',r,{seg:30,open:y=>.06+.36*smooth(1.2,1.39,y),color:L.vest,fold:crease(.008),weigh:trunk});for(let i=0;i<4;i++)c.put('plain','#c9a24d',new SphereGeometry(.0078,7,5),.014,1.19-i*.062,.127*g,trunk);box('metal','#c9ccd0',.082,1.262,.118*g,.007,.05,.006,trunk);}
 if(L.bib){c.loft('cloth',[[.93,.157,.116],[1.02,.158,.117],[1.1,.161,.12]].map(([y,a,b])=>[y,a*g,b*g]),{seg:22,color:L.bib,weigh:trunk});c.sheet('cloth',[[-.108,1.09,.112*g],[-.1,1.2,.12*g],[-.09,1.265,.118*g]],[[.108,1.09,.112*g],[.1,1.2,.12*g],[.09,1.265,.118*g]],{n:8,color:L.bib,puff:.012,weigh:trunk});box('cloth',L.bibPocket,0,1.185,.136*g,.1,.075,.006,trunk);box('metal','#9aa0a4',.022,1.236,.139*g,.01,.055,.008,trunk,0,0,.1);
  for(const s of[1,-1]){c.sheet('cloth',[[s*.072,1.262,.124*g],[s*.088,1.35,.106],[s*.092,1.424,.0],[s*.08,1.34,-.108],[s*.04,1.13,-.12]],[[s*.103,1.262,.12*g],[s*.119,1.35,.1],[s*.123,1.414,.0],[s*.111,1.34,-.104],[s*.071,1.13,-.12]],{n:2,color:L.bib,puff:.004,weigh:trunk});c.put('metal','#c9a24d',new SphereGeometry(.0105,8,6),s*.087,1.262,.127*g,trunk);}}
 if(L.scarf){for(const s of[1,-1])c.sheet('cloth',[[s*.03,1.43,-.074],[s*.056,1.455,-.01],[s*.036,1.4,.082],[s*.032,1.26,.142],[s*.03,1.08,.13],[s*.029,.9,.155],[s*.028,.73,.182]],[[s*.06,1.38,-.098],[s*.122,1.418,-.01],[s*.108,1.36,.098],[s*.1,1.24,.13],[s*.098,1.06,.118],[s*.106,.89,.14],[s*.114,.72,.16]],{n:6,color:t=>t>.93?L.trim:L.scarf,ripple:.006,weigh:(x,y)=>y<.95?hang(x,y):trunk(x,y)});}
 if(L.tape){for(const s of[1,-1])c.sheet('plain',[[s*.05,1.43,-.06],[s*.074,1.442,0],[s*.05,1.38,.1],[s*.046,1.22,.156],[s*.05,1.05+s*.05,.142]],[[s*.066,1.42,-.066],[s*.092,1.432,0],[s*.068,1.372,.1],[s*.064,1.215,.15],[s*.068,1.05+s*.05,.137]],{n:1,sub:5,color:t=>Math.floor(t*40)%2?'#e2c23c':'#cfa92a',puff:.001,weigh:trunk});}
 if(L.beads)for(let i=0;i<22;i++){const a=(i/21-.5)*2.7;c.put('metal',i%2?'#c9a24d':'#161010',new SphereGeometry(.0052,6,5),Math.sin(a)*.066,1.4-Math.cos(a)*.052+.02,.045+Math.cos(a)*.052,trunk);}
 if(L.studs)for(const s of[1,-1])c.put('metal','#d8b45a',new SphereGeometry(.0055,7,5),s*.081*(L.wide??1),HY-.036,HZ-.002,H);
 if(L.glasses){for(const s of[1,-1]){c.put('metal','#15110f',new TorusGeometry(.0215,.0021,6,20),s*EX,HY+EY-.001,ez+ER*1.38,H);box('metal','#15110f',s*.068,HY+EY+.004,ez-.032,.002,.004,.085,H,0,s*.13);}box('metal','#15110f',0,HY+EY+.004,ez+ER*1.45,.021,.0028,.0028,H);}
}
// Long wet hair, hanging on both sides of a face you would rather not see all of.
function mane(c,L){
 let q=7;const r=()=>(q=(q*1664525+1013904223)>>>0)/4294967296,w=down([[1.52,'head'],[1.34,'mane']]);
 shell(c,'hair',L,HY,HZ,{off:.012,cover:(a,y)=>smooth(WOMAN(a)-.012,WOMAN(a)+.006,y),color:L.hair,weigh:one('head'),strand:.5});
 for(let i=0;i<44;i++){let a=-Math.PI+i/44*Math.PI*2+(r()-.5)*.1;const f=Math.abs(a),front=f<.7;if(front&&(f<.2||i%2))continue;const end=front?1.12+r()*.25:.78+r()*.3,wave=.006+r()*.01,ph=r()*6,wd=front?.0052:.015+r()*.006,rows=[];
  for(let k=0;k<=9;k++){const y=1.705-(1.705-end)*k/9,cap=Math.sqrt(Math.max(0,1-((y-1.575)/.142)**2)),R=y>1.575?[.09*cap+.012,.112*cap+.01]:[.096+smooth(1.5,1.3,y)*(f>2?.05:.03),.116+smooth(1.5,1.3,y)*.03];const pull=front?1+.0*k:1;rows.push([y,wd*(1-k/10),wd*.62*(1-k/10),Math.sin(a)*R[0]*pull+Math.sin(ph+k*1.1)*wave,HZ+Math.cos(a)*R[1]+Math.cos(ph+k)*wave*.6]);}
  c.loft('hair',rows,{seg:6,sub:2,color:L.hair,scale:.12,weigh:w});}
}
