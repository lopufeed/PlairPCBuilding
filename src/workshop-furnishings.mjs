import {t} from './locale.mjs';
import photoOne from './photo-one.png';
import photoTwo from './photo-two.png';
import * as THREE from 'three';
import {softBox} from './soft-box.mjs';

export function makeWorkshopFurnishings(wall,window){
 const root=new THREE.Group();
 root.name='workshop-furnishings';
 const box=new THREE.BoxGeometry(1,1,1);
 const sphere=new THREE.SphereGeometry(1,12,8);
 const cylinder=new THREE.CylinderGeometry(1,1,1,18);
 const materials=new Map();
 const wood=0x9b6248,teal=0x366b65,brass=0xc19252,cream=0xd4c0a0;
 const coral=0xad6859,slate=0x303d50,dark=0x312c38;
 function prop(color,position,size,geometry=box,emissive=0){
  const key=color+':'+emissive;
  if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:.83,emissive,emissiveIntensity:emissive ? .55 : 0}));
  const rounded=geometry===box&&Math.min(...size)>=.11;
  const mesh=new THREE.Mesh(rounded?softBox(...size,.105):geometry,materials.get(key));
  mesh.position.set(...position);if(!rounded)mesh.scale.set(...size);root.add(mesh);
  return mesh;
 }
 function rail(color,x,y,z,width){
  prop(color,[x,y,z],[width,.15,.78]);
  prop(wood,[x,y-.075,z+.38],[width,.10,.06]);
 }
 const shelfZ=wall.back+.58;
 const shelfX=-4.85;
 prop(0x3e5554,[shelfX,1.43,wall.back+.19],[4.70,3.54,.12]);
 for(const x of [-7.21,-4.76,-2.49]){
  prop(teal,[x,1.44,shelfZ],[.15,3.59,.78]);
 }
 for(const y of [-.30,.76,1.90,3.19])rail(teal,shelfX,y,shelfZ,4.78);
 // Hardware cases and paperback manuals below the meter
 for(const [x,y,w,c] of [[-6.1,-.037,1.75,slate],[-6.17,.23,1.47,coral],[-5.98,.44,1.51,cream],[-3.4,.02,1.29,wood]]){
  prop(c,[x,y,shelfZ],[w,.21,.56]);
  prop(brass,[x-.23,y,shelfZ+.29],[.32,.08,.02]);
 }
 for(let i=0;i<6;i++){
  const x=-4.26+i*.23;
  const h=[.53,.61,.48,.70,.59,.65][i];
  prop([coral,cream,slate,0x646e8c,brass,0x77865f][i],[x,.84+h/2,shelfZ+.03],[.19,h,.53])
   .rotation.z=i===5?-.14:0;
  prop(cream,[x,.94,shelfZ+.301],[.12,.034,.01]);
 }
 // Oscilloscope in its own case, above the work surface
 prop(0x5b7a82,[-6.01,1.21,shelfZ],[1.68,.74,.66]);
 prop(slate,[-6.27,1.22,shelfZ+.334],[.99,.53,.034]);
 const scope=new THREE.Mesh(new THREE.PlaneGeometry(.87,.42),new THREE.ShaderMaterial({
  uniforms:{seconds:{value:0}},
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   varying vec2 coord;
   uniform float seconds;
   void main(){
    vec2 grid=abs(fract(coord*vec2(8.,4.)+.5)-.5);
    float lines=1.-smoothstep(.0,.062,min(grid.x,grid.y));
    float phase=coord.x*12.56637-seconds*2.35;
    float wave=.5+(.21+.07*sin(seconds*1.35))*sin(phase)+.055*sin(phase*2.+seconds);
    float d=abs(coord.y-wave);
    float aa=clamp(fwidth(d),.012,.11);
    float trail=fract(seconds*.43-coord.x);
    float shine=.48+.52*exp(-trail*4.);
    vec3 screen=vec3(.012,.06,.058)+vec3(.013,.037,.024)*lines;
    screen+=vec3(.32,1.,.51)*shine*(1.-smoothstep(.012,.03+aa,d)+.29*exp(-d*13.));
    screen+=vec3(.55,.84,.38)*exp(-trail*47.-d*15.);
    gl_FragColor=vec4(screen,1.);
    #include <colorspace_fragment>
   }`
 }));
 scope.position.set(-6.27,1.22,shelfZ+.364);root.add(scope);
 const bounds=new THREE.Sphere();
 scope.geometry.computeBoundingSphere();
 root.userData.updateScope=(frustum,time,reduced)=>{
  if(reduced){scope.material.uniforms.seconds.value=0;return false}
  bounds.copy(scope.geometry.boundingSphere).applyMatrix4(scope.matrixWorld);
  if(!frustum.intersectsSphere(bounds))return false;
  scope.material.uniforms.seconds.value=time*.001;
  return true;
 };
 for(const y of [1.12,1.36])prop(brass,[-5.52,y,shelfZ+.36],[.076,.071,.076],cylinder).rotation.x=Math.PI/2;
 // Boxed cassettes and a small AM receiver
 for(const [x,y,w,c] of [[-6.1,2.13,1.53,wood],[-6.02,2.45,1.43,brass],[-6.21,2.76,1.19,coral]]){
  prop(c,[x,y,shelfZ],[w,.30,.57]);
  prop(cream,[x-.17,y,shelfZ+.29],[.45,.12,.02]);
 }
 const receiverStart=root.children.length;
 prop(cream,[-3.49,2.29,shelfZ],[1.28,.58,.64]);
 prop(slate,[-3.73,2.30,shelfZ+.33],[.56,.36,.025]);
 for(let i=0;i<5;i++)prop(0x68706f,[-3.73,2.17+i*.065,shelfZ+.349],[.43,.017,.014]);
 prop(coral,[-3.12,2.25,shelfZ+.339],[.12,.065,.12],cylinder).rotation.x=Math.PI/2;
 prop(dark,[-3.19,2.81,shelfZ-.13],[.026,.65,.026],cylinder).rotation.z=-.29;
 for(const piece of root.children.slice(receiverStart))piece.position.y+=1.29;
 // Closed storage under the open shelves brings the cabinet down to the floor
 const cupboardHeight=-.39-wall.floor;
 prop(0x33524f,[shelfX,wall.floor+cupboardHeight/2,shelfZ],[4.74,cupboardHeight,.78]);
 for(const x of [shelfX-1.17,shelfX+1.17]){
  prop(teal,[x,wall.floor+cupboardHeight/2,shelfZ+.423],[2.23,cupboardHeight-.23,.11]);
  prop(brass,[x+.71,wall.floor+1.20,shelfZ+.504],[.10,.33,.06]);
 }
 // Stored hardware and a small enamel service robot
 for(const [x,w,h,c] of [[-6.15,1.56,.69,0xb47c50],[-4.7,1.18,.53,0x697f8a]]){
  prop(c,[x,3.27+h/2,shelfZ],[w,h,.72]);
  prop(cream,[x-.18,3.27+h*.55,shelfZ+.365],[.45,.16,.012]);
  prop(dark,[x-.18,3.27+h*.55,shelfZ+.373],[.29,.033,.01]);
  prop(0xd2a46d,[x+.28,3.28+h,shelfZ],[.15,.016,.72]);
 }
 const botStart=root.children.length;
 const bx=-3.48,by=1.98,bz=shelfZ+.08;
 for(const side of [-1,1]){
  prop(slate,[bx+side*.145,by+.07,bz],[.22,.14,.32]);
  prop(coral,[bx+side*.303,by+.31,bz],[.13,.25,.19]);
 }
 prop(cream,[bx,by+.305,bz],[.49,.38,.31]);
 prop(coral,[bx,by+.32,bz+.163],[.17,.09,.024]);
 const head=new THREE.Group();head.position.set(bx,by+.681,bz);head.scale.setScalar(.88);
 const face=prop(cream,[0,0,0],[.73,.51,.48]);
 head.add(face,prop(dark,[0,0,.226],[.59,.31,.095]));
 const eyes=[];
 for(const side of [-1,1]){
  const eye=prop(0x71ddbf,[side*.133,0,.282],[.046,.078,.024],sphere,0x45ffbc);
  eyes.push(eye);head.add(eye);
 }
 head.add(prop(brass,[.19,.33,0],[.018,.17,.018],cylinder),prop(coral,[.19,.44,0],[.057,.057,.057],sphere));
 const robot=[...root.children.slice(botStart),...head.children];root.add(head);
 let robotAt=-Infinity,leafAt=-Infinity,bounceAt=-Infinity;
 bindTargets(robot,()=>{robotAt=performance.now()});
 const photos=[];
 for(const [i,x] of [-6.93,-2.89].entries()){
  const photo=new THREE.Group();photo.position.set(x,1.84,shelfZ+.434);
  const tilt=i?.087:-.093;
  photo.rotation.z=tilt;root.add(photo);
  const map=new THREE.TextureLoader().load(i?photoTwo:photoOne);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const w=.85,h=w*(i?889:720)/1280;
  const print=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  print.position.set(0,-h/2-.063,.015);
  photo.add(prop(0xffeed4,[0,-h/2-.109,0],[w+.106,h+.218,.018]),print,prop(brass,[0,-.021,.038],[.031,.031,.018],sphere));
  const card={photo,tilt,at:-Infinity};photos.push(card);
  bindTargets(photo.children,()=>{card.at=performance.now()});
 }
 const cabinet=new THREE.Group();
 cabinet.add(...root.children);
 cabinet.position.set(-shelfX,-wall.floor,-shelfZ);
 const cabinetBase=new THREE.Group();
 cabinetBase.position.set(wall.right-1.04,wall.floor,-1.36);
 cabinetBase.rotation.y=-Math.PI/2;cabinetBase.scale.set(1.14,1.22,1.52);
 cabinetBase.add(cabinet);root.add(cabinetBase);

 // A shallow display shelf and violet wall panels fill the gap beside the window
 const displayZ=wall.back+.47;
 rail(0x986952,-2.61,.62,displayZ,3.55);
 for(const x of [-3.88,-1.34])prop(wood,[x,.42,wall.back+.28],[.13,.37,.31]);
 prop(0x987653,[-3.57,.96,displayZ],[.86,.50,.53]);
 prop(cream,[-3.57,1.00,displayZ+.276],[.41,.113,.02]);
 const padStart=root.children.length;
 prop(slate,[-2.40,.77,displayZ+.03],[1.04,.18,.49]);
 prop(dark,[-2.69,.955,displayZ+.05],[.054,.24,.054],cylinder);
 prop(coral,[-2.69,1.075,displayZ+.05],[.091,.084,.091],sphere);
 for(const [x,z] of [[-2.27,.13],[-2.04,.065]])prop(brass,[x,.884,displayZ+z],[.072,.041,.072],cylinder);
 const pad=root.children.slice(padStart),stick=new THREE.Group();
 stick.position.set(-2.69,.872,displayZ+.05);root.add(stick);
 stick.attach(pad[1]);stick.attach(pad[2]);
 let padAt=-Infinity;
 for(const button of pad.slice(3)){
  button.material=button.material.clone();button.material.emissive.setHex(0xffac29);button.userData.rest=button.position.y;
 }
 for(const piece of pad)piece.userData.arcade=true;
 bindTargets(pad,()=>{padAt=performance.now()});
 for(let i=0;i<3;i++){
  const c=[0x8c858c,0x646e8c,0x6d856f][i];
  prop(c,[-1.42+i*.18,.95,displayZ-.02],[.13,.49,.39]).rotation.z=-.15;
 }
 const panels=[],bulbs=[],lights=[];
 function bindTargets(parts,activate,highlight=parts){
  for(const mesh of parts){
   mesh.userData.activate=activate;
   mesh.userData.highlight=()=>highlight;
  }
 }
 // December desk delivery marked in red
 const page=document.createElement('canvas');page.width=256;page.height=304;
 const ctx=page.getContext('2d');
 ctx.fillStyle='#ffedc9';ctx.fillRect(0,0,256,304);
 ctx.fillStyle='#ba5345';ctx.fillRect(0,0,256,72);
 ctx.font='bold 34px sans-serif';ctx.fillStyle='#fff3ce';ctx.fillText(t('ДЕКАБРЬ','DECEMBER'),38,48);
 ctx.font='bold 20px monospace';ctx.textAlign='center';
 for(let i=1;i<=31;i++){
  const px=29+i%7*33,py=107+Math.floor(i/7)*42;
  ctx.fillStyle=i%7>4?'#b54a3d':'#3e4255';ctx.fillText(i,px,py);
  if(i===15){ctx.strokeStyle='#d2392d';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(px,py-7,18,16,-.3,0,Math.PI*2);ctx.stroke()}
 }
 const paper=new THREE.CanvasTexture(page);paper.colorSpace=THREE.SRGBColorSpace;
 const calendar=new THREE.Mesh(new THREE.PlaneGeometry(1.13,1.34),new THREE.MeshStandardMaterial({map:paper}));
 calendar.position.set(7.84,2.95,wall.back+.17);calendar.rotation.z=-.048;root.add(calendar);
 prop(brass,[7.84,3.6,wall.back+.20],[.057,.057,.032],sphere);
 const themes=[[0x66539c,0x7955a5,0x9a60a5,0x665298,0x895995],[0x368c97,0x57b8b2,0x477faa,0x8bcfc5,0x5466ac],[0xc66555,0xd99054,0xad546d,0xf2b36b,0xc35862]];
 const panelFace=new THREE.CircleGeometry(.45,6,Math.PI/6);
 const panelFrame=new THREE.CircleGeometry(.485,6,Math.PI/6);
 for(const [x,y,color] of [[-4.01,2.01,0x66539c],[-3.23,2.47,0x7955a5],[-2.45,2.01,0x9a60a5],[-2.45,2.92,0x665298],[-1.67,2.47,0x895995]]){
  const frame=prop(0x4c3b64,[x,y,wall.back+.151],[1,1,1],panelFrame);
  const tile=prop(color,[x,y,wall.back+.157],[1,1,1],panelFace,color);
  panels.push({tile,frame,index:panels.length,palette:0});
 }
 for(const panel of panels){
  // Adjacent centres are 0.90–0.91 units apart in this staggered layout
  const affected=panels.filter(p=>p.tile.position.distanceTo(panel.tile.position)<.95);
  bindTargets([panel.tile,panel.frame],()=>{
   for(const p of affected){
    p.palette=(p.palette+1)%themes.length;
    const {material}=p.tile;
    material.color.setHex(themes[p.palette][p.index]);
    material.emissive.copy(material.color);p.halo.material.color.copy(material.color);
   }
  });
 }

 const {x,y,width,height}=window;
 const wireZ=wall.back+.56;
 const left=x-width/2-.24,right=x+width/2+.24,top=y+height/2+.34;
 const path=new THREE.CatmullRomCurve3([
  [left-.21,y-height/2+.24],[left-.18,y+.63],[left+.05,top],[x-1.11,top-.22],[x,top+.035],
  [x+1.23,top-.26],[right,top],[right+.22,y+.56],[right+.16,y-height/2+.38]
 ].map(point=>new THREE.Vector3(...point,wireZ)));
 const wire=new THREE.Mesh(new THREE.TubeGeometry(path,34,.022,5,false),
  new THREE.MeshStandardMaterial({color:dark,roughness:1}));
 root.add(wire);

 const resolution=32;
 const pixels=new Uint8Array(resolution*resolution*4);
 for(let row=0;row<resolution;row++)for(let col=0;col<resolution;col++){
  const distance=Math.hypot((col+.5)/resolution-.5,(row+.5)/resolution-.5)*2;
  const index=(row*resolution+col)*4;
  pixels.set([255,179,93,Math.round(96*Math.max(0,1-distance)**2.4)],index);
 }
 const glowTexture=new THREE.DataTexture(pixels,resolution,resolution);
 glowTexture.colorSpace=THREE.SRGBColorSpace;
 glowTexture.magFilter=THREE.LinearFilter;
 glowTexture.needsUpdate=true;
 const glowMaterial=new THREE.SpriteMaterial({map:glowTexture,transparent:true,depthWrite:false,toneMapped:false});
 const mint=new THREE.Color(0x67ffce);
 const wash=glowTexture.clone();
 wash.image={...glowTexture.image,data:pixels.slice()};
 for(let i=0;i<pixels.length;i+=4)wash.image.data.fill(255,i,i+3);
 wash.needsUpdate=true;
 for(const p of panels){
  p.halo=new THREE.Mesh(new THREE.PlaneGeometry(2.65,2.65),new THREE.MeshBasicMaterial({
   map:wash,color:p.tile.material.color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false
  }));
  p.halo.position.copy(p.tile.position);p.halo.position.z=wall.back+.144;root.add(p.halo);
 }
 root.userData.boot=(time,reduced)=>{
  for(const p of panels){
   const t=THREE.MathUtils.clamp((time-450-p.index*172)/820,0,1);
   const wave=reduced?0:Math.sin(t*Math.PI)**2;
   const m=p.tile.material;
   m.color.setHex(themes[p.palette][p.index]).lerp(mint,wave);
   m.emissive.copy(m.color);m.emissiveIntensity=.55+wave*1.25;
   p.halo.material.color.copy(m.color);p.halo.material.opacity=1+wave*1.7;
  }
 };
 const sockets=[],halos=[];
 for(let i=0;i<17;i++){
  const point=path.getPointAt((i+.44)/17);
  sockets.push(prop(dark,[point.x,point.y-.01,wireZ],[.071,.078,.071],cylinder));
  const bulb=prop(i%4===0?0xffb178:0xffe6a3,[point.x,point.y-.095,wireZ],[.086,.12,.086],sphere,0xffa64f);
  const glow=new THREE.Sprite(glowMaterial);glow.position.set(point.x,point.y-.095,wireZ+.018);glow.scale.set(.73,.73,1);root.add(glow);bulbs.push(bulb);halos.push(glow);
 }
 for(const x of [left-.13,right+.13]){
  const stringGlow=new THREE.PointLight(0xffad59,1.45,3.1,1.35);
  stringGlow.position.set(x,y-.35,wireZ+.15);
  root.add(stringGlow);lights.push(stringGlow);
 }

 let glowing=true;
 root.userData.twinkle=time=>{
  if(!glowing)return;
  const t=time*.001;
  for(let i=0;i<halos.length;i++){
   const flicker=.5+.5*Math.sin(t*(1.25+.13*(i%4))+i*1.76);
   halos[i].scale.setScalar(.68+.36*flicker*flicker);
  }
  lights.forEach((light,i)=>{light.intensity=1.45+.12*Math.sin(t*1.36+i*3)});
 };
 function switchString(){
  glowing=!glowing;glowMaterial.opacity=glowing?1:0;
  for(const light of lights)light.intensity=glowing?1.45:0;
  for(const bulb of bulbs){
   bulb.material.emissiveIntensity=glowing?.55:0;
   bulb.material.color.setHex(glowing?0xffdfa1:0x796268);
  }
 }
 bindTargets([wire,...bulbs,...sockets],switchString);

 // The plant and drawers sit beyond the right edge of the workbench
 const cabinetX=9.76,cabinetZ=wall.back+.84;
 const drawersStart=root.children.length;
 const cabinetTop=wall.floor+1.97;
 prop(wood,[cabinetX,wall.floor+.92,cabinetZ],[2.14,1.84,1.06]);
 prop(0xbd8e62,[cabinetX,cabinetTop-.07,cabinetZ],[2.26,.14,1.16]);
 for(let row=0;row<3;row++){
  const y=wall.floor+.35+row*.54;
  prop(row===1?0x9a6d51:0xa57856,[cabinetX,y,cabinetZ+.54],[1.98,.44,.09]);
  prop(brass,[cabinetX,y+.03,cabinetZ+.61],[.45,.075,.08]);
 }
 const leaves=[];
 const plantX=cabinetX-.32,plantY=cabinetTop+.16;
 prop(coral,[plantX,plantY,cabinetZ],[.265,.32,.265],cylinder);
 prop(0x533d33,[plantX,plantY+.163,cabinetZ],[.23,.026,.23],cylinder);
 for(let i=0;i<8;i++){
  const angle=i*2.39,reach=.19+i*.024;
  const leaf=prop([0x4c755c,0x678050,0x78966a][i%3],
   [plantX+Math.cos(angle)*reach,plantY+.39+(i%4)*.091,cabinetZ+Math.sin(angle)*reach],
   [.115,.27,.059],sphere);
  leaf.rotation.set(Math.sin(angle)*.70,0,-Math.cos(angle)*.80);leaves.push([leaf,leaf.rotation.z]);
 }
 bindTargets(root.children.slice(-10),()=>{leafAt=performance.now()});
 const drawers=new THREE.Group();
 const drawersBase=new THREE.Group();
 drawers.position.set(-cabinetX,-wall.floor,-cabinetZ);
 drawers.add(...root.children.slice(drawersStart));
 drawersBase.position.set(cabinetX,wall.floor,cabinetZ);
 drawersBase.scale.set(1.14,1.16,1.14);
 drawersBase.add(drawers);root.add(drawersBase);
 for(const [x,y,w] of [[8.18,1.19,1.48],[9.15,1.78,1.77]]){
  prop(0x3e344a,[x,y,wall.back+.195],[w,.105,.15]);
  prop(0xc8a286,[x,y-.037,wall.back+.281],[w-.12,.027,.035],box,0xbd8b64);
 }

 // Listening corner along the left wall, with the cabinet facing the workbench
 const floor=wall.floor+.065;
 const consoleX=wall.left+1.10,consoleZ=6.50,consoleTop=floor+1.88;
 prop(0x51424a,[consoleX,floor+.12,consoleZ],[1.37,.24,4.15]);
 prop(0x624449,[consoleX,floor+.98,consoleZ],[1.51,1.52,4.27]);
 prop(wood,[consoleX,consoleTop-.082,consoleZ],[1.69,.164,4.48]);
 for(const [i,z] of [consoleZ-1.42,consoleZ,consoleZ+1.42].entries()){
  prop(i===1?0x73595a:0x91685b,[consoleX+.78,floor+1.01,z],[.12,1.22,1.33]);
  prop(brass,[consoleX+.85,floor+1.32,z],[.048,.081,.38]);
 }
 const deckStart=root.children.length;
 prop(0x43434d,[consoleX,consoleTop+.13,consoleZ],[1.09,.26,1.48]);
 prop(0x24232f,[consoleX+.04,consoleTop+.285,consoleZ+.10],[.46,.08,.46],cylinder);
 prop(0x985e6d,[consoleX+.04,consoleTop+.331,consoleZ+.10],[.15,.016,.15],cylinder);
 const tonearm=prop(0xbc9e80,[consoleX-.34,consoleTop+.32,consoleZ-.32],[.055,.052,.57]);
 tonearm.rotation.y=-.28;
 const disc=new THREE.Group();
 disc.position.set(consoleX+.04,consoleTop+.345,consoleZ+.10);
 disc.add(prop(cream,[.084,0,0],[.041,.014,.026]));
 const deck=root.children.slice(deckStart);
 root.add(disc);deck.push(disc.children[0]);
 let playing=false;
 root.userData.record=on=>{playing=on;tonearm.rotation.y=on?-.79:-.28};
 bindTargets(deck,()=>root.userData.toggleRecord?.());
 const plantZone=new THREE.Sphere(new THREE.Vector3(cabinetX-.37,.35,cabinetZ),1);
 const deckZone=new THREE.Sphere(disc.position,1);
 root.userData.animateDecor=(frustum,time,reduced)=>{
  const phase=(at,length)=>reduced?1:THREE.MathUtils.clamp((time-at)/length,0,1);
  const nod=phase(robotAt,1650),swing=phase(leafAt,1200),jump=phase(bounceAt,690);
  head.rotation.y=-.64*Math.sin(nod*Math.PI);
  eyes[0].material.emissiveIntensity=.4+2.7*Math.sin(nod*Math.PI);
  for(const [i,p] of pillows.entries()){
   const t=Math.max(0,(jump-i*.12)/(1-i*.12));
   p.pair.position.y=p.y+.25*Math.abs(Math.sin(t*Math.PI*2))*(1-t);
   p.pair.rotation.z=p.tilt+.18*Math.sin(t*Math.PI*2)*(1-t);
  }
  const input=phase(padAt,580);
  stick.rotation.z=.53*Math.sin(input*4*Math.PI)*(1-input);
  for(let i=3;i<5;i++){
   const click=Math.sin(Math.PI*THREE.MathUtils.clamp((input-.21*(i-3))*2.2,0,1));
   pad[i].position.y=pad[i].userData.rest-click*.017;pad[i].material.emissiveIntensity=click*2;
  }
  let moving=input<1||nod<1||swing<1||jump<1;
  for(const p of photos){
   const t=phase(p.at,1350);moving ||= t<1;
   p.photo.rotation.z=p.tilt+.31*Math.sin(t*15)*(1-t)**2;
  }
  const plantVisible=frustum.intersectsSphere(plantZone)||swing<1;
  const spinning=playing&&frustum.intersectsSphere(deckZone);
  if(plantVisible)leaves.forEach(([leaf,rest],i)=>{leaf.rotation.z=rest+(reduced?0:.064*Math.sin(time*.0016+i*.42)+.47*Math.sin(swing*13+i*.33)*(1-swing)**2)});
  if(spinning&&!reduced)disc.rotation.y=-time*.00349;
  return !reduced&&(moving||plantVisible||spinning);
 };
 for(const z of [consoleZ-1.55,consoleZ+1.55]){
  prop(0x725046,[consoleX-.11,consoleTop+.40,z],[.82,.8,.67]);
  prop(slate,[consoleX+.312,consoleTop+.40,z],[.055,.67,.55]);
  prop(0x222836,[consoleX+.349,consoleTop+.33,z],[.177,.023,.177],cylinder).rotation.z=Math.PI/2;
  prop(0x98857d,[consoleX+.35,consoleTop+.61,z],[.068,.022,.068],cylinder).rotation.z=Math.PI/2;
 }
 const recordFrameX=wall.left+.19;
 const recordDisc=new THREE.CircleGeometry(1,32);
 for(const [offset,y,color] of [[-1.70,1.92,0xb87785],[0,2.38,0xc88456],[1.70,1.92,0x6a8a96]]){
  const z=consoleZ+offset;
  prop(0x654b52,[recordFrameX,y,z],[.115,1.38,1.38]);
  prop(color,[recordFrameX+.063,y,z],[.019,1.19,1.19]);
  prop(0x292635,[recordFrameX+.076,y,z],[.42,.42,.42],recordDisc).rotation.y=Math.PI/2;
  prop(color,[recordFrameX+.081,y,z],[.132,.132,.132],recordDisc).rotation.y=Math.PI/2;
 }
 const consoleLight=new THREE.PointLight(0xffbf93,5.5,7.4,1.35);
 consoleLight.position.set(consoleX+1.02,2.74,consoleZ+.42);root.add(consoleLight);

 // Low daybed and a reading lamp along the opposite wall
 const pillows=[];
 const bedStart=root.children.length;
 const bedX=wall.right-1.51,bedZ=7.70;
 prop(0x625364,[bedX-.49,floor+.072,bedZ],[3.20,.032,5.28]);
 for(const z of [bedZ-2.46,bedZ+2.46])prop(0xb28b8b,[bedX-.49,floor+.092,z],[3.04,.015,.045]);
 for(const dx of [-.86,.86])for(const dz of [-1.76,1.76]){
  prop(0x614d51,[bedX+dx,floor+.26,bedZ+dz],[.17,.52,.17]);
 }
 prop(0x805954,[bedX,floor+.48,bedZ],[2.43,.34,4.25]);
 prop(0x8c7381,[bedX+1.13,floor+.94,bedZ],[.21,1.18,4.28]);
 prop(0x9d8b96,[bedX-.056,floor+.77,bedZ],[2.24,.39,4.05]);
 prop(0x635c80,[bedX-.08,floor+1.00,bedZ+1.06],[2.20,.12,1.92]);
 prop(0x635c80,[bedX-1.17,floor+.81,bedZ+1.06],[.066,.39,1.92]);
 for(const z of [bedZ+.42,bedZ+1.36,bedZ+1.58]){
  prop(0x9a8da7,[bedX-.08,floor+1.065,z],[2.10,.014,.042]);
  prop(0x9a8da7,[bedX-1.207,floor+.81,z],[.013,.39,.042]);
 }
 // A pinched welt follows the same superellipse as the two fabric faces
 const pillow=new THREE.SphereGeometry(1,48,24);
 const vertices=pillow.attributes.position;
 const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),.48);
 function shape(x,y,z){
  const u=curve(x),v=curve(z),corner=Math.abs(u*v)**5;
  const tuck=Math.exp(-((Math.abs(u)-Math.abs(v))**2)*95)*corner;
  return new THREE.Vector3(u*(1+.07*corner),y*(1-.46*tuck-.16*Math.exp(-10*(x*x+z*z))),v*(1+.07*corner));
 }
 for(let i=0;i<vertices.count;i++){
  const p=shape(vertices.getX(i),vertices.getY(i),vertices.getZ(i));
  vertices.setXYZ(i,p.x,p.y,p.z);
 }
 pillow.computeVertexNormals();
 const pathPoints=Array.from({length:64},(_,i)=>shape(Math.cos(i*Math.PI/32),0,Math.sin(i*Math.PI/32)));
 const piping=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pathPoints,true),96,.016,5,true);
 for(const [dx,dz,c,seam,turn,tilt] of [[-.54,-1.32,0xe6ccaa,0xb98a72,-.12,.06],[.44,-1.25,0xc67c78,0xf2bc9f,.12,.32]]){
  const pair=new THREE.Group();
  for(const [geo,color] of [[pillow,c],[piping,seam]])pair.add(prop(color,[0,0,0],[.49,.22,.415],geo));
  pair.position.set(bedX+dx,floor+1.18+tilt*.23,bedZ+dz);
  pillows.push({pair,y:pair.position.y,tilt});
  pair.rotation.set(0,turn,tilt,'YXZ');root.add(pair);
 }
 const blanket=prop(0xb87561,[bedX-.08,floor+1.132,bedZ+1.48],[2.23,.14,.64]);
 for(const dz of [1.25,1.33,1.69])prop(0xf1c698,[bedX-.08,floor+1.206,bedZ+dz],[2.16,.012,.024]);
 prop(0x955445,[bedX-1.19,floor+.89,bedZ+1.48],[.085,.51,.64]);
 for(let i=0;i<8;i++)prop(cream,[bedX-1.19,floor+.602,bedZ+1.208+i*.076],[.025,.105,.025]);
 const pillowMeshes=pillows.flatMap(p=>p.pair.children);
 bindTargets(root.children.slice(bedStart).filter(m=>m.isMesh).concat(pillowMeshes),()=>{bounceAt=performance.now()},[blanket,...pillowMeshes]);
 const bed=new THREE.Group(),bedBase=new THREE.Group();
 bed.position.set(-bedX,-floor,-bedZ);bed.add(...root.children.slice(bedStart));
 bedBase.position.set(wall.right-1.89,floor,bedZ+.96);
 bedBase.scale.set(1.30,1.36,1.56);
 bedBase.add(bed);root.add(bedBase);
 const lampX=wall.right-1.17,lampZ=4.02;
 const base=prop(dark,[lampX,floor+.06,lampZ],[.42,.12,.42],cylinder);
 const pole=prop(brass,[lampX,floor+2.10,lampZ],[.052,4.12,.052],cylinder);
 const readingShade=new THREE.CylinderGeometry(.34,.58,.61,20);
 const shade=prop(0xc8956e,[lampX,floor+4.18,lampZ],[1,1,1],readingShade,0x965736);
 const readingLight=new THREE.PointLight(0xffb57e,4.2,6.1,1.45);
 readingLight.position.set(lampX-.13,floor+3.86,lampZ-.16);root.add(readingLight);
 bindTargets([shade,pole,base],()=>{
  const on=readingLight.intensity===0;
  readingLight.intensity=on?4.2:0;
  shade.material.emissiveIntensity=on?.55:0;
  shade.material.color.setHex(on?0xc8956e:0x735967);
 });
 const textileX=wall.right-.20;
 prop(0x866976,[textileX,1.20,8.66],[.10,1.65,2.75]);
 prop(0xb1949b,[textileX-.057,1.20,8.66],[.02,1.46,2.55]);
 for(const [z,h,c] of [[7.87,.39,0x74667f],[8.36,.70,0x8f687c],[8.86,.92,0x645d78],[9.38,.65,0x8f687c]]){
  prop(c,[textileX-.071,.62+h/2,z],[.014,h,.31]);
 }
 root.userData.reset=()=>{
  padAt=robotAt=leafAt=bounceAt=-Infinity;for(const p of photos)p.at=-Infinity;
  root.userData.record(false);
  if(!glowing)switchString();
  if(!readingLight.intensity)shade.userData.activate();
  for(const p of panels){
   p.palette=0;p.tile.material.color.setHex(themes[0][p.index]);
   p.tile.material.emissive.copy(p.tile.material.color);p.tile.material.emissiveIntensity=.55;p.halo.material.color.copy(p.tile.material.color);p.halo.material.opacity=1;
  }
 };
 return root;
}
