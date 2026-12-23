// The village is assembled from thousands of small parts. Join everything that never moves
// into a handful of meshes. Nodes marked userData.dynamic keep their own transform, and their
// still parts are joined inside them.
export function bake(THREE,root){
 const plain=m=>m.isMeshStandardMaterial&&!m.map&&!m.transparent&&m.emissive.getHex()===0||m.isMeshBasicMaterial&&!m.map&&!m.transparent||m.isLineBasicMaterial;
 const key=(o,m)=>[o.isMesh?'mesh':'line',plain(m)?[m.type,m.side,m.opacity,m.roughness,m.transparent].join():m.uuid,o.castShadow,o.receiveShadow].join('|');
 const point=new THREE.Vector3(),normal=new THREE.Matrix3(),inverse=new THREE.Matrix4(),local=new THREE.Matrix4();
 let before=0,after=0;
 function bakeNode(node){
  node.updateWorldMatrix(true,true);inverse.copy(node.matrixWorld).invert();
  const batches=new Map(),inner=[],spent=[];
  (function walk(parent){for(const o of [...parent.children]){
   if(o.userData.keep)continue;
   if(o.userData.dynamic){inner.push(o);continue;}
   walk(o);
   if(!(o.isMesh||o.isLine)||o.isInstancedMesh||Array.isArray(o.material)||!o.visible||(o.isMesh&&(o.material.transparent||o.material.map)))continue;
   const k=key(o,o.material);if(!batches.has(k))batches.set(k,[]);batches.get(k).push(o);spent.push(o);
  }})(node);
  for(const list of batches.values()){
   const first=list[0],isMesh=first.isMesh,coloured=plain(first.material),position=[],normals=[],colors=[];
   for(const o of list){
    const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,index=g.index,c=o.material.color;
    local.multiplyMatrices(inverse,o.matrixWorld);normal.getNormalMatrix(local);
    const add=i=>{point.fromBufferAttribute(p,i).applyMatrix4(local);position.push(point.x,point.y,point.z);if(isMesh){point.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();normals.push(point.x,point.y,point.z);}if(coloured)colors.push(c.r,c.g,c.b);};
    const total=index?index.count:p.count,at=i=>index?index.getX(i):i;
    if(o.isLine&&!o.isLineSegments)for(let i=0;i<total-1;i++){add(at(i));add(at(i+1));}
    else for(let i=0;i<total;i++)add(at(i));
   }
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
   if(isMesh)geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
   let material=first.material;
   if(coloured){geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));material=material.clone();material.color.set('#ffffff');material.vertexColors=true;}
   const merged=isMesh?new THREE.Mesh(geometry,material):new THREE.LineSegments(geometry,material);
   merged.castShadow=first.castShadow;merged.receiveShadow=first.receiveShadow;merged.userData.baked=true;node.add(merged);after++;
  }
  before+=spent.length;
  for(const o of spent){for(const child of [...o.children])if(!spent.includes(child))node.attach(child);o.removeFromParent();}
  (function prune(parent){for(const o of [...parent.children]){if(o.userData.dynamic||o.userData.baked||o.userData.keep)continue;prune(o);if(o.type==='Group'&&!o.children.length)o.removeFromParent();}})(node);
  inner.forEach(bakeNode);
 }
 bakeNode(root);return{before,after};
}
