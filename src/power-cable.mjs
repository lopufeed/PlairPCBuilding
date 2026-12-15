import * as THREE from 'three';

const x=1.60,z=-.20,plugY=1.17;
export const powerCableLift=.43;

export function makePowerCable(kit,board,supply,module){
 const {box,group,mesh}=kit;
 const plastic=new THREE.MeshStandardMaterial({color:0x18202b,roughness:.72});
 const plugMaterial=new THREE.MeshStandardMaterial({color:0xd9d4bd,roughness:.63});
 const clipMaterial=new THREE.MeshStandardMaterial({color:0xe69648,roughness:.62});
 const gold=new THREE.MeshStandardMaterial({color:0xc2a06b,metalness:.58,roughness:.37});

 box(supply,[1.825,1.055,.43],[.075,.18,.25],plastic);
 box(board,[x,.865,z],[.28,.057,.65],plastic);
 for(const side of [-1,1]){
  box(board,[x+side*.124,.954,z],[.052,.133,.65],plastic);
  box(board,[x,.954,z+side*.303],[.24,.133,.045],plastic);
  for(let pin=0;pin<12;pin++)box(board,[x+side*.05,.92,z-.258+pin*.047],[.020,.071,.019],gold);
 }
 box(board,[x+.156,.985,z],[.062,.056,.135],clipMaterial);

 const plug=group(module,[x,plugY,z]);
 box(plug,[0,-.061,0],[.197,.168,.56],plugMaterial);
 box(plug,[0,.065,0],[.234,.109,.578],plugMaterial);
 for(let ridge=0;ridge<4;ridge++)box(plug,[0,.101,-.19+ridge*.125],[.247,.05,.042],plugMaterial);
 const clip=group(plug,[.129,.085,0]);
 box(clip,[.018,-.13,0],[.058,.285,.12],clipMaterial);
 box(clip,[-.011,-.272,0],[.106,.054,.13],clipMaterial);
 clip.rotation.z=.27;

 const wires=[];
 for(const [offset,color] of [[-.052,0x9e593b],[0,0x262d37],[.052,0xb38b4f]]){
  const path=[
   [1.85,1.055,.43+offset],[2.015,1.22,.41+offset],
   [1.96,1.48,.20+offset],[1.76,1.51,-.08+offset],[x,1.293,z+offset]
  ];
  const makeTube=amount=>{
   const points=path.map(([px,py,pz],i)=>new THREE.Vector3(px,py-powerCableLift*amount*[1,1,.75,.30,0][i],pz));
   return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),28,.025,7,false);
  };
  const base=makeTube(0),raised=makeTube(1);
  base.morphAttributes.position=[raised.attributes.position.clone()];
  base.morphAttributes.normal=[raised.attributes.normal.clone()];
  raised.dispose();
  const wire=mesh(module,base,new THREE.MeshStandardMaterial({color,roughness:.8}));
  wire.name='power-wire';
  wire.userData.omitFromPlacementGuide=true;
  wires.push(wire);
 }

 const anchor=new THREE.Vector3(x,plugY,z);
 return {
  hitBounds:new THREE.Box3().setFromCenterAndSize(anchor,new THREE.Vector3(.32,.33,.66)),
  focus:new THREE.Vector3(x+.08,plugY+.17,z),
  setHeight(amount){for(const wire of wires)wire.morphTargetInfluences[0]=amount;},
  setClip(amount){clip.rotation.z=.27*(1-amount);}
 };
}
