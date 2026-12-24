// Faces and hair, painted once per neighbour on a small canvas and wrapped round a sculpted head. The front of the
// face gets more of the canvas than the back, in the same way as the points of the head (see bend in sculpt.js).
import {CanvasTexture,RepeatWrapping,SRGBColorSpace,LinearMipmapLinearFilter,Color} from '../vendor/three.js?v=00f91a65';
import {dice} from './textures.js?v=00f91a65';
export const bend=s=>Math.PI*(.42*s+.58*s*s*s),CHIN=-.125,TOP=.135,SKIN=.25; // the lowest quarter of the canvas is plain skin
const unbend=a=>{let lo=-1,hi=1;for(let i=0;i<18;i++){const m=(lo+hi)/2;bend(m)<a?lo=m:hi=m;}return(lo+hi)/2;};
const rgb=(c,a=1)=>`rgba(${c.map(v=>Math.max(0,Math.min(255,v|0))).join()},${a})`,of=h=>{const c=new Color(h).convertLinearToSRGB();return[c.r*255,c.g*255,c.b*255];},mixc=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export function faceMap(L,size=512,seed=5){
 const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),r=dice(seed*97+11),S=of(L.skin),W=size,H=size*(1-SKIN),dead=!!L.dead,old=L.old??0;
 // From the front of the face, in metres, to the canvas.
 const X=(x,y=0)=>{const R=.078*(1-.16*Math.max(0,-y-.03)/.09);return W*(.5+unbend(Math.asin(Math.max(-1,Math.min(1,x/R))))/2);},Y=y=>H*(1-(y-CHIN)/(TOP-CHIN)),U=size/512;
 g.fillStyle=rgb(S);g.fillRect(0,0,size,size);
 const soft=(x,y,rx,ry,col,a)=>{const cx=X(x,y),cy=Y(y),w=Math.abs(X(x+rx,y)-cx)||1,h=Math.abs(Y(y+ry)-cy);g.save();g.translate(cx,cy);g.scale(w,h);const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,rgb(col,a));f.addColorStop(.55,rgb(col,a*.55));f.addColorStop(1,rgb(col,0));g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();};
 // Skin is never one colour.
 for(let i=0;i<240;i++){const x=r()*size,y=r()*size,q=(4+r()*26)*U,d=(r()-.5)*(dead?46:24),f=g.createRadialGradient(x,y,0,x,y,q),k=S.map((v,j)=>v+d+(dead?(j===0?-6:j===2?7:3):j===0?5:0));f.addColorStop(0,rgb(k,.22));f.addColorStop(1,rgb(k,0));g.fillStyle=f;g.fillRect(x-q,y-q,q*2,q*2);}
 for(let i=0;i<1500;i++){g.fillStyle=rgb(S.map(v=>v*(.7+r()*.5)),.13);g.fillRect(r()*size,r()*size,1+r(),1+r());}
 const deep=mixc(S,[46,24,16],.62),dark=mixc(S,[18,10,14],.72),light=mixc(S,[255,226,190],.3),blood=mixc(S,[168,84,66],.5);
 if(!dead){for(const x of[-.043,.043])soft(x,-.02,.026,.024,blood,.3);soft(0,-.026,.016,.014,blood,.36);soft(0,.062,.05,.026,light,.24);soft(0,.0,.008,.036,light,.3);}
 for(const x of[-1,1]){soft(x*.032,.012,.025,.021,dark,dead?.98:.24);soft(x*.031,-.002,.02,.008,mixc(dark,[70,40,70],.4),dead?.85:.26+old*.2);soft(x*.052,-.052,.02,.034,dark,dead?.75:.2+old*.18);soft(x*.017,-.03,.01,.013,dark,.3);}
 soft(0,-.075,.026,.009,dark,.34);soft(0,-.12,.07,.022,dark,.6);
 // Nostrils and mouth.
 g.fillStyle=rgb([14,6,6],.9);for(const x of[-1,1]){g.beginPath();g.ellipse(X(x*.0085,-.036),Y(-.0365),3.6*U,2*U,x*.35,0,7);g.fill();}
 const m=-.058,w=.0245;if(dead){soft(0,m-.006,.044,.03,[14,3,5],.98);g.fillStyle=rgb([7,1,2]);g.beginPath();g.ellipse(X(0,m),Y(m-.0055),X(.027,m)-X(0,m),Math.abs(Y(.0115)-Y(0)),0,0,7);g.fill();}else{
  g.fillStyle=rgb(L.lips?mixc(S,of(L.lips),.62):mixc(S,[112,52,46],.42));g.beginPath();g.moveTo(X(-w,m),Y(m));g.quadraticCurveTo(X(-.012,m),Y(m+.0085),X(-.0045,m),Y(m+.0085));g.quadraticCurveTo(X(0,m),Y(m+.0062),X(.0045,m),Y(m+.0085));g.quadraticCurveTo(X(.012,m),Y(m+.0085),X(w,m),Y(m));g.quadraticCurveTo(X(.014,m),Y(m-.0125),X(0,m),Y(m-.0122));g.quadraticCurveTo(X(-.014,m),Y(m-.0125),X(-w,m),Y(m));g.fill();
  soft(0,m-.0065,.012,.0034,light,.38);g.strokeStyle=rgb([36,10,10],.88);g.lineWidth=1.7*U;g.beginPath();g.moveTo(X(-w-.002,m),Y(m-.0012));g.quadraticCurveTo(X(-.01,m),Y(m-.0002),X(0,m),Y(m+.0009));g.quadraticCurveTo(X(.01,m),Y(m-.0002),X(w+.002,m),Y(m-.0012));g.stroke();}
 // Lines that came with the years, or with dying.
 const line=(pts,a,lw=1.2)=>{g.strokeStyle=rgb(deep,a);g.lineWidth=lw*U;g.lineCap='round';g.beginPath();pts.forEach(([x,y],i)=>{const p=[X(x,y),Y(y)];i?g.quadraticCurveTo((p[0]+X(...pts[i-1]))/2+1.4*U,(p[1]+Y(pts[i-1][1]))/2,...p):g.moveTo(...p);});g.stroke();};
 const age=Math.max(old,dead?.8:.16);for(const x of[-1,1]){line([[x*.018,-.028],[x*.028,-.044],[x*.031,-.06]],.6*age+.1,1.7);line([[x*.016,.004],[x*.028,-.0045],[x*.043,.002]],.55*age+.08);if(age>.4){for(let i=0;i<3;i++)line([[x*.05,.018-i*.006],[x*.06,.024-i*.012]],.5*age);line([[x*.045,-.026],[x*.047,-.046],[x*.041,-.066]],.3*age);}}
 if(age>.4)for(let i=0;i<4;i++)line([[-.04,.062+i*.0105],[-.012,.066+i*.0105],[.014,.063+i*.0105],[.041,.066+i*.0105]],.42*age);
 if(dead){g.lineCap='round';for(let i=0;i<34;i++){let x=X((r()-.5)*.14,0),y=Y(-.1+r()*.2),d=r()*7;g.strokeStyle=rgb([44,40,66],.3+r()*.3);g.lineWidth=(.5+r()*1.1)*U;g.beginPath();g.moveTo(x,y);for(let k=0;k<10;k++){d+=(r()-.5)*1.3;x+=Math.cos(d)*4*U;y+=Math.sin(d)*4*U;g.lineTo(x,y);}g.stroke();}for(const x of[-1,1])for(let i=0;i<7;i++){const a=X(x*(.024+r()*.018),0),b=Y(.004);g.strokeStyle=rgb([12,4,6],.5+r()*.3);g.lineWidth=(1+r()*2)*U;g.beginPath();g.moveTo(a,b);g.lineTo(a+(r()-.5)*8*U,b+(24+r()*74)*U);g.stroke();}}
 // Hair, one stroke at a time.
 const hair=(col,n,at,len,a,lw=1)=>{for(let i=0;i<n;i++){const [x,y,d]=at();g.strokeStyle=rgb(of(col).map(v=>v+(r()-.5)*26),a*(.5+r()*.5));g.lineWidth=lw*(.6+r()*.7)*U;const q=len*(.6+r()*.7)*U;g.beginPath();g.moveTo(X(x,y),Y(y));g.lineTo(X(x,y)+Math.cos(d)*q,Y(y)+Math.sin(d)*q);g.stroke();}};
 if(!dead){const thick=L.brow??1;for(const x of[-1,1])hair(L.browHair??L.hair,110*thick|0,()=>{const k=r(),bx=.0135+k*.034,by=.0395+Math.sin(k*2.5)*.0062+(r()-.5)*.0052*(1.15-k*.7);return[x*bx,by,x>0?-.5+k*.7:Math.PI+.5-k*.7];},7,.72,1.1);}
 if(L.beard)hair(L.hair,5200,()=>{for(;;){const x=(r()-.5)*.15,y=-.118+r()*.102,jaw=y<-.03-.0*x||Math.abs(x)>.05,mouth=Math.abs(x)<.028&&Math.abs(y+.059)<.013,lip=Math.abs(x)<.03&&y>-.047&&y<-.036;if((y<-.066||Math.abs(x)>.044||lip)&&jaw&&!mouth)return[x,y,1.2+r()*.7];}},7,.8);
 if(L.moustache)hair(L.hair,460,()=>{const x=(r()-.5)*.062;return[x,-.0445+Math.abs(x)*-.16+(r()-.5)*.008,(x>0?.55:2.6)+(r()-.5)*.4];},9,.85,1.2);
 if(L.stubble)hair(L.hair,900,()=>{const x=(r()-.5)*.14,y=-.115+r()*.075;return[x,y,1.5];},2,.4);
 if(L.bindi){g.fillStyle=L.bindi;g.beginPath();g.ellipse(X(0,.05),Y(.0465),5.4*U,4.6*U,0,0,7);g.fill();}
 if(L.sindoor){g.strokeStyle='#a3271b';g.lineWidth=4*U;g.beginPath();g.moveTo(X(0,.08),Y(.078));g.lineTo(X(0,.1),Y(.105));g.stroke();}
 const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=4;t.minFilter=LinearMipmapLinearFilter;return t;
}
// Fine strands, near white, tinted by the colour of the hair.
export function hairMap(size=256){
 const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),r=dice(77);g.fillStyle='#8a8a8a';g.fillRect(0,0,size,size);for(let i=0;i<size*5;i++){const v=40+r()*215|0,x=r()*size;g.strokeStyle=`rgba(${v},${v},${v},.34)`;g.lineWidth=.5+r()*1.3;g.beginPath();g.moveTo(x,-4);g.bezierCurveTo(x+(r()-.5)*7,size*.3,x+(r()-.5)*7,size*.7,x,size+4);g.stroke();}
 const t=new CanvasTexture(c);t.wrapS=t.wrapT=RepeatWrapping;t.colorSpace=SRGBColorSpace;t.anisotropy=4;t.minFilter=LinearMipmapLinearFilter;return t;
}
