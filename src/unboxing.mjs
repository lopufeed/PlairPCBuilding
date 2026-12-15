import * as THREE from 'three';

const width=5.1,depth=3.65,rim=1.30,matSurface=.013;
export const openBoxDuration=2000;

const ease=t=>t*t*(3-2*t);
const phase=(time,start,end)=>ease(THREE.MathUtils.clamp((time-start)/(end-start),0,1));

export function makeUnboxing(){
 const root=new THREE.Group(),box=new THREE.Group(),payload=new THREE.Group();
 root.add(box,payload);
 const kraft=new THREE.MeshStandardMaterial({color:0xb8874e,roughness:.96,emissive:0xf4b364,emissiveIntensity:.035});
 const amber=new THREE.Color(0xf4b364),gold=new THREE.Color(0xffcc79);
 const inside=new THREE.MeshStandardMaterial({color:0x9b6b3d,roughness:1});
 const paper=new THREE.MeshStandardMaterial({color:0xdec89e,roughness:1});
 const ink=new THREE.MeshStandardMaterial({color:0x64503b,roughness:1});
 const pack=new THREE.MeshStandardMaterial({color:0xb4a487,roughness:1});
 const geometry=new THREE.BoxGeometry(1,1,1);
 const piece=(parent,material,x,y,z,w,h,d)=>{
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  return mesh;
 };

 // Start the walls at the top of the base so their outer faces never overlap
 const baseHeight=.13,wallHeight=rim-baseHeight,wallY=baseHeight+wallHeight/2;
 piece(box,inside,0,baseHeight/2,0,width,baseHeight,depth);
 for(const side of [-1,1]){
  piece(box,kraft,side*(width/2-.055),wallY,0,.11,wallHeight,depth);
  piece(box,kraft,0,wallY,side*(depth/2-.055),width-.22,wallHeight,.11);
  piece(box,pack,side*(width/2-.38),.25,0,.46,.24,depth-.44);
 }
 const ends=[-1,1].map(side=>{
  const hinge=new THREE.Group();box.add(hinge);hinge.position.set(side*(width/2-.06),rim,0);
  piece(hinge,inside,-side*.54,0,0,1.08,.06,depth-.13);
  return {hinge,side};
 });
 const lids=[-1,1].map(side=>{
  const hinge=new THREE.Group();box.add(hinge);hinge.position.set(0,rim+.04,side*(depth/2-.06));
  piece(hinge,kraft,0,0,-side*(depth/4-.028),width-.04,.075,depth/2-.035);
  piece(hinge,paper,0,.043,-side*(depth/2-.13),width-.14,.018,.19);
  return {hinge,side};
 });
 // One printed surface per flap, including the shipping label and handling marks
 function printFlap(hinge,z,draw){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=300;
  const c=canvas.getContext('2d');draw(c);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const decal=new THREE.Mesh(new THREE.PlaneGeometry(4.8,1.406),new THREE.MeshStandardMaterial({map,roughness:1,alphaTest:.42}));
  decal.rotation.x=-Math.PI/2;decal.position.set(0,.044,z);decal.receiveShadow=true;hinge.add(decal);
 }
 printFlap(lids[0].hinge,.86,c=>{
  const navy='#303444';c.lineJoin='round';c.lineWidth=12;c.strokeStyle=navy;
  for(const x of [70,670]){
   c.fillStyle='#336766';c.fillRect(x,119,284,24);
   c.fillStyle='#b95236';c.fillRect(x,151,284,11);
  }
  c.beginPath();c.roundRect(394,39,236,174,24);c.stroke();
  c.fillStyle=navy;c.beginPath();c.roundRect(415,60,194,116,17);c.fill();
  c.fillRect(478,213,68,25);c.fillRect(430,238,164,13);c.fillRect(420,188,42,10);
  c.fillStyle='#f8cb76';c.fill(new Path2D('M512 71 L474 127 H509 L495 168 L552 106 H523 L541 71Z'));
  c.fillStyle='#b95236';c.beginPath();c.arc(596,194,8,0,Math.PI*2);c.fill();
 });
 printFlap(lids[1].hinge,-.84,c=>{
  c.translate(90,65);c.rotate(-.045);c.fillStyle='#f6e5bb';c.fillRect(0,0,275,166);
  c.fillStyle='#483936';for(let i=0;i<27;i++)c.fillRect(20+i*8.8,22,2+(i*7%5),62);
  for(let i=0;i<3;i++)c.fillRect(20,103+i*15,166-25*i,5);
  c.resetTransform();c.fillStyle='#68432e';c.fillRect(846,224,132,9);
  for(const x of [880,942]){c.fillRect(x-7,145,14,66);c.beginPath();c.moveTo(x,110);c.lineTo(x-26,151);c.lineTo(x+26,151);c.fill()}
 });
 piece(box,paper,1.58,.65,depth/2+.006,.64,.20,.014);
 piece(box,ink,1.58,.65,depth/2+.016,.47,.055,.01);

 function animate(time){
  const opens=phase(time,55,575),folds=phase(time,165,640);
  for(const {hinge,side} of lids)hinge.rotation.x=side*opens*1.93;
  for(const {hinge,side} of ends)hinge.rotation.z=-side*folds*1.55;
  const rise=phase(time,510,1180),clear=phase(time,1080,1520);
  payload.visible=time>=510;
  const land=phase(time,1290,1900);
  payload.position.y=matSurface+(.23+rise*1.76)*(1-land);
  payload.rotation.y=-.09*rise*(1-land);
  box.position.z=clear*8.15;
  box.position.y=matSurface+clear*.74;
  box.visible=time<1520;
 }
 function load(object){
  payload.clear();
  object.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(object);
  const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  const scale=Math.min(1,4.14/Math.max(size.x,.01),2.9/Math.max(size.z,.01),.98/Math.max(size.y,.01));
  object.scale.multiplyScalar(scale);
  object.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  payload.add(object);
 }
 animate(0);
 function glow(closed,hovered,now,reducedMotion){
  const pulse=closed ? (hovered ? 1 : reducedMotion ? .44 : (1-Math.cos(now/2200*Math.PI*2))*.5) : 0;
  kraft.emissive.copy(amber).lerp(gold,pulse);
  kraft.emissiveIntensity=closed ? .10+.33*pulse : .035;
  return pulse;
 }
 return {root,box,animate,load,glow};
}
