import * as THREE from 'three';

const slotX=.78, slotZ=-.66, slotTop=.96;
const halfWidth=.70, slotKey=-.21, keyHalfWidth=.07;
export const memoryLift=.68;

export function makeMemorySlot(kit,board,module){
 const {box,group,mesh}=kit;
 const plastic=new THREE.MeshStandardMaterial({color:0x151f26,roughness:.72});
 const latchMaterial=new THREE.MeshStandardMaterial({color:0xe6dcc0,roughness:.72});
 const pcb=new THREE.MeshStandardMaterial({color:0x246e59,roughness:.68});
 const slotLength=halfWidth*2+.05;
 for(const side of [-1,1]){
  box(board,[slotX,.902,slotZ+side*.078],[slotLength,.116,.048],plastic);
 }
 box(board,[slotX+slotKey,.975,slotZ],[.105,.075,.16],latchMaterial);
 const latches=[-1,1].map(side=>{
  const x=slotX+side*(halfWidth+.025);
  box(board,[x,.891,slotZ],[.17,.085,.23],plastic);
  const hinge=group(board,[x,.923,slotZ]);
  box(hinge,[0,.131,0],[.104,.262,.19],latchMaterial);
  box(hinge,[-side*.067,.242,0],[.15,.095,.21],latchMaterial);
  box(hinge,[side*.027,.279,0],[.16,.038,.23],latchMaterial);
  hinge.rotation.z=-side*.64;
  return {hinge,side};
 });

 const outline=[
  [-halfWidth,0],[slotKey-keyHalfWidth,0],[slotKey-keyHalfWidth,.109],
  [slotKey+keyHalfWidth,.109],[slotKey+keyHalfWidth,0],[halfWidth,0],
  [halfWidth,.385],[halfWidth-.075,.455],[-halfWidth+.075,.455],[-halfWidth,.385]
 ].map(([x,y])=>new THREE.Vector2(x,y));
 const cardGeometry=new THREE.ExtrudeGeometry(new THREE.Shape(outline),{depth:.07,bevelEnabled:false});
 mesh(module,cardGeometry,pcb,[slotX,slotTop-.052,slotZ-.035]);
 for(const face of [-1,1]){
  for(let i=0;i<24;i++){
   const x=-.65+i*.0565;
   if(Math.abs(x-slotKey)<keyHalfWidth+.013)continue;
   box(module,[slotX+x,slotTop-.01,slotZ+face*.038],[.032,.079,.014],'brass');
  }
 }
 for(let i=0;i<8;i++){
  box(module,[slotX-.56+i*.16,slotTop+.187,slotZ+.052],[.117,.19,.037],'black');
 }
 box(module,[slotX+.12,slotTop+.369,slotZ+.039],[.78,.057,.009],latchMaterial);

 return {
  focus:new THREE.Vector3(slotX,slotTop+.42,slotZ),
  setLatches(left,right=left){
   const amounts=[left,right];
   latches.forEach(({hinge,side},index)=>{hinge.rotation.z=-side*.64*(1-amounts[index]);});
  }
 };
}
