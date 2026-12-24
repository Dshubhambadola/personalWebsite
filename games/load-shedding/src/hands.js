// What you see of yourself: a fist round the torch, in your own sleeve, and what your hands become when it is in you.
import {TorusGeometry,Matrix4,Color} from '../vendor/three.js?v=c4be09a9';
import {Clay} from './sculpt.js?v=c4be09a9';
import {LOOKS} from './people.js?v=c4be09a9';
import {HER} from './spirit.js?v=c4be09a9';
// These are lit by hand, from above and a little to the left, because a real light this close burns white.
function paint(group){for(const m of group.children){const g=m.geometry,n=g.attributes.normal,c=g.attributes.color;for(let i=0;i<n.count;i++){const d=.34+.66*Math.pow(Math.max(0,n.getX(i)*-.35+n.getY(i)*.8+n.getZ(i)*.36)*.9+.08,.8);c.setXYZ(i,c.getX(i)*d,c.getY(i)*d,c.getZ(i)*d);}}return group;}
const lay=(x,y,z,rx=0,ry=0,rz=0)=>new Matrix4().makeTranslation(x,y,z).multiply(new Matrix4().makeRotationY(ry)).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz));
export function torchHand(look,materials){
 const L=LOOKS[look],c=new Clay(.9),skin=L.skin,sleeve=L.sleeve&&L.sleeve<1?L.top:L.skirt||L.sleeve?null:L.top,back=-Math.PI/2; // turned so that "up" in a shape runs away from you
 c.loft('metal',[[-.1,.004,.004],[-.098,.019,.019],[-.02,.0195,.0195],[.06,.0185,.0185],[.075,.024,.024],[.1,.034,.034],[.125,.036,.036],[.127,.032,.032]],{seg:18,sub:1,color:t=>t<.45?'#565d5f':'#b9bfba',turn:lay(0,0,0,back)});c.loft('metal',[[-.03,.0205,.0205],[-.024,.0212,.0212],[-.018,.0205,.0205]],{seg:16,sub:1,color:'#23292b',turn:lay(0,0,0,back)});
 for(let i=0;i<4;i++)c.put('plain',skin,new TorusGeometry(.0285-(i===3?.002:0),.0098-(i===3?.0014:0),8,16,4.3),0,0,.052-i*.0215,null,0,0,1.9+i*.05);
 c.loft('plain',[[-.02,.012,.012,.012,.03],[.012,.0125,.0125,.002,.0335],[.042,.0112,.0108,-.007,.031],[.062,.0075,.007,-.011,.0285],[.067,.002,.002,-.012,.028]],{seg:10,color:skin,turn:lay(0,0,.02,back)});
 c.loft('plain',[[-.05,.018,.02,.028,-.004],[-.03,.022,.032,.031,-.002],[.0,.02,.036,.033,.002],[.03,.016,.032,.032,.004],[.045,.008,.02,.028,.004]],{seg:14,color:skin,turn:lay(0,-.003,0,back)});
 const w=lay(.03,-.008,.05,back,.34,0).multiply(new Matrix4().makeRotationX(-.34));c.loft('plain',[[-.42,.05,.05],[-.24,.044,.044],[-.1,.034,.032],[-.03,.0265,.024],[.02,.024,.028]],{seg:14,color:skin,turn:w});
 if(sleeve)c.loft('cloth',[[-.44,.064,.064],[-.24,.056,.057],[-.1,.046,.047],[-.055,.042,.043],[-.058,.034,.035]],{seg:18,color:L.cuff?t=>t>.72?L.cuff:sleeve:sleeve,fold:(a,y)=>1+.03*Math.sin(y*95+a*2),turn:w});
 if(L.bangles)for(let i=0;i<5;i++)c.put('metal',i%2?'#c9a24d':L.bangles,new TorusGeometry(.031,.0024,6,18),0,0,0,null),c.parts.get('metal').at(-1).applyMatrix4(new Matrix4().makeRotationX(Math.PI/2)).applyMatrix4(new Matrix4().makeTranslation(0,-.05-i*.0095,0)).applyMatrix4(w);
 return paint(c.still(materials));
}
export function claw(side,materials){
 const c=new Clay(.9),s=side,back=-Math.PI/2,dark=new Color('#2a2426'),grey=new Color(HER.skin).multiplyScalar(.8),tone=t=>t>.72?dark:t>.4?'#5f6663':grey;
 c.loft('plain',[[-.36,.036,.034],[-.18,.03,.028],[-.06,.0215,.02],[-.01,.025,.0175],[.045,.038,.0165],[.085,.041,.0145],[.105,.036,.011],[.112,.02,.006]],{seg:16,color:grey,fold:(a,y)=>1+.05*Math.sin(a*7+y*40)*(y<0?1:.5),turn:lay(0,0,0,back)});
 for(const [x,len,curl]of[[-.03,.115,.055],[-.0105,.135,.05],[.0095,.13,.052],[.029,.108,.06]])c.loft('plain',[[.085,.0092,.0088,x,.002],[.1+len*.22,.0078,.0076,x*1.22,.012],[.1+len*.5,.0084,.0082,x*1.42,.008],[.1+len*.78,.0062,.0062,x*1.52,-curl*.35],[.1+len,.0046,.0046,x*1.56,-curl],[.1+len*1.16,.0008,.0008,x*1.57,-curl*1.75]],{seg:8,color:tone,turn:lay(0,0,0,back)});
 c.loft('plain',[[.0,.011,.011,s*-.024,0],[.045,.0098,.0096,s*-.052,-.006],[.085,.0085,.0082,s*-.066,-.016],[.115,.005,.005,s*-.07,-.032],[.135,.0008,.0008,s*-.07,-.05]],{seg:8,color:tone,turn:lay(0,0,0,back)});
 c.loft('cloth',[[-.42,.07,.07],[-.26,.058,.06],[-.15,.056,.06],[-.13,.05,.054]],{seg:18,color:'#8d8f87',fold:(a,y)=>1+.07*Math.sin(a*6+y*30),hem:(a,t)=>t>.8?.03*Math.sin(a*7):0,turn:lay(0,0,0,back)});
 return paint(c.still(materials));
}
