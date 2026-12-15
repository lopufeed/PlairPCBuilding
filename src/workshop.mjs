import * as THREE from 'three';
import {workMat,benchExtent} from './workbench-layout.mjs';
import {makeRoomShell,roomSize} from './room-shell.mjs';
import {softBox} from './soft-box.mjs';

// A single grain tile for all boards; vary its orientation with the instance transform.
function woodGrain(){
 const w=768,h=64,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h;
  const knot=Math.exp(-(((u-.68)*13)**2+((v-.41)*4)**2));
  const line=y+1.6*Math.sin(8*u+.16*y)+.8*Math.sin(19*u+v)+knot*8;
  const grain=Math.sin(line*1.6+.5*Math.sin(16*u))+Math.sin(line*.54+u*5);
  const streak=Math.max(0,grain-1.22)*Math.max(0,Math.sin(11*u+v*7));
  const edge=y===0?1.13:y>61?.79:1;
  const value=Math.round(238*edge-36*streak+5*grain-17*knot);
  const i=4*(y*w+x);data[i]=data[i+1]=data[i+2]=Math.min(255,value);data[i+3]=255;
 }
 const map=new THREE.DataTexture(data,w,h);
 map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
 map.needsUpdate=true;return map;
}

export function makeWorkshop(){
 const room=new THREE.Group();
 const shell=makeRoomShell();room.add(shell.root);
 room.userData.updateView=shell.updateView;
 room.userData.resetPicture=shell.resetPicture;
 room.userData.decor=shell.root.userData.decor;
 const {left,right,back,front}=benchExtent;
 const halfWidth=(right-left)/2;
 const board=new THREE.BoxGeometry(halfWidth-.012,.075,.721);
 const material=new THREE.MeshStandardMaterial({roughness:.93,map:woodGrain()});
 const surface=new THREE.InstancedMesh(board,material,26);
 const shades=[0xa26943,0xac7047,0x96603d,0xb47c51,0xa96c43,0x925c3e].map(c=>new THREE.Color(c));
 const transform=new THREE.Matrix4();
 for(let row=0;row<13;row++){
  for(let col=0;col<2;col++){
   const index=row*2+col;
   transform.makeRotationY((index+Math.floor(row/2))%2*Math.PI).setPosition((col-.5)*halfWidth,-.055,(row-5.85)*.73);
   surface.setMatrixAt(index,transform);
   surface.setColorAt(index,shades[(row*7+col*13+row*col)%shades.length]);
  }
 }
 surface.name='desk-boards';surface.receiveShadow=true;
 room.add(surface);
 function solid(color,position,size,name){
  const mesh=new THREE.Mesh(softBox(...size,.055),new THREE.MeshStandardMaterial({color,roughness:.96}));
  mesh.position.set(...position);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=name||'';room.add(mesh);
  return mesh;
 }
 solid(0x714931,[0,-.17,(back+front)*.5],[right-left,.24,front-back],'bench-apron');
 for(const x of [left+.62,right-.62])for(const z of [-3.88,4.13])solid(0x62402e,[x,-1.34,z],[.34,2.4,.34]);
 // Headphones hang outside the playable surface
 solid(0x483344,[-8.75,-.21,2.46],[.55,.14,.15]);
 const band=new THREE.Mesh(new THREE.TorusGeometry(.44,.047,8,32,Math.PI),new THREE.MeshStandardMaterial({color:0x322c40}));
 band.position.set(-8.95,-.57,2.46);band.rotation.y=Math.PI/2;room.add(band);
 for(const side of [-1,1]){
  const z=2.46+side*.44;
  solid(0xc39561,[-8.95,-.69,z],[.09,.29,.066]);
  solid(0x332c42,[-8.95,-.91,z-side*.08],[.43,.53,.22]);
  solid(0x517780,[-8.95,-.91,z+side*.058],[.36,.42,.12]);
 }
 const matWidth=workMat.right-workMat.left,matDepth=workMat.front-workMat.back,matZ=(workMat.back+workMat.front)*.5;
 solid(0x28646a,[0,-.01,matZ],[matWidth,.032,matDepth],'work-mat').castShadow=false;
 for(const z of [workMat.back+.12,workMat.front-.12])solid(0x4d817c,[0,.008,z],[matWidth-.24,.008,.023]).castShadow=false;
 for(const x of [workMat.left+.12,workMat.right-.12])solid(0x4d817c,[x,.008,matZ],[.023,.008,matDepth-.24]).castShadow=false;
 const grid=[];
 const margin=.18;
 for(let x=workMat.left+margin;x<=workMat.right-margin;x+=.23)grid.push(x,.009,workMat.back+margin,x,.009,workMat.front-margin);
 for(let z=workMat.back+margin;z<=workMat.front-margin;z+=.23)grid.push(workMat.left+margin,.009,z,workMat.right-margin,.009,z);
 const gridGeometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(grid,3));
 room.add(new THREE.LineSegments(gridGeometry,new THREE.LineBasicMaterial({color:0x8bb4ac,transparent:true,opacity:.23,depthWrite:false})));

 const planks=[];
 for(let col=0;col<27;col++)for(let row=0;row<7;row++){
  const start=roomSize.back+(row-1)*5.51+(col%3)*1.12;
  const a=Math.max(roomSize.back+.008,start),b=Math.min(roomSize.front-.008,start+5.48);
  if(b>a+.015)planks.push({col,row,a,b});
 }
 const floor=new THREE.InstancedMesh(new THREE.BoxGeometry(.83,.065,1),new THREE.MeshStandardMaterial({roughness:.97}),planks.length);
 floor.name='room-floor';
 const floorColors=[0x55403a,0x5d463c,0x634b3f,0x59463c,0x6a5142].map(c=>new THREE.Color(c));
 for(const [index,{col,row,a,b}] of planks.entries()){
  transform.makeScale(1,1,b-a);
  transform.setPosition((col-13)*.846,-2.589,(a+b)*.5);
  floor.setMatrixAt(index,transform);
  floor.setColorAt(index,floorColors[(col*13+row*7+col*row)%floorColors.length]);
 }
 floor.receiveShadow=true;room.add(floor);
 // Soft falloff at the skirting boards
 const fade=new THREE.DataTexture(new Uint8Array([0,5,16,35,65,112,175,245]),1,8,THREE.RedFormat);
 fade.magFilter=THREE.LinearFilter;fade.needsUpdate=true;
 const seam=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{fade:{value:fade}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform sampler2D fade;void main(){gl_FragColor=vec4(.02,.012,.03,.48*texture2D(fade,v).r);}'});
 for(const [x,z,w,angle] of [[0,roomSize.back+.58,22.6,0],[-10.89,8.55,28.8,Math.PI/2],[10.89,8.55,28.8,-Math.PI/2]]){
  const strip=new THREE.Mesh(new THREE.PlaneGeometry(w,.82),seam);
  strip.position.set(x,-2.551,z);strip.rotation.set(-Math.PI/2,angle,0,'YXZ');room.add(strip);
 }
 solid(0x684a58,[.11,-2.542,6.56],[6.68,.041,4.17],'rug').castShadow=false;
 solid(0x8f6570,[.11,-2.514,6.56],[6.35,.015,3.82]).castShadow=false;
 for(const z of [4.85,5.03,8.09,8.27])solid(0xbe947b,[.11,-2.503,z],[6.08,.009,.042]).castShadow=false;
 for(const x of [-3.02,3.24])solid(0xbe947b,[x,-2.504,6.56],[.037,.008,3.51]).castShadow=false;
 for(const x of [-2.25,.11,2.47]){
  solid(0x684a58,[x,-2.503,6.56],[1.04,.009,1.04]).rotation.y=Math.PI/4;
  solid(0xaa7b7c,[x,-2.497,6.56],[.72,.006,.72]).rotation.y=Math.PI/4;
 }

 // Recessed pedestal just inside the left front leg
 const cx=left+2.00,cz=front-1.54;
 solid(0x493840,[cx,-2.445,cz],[1.84,.23,2.22],'drawer-plinth');
 solid(0x704937,[cx,-1.37,cz],[2.06,1.96,2.48],'drawer-unit');
 solid(0x976048,[cx,-.34,cz],[2.12,.10,2.54]);
 for(const y of [-2,-1.37,-.74]){
  solid(0xa47759,[cx,y,cz+1.26],[1.91,.56,.09]);
  solid(0x513a37,[cx,y+.045,cz+1.31],[.62,.12,.028]);
  solid(0xc79757,[cx,y+.07,cz+1.35],[.53,.065,.09]);
 }
 const stool=new THREE.Group();stool.name='stool';stool.position.set(2.64,-2.49,5.98);stool.rotation.y=-.13;stool.scale.set(1.46,1.31,1.45);room.add(stool);
 const seat=solid(0x57736d,[0,1.12,0],[1.14,.15,1.02]);stool.add(seat);
 for(const x of [-.42,.42])for(const z of [-.36,.36]){
  const leg=solid(0x745038,[x,.54,z],[.12,1.08,.12]);stool.add(leg);
 }
 return room;
}
