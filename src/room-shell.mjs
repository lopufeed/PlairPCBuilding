import {makeCourtyard} from './courtyard.mjs';
import * as THREE from 'three';
import {makeWorkshopFurnishings} from './workshop-furnishings.mjs';
import workshopPrint from './picture-sequence.jpg';

export const roomSize={left:-11.49,right:11.49,back:-6.08,front:23.18,floor:-2.621,ceiling:9.2};

const cameraMargin=.36;
function wallpaperTexture(){
 const size=512,pixels=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x*Math.PI*2/size,v=y*Math.PI*2/size;
  const clouds=Math.sin(2*u+Math.cos(3*v))*Math.sin(2*v+Math.cos(u));
  const trowel=Math.sin(5*u+7*v+1.4*Math.sin(2*v))*Math.sin(3*u-4*v);
  // Offset rows of scalloped fans, printed in two tones on the same paper
  const row=Math.floor(y/64),dy=(y%64)/64;
  const dx=((x+64+(row%2)*64)%128-64)/64;
  const arch=Math.hypot(dx,dy);
  const line=(d,w)=>Math.max(0,1-Math.abs(d)/w);
  const border=line(arch-.97,.034)+.55*line(arch-.88,.023);
  const pleat=arch<.87?Math.pow(Math.cos(8*Math.atan2(dx,dy)),12)*arch:0;
  const value=235+clouds*3+trowel-12*border+8*pleat;
  pixels.set([value+5*border,value,value+4*pleat,255],(y*size+x)*4);
 }
 const texture=new THREE.DataTexture(pixels,size,size);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.magFilter=THREE.LinearFilter;
 texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;
 texture.needsUpdate=true;
 return texture;
}

export function roomCameraDistance(target,direction){
 const {left,right,back,front,floor,ceiling}=roomSize;
 const limit=(origin,heading,lower,upper)=>{
  if(heading===0)return Infinity;
  return ((heading>0?upper-cameraMargin:lower+cameraMargin)-origin)/heading;
 };
 return Math.min(
  limit(target.x,direction.x,left,right),
  limit(target.y,direction.y,floor,ceiling),
  limit(target.z,direction.z,back,front)
 );
}

function makeWindowRain(x,y,z,width,height){
 const count=82,positions=new Float32Array(count*6);
 const geometry=new THREE.BufferGeometry();
 const attribute=new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage);
 geometry.setAttribute('position',attribute);
 geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(x,y,z),Math.hypot(width,height)*.5);
 const rain=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({
  color:0x9bd4ef,opacity:.37,transparent:true,depthWrite:false,toneMapped:false
 }));
 rain.name='rain-outside';
 const random=i=>THREE.MathUtils.euclideanModulo(Math.sin(i*127.1+12.7)*43758.5453,1);
 const left=x-width/2,bottom=y-height/2;
 function update(time){
  const seconds=time/1000;
  for(let i=0;i<count;i++){
   const speed=1.36+random(i*3+2)*1.17;
   const offset=THREE.MathUtils.euclideanModulo(random(i*3+3)*height-seconds*speed,height);
   const px=left+.09+THREE.MathUtils.euclideanModulo(random(i*3+1)*(width-.18)-seconds*.21,width-.18);
   const py=bottom+offset;
   const length=Math.min(offset,.086+random(i*7+5)*.24);
   const index=i*6;
   positions[index]=px;positions[index+1]=py;positions[index+2]=z;
   positions[index+3]=Math.max(left,px-length*.22);positions[index+4]=py-length;positions[index+5]=z;
  }
  attribute.needsUpdate=true;
 }
 update(0);
 return {rain,update};
}

export function makeRoomShell(){
 const root=new THREE.Group(),backWall=new THREE.Group(),leftWall=new THREE.Group(),rightWall=new THREE.Group();
 root.name='room-shell';backWall.name='back-wall';leftWall.name='left-wall';rightWall.name='right-wall';
 root.add(backWall,leftWall,rightWall);
 const {left,right,back,front,floor,ceiling}=roomSize;
 const wallHeight=ceiling-floor,wallMid=(floor+ceiling)/2,depth=front-back;
 const cube=new THREE.BoxGeometry(1,1,1),materials=new Map();
 const plaster=wallpaperTexture();
 function block(parent,name,color,position,size,{unlit=false,transparent=false,opacity=1,painted=false}={}){
  const key=color+':'+unlit+':'+opacity+':'+painted;
  if(!materials.has(key))materials.set(key,unlit
   ?new THREE.MeshBasicMaterial({color,toneMapped:false,transparent,opacity,depthWrite:!transparent})
   :new THREE.MeshStandardMaterial({color,roughness:.94,transparent,opacity,depthWrite:!transparent,
    map:painted?plaster:null}));
  const geometry=painted?cube.clone():cube;
  if(painted){
   const uv=geometry.attributes.uv;
   const axes=[[2,1],[2,1],[0,2],[0,2],[0,1],[0,1]];
   for(const [face,[u,v]] of axes.entries())for(let i=face*4;i<face*4+4;i++){
    uv.setXY(i,((uv.getX(i)-.5)*size[u]+position[u])/6,((uv.getY(i)-.5)*size[v]+position[v])/6);
   }
  }
  const mesh=new THREE.Mesh(geometry,materials.get(key));
  mesh.name=name;mesh.position.set(...position);mesh.scale.set(...size);mesh.receiveShadow=!unlit;
  parent.add(mesh);return mesh;
 }
 block(root,'solid-subfloor',0x584439,[0,floor-.13,(front+back)/2],[right-left,.26,depth]);
 const ceilingMesh=new THREE.Mesh(
  new THREE.PlaneGeometry(right-left,depth),
  new THREE.MeshStandardMaterial({color:0xc2b393,roughness:1,side:THREE.FrontSide})
 );
 ceilingMesh.name='ceiling';
 ceilingMesh.rotation.x=Math.PI/2;
 ceilingMesh.position.set((left+right)/2,ceiling,(front+back)/2);
 root.add(ceilingMesh);
 for(const [side,x] of [[leftWall,left],[rightWall,right]]){
  block(side,'side-wall-volume',x<0?0x806986:0x59767a,[x,wallMid,(front+back)/2],[.24,wallHeight,depth],{painted:true});
  const inside=x<0?x+.16:x-.16;
  const mid=(front+back)/2;
  block(side,'side-wainscot',x<0?0x544353:0x385358,[inside,floor+1.11,mid],[.056,2.22,depth]);
  block(side,'side-chair-rail',0xa97755,[inside,floor+2.25,mid],[.12,.13,depth]);
  block(side,'side-baseboard',0x483a42,[inside,floor+.18,mid],[.096,.36,depth]);
 }
 block(root,'front-wall',0x5d5163,[0,wallMid,front],[right-left,wallHeight,.24],{painted:true});

 const wx=3.63,wy=2.76,ww=5.44,wh=4.06;
 const wl=wx-ww/2,wr=wx+ww/2,wb=wy-wh/2,wt=wy+wh/2;
 const wall=(name,l,r,b,t)=>block(backWall,name,0x846c88,[(l+r)/2,(b+t)/2,back],[r-l,t-b,.24],{painted:true});
 wall('window-wall-left',left,wl,floor,ceiling);
 wall('window-wall-right',wr,right,floor,ceiling);
 wall('window-wall-below',wl,wr,floor,wb);
 wall('window-wall-above',wl,wr,wt,ceiling);
 block(backWall,'back-wainscot',0x564653,[0,floor+1.11,back+.142],[right-left,2.22,.04]);
 block(backWall,'back-chair-rail',0xa97755,[0,floor+2.25,back+.171],[right-left,.13,.11]);
 block(backWall,'back-baseboard',0x483a42,[0,floor+.17,back+.16],[right-left,.34,.092]);
 // Narrow stiles and a warm inlay along the dado, batched across all three walls
 const trim=[],transform=new THREE.Matrix4();
 function moulding(x,y,z,w,h,d,color){
  trim.push([transform.makeScale(w,h,d).setPosition(x,floor+y,z).clone(),color]);
 }
 const walnut=0x765548,oak=0xd4a571;
 for(const x of [left+.205,right-.205]){
  moulding(x,2.30,(front+back)/2,.072,.036,depth,oak);
  for(let i=1;i<13;i++)moulding(x,1.27,back+i*depth/13,.055,1.84,.069,walnut);
 }
 moulding(0,2.30,back+.223,right-left,.036,.042,oak);
 for(let i=1;i<10;i++)moulding(left+i*(right-left)/10,1.26,back+.18,.069,1.86,.049,walnut);
 const joinery=new THREE.InstancedMesh(cube,new THREE.MeshStandardMaterial({roughness:.72}),trim.length);
 trim.forEach(([matrix,color],i)=>{joinery.setMatrixAt(i,matrix);joinery.setColorAt(i,new THREE.Color(color))});
 joinery.receiveShadow=true;root.add(joinery);
 const window=new THREE.Group();window.name='room-window';backWall.add(window);
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(38,28),new THREE.ShaderMaterial({
  vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float h;void main(){gl_FragColor=vec4(mix(vec3(.48,.37,.43),vec3(.055,.105,.23),smoothstep(.46,.69,h)),1.);}'
 }));
 sky.position.set(wx,wy,back-6.2);sky.name='night-sky';window.add(sky);
 const updateCity=makeCourtyard(window,cube,wx,back);
 const glass=block(window,'window-glass',0x92c8ef,[wx,wy,back+.015],[ww-.06,wh-.06,.017],{unlit:true,transparent:true,opacity:.10});
 glass.renderOrder=3;
 const beads=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,7),new THREE.MeshBasicMaterial({color:0xceefff,transparent:true,opacity:.83,depthWrite:false}),10);
 beads.frustumCulled=false;window.add(beads);beads.visible=false;beads.renderOrder=5;
 const ripple=new THREE.Mesh(new THREE.RingGeometry(.93,1,48),new THREE.MeshBasicMaterial({color:0xcaeeff,transparent:true,depthWrite:false}));
 ripple.visible=false;ripple.renderOrder=6;window.add(ripple);
 let rainTap=-Infinity;
 glass.userData.activate=point=>{
  rainTap=performance.now();
    let x=THREE.MathUtils.clamp(point?.x??wx,wl+.23,wr-.23);
  let y=THREE.MathUtils.clamp(point?.y??wy,wb+.29,wt-.23);
  if(Math.abs(x-wx)<.13)x+=x<wx?-.21:.21;
  if(Math.abs(y-wy)<.12)y+=y<wy?-.22:.22;
  ripple.position.set(x,y,back+.056);
 };
 glass.userData.highlight=()=>[glass];glass.userData.rain=true;
 const {rain,update}=makeWindowRain(wx,wy,back-.30,ww-.15,wh-.15);rain.renderOrder=2;window.add(rain);
 for(const x of [wl,wx,wr])block(window,'vertical-window-frame',x===wx?0x654b49:0x835b47,[x,wy,back+.12],[.15,wh+.24,.32]);
 for(const y of [wb,wy,wt])block(window,'horizontal-window-frame',0x835b47,[wx,y,back+.12],[ww+.24,.15,.32]);
 for(const frame of window.children.filter(m=>m.name.endsWith('window-frame'))){
  frame.userData.activate=glass.userData.activate;frame.userData.highlight=glass.userData.highlight;frame.userData.rain=true;
 }
 block(window,'windowsill',0xb78357,[wx,wb-.11,back+.29],[ww+.45,.15,.66]);
 // Soft spill from the four panes, with diffuse shadows from the mullions
 const drops=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),new THREE.MeshBasicMaterial({
  color:0xcaeeff,transparent:true,opacity:.46,depthWrite:false
 }),24);
 drops.renderOrder=3;drops.frustumCulled=false;window.add(drops);
 const dropMatrix=new THREE.Matrix4();
 function drip(time){
  for(let i=0;i<drops.count;i++){
   const t=(time/(5500+760*(i%9))+i*.618)%1;
   const fall=t*t*(3-2*t);
   const x=wl+.12+(ww-.24)*((i*.382+.19)%1)+.022*Math.sin(t*19+i);
   const y=wt-.12-(wh-.24)*fall;
   const size=.018*Math.sin(Math.PI*t);
   dropMatrix.makeScale(size,size*(1.4+3*fall),size*.52).setPosition(x,y,back+.041);
   drops.setMatrixAt(i,dropMatrix);
  }
  drops.instanceMatrix.needsUpdate=true;
 }
 drops.visible=false;
 const windowLight=new THREE.SpotLight(0x92c9ff,16,15,.70,.82,1.08);
 const size=128,mask=new Uint8Array(size*size*4);
 const pane=(d,edge)=>THREE.MathUtils.smoothstep(d,0,.048)*(1-THREE.MathUtils.smoothstep(d,edge,.49));
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=Math.abs((i+.5)/size-.5),v=Math.abs((j+.5)/size-.5);
  const intensity=Math.round(50+205*pane(u,.29)*pane(v,.19));
  mask.set([intensity,intensity,intensity,255],(j*size+i)*4);
 }
 windowLight.map=new THREE.DataTexture(mask,size,size);
 windowLight.map.magFilter=THREE.LinearFilter;
 windowLight.map.needsUpdate=true;
 windowLight.position.set(wx,wy+.20,back+.44);
 windowLight.target.position.set(1.65,.05,-1.15);
 window.add(windowLight,windowLight.target);

 const fx=-6.28,fy=2.41;
 const frame=block(backWall,'picture-frame',0x8c644b,[fx,fy,back+.166],[3.14,1.96,.12]);
 const mat=block(backWall,'picture-mat',0xddc69c,[fx,fy,back+.235],[2.92,1.74,.025]);
 const print=new THREE.TextureLoader().load(workshopPrint);
 print.colorSpace=THREE.SRGBColorSpace;
 const picture=new THREE.Mesh(new THREE.PlaneGeometry(2.72,1.53),
  new THREE.MeshStandardMaterial({map:print,color:0xdfc9ad,roughness:.96}));
 picture.position.set(fx,fy,back+.253);picture.name='gigachad-print';backWall.add(picture);
 const artwork=[frame,mat,picture];
 // Four rows of 384 x 216 frames. Keep filtering inside each cell.
 print.generateMipmaps=false;print.minFilter=THREE.LinearFilter;
 print.repeat.set(382/1536,214/864);
 function showFrame(index){
  print.offset.set((index%4)*.25+1/1536,(3-Math.floor(index/4))*.25+1/864);
 }
 let step,impactAt,blinkUntil;
 function resetPicture(){
  step=0;impactAt=null;blinkUntil=0;showFrame(0);
 }
 resetPicture();
 function advance(){
  if(impactAt!==null)return;
  if(step<8)showFrame(++step);
  else if(step===8){step=9;impactAt=performance.now();}
  else blinkUntil=performance.now()+165;
 }
 function animatePicture(time,reducedMotion){
  if(impactAt!==null){
   const elapsed=time-impactAt;
   if(!reducedMotion&&elapsed<540){
    showFrame(elapsed<70?9:elapsed<135?10:elapsed<215?11:elapsed<365?12:elapsed<455?13:14);
    return true;
   }
   impactAt=null;step=15;
  }
  if(step===15)showFrame(time<blinkUntil?12:15);
  return time<blinkUntil;
 }
 for(const piece of artwork){
  piece.userData.activate=advance;
  piece.userData.highlight=()=>artwork;
 }
 const furnishings=makeWorkshopFurnishings(roomSize,{x:wx,y:wy,width:ww,height:wh});
 root.add(furnishings);
 root.userData.decor=furnishings.userData;

 const frustum=new THREE.Frustum(),projection=new THREE.Matrix4();
 function updateView(camera,time,reducedMotion){
  drops.visible=!reducedMotion;
  const age=time-rainTap;
  ripple.visible=age>=0&&age<480;
  if(ripple.visible){
   ripple.scale.setScalar(reducedMotion?.22:.055+.34*(1-(1-age/480)**2));ripple.material.opacity=.86*(1-age/480);
  }
  beads.visible=!reducedMotion&&age>=0&&age<1800;
  if(beads.visible){
   let count=0;
   for(let i=0;i<5;i++){
    const t=(age-i*63)/(1490-115*i);
    if(t<0||t>=1)continue;
    const rise=Math.min(.09,wt-ripple.position.y-.02);
    const start=ripple.position.y+rise*.5*(1+Math.sin(i*7));
    const x=THREE.MathUtils.clamp(ripple.position.x+[0,-.16,.19,-.32,.29][i]+.022*Math.sin(t*8+i),wl+.05,wr-.05);
    const length=Math.max(0,Math.min(start-wb-.08,2.5-i*.25))*t**1.55;
    const radius=(.061-i*.006)*Math.sin(Math.PI*t)**.45;
    beads.setMatrixAt(count++,dropMatrix.makeScale(radius,1.56*radius,radius*.32).setPosition(x,start-length,back+.045));
    beads.setMatrixAt(count++,dropMatrix.makeScale(radius*.23,length/2,.006).setPosition(x,start-length/2,back+.043));
   }
   beads.count=count;beads.instanceMatrix.needsUpdate=true;
  }
  const pass=Math.min(Math.abs((time*.001+5)%23-7.5),Math.abs((time*.001+18)%31-7.5));
  windowLight.intensity=16+(reducedMotion?0:3.6*Math.max(0,1-pass/1.6)**2);
  const blinking=animatePicture(time,reducedMotion);
  const updateScope=furnishings.userData.updateScope;
  if(reducedMotion){furnishings.userData.animateDecor(frustum,0,true);updateScope(frustum,0,true);update(0);return blinking||ripple.visible;}
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const scanning=updateScope(frustum,time,false);
  const moving=furnishings.userData.animateDecor(frustum,time,false);
  if(!frustum.intersectsSphere(rain.geometry.boundingSphere))return blinking||scanning||moving;
  drip(time);updateCity(time);
  furnishings.userData.twinkle(time);
  update(time);
  return true;
 }
 return {root,updateView,resetPicture};
}
