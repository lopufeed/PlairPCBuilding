import * as THREE from 'three';

export const coolerLift=.58;

export function makeCpuCooler(kit,board,cooler,chipCenter){
 const {box,cyl,group}=kit;
 const {x,y,z}=chipCenter;
 const contactY=y+.118,mount=.585;
 const clipMaterial=new THREE.MeshStandardMaterial({color:0xe9a856,roughness:.65});
 const dark=new THREE.MeshStandardMaterial({color:0x28323a,roughness:.75});

 box(cooler,[x,contactY+.044,z],[.93,.088,.85],'dark');
 for(let i=0;i<11;i++)box(cooler,[x-.4+i*.08,contactY+.211,z],[.027,.255,.82],'steel');
 for(const side of [-1,1]){
  box(cooler,[x+side*.412,contactY+.367,z],[.07,.06,.82],dark);
  box(cooler,[x,contactY+.367,z+side*.378],[.83,.06,.069],dark);
 }
 const fan=group(cooler,[x,contactY+.395,z]);
 cyl(fan,[0,0,0],.115,.067,dark);
 for(let i=0;i<7;i++){
  const blade=group(fan);
  blade.rotation.y=i*Math.PI*2/7;
  const paddle=box(blade,[.216,0,0],[.252,.033,.081],dark);
  paddle.rotation.y=.4;
 }
 cyl(fan,[0,.034,0],.055,.009,'ivory');

 const clips=[-1,1].map(side=>{
  box(board,[x,y-.095,z+side*mount],[.30,.106,.23],dark);
  box(board,[x,y-.023,z+side*(mount+.04)],[.25,.04,.083],clipMaterial);
  box(cooler,[x,contactY+.113,z+side*.465],[.245,.085,.29],dark);
  const hinge=group(cooler,[x,contactY+.104,z+side*(mount+.057)]);
  cyl(hinge,[0,0,0],.042,.26,clipMaterial,'x');
  box(hinge,[0,-.139,0],[.192,.287,.067],clipMaterial);
  box(hinge,[0,-.265,-side*.055],[.205,.047,.165],clipMaterial);
  hinge.rotation.x=-side*.64;
  return {hinge,side};
 });

 const anchor=new THREE.Vector3(x,contactY+.21,z);
 return {
  focus:new THREE.Vector3(x,contactY+.38,z),
  hitBounds:new THREE.Box3().setFromCenterAndSize(anchor,new THREE.Vector3(.98,.47,1.34)),
  setClips(amount){for(const {hinge,side} of clips)hinge.rotation.x=-side*.64*(1-amount);},
  turnFan(angle){fan.rotation.y=-angle*6;}
 };
}
