import * as THREE from 'three';

const x=-.53,z=-.38,top=.985;
export const cpuLift=.54;

export function makeCpuSocket(kit,board,chip){
 const {box,group,mesh,rod}=kit;
 const gold=new THREE.MeshBasicMaterial({color:0xffc96d,side:THREE.DoubleSide});
 function mark(parent,mx,y,mz,size){
  const triangle=new THREE.Shape();
  triangle.moveTo(0,0);
  triangle.lineTo(size,0);
  triangle.lineTo(0,-size);
  triangle.closePath();
  const marker=mesh(parent,new THREE.ShapeGeometry(triangle),gold,[mx,y,mz]);
  marker.rotation.x=-Math.PI/2;
  return marker;
 }
 box(board,[x,.872,z],[1.08,.076,1.08],'black');
 box(board,[x,.918,z],[.79,.02,.79],'brass');
 for(const side of [-1,1]){
  box(board,[x+side*.478,.942,z],[.12,.105,1.07],'steel');
  box(board,[x,.942,z+side*.478],[.84,.105,.12],'steel');
 }
 mark(board,x-.48,1.001,z-.48,.16);

 const hinge=group(board,[x+.55,1.014,z-.49]);
 rod(hinge,[-.11,0,0],[.035,0,0],.035,'dark');
 rod(hinge,[.035,0,0],[.035,0,.99],.028,'bright');
 rod(hinge,[.035,0,.99],[-.135,0,1.035],.033,'bright');
 box(board,[x+.47,1.007,z+.5],[.17,.071,.11],'dark');
 hinge.rotation.x=-1.24;

 box(chip,[x,top,z],[.77,.066,.77],'teal');
 box(chip,[x+.035,top+.071,z+.035],[.59,.094,.59],'bright');
 mark(chip,x-.369,top+.034,z-.369,.135);

 return {
  chipCenter:new THREE.Vector3(x,top,z),
  focus:new THREE.Vector3(x,top+.42,z),
  setLever(amount){hinge.rotation.x=-1.24*(1-amount);}
 };
}
