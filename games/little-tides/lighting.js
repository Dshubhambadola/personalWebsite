const clamp=v=>Math.max(0,Math.min(1,v));
export function timeOfDay(minutes){
 const hour=((minutes%1440)+1440)%1440/60;
 const height=Math.sin((hour-6)/24*Math.PI*2),a=clamp((height+.3)/.45),day=a*a*(3-2*a);
 return {hour,day,night:1-day,period:hour<5.5||hour>=19?'Moonlit waters':hour<8?'A gentle morning':hour<11.5?'A bright morning':hour<16.5?'A peaceful afternoon':hour<19?'Lanterns at dusk':'Moonlit waters'};
}
export function createLighting({THREE,scene,sun,hemisphere,water,boat,vessels,beacon}){
 const warm=[],glows=[],lights=[];
 const windowMaterial=new THREE.MeshStandardMaterial({color:'#79958c',emissive:'#ffd18a',emissiveIntensity:0,roughness:.7});
 scene.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;let c=o.material.color?.getHexString();if(['688c88','729993','e5c88b'].includes(c))o.material=windowMaterial;else if(o.material.emissive?.getHex()>0&&!warm.includes(o.material))warm.push(o.material);});
 const c=document.createElement('canvas');c.width=c.height=64;let ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,222,150,.85)');g.addColorStop(.2,'rgba(255,206,120,.4)');g.addColorStop(1,'rgba(255,187,95,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);let texture=new THREE.CanvasTexture(c);
 function glow(parent,x,y,z,size=2){let m=new THREE.SpriteMaterial({map:texture,transparent:true,opacity:0,depthWrite:false});let s=new THREE.Sprite(m);s.position.set(x,y,z);s.scale.set(size,size,1);parent.add(s);glows.push(m);return s;}
 function pool(parent,x,y,z,power=8,range=8){let p=new THREE.PointLight('#ffd298',0,range,1.4);p.position.set(x,y,z);parent.add(p);lights.push({p,power});}
 for(let [x,z] of [[-3,4],[5,4],[-13,7],[2,10],[26,3],[-36,23],[-41,18],[-31,24],[-28,-11]]){glow(scene,x,3.6,z,3.5);pool(scene,x,3.4,z,9,9);}
 function lantern(parent,x,y,z,actual=false){let m=new THREE.MeshStandardMaterial({color:'#e6cf94',emissive:'#ffd18a',emissiveIntensity:0,roughness:.6});warm.push(m);let globe=new THREE.Mesh(new THREE.SphereGeometry(.1,7,5),m);globe.position.set(x,y,z);parent.add(globe);glow(parent,x,y,z,1.8);if(actual)pool(parent,x,y,z,5,6);}
 lantern(boat,0,1.15,-1.1,true);for(const [i,v] of vessels.entries())lantern(v,0,i===vessels.length-1?2.1:1,-1,i===vessels.length-2);
 // The beacon sweeps through the mist and casts a real pool of light on the sea.
 const lighthouse=new THREE.SpotLight('#ffe4a5',0,65,.105,.65,1.25);lighthouse.position.set(-28,9.2,-15);scene.add(lighthouse,lighthouse.target);glow(scene,-28,9.2,-15,5);pool(scene,-28,9.2,-15,12,11);
 const moonlight=new THREE.DirectionalLight('#b4c9ff',0);moonlight.position.set(-20,35,-24);scene.add(moonlight);
 const moon=new THREE.Mesh(new THREE.SphereGeometry(1.2,20,16),new THREE.MeshBasicMaterial({color:'#d8e4e6',transparent:true,opacity:0}));moon.position.set(-9,24,-28);scene.add(moon);
 let starsPos=[];for(let i=0;i<130;i++){let s=i*127.1;starsPos.push(Math.sin(s)*70,18+(Math.sin(s*1.7)*.5+.5)*20,-45+Math.cos(s*.7)*17);}
 const starMaterial=new THREE.PointsMaterial({color:'#d8e5ee',size:.09,transparent:true,opacity:0,depthWrite:false});const stars=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(starsPos,3)),starMaterial);scene.add(stars);
 const fireflies=[];for(let i=0;i<30;i++){let m=new THREE.MeshBasicMaterial({color:'#ecdc9d',transparent:true,opacity:0});let f=new THREE.Mesh(new THREE.SphereGeometry(.035,4,3),m);f.position.set(-42+i%8*1.6,1.6,-(i%3)+23);scene.add(f);fireflies.push(f);}
 const dayWater=new THREE.Color('#79b9b4'),nightWater=new THREE.Color('#2b5d78'),daySky=new THREE.Color('#a8c5b4'),nightSky=new THREE.Color('#14273d');
 let darkness=0;
 const duskSky=new THREE.Color('#eab58c'),greySky=new THREE.Color('#93a9a8'),duskSun=new THREE.Color('#ff9d62'),bell=(h,centre,width)=>Math.exp(-(((h-centre)/width)**2));
 return {get night(){return darkness},update(minutes,dt,t,{rain=0,mist=0,beaconPower=1}={}){const sky=timeOfDay(minutes);darkness=THREE.MathUtils.lerp(darkness,sky.night,1-Math.exp(-dt*1.7));let day=1-darkness;
  const golden=Math.max(bell(sky.hour,17.9,1.2),bell(sky.hour,6.3,1)*.7)*(1-rain*.7),grey=Math.min(1,rain*.9+mist*.6);
  sun.intensity=2.3*day*(1-grey*.65);sun.visible=sun.intensity>.02;sun.color.set('#ffdfaa').lerp(duskSun,golden*.45);hemisphere.intensity=1.9*day+.53*darkness;hemisphere.color.set('#fff4cf').lerp(new THREE.Color('#8ba7d6'),darkness);hemisphere.groundColor.set('#537c77').lerp(new THREE.Color('#263e5b'),darkness);moonlight.intensity=darkness*.95;
  water.material.color.copy(dayWater).lerp(nightWater,darkness);scene.background.copy(daySky).lerp(duskSky,golden*.6).lerp(greySky,grey*.7).lerp(nightSky,darkness*.96);water.material.color.lerp(duskSky,golden*.13*day).lerp(greySky,grey*.35*day);scene.fog.near=65-mist*32;scene.fog.far=145-mist*62;scene.fog.color.copy(scene.background);windowMaterial.emissiveIntensity=darkness*2.1;warm.forEach(m=>m.emissiveIntensity=.1+darkness*2.5);glows.forEach(m=>m.opacity=darkness*.8);const lit=darkness>.02;lights.forEach(({p,power})=>{p.intensity=power*darkness;p.visible=lit;});lighthouse.visible=moonlight.visible=lit;
  lighthouse.intensity=darkness*620*beaconPower;let angle=t*.12;lighthouse.target.position.set(-28+Math.cos(angle)*38,.0,-15-Math.sin(angle)*38);if(beacon){beacon.group.rotation.y=angle;beacon.material.opacity=.003+darkness*.13*beaconPower;}
  moon.material.opacity=darkness*.9;starMaterial.opacity=darkness*.8;fireflies.forEach((f,i)=>{f.visible=lit;f.material.opacity=darkness*(.35+Math.sin(t*1.4+i)*.3);f.position.y=1.8+Math.sin(t*.6+i)*.35;});return sky;
 }};
}
