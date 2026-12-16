import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Only the loose copies are rigid. Keep hinges and clips on the actual assembly independent.
function batchLooseCopy(object,owned,local=false){
 object.updateMatrixWorld(true);
 const groups=new Map();
 const collect=mesh=>{
  if(local&&(!mesh.visible||mesh.name||mesh.userData.omitFromPlacementGuide||mesh.userData.noDrawing))return;
  if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.children.length||Array.isArray(mesh.material)||mesh.material.transparent||mesh.morphTargetInfluences)return;
  const geo=mesh.geometry;
  const key=[mesh.material.uuid,mesh.castShadow,mesh.receiveShadow,!!geo.index,Object.keys(geo.attributes).sort().join('/')].join(':');
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(mesh);
 };
 if(local)object.children.forEach(collect);
 else object.traverseVisible(collect);
 for(const meshes of groups.values()){
  if(meshes.length<2)continue;
  const pieces=meshes.map(m=>m.geometry.clone().applyMatrix4(local?m.matrix:m.matrixWorld));
  const merged=mergeGeometries(pieces,false);
  for(const geo of pieces)geo.dispose();
  if(!merged)continue;
  const first=meshes[0],batch=new THREE.Mesh(merged,first.material);
  batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
  for(const m of meshes)m.removeFromParent();
  if(local)batch.userData.piece=first.userData.piece;
  else owned.add(merged);
  object.add(batch);
 }
}
// Siblings share the same pivot. Never bake hinges, fans or morphing cables into the board.
export function batchAssembly(root){
 const groups=[];
 root.traverse(node=>{if(node.isGroup&&node.children.length>1)groups.push(node)});
 for(const group of groups)batchLooseCopy(group,null,true);
}
import {benchExtent,largePartSpots,smallPartSpots} from './workbench-layout.mjs';
import {roomSize} from './room-shell.mjs';
import {shuffle} from './assembly-model.mjs';

const clamp=THREE.MathUtils.clamp;
const rejectionDuration=340;
export const isPortraitBench=aspect=>aspect<.76;

export function benchCameraPose(aspect,fov,azimuth){
 const target=new THREE.Vector3(0,.54,.24);
 const portrait=isPortraitBench(aspect);
 const direction=(portrait?new THREE.Vector3(-1,4.15,.24):new THREE.Vector3(-.035,4.2,1)).normalize();
 if(azimuth!==undefined){
  const radius=Math.hypot(direction.x,direction.z);
  direction.x=radius*Math.sin(azimuth);direction.z=radius*Math.cos(azimuth);
 }
 const right=new THREE.Vector3(0,1,0).cross(direction).normalize();
 const up=direction.clone().cross(right);
 const distance=(roomSize.ceiling-.38-target.y)/direction.y;
 let frame=Math.tan(THREE.MathUtils.degToRad(fov*.5));
 const halfWidth=portrait?7.46:benchExtent.right-.2;
 for(const x of [-halfWidth,halfWidth])for(const z of [-4.12,4.66]){
  const y=1;
  const relative=new THREE.Vector3(x,y,z).sub(target);
  const depth=distance-relative.dot(direction);
  frame=Math.max(frame,Math.abs(relative.dot(right))/(depth*aspect*.91),Math.abs(relative.dot(up))/(depth*.78));
 }
 return {target,position:target.clone().addScaledVector(direction,distance),fov:THREE.MathUtils.radToDeg(2*Math.atan(frame))};
}

export function makeBenchParts(){
 const root=new THREE.Group(),items=new Map();
 const owned=new Set();
 // A diffuse pool of light on the wood, behind the actual part silhouette
 const pixels=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
  const radius=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
  pixels.set([255,255,255,Math.round(255*(1-THREE.MathUtils.smoothstep(radius,.18,1)))],i*4);
 }
 const glow=new THREE.DataTexture(pixels,64,64);
 glow.magFilter=glow.minFilter=THREE.LinearFilter;glow.needsUpdate=true;
 const hint=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
  map:glow,color:0xffb644,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false
 }));
 hint.rotation.x=-Math.PI/2;hint.visible=false;
 let target=null;
 function illuminate(now,reduced){
  if(!target)return null;
  const pulse=reduced ? .7 : .5+.5*Math.cos(now*.0038);
  hint.position.x=target.rest.x;
  hint.material.opacity=.32+.34*pulse;
  target.placement.position.y=target.rest.y+(reduced?0:.045+.075*pulse);
  return target.placement;
 }
 // Soft desk shadows share one draw call and stay out of picking and outlines
 const mask=new Uint8Array(64*64);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const d=Math.hypot(Math.max(0,Math.abs(x-31.5)-18),Math.max(0,Math.abs(y-31.5)-18));
  mask[y*64+x]=255*(1-THREE.MathUtils.smoothstep(d,1,14));
 }
 const map=new THREE.DataTexture(mask,64,64,THREE.RedFormat);
 map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
 const contacts=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
  new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{mask:{value:map}},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform sampler2D mask;void main(){gl_FragColor=vec4(.047,.021,.036,.36*texture2D(mask,v).r);}'}),16);
 contacts.frustumCulled=false;
 const matrix=new THREE.Matrix4();
 function syncContacts(){
  let n=0;
  for(const {placement,rest,foot} of items.values()){
   if(!placement.visible||placement.position.y>rest.y+.13)continue;
   contacts.setMatrixAt(n++,matrix.makeScale(foot.x*1.25+.07,1,foot.z*1.25+.07).setPosition(rest.x,rest.y-.021,rest.z));
  }
  contacts.count=n;contacts.instanceMatrix.needsUpdate=true;
 }
 function load(order){
  for(const geometry of owned)geometry.dispose();
  owned.clear();root.clear();items.clear();
  const largeIds=['bezel','display'];
  const crtSpot=largePartSpots[Math.random()<.5?0:1];
  const large=shuffle(largePartSpots.filter(spot=>spot!==crtSpot));
  const [bx,bz]=large.pop();
  const stack=[Math.sign(bx)*4.16,Math.sign(bz)*2.34];
  const small=shuffle(smallPartSpots);
  // Land the lid first so the board can rest on it without another desk slot
  const priority={lid:2,board:1};
  const loose=order.filter(part=>part.id!=='chassis');
  loose.sort((a,b)=>(priority[b.id]||0)-(priority[a.id]||0));
  loose.forEach((part,index)=>{
   const [x,z]=['board','lid'].includes(part.id)?stack:part.id==='crt'?crtSpot:part.id==='keyboard'?[0,3.77]:
    largeIds.includes(part.id)?large.pop():small.pop();
   const object=part.obj.clone(true);
   object.visible=true;object.position.set(0,0,0);
   object.rotation.set(0,0,0);
   batchLooseCopy(object,owned);
   if(['board','lid','ssd'].includes(part.id))object.rotation.y=Math.PI/2;
   if(['bezel','crt','display','ram'].includes(part.id))object.rotation.set(-Math.PI/2,Math.PI/2,0,'YXZ');
   if(part.id==='gpu')object.rotation.z=-Math.PI/2;
   object.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(object);
   const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
   object.position.set(-center.x,-bounds.min.y,-center.z);
   const placement=new THREE.Group();
   placement.add(object);root.add(placement);
   const rest=new THREE.Vector3(x,part.id==='board' ? .202 : .026,z);
   placement.position.copy(rest);
   const hit=new THREE.Box3().setFromCenterAndSize(
    new THREE.Vector3(x,rest.y+size.y*.5,z),
    new THREE.Vector3(Math.max(.86,size.x+.12),Math.max(.28,size.y+.10),Math.max(.86,size.z+.12))
   );
   const heavy=['crt','board','lid','power','keyboard'].includes(part.id);
   items.set(part.id,{foot:size,heavy,part,placement,rest,hit,index,deskX:x,rejectedAt:null});
  });
  root.add(hint,contacts);contacts.count=0;hint.visible=false;target=null;
 }
 function setPortrait(portrait){
  for(const item of items.values()){
   if(Math.abs(item.deskX)<7)continue;
   const x=portrait?Math.sign(item.deskX)*6.51:item.deskX;
   const change=x-item.rest.x;
   item.rest.x=x;item.hit.min.x+=change;item.hit.max.x+=change;
   item.placement.position.x+=change;
  }
 }
 function unpack(time){
  root.visible=true;
  let landed=false;
  for(const item of items.values()){
   const start=item.part.id==='lid'?690:765+item.index*49;
   const flight=item.heavy?415:485;
   const t=clamp((time-start)/flight,0,1);
   const settle=clamp((time-start-flight)/98,0,1);
   const bounce=Math.sin(Math.PI*settle)*(item.heavy?.035:.09);
   if(item.heavy&&t===1)landed=true;
   const eased=t*t*(3-2*t);
   item.placement.visible=time>=start;
   item.placement.position.set(
    item.rest.x*eased,
    THREE.MathUtils.lerp(1.88,item.rest.y,eased)+Math.sin(Math.PI*t)*(item.heavy?.46:.84)+bounce,
    item.rest.z*eased
   );
  }
  syncContacts();return landed;
 }
 function show(visible,dragged,hintId){
  root.visible=visible;
  for(const {part,placement,rest} of items.values()){
   placement.position.copy(rest);
   placement.visible=!part.installed&&part!==dragged;
  }
  syncContacts();
  const hinted=items.get(hintId);
  hint.visible=!!(visible&&hinted?.placement.visible);
  target=hint.visible?hinted:null;
  if(hint.visible){
   hint.position.set(hinted.rest.x,hinted.rest.y-.008,hinted.rest.z);
   const size=hinted.hit.getSize(new THREE.Vector3());
   hint.scale.set(size.x*1.35+.85,size.z*1.35+.85,1);
  }
 }
 function pick(ray,touchRadius=0){
  if(!root.visible)return null;
  let winner=null,distance=Infinity,nearby=null,nearest=touchRadius*touchRadius;
  const point=new THREE.Vector3(),center=new THREE.Vector3();
  for(const {part,placement,hit} of items.values()){
   if(!placement.visible||part.id==='lid'&&!items.get('board').part.installed)continue;
   const bounds=target?.placement===placement?hit.clone().translate(new THREE.Vector3(0,placement.position.y-target.rest.y,0)):hit;
   if(ray.intersectBox(bounds,point)){
    const depth=point.distanceToSquared(ray.origin);
    if(depth<distance){winner=part;distance=depth;}
   }else if(touchRadius){
    const depth=hit.getCenter(center).sub(ray.origin).dot(ray.direction);
    if(depth<=0)continue;
    center.addScaledVector(ray.direction,-depth);
    const offset=center.lengthSq()/(depth*depth);
    if(offset<nearest){nearby=part;nearest=offset;}
   }
  }
  return winner||nearby;
 }
 function reject(part,now){
  const item=items.get(part.id);
  if(root.visible&&item?.placement.visible)item.rejectedAt=now;
 }
 function animateRejections(now,reducedMotion){
  let active=false;
  for(const item of items.values()){
   if(item.rejectedAt===null)continue;
   const {placement,rest}=item;
   const t=clamp((now-item.rejectedAt)/rejectionDuration,0,1);
   if(t===1||reducedMotion||!root.visible||!placement.visible){
    item.rejectedAt=null;
    placement.position.x=rest.x;
    placement.rotation.y=0;
    continue;
   }
   const wave=Math.sin(t*Math.PI*7)*(1-t)**2;
   placement.position.x=rest.x+wave*.15;
   placement.rotation.y=wave*.07;
   active=true;
  }
  return active;
 }
 function objectFor(part){
  const placement=items.get(part.id)?.placement;
  return root.visible&&placement?.visible?placement:null;
 }
 return {root,load,illuminate,setPortrait,unpack,show,pick,objectFor,reject,animateRejections};
}
