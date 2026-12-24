// Loads the packed lane and players. Files are deflated, so the whole game is a small download.
import {BufferAttribute,BufferGeometry,GLTFLoader,MeshStandardMaterial,Color} from '../vendor/three.js?v=fbdbd1ff';
async function unpack(url,onBytes){
 const response=await fetch(url);if(!response.ok)throw Error(`${url}: ${response.status}`);
 const reader=response.body.getReader(),chunks=[];for(;;){const{done,value}=await reader.read();if(done)break;chunks.push(value);onBytes(value.length);}
 return new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
}
export function readLane(buffer){
 const size=new DataView(buffer).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size))),base=4+size+((4-(4+size)%4)%4),materials=new Map(),groups=[];
 for(const g of head.groups){
  const packed=new Uint16Array(buffer,base+g.pos,g.verts*3),small=new Int8Array(buffer,base+g.normal,g.verts*3),pos=new Float32Array(g.verts*3),normal=new Float32Array(g.verts*3);
  for(let i=0;i<pos.length;i++){pos[i]=g.min[i%3]+packed[i]/65535*g.size[i%3];normal[i]=small[i]/127;}
  const geometry=new BufferGeometry();geometry.setAttribute('position',new BufferAttribute(pos,3));geometry.setAttribute('normal',new BufferAttribute(normal,3));
  geometry.setIndex(new BufferAttribute(g.wide?new Uint32Array(buffer.slice(base+g.index,base+g.index+g.count*4)):new Uint16Array(buffer.slice(base+g.index,base+g.index+g.count*2)),1));
  if(!materials.has(g.material)){const m=new MeshStandardMaterial({color:new Color().setRGB(...g.color),roughness:g.rough});m.name=g.material;materials.set(g.material,m);}
  groups.push({name:g.name,pivot:g.pivot,geometry,material:materials.get(g.material)});
 }
 return{groups,materials};
}
export async function loadAssets(onProgress=()=>{}){
 const total=1.46e6;let got=0;const add=n=>{got+=n;onProgress(Math.min(.97,got/total));};
 const[lane,players]=await Promise.all([unpack('./public/assets/lane.bin?v=fbdbd1ff',add),unpack('./public/assets/players.bin?v=fbdbd1ff',add)]);
 const gltf=await new GLTFLoader().parseAsync(players,'');onProgress(1);return{lane:readLane(lane),people:gltf};
}
