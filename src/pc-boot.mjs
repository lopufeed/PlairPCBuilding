import * as THREE from 'three';

export const powerLightTime=430;
export const bootReadyTime=2230;
const screenTime=820,width=128,height=86;
const glyphs={
 T:[31,4,4,4,4,4,4],
 F:[31,16,16,30,16,16,16],
 I:[31,4,4,4,4,4,31],L:[16,16,16,16,16,16,31],P:[30,17,17,30,16,16,16],U:[17,17,17,17,17,17,14],
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],
 E:[31,16,16,30,16,16,31],K:[17,18,20,24,20,18,17],
 M:[17,27,21,21,17,17,17],O:[14,17,17,17,17,17,14],R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30],
 0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],
 3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
 6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14]
};
const green=[126,229,168],mint=[191,255,209],dim=[78,144,106];
const clamp=THREE.MathUtils.clamp;

export function makeBootIndicators(kit,chassis,display){
 const {box,cyl,mesh}=kit;
 const ledMaterial=new THREE.MeshStandardMaterial({color:0x204733,emissive:0x57ff91,emissiveIntensity:0,roughness:.36});
 box(chassis,[1.955,.557,1.411],[.39,.185,.045],'dark');
 cyl(chassis,[1.87,.557,1.442],.048,.040,ledMaterial,'z',.048,20);
 cyl(chassis,[2.04,.557,1.442],.058,.026,'dark','z',.058,20);
 const ledGlow=new THREE.PointLight(0x64ff95,0,.54,2);
 ledGlow.position.set(1.87,.558,1.50);chassis.add(ledGlow);

 const spill=new THREE.PointLight(0x74ffbd,0,4.7,1.3);
 spill.position.set(0,2.44,1.57);display.add(spill);
 const glass=new THREE.MeshPhysicalMaterial({color:0x091b17,emissive:0x2d9f75,emissiveIntensity:0,roughness:.24,clearcoat:.65});
 box(display,[0,3,.31],[3.1,2.12,.08],glass);
 const screenGeometry=new THREE.PlaneGeometry(2.94,1.94,12,8);
 const surface=screenGeometry.attributes.position;
 for(let i=0;i<surface.count;i++){
  const u=surface.getX(i)/1.47,v=surface.getY(i)/.97;
  surface.setZ(i,.085*(1-u*u)*(1-v*v));
 }
 screenGeometry.computeVertexNormals();
 const pixels=new Uint8Array(width*height*4);
 const texture=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;
 const screen=mesh(display,screenGeometry,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),[0,3,.354]);
 screen.visible=false;
 let painted='';

 function rectangle(x,y,w,h,color){
  for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++){
   const offset=((height-1-row)*width+col)*4;
   pixels[offset]=color[0];pixels[offset+1]=color[1];pixels[offset+2]=color[2];pixels[offset+3]=255;
  }
 }
 function line(text,x,y,color,scale=2){
  for(const [index,char] of [...text].entries()){
   for(const [row,mask] of (glyphs[char]||[]).entries())for(let col=0;col<5;col++){
    if(mask&(1<<(4-col)))rectangle(x+index*(5*scale+1)+col*scale,y+row*scale,scale,scale,color);
   }
  }
 }
 function paint(stage,bars,score,scan,perfect){
  const key=stage+':'+bars+':'+score+':'+scan;
  if(painted===key)return;
  painted=key;
  for(let row=0;row<height;row++)rectangle(0,row,width,1,row%2===0?[9,27,19]:[8,24,17]);
  if(scan>=0){
   rectangle(3,scan,width-6,1,[53,119,76]);
   if(scan>0)rectangle(3,scan-1,width-6,1,[26,60,42]);
  }
  if(stage===0){
   rectangle(6,41,116,4,dim);rectangle(4,42,120,2,mint);
  }
  else{
   if(stage>=2)line('RAM OK',9,14,green);
   if(stage>=3)line('SSD OK',9,35,green);
   if(stage>=4){
    line('SCORE '+score,9,54,mint);
    if(perfect){
     line('PERFECT BUILD',25,74,green,1);
     for(const x of [108,114])rectangle(x,72,2,3,mint);
     rectangle(108,77,2,2,mint);rectangle(114,77,2,2,mint);rectangle(110,79,4,1,mint);
    }
   }
   else{
    rectangle(9,73,109,4,[33,69,49]);
    rectangle(9,73,bars,4,green);
   }
  }
  texture.needsUpdate=true;
 }
 function update(elapsed,score=0,reduced=false,perfect=false){
  const glow=clamp((elapsed-powerLightTime)/115,0,1);
  ledMaterial.emissiveIntensity=glow*2.7;
  ledGlow.intensity=glow*.52;
  screen.visible=elapsed>=screenTime;
  glass.emissiveIntensity=clamp((elapsed-screenTime)/210,0,1)*.52;
  spill.intensity=glass.emissiveIntensity*4.6;
  if(!screen.visible)return false;
  const stage=elapsed>=bootReadyTime?4:elapsed>=1630?3:elapsed>=1270?2:elapsed>=960?1:0;
  const bars=stage===4?109:Math.floor(clamp((elapsed-960)/(bootReadyTime-960),0,1)*109);
  const sweep=(elapsed-screenTime)/460;
  const scan=!reduced&&sweep<1?Math.floor(sweep*(height-1)):-1;
  paint(reduced&&stage===0?1:stage,bars,score,scan,perfect);
  return stage===4;
 }
 return {update,lights:[ledGlow,spill]};
}

export function bootCameraPose(aspect,fov){
 const target=new THREE.Vector3(0,2.10,.25);
 const direction=new THREE.Vector3(-.57,.63,1).normalize();
 const right=new THREE.Vector3(0,1,0).cross(direction).normalize();
 const up=direction.clone().cross(right);
 const frame=Math.tan(THREE.MathUtils.degToRad(fov*.5));
 let distance=9;
 for(const x of [-2.26,2.26])for(const y of [.01,4.55])for(const z of [-1.4,2.63]){
  const relative=new THREE.Vector3(x,y,z).sub(target);
  const extent=Math.max(Math.abs(relative.dot(right))/(frame*aspect*.91),Math.abs(relative.dot(up))/(frame*.9));
  distance=Math.max(distance,relative.dot(direction)+extent);
 }
 return {target,position:target.clone().addScaledVector(direction,distance)};
}
