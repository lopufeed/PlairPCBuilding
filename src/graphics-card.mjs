import * as THREE from 'three';

export const graphicsCardLift=.54;

export function makeGraphicsCard(kit,board,card){
 const {box,cyl,group}=kit;
 const x=-1.52,slotZ=-.44,slotTop=.954;
 const keyZ=-.96;
 const slotMaterial=new THREE.MeshStandardMaterial({color:0x151d27,roughness:.65});
 const latchMaterial=new THREE.MeshStandardMaterial({color:0xe79847,roughness:.65});

 box(board,[x,.867,slotZ],[.15,.064,1.58],slotMaterial);
 for(const side of [-1,1])box(board,[x+side*.059,.924,slotZ],[.044,.096,1.58],slotMaterial);
 box(board,[x,.930,keyZ],[.115,.086,.084],slotMaterial);
 box(board,[x,.913,.362],[.16,.11,.14],slotMaterial);
 const latch=group(board,[x,.907,.382]);
 cyl(latch,[0,0,0],.039,.158,slotMaterial,'x');
 box(latch,[0,.058,.024],[.116,.132,.07],latchMaterial);
 box(latch,[0,.119,-.031],[.122,.053,.147],latchMaterial);
 latch.rotation.x=.83;

 const bodyY=1.204;
 box(card,[x,bodyY,slotZ-.04],[.073,.448,1.77],'teal');
 for(const [from,to] of [[-1.205,keyZ-.054],[keyZ+.054,.286]]){
  box(card,[x,.966,(from+to)/2],[.061,.132,to-from],'teal');
  for(let contact=from+.022;contact<to-.014;contact+=.04){
   for(const side of [-1,1])box(card,[x+side*.033,.952,contact],[.009,.095,.023],'brass');
  }
 }
 box(card,[x,.957,.336],[.063,.084,.072],'teal');
 box(card,[x-.113,bodyY,slotZ-.08],[.174,.365,1.43],'dark');
 for(let i=0;i<6;i++)box(card,[x-.211,bodyY,-.92+i*.055],[.021,.285,.022],'steel');
 cyl(card,[x-.213,bodyY,-.35],.146,.041,'black','x',.146,24);
 const fan=group(card,[x-.24,bodyY,-.35]);
 cyl(fan,[0,0,0],.049,.021,'steel','x',.049,20);
 box(fan,[-.011,.023,0],[.008,.031,.018],'ivory');
 for(let i=0;i<6;i++){
  const angle=i*Math.PI/3;
  const blade=box(fan,[0,.083*Math.cos(angle),.083*Math.sin(angle)],[.016,.091,.029],'dark');
  blade.rotation.x=angle+.35;
 }
 box(card,[x-.047,1.196,-1.342],[.28,.55,.055],'steel');
 box(card,[x-.048,1.479,-1.393],[.28,.05,.13],'steel');
 for(const y of [1.093,1.255])box(card,[x-.05,y,-1.375],[.155,.068,.025],'black');

 const anchor=new THREE.Vector3(x-.04,1.168,slotZ);
 return {
  focus:new THREE.Vector3(x-.1,slotTop+.34,slotZ+.08),
  hitBounds:new THREE.Box3().setFromCenterAndSize(anchor,new THREE.Vector3(.40,.63,1.96)),
  setLatch(amount){latch.rotation.x=.83*(1-amount);},
  turnFan(angle){fan.rotation.x=angle*5.2;}
 };
}
