import * as THREE from 'three';

const x=-1.05,y=.966,z=.48;
const screwOffset=1.34,entryAngle=.42,entryGap=.20;

export function makeM2Ssd(kit,board,card){
 const {box,cyl,group,mesh}=kit;
 const plastic=new THREE.MeshStandardMaterial({color:0x1d2831,roughness:.65});
 const green=new THREE.MeshStandardMaterial({color:0x427b85,roughness:.65});
 const slotCut=new THREE.MeshStandardMaterial({color:0x18202b,roughness:.72});
 const pivot=new THREE.Vector3(x,y,z);

 box(board,[x-.09,.897,z],[.26,.105,.43],plastic);
 box(board,[x-.098,1.005,z],[.244,.053,.43],plastic);
 box(board,[x-.023,.949,z+.085],[.14,.074,.044],plastic);
 for(const side of [-1,1])box(board,[x-.061,.949,z+side*.183],[.21,.091,.058],plastic);
 cyl(board,[x+screwOffset,.889,z],.085,.106,'brass','y',.085,20);
 cyl(board,[x+screwOffset,.942,z],.027,.007,slotCut,'y',.027,16);

 const outline=[
  [-.059,-.164],[1.405,-.164],[1.437,-.117],[1.437,.117],[1.405,.164],
  [-.059,.164],[-.059,.106],[.079,.106],[.079,.064],[-.059,.064]
 ].map(([px,pz])=>new THREE.Vector2(px,pz));
 const shape=new THREE.Shape(outline),hole=new THREE.Path();
 hole.absarc(screwOffset,0,.053,0,Math.PI*2,true);
 shape.holes.push(hole);
 const pcb=mesh(card,new THREE.ExtrudeGeometry(shape,{depth:.034,bevelEnabled:false,curveSegments:12}),green,[x,y,z]);
 pcb.rotation.x=Math.PI/2;
 for(let i=0;i<15;i++){
  const contactZ=-.149+i*.021;
  if(contactZ>.053&&contactZ<.117)continue;
  box(card,[x+.005,y+.003,z+contactZ],[.089,.007,.012],'brass');
 }
 for(const [chip,length] of [[.33,.27],[.81,.48]]){
  box(card,[x+chip,y+.030,z],[length,.056,.222],'black');
  box(card,[x+chip,y+.060,z],[length*.72,.006,.072],'steel');
 }
 box(card,[x+1.12,y+.015,z-.091],[.134,.024,.044],'ivory');
 const rim=mesh(card,new THREE.RingGeometry(.055,.078,20),new THREE.MeshStandardMaterial({color:0xd9b570}),[x+screwOffset,y+.002,z]);
 rim.rotation.x=-Math.PI/2;

 const screw=group(board,[x+screwOffset,y+.023,z]);
 screw.name='m2-screw';
 cyl(screw,[0,-.045,0],.028,.078,'steel','y',.028,16);
 cyl(screw,[0,0,0],.068,.046,'bright','y',.068,20);
 box(screw,[0,.0235,0],[.087,.004,.014],slotCut);
 box(screw,[0,.0235,0],[.014,.004,.087],slotCut);
 screw.visible=false;

 return {
  pivot,
  focus:new THREE.Vector3(x+.64,y+.24,z),
  hitBounds:new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x+.70,y,z),new THREE.Vector3(1.55,.18,.36)),
  place(object,home,inserted,lowered){
   const tilt=entryAngle*(1-lowered);
   const gap=entryGap*(1-inserted);
   object.rotation.z=tilt;
   object.position.copy(home);
   object.position.x+=Math.cos(tilt)*gap;
   object.position.y+=Math.sin(tilt)*gap;
  },
  turnScrew(amount,visible){
   screw.visible=visible;
   screw.position.y=y+.023+.25*(1-amount);
   screw.rotation.y=amount*Math.PI*3;
  }
 };
}
