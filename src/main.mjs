import {t,localizePage} from './locale.mjs';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {LocalOutline} from './local-outline.mjs';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {makeDevice} from './devices.mjs';
import {makeWorkshop} from './workshop.mjs';
import {roomCameraDistance} from './room-shell.mjs';
import {makeDeskProps} from './desk-props.mjs';
import {makeUnboxing,openBoxDuration} from './unboxing.mjs';
import {batchAssembly,makeBenchParts,benchCameraPose,isPortraitBench} from './bench-parts.mjs';
import {carryPosition} from './carry-position.mjs';
import {shadeParts} from './toon-parts.mjs';
import {bootCameraPose,powerLightTime} from './pc-boot.mjs';
import {computerPartFunctions} from './computer-parts.mjs';
import {nextAssemblyTask,refreshQuestions} from './assembly-tasks.mjs';
import {memoryLift} from './memory-slot.mjs';
import {cpuLift} from './cpu-socket.mjs';
import {coolerLift} from './cpu-cooler.mjs';
import {graphicsCardLift} from './graphics-card.mjs';
import {powerCableLift} from './power-cable.mjs';
import {rainTapSound,padSound,seatSound,bootBeep,rainLevel,prepareLatchSound,playLatchClick,playUnboxingSound} from './latch-sound.mjs';
import {setupBackgroundMusic} from './background-music.mjs';
import {follow} from './model.mjs';
import {shuffle,canSeat,complete,snapRadius,blueprintEdges} from './assembly-model.mjs';
localizePage();
const $=s=>document.querySelector(s),host=$('#viewport');
const music=$('#background-music');
setupBackgroundMusic($('#app'),music,$('#music-toggle'));
const radioVolume=music.volume;
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:false,alpha:true,powerPreference:'high-performance'});}catch(e){$('#fallback').hidden=false;host.hidden=true;$('#assembly').disabled=true;throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.90;renderer.setClearColor(0x343936,1);host.append(renderer.domElement);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x171c20,175,320);
const pmrem=new THREE.PMREMGenerator(renderer);const envScene=new RoomEnvironment();const environment=pmrem.fromScene(envScene,.035);scene.environment=environment.texture;scene.environmentIntensity=.26;envScene.dispose();pmrem.dispose();
const detailFov=34;
const camera=new THREE.PerspectiveCamera(detailFov,1,.1,350);
const sceneBuffer=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:0});
const composer=new EffectComposer(renderer,sceneBuffer);
const outline=new LocalOutline(new THREE.Vector2(1,1),scene,camera);
outline.visibleEdgeColor.set(0xffdb9c);
outline.hiddenEdgeColor.set(0x967047);
outline.edgeStrength=3.6;
outline.edgeGlow=.12;
composer.addPass(new RenderPass(scene,camera));
composer.addPass(outline);
composer.addPass(new OutputPass());
const fxaa=new ShaderPass(FXAAShader);
composer.addPass(fxaa);
const cameraDirection=new THREE.Vector3();
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;controls.maxPolarAngle=Math.PI*.39;controls.minPolarAngle=.13;controls.enablePan=false;controls.rotateSpeed=.65;controls.zoomSpeed=.75;
const bounce=new THREE.HemisphereLight(0xc6d4ec,0x524033,.58);
scene.add(bounce);
// Soft fill across the workbench keeps the loose parts and socket markings readable
const workLight=new THREE.SpotLight(0xffecd4,1.85,26,.76,.53,0);
workLight.position.set(-.65,14,2.4);
workLight.target.position.set(0,0,.8);
workLight.castShadow=true;
workLight.shadow.mapSize.set(1024,1024);
workLight.shadow.camera.near=1;
workLight.shadow.normalBias=.04;
workLight.shadow.bias=-.00015;
workLight.shadow.radius=3;
scene.add(workLight,workLight.target);
// Point lights have finite range. Outside it their contribution is exactly zero.
// Skip the physical BRDF there without changing the light count or shader variants.
const lights=THREE.ShaderChunk.lights_fragment_begin;
const pointEnd=lights.indexOf('#if ( NUM_SPOT_LIGHTS');
if(pointEnd>0){
 THREE.ShaderChunk.lights_fragment_begin=lights.slice(0,pointEnd)
  .replace('getPointLightInfo( pointLight, geometryPosition, directLight );',`
  #ifdef STANDARD
  if (any(notEqual(pointLight.color, vec3(0.0))) &&
      (pointLight.distance == 0.0 || distance(pointLight.position, geometryPosition) < pointLight.distance)) {
  #endif
  getPointLightInfo( pointLight, geometryPosition, directLight );`)
  .replace('material, reflectedLight );','material, reflectedLight );\n #ifdef STANDARD\n }\n #endif')
  .replace('RE_Direct( directLight,','#ifdef STANDARD\n if (directLight.visible)\n #endif\n RE_Direct( directLight,')+lights.slice(pointEnd);
}
const workshop=makeWorkshop();scene.add(workshop);
// Opaque foreground first: early depth rejection avoids shading buried layers of the desk.
workshop.traverse(mesh=>{
 if(!mesh.isMesh||mesh.material.transparent)return;
 mesh.renderOrder=mesh.name==='work-mat'?2:mesh.name==='desk-boards'?3:mesh.name==='room-floor'?6:mesh.name==='solid-subfloor'?7:5;
});
let vinyl=false;
function setVinyl(on){
 vinyl=on;workshop.userData.decor.record(on);
 music.playbackRate=on ? .91 : 1;
 music.preservesPitch=!on;
}
workshop.userData.decor.toggleRecord=()=>{
 if(vinyl){music.pause();setVinyl(false);return}
 setVinyl(true);music.play().catch(()=>setVinyl(false));
};
$('#music-toggle').addEventListener('click',e=>{
 if(vinyl){e.stopImmediatePropagation();setVinyl(false);kick()}
},true);
const desk=makeDeskProps();workshop.add(desk.root);
const unboxing=makeUnboxing();scene.add(unboxing.root);
const bench=makeBenchParts();scene.add(bench.root);
const targetGuide=new THREE.Group();scene.add(targetGuide);
// One reusable feathered footprint, aligned with the actual drop surface
const landing=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
 transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
 uniforms:{tint:{value:new THREE.Color()},aspect:{value:new THREE.Vector2()},energy:{value:0}},
 vertexShader:`varying vec2 v;
 void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;
 uniform vec3 tint;
 uniform vec2 aspect;
 uniform float energy;
 void main(){
  vec2 q=abs(v)*(aspect+.52)-aspect*.5+.09;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.09;
  float edge=abs(d);
  float width=max(.012,fwidth(d)*.85);
  float core=1.-smoothstep(0.,width*1.6,edge);
  float halo=exp(-edge*(14.+energy*6.));
  float inside=1.-smoothstep(-.05,.05,d);
  float rim=1.-smoothstep(width,2.7*width,abs(d-1.6*width));
  gl_FragColor=vec4(mix(tint,tint*.16,rim*(1.-core)),min(1.,(.54*core+.39*halo+.14*inside+.38*rim)*energy));
  #include <colorspace_fragment>
 }`
}));
landing.renderOrder=9;
const warmInk=new THREE.Color(0xffbf55),readyInk=new THREE.Color(0x74ffce);
let guideStart=0,guidePart=null;
function animateGuide(now){
 if(!landing.parent)return;
 const u=landing.material.uniforms;
 const near=drag?.pull??0;
 const age=Math.max(0,now-guideStart);
 const pulse=reduced.matches?0:Math.sin(age*.004)*.09;
 const settle=reduced.matches?0:Math.exp(-age/115);
 u.tint.value.copy(warmInk).lerp(readyInk,near);
 u.energy.value=.74+pulse+.24*near+.18*settle;
 guideMaterial.color.copy(u.tint.value);
 guideMaterial.opacity=.46+near*.23+pulse;
 const factor=1+settle*.09;
 landing.scale.set(landing.userData.w*factor,landing.userData.h*factor,1);
}
const guideMaterial=new THREE.LineBasicMaterial({color:0xffbc60,transparent:true,opacity:.82,depthTest:false,depthWrite:false,toneMapped:false});
let engine,pieces=[],order=[],selected=null,running=false,finished=false,drag=null,speed=0,angle=0,last=0,frame=0;
let rainTimer=null;
let hoverPointer=null,hoverButton=null,focusedPart=null,sceneTap=null;
let packing='closed',opening=null,boxTap=null,pendingTouch=null;
const touchScreen=matchMedia('(pointer: coarse)');
const errors=new Set();
let wrongChoice=null,misses=0,placementMessage='';
let score=0,feedback=null,best=0;
try{best=Number(localStorage.getItem('pc.best'))||0}catch{}
let seating=null;
let deskTap=null;
let bootAt=null,bootReady=false,relayPlayed=false;
const closeups={
 ram:{lift:memoryLift,aim:'memory',clicks:[203,239],pitch:[.98,1.13],done:255,status:t('Память защёлкнулась','RAM clicked into place')},
 cpu:{lift:cpuLift,aim:'cpu',clicks:[304],pitch:[.87],done:320,status:t('Рычаг закрыт','Lever locked')},
 cooler:{lift:coolerLift,aim:'cooler',clicks:[242],pitch:[.78],done:250,status:t('Кулер закреплён','Cooler secured')},
 gpu:{lift:graphicsCardLift,aim:'gpu',clicks:[240],pitch:[.92],done:248,status:t('Видеокарта закреплена','Graphics card secured')},
 ssd:{aim:'ssd',clicks:[830],pitch:[1.15],done:835,status:t('SSD закреплён','SSD secured')},
 powerCable:{lift:powerCableLift,aim:'powerCable',clicks:[224],pitch:[1.04],done:245,status:t('Питание подключено','Power connected')}
};
const previews=new Map();
let closeupView=null,cameraMove=null,installation=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
const boxLabel=new THREE.Vector3(0,1.43,.30);
const replayLabel=new THREE.Vector3(3.31,.04,3.46);
const projected=new THREE.Vector3();
const hoverName=$('#hover-name'),assemblyButton=$('#assembly'),radioButton=$('#music-toggle');
function report(s){$('#live').textContent=s;}
function disposeEngine(){
 if(!engine)return;
 scene.remove(engine.root,...engine.boot.lights);
 const geometries=new Set(pieces.flatMap(part=>part.outlines.map(line=>line.geometry)));
 const materials=new Set(),textures=new Set();
 engine.root.traverse(object=>{
  if(object.geometry)geometries.add(object.geometry);
  if(object.material)materials.add(object.material);
  if(object.material?.map)textures.add(object.material.map);
 });
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
}
function placementOutlines(part){
 const result=[];
 part.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.material.opacity===0||mesh.userData.noDrawing||mesh.userData.omitFromPlacementGuide)return;
  const geometry=blueprintEdges(mesh.geometry);
  for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
   const matrix=mesh.matrixWorld.clone();
   if(mesh.isInstancedMesh){
    const instance=new THREE.Matrix4();mesh.getMatrixAt(i,instance);matrix.multiply(instance);
   }
   result.push((mesh.isInstancedMesh?geometry.clone():geometry).applyMatrix4(matrix));
  }
  if(mesh.isInstancedMesh)geometry.dispose();
 });
 if(!result.length)return [];
 // The footprint is fixed in world space, including repeated socket pins.
 const merged=mergeGeometries(result,false);
 for(const segment of result)segment.dispose();
 const line=new THREE.LineSegments(merged,guideMaterial);
 line.renderOrder=10;
 return [line];
}
document.fonts.load('16px "Roboto Mono"',t('Сборка','Assembly')).catch(()=>{});
document.fonts.load('16px Gnocchi',t('Сборка','Assembly')).catch(()=>{});
function startProject(){
 refreshQuestions();workshop.userData.resetPicture();workshop.userData.decor.reset();setVinyl(false);
 drag=null;sceneTap=null;controls.enabled=true;targetGuide.clear();
 wrongChoice=null;misses=0;errors.clear();placementMessage='';
 score=0;feedback=null;seating=null;
 deskTap=null;
 packing='closed';opening=null;boxTap=null;pendingTouch=null;unboxing.animate(0);
 bootAt=null;bootReady=false;relayPlayed=false;workLight.intensity=1.85;bounce.intensity=.58;
 music.volume=radioVolume;
 for(const preview of previews.values())scene.remove(preview);
 previews.clear();
 closeupView=null;cameraMove=null;installation=null;
 disposeEngine();selected=null;hoverPointer=null;focusedPart=null;finished=false;running=false;speed=0;angle=0;last=0;pieces=[];
 engine=makeDevice('computer');scene.add(engine.root);
 for(const material of shadeParts(engine.root))material.dispose();
 engine.update?.(0,0);
 engine.root.updateMatrixWorld(true);
 // Keep light counts constant when the package and loose copies change visibility.
 // Both lights stay dark until the computer starts, at their final world positions.
 for(const light of engine.boot.lights)scene.attach(light);
 for(const [id,module] of Object.entries(engine.modules)){
   const children=[...module.children];
   const group=new THREE.Group();engine.root.add(group);engine.root.updateMatrixWorld(true);
   for(const child of children)group.attach(child);
   group.updateMatrixWorld(true);
   const detail=engine[closeups[id]?.aim];
   const hitBounds=detail?.hitBounds;
   const box=hitBounds?hitBounds.clone().translate(engine.root.position):new THREE.Box3().setFromObject(group);
   const home=detail?.pivot?.clone()??box.getCenter(new THREE.Vector3()).sub(engine.root.position);
   for(const child of group.children)child.position.sub(home);
   group.position.copy(home);group.updateMatrixWorld(true);
   const p={id,obj:group,home,installed:false,name:engine.names[id],description:computerPartFunctions[id]};
   p.targetBounds=box;p.outlines=id==='chassis'||detail?[]:placementOutlines(group);
   p.carryBounds=new THREE.Box3().setFromObject(group).translate(group.getWorldPosition(new THREE.Vector3()).negate());
   group.traverse(o=>o.userData.piece=p.id);pieces.push(p);
 }
 batchAssembly(engine.root);
 order=shuffle(pieces);if(order.every((p,i)=>p===pieces[i]))order.reverse();
 for(const p of pieces)p.obj.visible=false;
 bench.load(order);
 const chassis=pieces.find(part=>part.id==='chassis').obj.clone(true);
 chassis.visible=true;chassis.position.set(0,0,0);
 unboxing.load(chassis);
 for(const part of pieces){
  if(!closeups[part.id])continue;
  const preview=part.obj.clone(true);
  preview.position.copy(part.home).add(engine.root.position);
  if(part.id==='ssd')engine.ssd.place(preview,preview.position,0,0);
  else preview.position.y+=closeups[part.id].lift;
  if(part.id==='powerCable')preview.traverse(o=>{if(o.name==='power-wire')o.morphTargetInfluences[0]=1;});
  previews.set(part.id,preview);scene.add(preview);
 }
 desk.primeScore(renderer,best);
 createKeyboardParts();ui();resize();fitCamera();report('');kick();
 warmAssembly();
}

function warmAssembly(){
 const original=renderer.getRenderTarget(),buffer=composer.readBuffer;
 const viewport=buffer.viewport.clone();
 const board=pieces.find(p=>p.id==='board').obj;
 const base=pieces.find(p=>p.id==='chassis').obj;
 const pose=fitPoseInRoom(benchPose());
 const view=camera.clone();
 view.position.copy(pose.position);view.lookAt(pose.target);view.fov=pose.fov;
 view.updateProjectionMatrix();view.updateMatrixWorld();
 renderer.shadowMap.autoUpdate=false;
 try{
  // Upload real meshes with the same lights, shadow maps and output format as gameplay.
  // Only the offscreen warm-up uses a small viewport. Keep the full frustum.
  buffer.viewport.set(0,0,Math.ceil(buffer.width/8),Math.ceil(buffer.height/8));
  renderer.setRenderTarget(buffer);
  bench.unpack(2050);unboxing.animate(1100);
  renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,view);
  unboxing.root.visible=false;
  engine.root.visible=base.visible=true;
  desk.setScore(0,best);
  renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,view);
  board.visible=true;
  selected=pieces.find(p=>p.id==='board');
  updateGuide();animateGuide(performance.now());
  renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,view);
  targetGuide.clear();
  buffer.viewport.copy(viewport);
  outline.renderCamera=view;outline.selectedObjects=[board];
  outline.render(renderer,composer.writeBuffer,buffer,0,false);
 }finally{
  outline.renderCamera=camera;outline.selectedObjects=[];
  selected=null;guidePart=null;
  desk.setScore(null,best);
  buffer.viewport.copy(viewport);
  renderer.setRenderTarget(original);targetGuide.clear();
  engine.root.visible=board.visible=base.visible=false;
  unboxing.root.visible=true;unboxing.animate(0);bench.show(false,null,null);
  renderer.shadowMap.needsUpdate=true;
 }
 requestAnimationFrame(()=>{if(packing==='closed')prepareLatchSound(false)});
}
function createKeyboardParts(){
 $('#modules').replaceChildren(...order.filter(p=>p.id!=='chassis').map(p=>{
  const button=document.createElement('button');button.type='button';
  button.dataset.part=p.id;button.textContent=p.name;
  return button;
 }));
}
function updateGuide(){
 targetGuide.clear();
 if(guidePart!==selected){guidePart=selected;guideStart=performance.now();}
 if(finished||!selected||blockedBy(selected))return;
 const bounds=selected.targetBounds,size=bounds.getSize(new THREE.Vector3());
 const vertical=['bezel','display','crt'].includes(selected.id);
 // Let the raised chip hide the back edge of its socket
 landing.material.depthTest=selected.id==='cpu';
 const w=size.x,h=vertical?size.y:size.z,unit=Math.min(w,h);
 landing.material.uniforms.aspect.value.set(w/unit,h/unit);
 landing.userData.w=w+.52*unit;landing.userData.h=h+.52*unit;
 bounds.getCenter(landing.position);
 landing.rotation.x=vertical?0:-Math.PI/2;
 if(vertical)landing.position.z=bounds.max.z;
 else landing.position.y=bounds.min.y+.04;
 targetGuide.add(landing);
 for(const line of selected.outlines)targetGuide.add(line);
}
// Paint the stationery once. Only the live DOM text changes during assembly.
function prepareStationery(){
 const style=$('#part-info').style;
 const bake=(name,w,h,paint)=>{
  const canvas=document.createElement('canvas');
  canvas.width=w*3;canvas.height=h*3;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.scale(3,3);paint(ctx);
  style.setProperty(name,'url("'+canvas.toDataURL()+'")');
 };
 bake('--paper-top',460,36,c=>{
  c.fillStyle='#e9e5db';
  c.fill(new Path2D('M0 1L198 0L340 2L460 1L459 36L1 36Z'));
 });
 bake('--paper-body',460,64,c=>{
  c.clip(new Path2D('M0 1L175 0L331 2L458 0L460 27L458 49L460 64L248 63L0 64L2 37Z'));
  const paper=c.createLinearGradient(0,0,0,64);
  paper.addColorStop(0,'#faf7ef');paper.addColorStop(1,'#f2eddf');
  c.fillStyle=paper;c.fillRect(0,0,460,64);
  c.fillStyle='#60503b07';c.rotate(.05236);
  for(let y=-25;y<65;y+=5)c.fillRect(0,y,470,1);
 });
 bake('--lens',20,20,c=>{
  c.strokeStyle='#375155';c.lineWidth=3.4;c.lineCap='round';
  c.stroke(new Path2D('M12 12l5.5 5.2'));
  c.lineWidth=2;c.fillStyle='#c1ded8';c.beginPath();c.arc(8,8,6.1,0,Math.PI*2);c.fill();c.stroke();
  c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke(new Path2D('M4.6 8Q5 5 8 4.7'));
 });
}
prepareStationery();
function updatePartInfo(){
 const note=$('#part-info');
 if(packing!=='unpacked'||finished){note.hidden=true;return;}
 const task=nextAssemblyTask(pieces);
 const part=selected||installation?.part;
 const name=part?.name||(task?t('Найди деталь','Find the part'):'');
 const description=part?.description||task?.clue||'';
 let message='';
 if(selected)message=placementMessage||blockedBy(selected);
 else if(!part&&task&&misses===1&&wrongChoice)message=wrongChoice.name+' — '+wrongChoice.description.replace(/^./,letter=>letter.toLowerCase());
 else if(!part&&task&&misses>=2)message=task.hint;
 note.hidden=!name&&!description&&!message;
 note.classList.toggle('is-question',!!task&&!part);
 if($('#part-name').textContent!==name)$('#part-name').textContent=name;
 const line=$('#part-function');
 if(line.textContent!==description){
  line.getAnimations().forEach(animation=>animation.cancel());
  line.textContent=description;
  if(description&&!reduced.matches)line.animate([
   {opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}
  ],{duration:245,easing:'cubic-bezier(.22,.7,.35,1)'});
 }
 const messageLine=$('#part-message');
 messageLine.hidden=!message;
 if(messageLine.textContent!==message)messageLine.textContent=message;
}
function installed(id){return pieces.some(p=>p.id===id&&p.installed);}
function blockedBy(part){
 if(closeups[part.id]&&!installed('board'))return t('Сначала поставь плату','Install the motherboard first');
 if(part.id==='cooler'&&!installed('cpu'))return t('Сначала закрепи процессор','Secure the CPU first');
 if(part.id==='powerCable'&&!installed('power'))return t('Сначала поставь блок питания','Install the power supply first');
 return '';
}
function updatePreviews(){
 if(packing!=='opening'){
  const task=nextAssemblyTask(pieces);
  const hintId=!selected&&!installation&&misses>=2?task?.id:null;
  bench.show(packing==='unpacked'&&!closeupView,drag?.moved?drag.p:null,hintId);
 }
 for(const [id,preview] of previews){
  preview.visible=selected?.id===id&&!blockedBy(selected)&&!drag?.moved&&!selected.obj.visible;
 }
}
function ui(){
 renderer.shadowMap.needsUpdate=true;
 const unpacked=packing==='unpacked';
 $('#app').dataset.packing=packing;
 engine.root.visible=unpacked;unboxing.root.visible=!unpacked;
 updatePreviews();
 updateGuide();
 assemblyButton.hidden=unpacked&&(!closeupView||finished);assemblyButton.disabled=packing==='opening';
 assemblyButton.textContent=unpacked?t('К столу','Back to the workbench'):t('Распаковать','Unpack');
 assemblyButton.classList.toggle('sr-only',!unpacked);
 $('#tray').hidden=!unpacked||finished;
 $('#next').hidden=!bootReady;
 const installedCount=pieces.filter(p=>p.installed).length;
 desk.setScore(unpacked?score:null,best);
 $('#progress-status').textContent=unpacked?t('Счёт ','Score ')+score:'';
 for(const b of $('#modules').children){const p=pieces.find(p=>p.id===b.dataset.part);b.classList.toggle('selected',selected===p);b.classList.toggle('installed',p.installed);b.setAttribute('aria-disabled',String(p.installed));b.setAttribute('aria-pressed',String(selected===p));}
 host.dataset.mode=unpacked?'assembly':'unboxing';host.dataset.total=pieces.length;host.dataset.installed=installedCount;host.dataset.running=running;host.dataset.complete=finished;host.dataset.selected=selected?.id||'';
 host.dataset.score=score;
 updatePartInfo();
}
function stagePoint(){return controls.target.clone().addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),3.8).sub(engine.root.position);}
function select(p){
 if(packing!=='unpacked'||finished||p.installed||installation)return false;
 if(nextAssemblyTask(pieces)?.id!==p.id){
  if(!selected){misses++;errors.add(p.id);wrongChoice=p;}
  else placementMessage=t('Установи выбранную деталь','Install the selected part first');
  if(!reduced.matches)bench.reject(p,performance.now());
  const object=bench.objectFor(p);
  if(object)markFeedback(object,'wrong');
  ui();kick();return false;
 }
 wrongChoice=null;placementMessage='';
 if(selected&&!selected.installed&&selected!==p)selected.obj.visible=false;
 selected=p;focusedPart=null;p.obj.visible=false;p.obj.position.copy(stagePoint());
 const blocked=blockedBy(p);
 setCloseup(closeups[p.id]&&!blocked?p.id:null);
 report(blocked);
 ui();kick();return true;
}
function putBack(){if(!selected||selected.installed)return;selected.obj.rotation.set(0,0,0);drag=null;controls.enabled=true;selected.obj.visible=false;selected=null;placementMessage='';setCloseup(null);ui();report('');kick();}
function screen(v){const p=v.clone().project(camera),r=renderer.domElement.getBoundingClientRect();return new THREE.Vector2((p.x+1)*r.width/2+r.left,(-p.y+1)*r.height/2+r.top);}
function rayAt(e){const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,camera);return ray;}
function pickLoosePart(aim){
 const touchRadius=isPortraitBench(camera.aspect)?Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*44/host.clientHeight:0;
 return bench.pick(aim.ray,touchRadius);
}
function pieceHit(aim,installedOnly=false){
 return aim.intersectObjects(pieces.filter(p=>p.obj.visible&&(!installedOnly||p.installed)).map(p=>p.obj),true)
  .find(hit=>hit.object.visible);
}
const roomSwitches=[],roomBlockers=[];
workshop.traverse(node=>{
 if(node.userData.activate)roomSwitches.push(node);
 else if(node.isMesh&&!node.isInstancedMesh&&!node.material.transparent)roomBlockers.push(node);
});
function roomSwitchAt(aim){
 if(selected||installation||closeupView||packing==='opening'||cameraMove)return null;
 const hit=aim.intersectObjects(roomSwitches,false)[0];
 if(!hit)return null;
 // Only check occlusion on a candidate hit, so ordinary pointer movement stays cheap
 const foreground=packing==='closed'?aim.intersectObject(unboxing.box,true)[0]:pieceHit(aim,true);
 if(foreground&&foreground.distance<hit.distance)return null;
 const blocker=aim.intersectObjects(roomBlockers,false)[0];
 return blocker&&blocker.distance<hit.distance-.005?null:hit.object;
}
function hitsRadio(aim){
 const hit=aim.intersectObject(desk.radioModel,true)[0];
 if(!hit)return false;
 const foreground=packing==='closed'?aim.intersectObject(unboxing.box,true)[0]:pieceHit(aim);
 return !foreground||hit.distance<foreground.distance;
}
function clearFeedback(){
 renderer.shadowMap.needsUpdate=true;
 if(feedback?.kind==='seated')feedback.object.scale.setScalar(1);
 feedback=null;
}
function markFeedback(object,kind){
 clearFeedback();
 feedback={object,kind,start:performance.now()};
}
function returningToBench(now){
 return cameraMove&&!closeupView&&packing==='unpacked'&&!finished&&now-cameraMove.start>=cameraMove.duration*.60;
}
function syncHover(now,hinted){
 let object=null,part=null,button=null,cursor='';
 if(!drag&&(!cameraMove||returningToBench(now))&&packing!=='opening'){
  const keyboardButton=!hoverPointer
   ?radioButton.matches(':focus-visible')?radioButton:assemblyButton.matches(':focus-visible')?assemblyButton:null
   :null;
  const activeButton=hoverButton||keyboardButton;
  if(activeButton&&!activeButton.hidden&&!activeButton.disabled){
   button=activeButton;
  }else if(hoverPointer){
   const aim=rayAt(hoverPointer);
   const loose=packing==='unpacked'&&!installation&&!finished?pickLoosePart(aim):null;
   if(loose){
    part=loose;object=bench.objectFor(loose);cursor='grab';
   }else{
    if(hitsRadio(aim))button=radioButton;
    else if(packing==='closed'&&aim.intersectObject(unboxing.box,true).length)button=assemblyButton;
    else if(packing==='unpacked'&&!selected&&!closeupView&&!installation&&!finished){
     const hit=pieceHit(aim,true);
     part=pieces.find(p=>p.id===hit?.object.userData.piece)||null;
     object=part?.obj??null;
    }
    if(!button&&!object)object=roomSwitchAt(aim);
    if(button||object?.userData.activate)cursor='pointer';
   }
  }else if(focusedPart&&!installation){
   object=bench.objectFor(focusedPart);
  }
 }
 if(button===radioButton)object=desk.radioModel;
 const boxHovered=button===assemblyButton&&packing==='closed';
 if(boxHovered)object=unboxing.box;
 const boxPulse=unboxing.glow(packing==='closed',boxHovered,now,reduced.matches);
 assemblyButton.classList.toggle('is-highlighted',button===assemblyButton&&!boxHovered);
 host.style.cursor=cursor;
 let edgeColor=0xffdb9c,hiddenColor=0x967047,strength=3.6;
 if(packing==='closed'&&(!object||boxHovered)){
  object=unboxing.box;strength=boxHovered?3.9:1.55+boxPulse*1.35;hiddenColor=0x000000;
 }
 if(part&&part===wrongChoice){
  edgeColor=0xff493d;hiddenColor=0x9d3828;
 }
 if(feedback){
  const t=(now-feedback.start)/(feedback.kind==='seated'?340:520);
  if(t>=1){
   clearFeedback();
  }else{
   const seated=feedback.kind==='seated';
   object=feedback.object;
   if(seated&&!reduced.matches){
    const press=Math.min(1,t*2);
    object.scale.setScalar(1-.034*Math.sin(press*Math.PI));
   }
   edgeColor=seated?0xb5ffbe:0xff513e;
   hiddenColor=seated?0x729479:0x9d3828;
   strength=4.8*(1-THREE.MathUtils.smoothstep(t,.25,1));
  }
 }
 const guiding=hinted&&!feedback&&(!object||object===hinted);
 if(guiding){
  object=hinted;edgeColor=0xffdc83;hiddenColor=0x000000;
  strength=reduced.matches?3.5:3.5+1.15*Math.cos(now*.0038);
 }
 outline.edgeGlow=guiding ? .72 : .12;
 outline.visibleEdgeColor.set(edgeColor);
 outline.hiddenEdgeColor.set(object?.userData.rain?0x000000:hiddenColor);
 outline.edgeStrength=strength;
 outline.enabled=!!object;
 const highlight=object?.userData.highlight?.();
 if(highlight)outline.selectedObjects=highlight;
 else if(outline.selectedObjects.length>1||(outline.selectedObjects[0]??null)!==object)outline.selectedObjects=object?[object]:[];
 const label=boxHovered?t('Распаковать','Unpack'):part?.name||(hoverPointer&&button===radioButton?(music.paused||vinyl?t('Включить музыку','Play music'):t('Выключить музыку','Turn off music')):'');
 hoverName.hidden=!label;
 if(label){
  if(hoverName.textContent!==label)hoverName.textContent=label;
  const {left,top,width,height}=host.getBoundingClientRect();
  const position=hoverPointer?{x:hoverPointer.clientX,y:hoverPointer.clientY}:screen(boxLabel);
  const x=position.x-left,y=position.y-top;
  const labelWidth=hoverName.offsetWidth,labelHeight=hoverName.offsetHeight;
  hoverName.style.left=Math.max(6,Math.min(x+15,width-labelWidth-6))+'px';
  hoverName.style.top=(y+17+labelHeight>height-6?Math.max(6,y-labelHeight-12):y+17)+'px';
 }
}
function placeDeskLabel(selector,position){
 const element=$(selector);
 if(element.hidden)return;
 if(position)projected.copy(position).project(camera);
 const docked=!position||Math.abs(projected.x)>.93||Math.abs(projected.y)>.91||Math.abs(projected.z)>1;
 element.classList.toggle('is-docked',docked);
 if(docked){element.style.left='';element.style.top='';return;}
 const padX=Math.min(49,50*(element.offsetWidth+32)/host.clientWidth);
 const padY=Math.min(49,50*(element.offsetHeight+36)/host.clientHeight);
 const percentX=THREE.MathUtils.clamp((1+projected.x)*50,padX,100-padX);
 const percentY=THREE.MathUtils.clamp((1-projected.y)*50,padY,100-padY);
 element.style.left=percentX.toFixed(2)+'%';element.style.top=percentY.toFixed(2)+'%';
}
function syncDeskControls(){
 placeDeskLabel('#assembly',null);
 placeDeskLabel('#next',replayLabel);
}
function seat(p,hitGuide=false){
 if(p.installed||nextAssemblyTask(pieces)?.id!==p.id)return false;
 const blocked=blockedBy(p);
 if(blocked){
  p.obj.visible=false;placementMessage=blocked;report(blocked);ui();kick();return false;
 }
 const distance=hitGuide?0:screen(p.obj.position.clone().add(engine.root.position)).distanceTo(screen(p.home.clone().add(engine.root.position)));
 if(canSeat(p,pieces,distance,snapRadius(host.clientWidth))){
  p.installed=true;p.obj.visible=true;p.obj.position.copy(p.home);selected=null;
  score+=Math.max(20,100-20*errors.size);
  misses=0;errors.clear();wrongChoice=null;placementMessage='';
  if(closeups[p.id]){
   endInstallation();
   prepareLatchSound();
   installation={part:p,start:performance.now(),played:0};
   if(p.id==='ssd')engine.ssd.place(p.obj,p.home,reduced.matches?1:0,reduced.matches?1:0);
   else if(!reduced.matches){
    p.obj.position.y+=closeups[p.id].lift;
    if(p.id==='powerCable')engine.powerCable.setHeight(1);
   }
  }else{
   endSeating();
   const heavy=p.id==='lid'||p.id==='board'||p.id==='crt'||p.id==='power';
   seating={part:p,start:performance.now(),lift:heavy ? .15 : .07,pitch:heavy ? .72 : .98};
   if(reduced.matches)endSeating();
   else p.obj.position.y+=seating.lift;
  }
  finishIfReady();ui();kick();return true;
 }
 p.obj.visible=false;p.obj.position.copy(stagePoint());placementMessage='';
 updatePreviews();updatePartInfo();kick();return false;
}
function endSeating(){
 if(!seating)return;
 renderer.shadowMap.needsUpdate=true;
 const {part,pitch}=seating;
 part.obj.position.copy(part.home);
 seating=null;
 markFeedback(part.obj,'seated');seatSound(part.id,pitch);
 report(part.name+t(' на месте',' installed'));
}
function animateSeating(now){
 if(!seating)return;
 const {part,lift}=seating;
 const t=reduced.matches?1:Math.min(1,advanceTransition(seating,now)/105);
 part.obj.position.y=part.home.y+lift*(1-t*t);
 if(t===1){endSeating();finishIfReady();}
}
function finishIfReady(){
 if(finished||installation||seating||!complete(pieces))return;
 finished=true;running=true;bootAt=performance.now();focusedPart=null;hoverPointer=null;
 closeupView=null;showMonitor(true);
 moveCamera(bootCameraPose(camera.aspect,detailFov),620);
 report(t('ПК запускается','PC starting up'));ui();
}
function animateBoot(now){
 if(bootAt===null||bootReady)return;
 const elapsed=now-bootAt;
 const dip=reduced.matches?0:THREE.MathUtils.smoothstep(elapsed,0,320)*(1-THREE.MathUtils.smoothstep(elapsed,730,1800));
 workLight.intensity=1.85-.44*dip;bounce.intensity=.58-.13*dip;
 workshop.userData.decor.boot(elapsed,reduced.matches);
 const duck=Math.min(1,elapsed/125,Math.max(0,1-(elapsed-625)/550));
 music.volume=radioVolume*(1-.60*duck);
 if(!relayPlayed&&elapsed>=powerLightTime){
  playLatchClick(.75);bootBeep();relayPlayed=true;
 }
 if(engine.boot.update(elapsed,score,reduced.matches,score===100*(pieces.length-1))){
  music.volume=radioVolume;
  best=Math.max(best,score);
  try{localStorage.setItem('pc.best',String(best))}catch{}
  bootReady=true;report(t('Счёт ','Score ')+score);ui();
 }
}
function endInstallation(){
 if(!installation)return;
 const {part}=installation;
 part.obj.position.copy(part.home);
 if(part.id==='ram')engine.memory.setLatches(1);
 else if(part.id==='cpu')engine.cpu.setLever(1);
 else if(part.id==='cooler')engine.cooler.setClips(1);
 else if(part.id==='gpu')engine.gpu.setLatch(1);
 else if(part.id==='ssd'){engine.ssd.place(part.obj,part.home,1,1);engine.ssd.turnScrew(1,true);}
 else{engine.powerCable.setHeight(0);engine.powerCable.setClip(1);}
 installation=null;
}
function animateInstallation(now){
 if(!installation)return;
 const {part,start}=installation;
 const config=closeups[part.id];
 const elapsed=now-start;
 const fraction=(offset,duration)=>THREE.MathUtils.clamp((elapsed-offset)/duration,0,1);
 const eased=progress=>1-(1-progress)**3;
 const instant=reduced.matches;
 let remaining=instant?0:1-eased(fraction(0,175));
 if(!instant&&part.id==='powerCable'){
  remaining=1-.62*eased(fraction(0,130))-.38*fraction(169,55)**2;
 }
 if(part.id!=='ssd')part.obj.position.y=part.home.y+config.lift*remaining;
 if(part.id==='ram')engine.memory.setLatches(instant?1:eased(fraction(135,85)),instant?1:eased(fraction(170,85)));
 else if(part.id==='cpu')engine.cpu.setLever(instant?1:eased(fraction(178,140)));
 else if(part.id==='cooler')engine.cooler.setClips(instant?1:eased(fraction(170,72)));
 else if(part.id==='gpu')engine.gpu.setLatch(instant?1:eased(fraction(174,66)));
 else if(part.id==='ssd'){
  engine.ssd.place(part.obj,part.home,instant?1:eased(fraction(0,200)),instant?1:eased(fraction(225,220)));
  engine.ssd.turnScrew(instant?1:fraction(530,300),instant||elapsed>=500);
 }
 else{
  engine.powerCable.setHeight(remaining);
  engine.powerCable.setClip(instant?1:eased(fraction(169,65)));
 }
 while(installation.played<config.clicks.length&&elapsed>=(instant?installation.played*40:config.clicks[installation.played])){
  seatSound(part.id,config.pitch[installation.played]);
  installation.played++;
 }
 if(elapsed>=(instant?65:config.done)){
  endInstallation();
  markFeedback(part.obj,'seated');report(config.status);
  if(complete(pieces))finishIfReady();
  else setCloseup(null);
 }
}
function beginDrag(p,e,fromTray=false,source=p.obj){
 if(finished||p.installed||installation||drag)return;
 if(fromTray&&!select(p)){e.preventDefault();e.stopPropagation();return;}
 if(!fromTray){selected=p;ui();}
 if(blockedBy(p))return;
 const start=new THREE.Vector2(e.clientX,e.clientY);
 const offset=fromTray?new THREE.Vector2():screen(source.getWorldPosition(new THREE.Vector3())).sub(start);
 drag={p,offset,pointer:e.pointerId,start,moved:false};controls.enabled=false;
 if(!fromTray)renderer.domElement.setPointerCapture(e.pointerId);e.preventDefault();
}
function beginCarry(d){
 if(cameraMove){cameraMove.duration=0;applyCameraMove(performance.now());}
 const {p}=d;
 const home=p.home.clone().add(engine.root.position);
 d.last=d.start?.clone();d.tilt=new THREE.Vector2();
 d.mass=['crt','board','power','lid'].includes(p.id)?1.5:1;
 d.plane=new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),home);
 // Inflate obstacles by the carried part's extent so its edges clear the assembled PC
 d.obstacles=pieces.filter(other=>other.installed&&other.obj.visible).map(other=>{
  const bounds=other.carryBounds.clone().translate(other.obj.getWorldPosition(new THREE.Vector3()));
  bounds.min.sub(p.carryBounds.max).addScalar(-.065);
  bounds.max.sub(p.carryBounds.min).addScalar(.065);
  return bounds;
 });
 d.table=new THREE.Plane(new THREE.Vector3(0,1,0),p.carryBounds.min.y-.055);
}
function moveCarriedPart(d,e){
 const home=screen(d.p.home.clone().add(engine.root.position));
 const cursor=new THREE.Vector2(e.clientX+d.offset.x,e.clientY+d.offset.y);
 const pull=1-THREE.MathUtils.smoothstep(cursor.distanceTo(home),10,snapRadius(host.clientWidth)*2.25);
 cursor.lerp(home,pull*.86);
 d.pull=pull;
 if(d.last&&!reduced.matches){
  d.tilt.set(e.clientX-d.last.x,e.clientY-d.last.y).clampLength(0,28).multiplyScalar((1-pull)*.003/d.mass);
  d.last.set(e.clientX,e.clientY);
 }
 const aim=rayAt({clientX:cursor.x,clientY:cursor.y}).ray;
 const point=carryPosition(aim,d.plane,d.table,d.obstacles,new THREE.Vector3());
 if(!point)return;
 d.p.obj.position.copy(point.sub(engine.root.position));
 if(!d.p.obj.visible){d.p.obj.visible=true;updatePreviews();}
 kick();
}
window.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;
 if(!drag.moved){
  if(Math.hypot(e.clientX-drag.start.x,e.clientY-drag.start.y)<=5)return;
  drag.moved=true;beginCarry(drag);
 }
 moveCarriedPart(drag,e);
});
function sway(dt){
 if(!drag?.moved||reduced.matches)return false;
 const {tilt,mass,p}=drag,rotation=p.obj.rotation;
 const k=1-Math.exp(-dt*24/mass);
 rotation.z+=(-tilt.x-rotation.z)*k;
 rotation.x+=(tilt.y-rotation.x)*k;
 tilt.multiplyScalar(Math.exp(-dt*13/mass));
 return Math.abs(rotation.x)+Math.abs(rotation.z)+tilt.length()>.0004;
}
function release(e,cancel=false){
 if(!drag||e.pointerId!==drag.pointer)return;
 const d=drag;drag=null;d.p.obj.rotation.set(0,0,0);controls.enabled=true;
 if(cancel){d.p.obj.visible=false;d.p.obj.position.copy(stagePoint());}
 if(d.moved&&!cancel){
  const r=host.getBoundingClientRect();
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
   moveCarriedPart(d,e);
   seat(d.p,rayAt(e).ray.intersectsBox(d.p.targetBounds));
  }
  else{d.p.obj.visible=false;selected=null;placementMessage='';setCloseup(null);ui();}
 }
 updatePreviews();
 kick();
}
window.addEventListener('pointerup',e=>release(e));window.addEventListener('pointercancel',e=>release(e,true));
$('#modules').addEventListener('pointerdown',e=>{const part=partInTray(e.target);if(part&&e.button===0)beginDrag(part,e,true);});
$('#modules').addEventListener('click',e=>{
 const part=partInTray(e.target);
 if(e.detail===0&&part&&!part.installed&&select(part))host.focus({preventScroll:true});
});
function partInTray(target){
 const button=target instanceof Element?target.closest('#modules [data-part]'):null;
 return pieces.find(p=>p.id===button?.dataset.part)||null;
}
$('#modules').addEventListener('focusin',e=>{hoverPointer=null;focusedPart=partInTray(e.target);kick();});
$('#modules').addEventListener('focusout',e=>{focusedPart=partInTray(e.relatedTarget);kick();});
function trackHover(e){
 if(e.pointerType!=='mouse')return;
 hoverPointer=e.buttons?null:{clientX:e.clientX,clientY:e.clientY};
 kick();
}
for(const name of ['pointermove','pointerdown','pointerup'])renderer.domElement.addEventListener(name,trackHover,true);
renderer.domElement.addEventListener('pointerleave',()=>{hoverPointer=null;kick();});
assemblyButton.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hoverButton=assemblyButton;kick();}});
assemblyButton.addEventListener('pointerleave',()=>{hoverButton=null;kick();});
for(const button of [assemblyButton,radioButton]){
 button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))hoverPointer=null;kick();});
 button.addEventListener('blur',kick);
}
renderer.domElement.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 if(cameraMove&&packing==='unpacked'&&!closeupView&&!finished&&!returningToBench(performance.now())){e.stopImmediatePropagation();return;}
 if(e.pointerType==='touch'&&!e.isPrimary){pendingTouch=null;sceneTap=null;deskTap=null;boxTap=null;return;}
 const aim=rayAt(e);
 const loose=packing==='unpacked'&&!finished?pickLoosePart(aim):null;
 if(!loose&&hitsRadio(aim)){sceneTap=null;deskTap={id:e.pointerId,x:e.clientX,y:e.clientY};return;}
 const decor=!loose&&roomSwitchAt(aim);
 if(decor){sceneTap=null;deskTap={id:e.pointerId,x:e.clientX,y:e.clientY,decor};return;}
 if(packing!=='unpacked'||finished)return;
 // Let OrbitControls handle swipes across loose parts. Only a tap counts as a guess.
 if(e.pointerType==='touch'&&loose&&loose.id!==nextAssemblyTask(pieces)?.id){
  if(e.isPrimary)pendingTouch={id:e.pointerId,x:e.clientX,y:e.clientY,part:loose};
  return;
 }
 if(loose){beginDrag(loose,e,true);return;}
 const hit=pieceHit(aim);
 const preview=selected?previews.get(selected.id):null;
 if(preview?.visible){
  const previewHit=aim.intersectObject(preview,true).find(result=>result.object.visible);
  if(previewHit&&(!hit||previewHit.distance<hit.distance)){
   sceneTap={id:e.pointerId,x:e.clientX,y:e.clientY};
   beginDrag(selected,e,false,preview);
   return;
  }
 }
 const part=pieces.find(p=>p.id===hit?.object.userData.piece);
 if(part&&!part.installed){beginDrag(part,e);return;}
 if(selected&&!selected.installed)sceneTap={id:e.pointerId,x:e.clientX,y:e.clientY};
},true);
renderer.domElement.addEventListener('pointerup',e=>{
 if(pendingTouch?.id===e.pointerId){
  const tap=pendingTouch;pendingTouch=null;
  if(Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=8)select(tap.part);
  return;
 }
 const tap=sceneTap;sceneTap=null;
 if(!tap||tap.id!==e.pointerId||drag?.moved||!selected||selected.installed||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)return;
 const home=selected.home.clone().add(engine.root.position);
 const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),home);
 const aim=rayAt(e).ray;
 const point=aim.intersectPlane(plane,new THREE.Vector3());
 if(point){
  selected.obj.position.copy(point.sub(engine.root.position));
  seat(selected,aim.intersectsBox(selected.targetBounds));
 }
},true);
renderer.domElement.addEventListener('pointermove',e=>{
 if(pendingTouch?.id===e.pointerId&&Math.hypot(e.clientX-pendingTouch.x,e.clientY-pendingTouch.y)>8)pendingTouch=null;
},true);
renderer.domElement.addEventListener('pointercancel',()=>{sceneTap=null;pendingTouch=null;});
renderer.domElement.addEventListener('pointerdown',e=>{
 if(deskTap||packing!=='closed'||e.button!==0)return;
 const hit=rayAt(e).intersectObject(unboxing.root,true).find(result=>result.object.visible);
 if(hit)boxTap={id:e.pointerId,x:e.clientX,y:e.clientY};
});
renderer.domElement.addEventListener('pointerup',e=>{
 const action=deskTap;deskTap=null;
 if(action?.id===e.pointerId&&Math.hypot(e.clientX-action.x,e.clientY-action.y)<=5){
  if(!action.decor)radioButton.click();
  else if(roomSwitchAt(rayAt(e))?.userData.activate===action.decor.userData.activate){
   const hit=rayAt(e).intersectObject(action.decor,false)[0];
   action.decor.userData.activate(hit?.point);
   if(action.decor.userData.rain)rainTapSound();
   else if(action.decor.userData.arcade)padSound();
   else playLatchClick(1.24,.24);
   kick();
  }
 }
 const tap=boxTap;boxTap=null;
 if(packing==='closed'&&tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=5)$('#assembly').click();
});
renderer.domElement.addEventListener('pointercancel',()=>{boxTap=null;deskTap=null;});
function openPackage(){
 if(packing!=='closed')return;
 prepareLatchSound();rainLevel(music.paused);playUnboxingSound('boxOpen');
 if(reduced.matches){finishUnboxing();return;}
 packing='opening';controls.enabled=false;
 opening={start:performance.now(),rustled:false,landed:false,shadowStep:0};
 renderer.shadowMap.autoUpdate=false;
 ui();renderer.shadowMap.needsUpdate=false;moveCamera(benchPose(),720);kick();
}
function finishUnboxing(){
 packing='unpacked';opening=null;controls.enabled=true;
 // The box has moved away from the pointer. Wait for fresh input before highlighting the chassis.
 hoverPointer=null;
 renderer.shadowMap.needsUpdate=true;
 const chassis=pieces.find(part=>part.id==='chassis');
 chassis.installed=true;chassis.obj.visible=true;

 ui();fitCamera();report(t('Корпус на столе','Chassis on the workbench'));kick();
}
function animateUnboxing(now){
 if(!opening)return;
 const elapsed=advanceTransition(opening,now);
 // Refresh the shadow atlas only as the lid, box and payload change silhouette.
 const step=elapsed>=900?1:0;
 if(step!==opening.shadowStep){renderer.shadowMap.needsUpdate=true;opening.shadowStep=step;}
 unboxing.animate(elapsed);
 if(bench.unpack(elapsed)&&!opening.landed){
  opening.landed=true;playLatchClick(.67,.38);
 }
 if(!opening.rustled&&elapsed>=565){
  playUnboxingSound('partsRustle');opening.rustled=true;
 }
 if(elapsed>=openBoxDuration)finishUnboxing();
}
function closeupPose(id){
 const target=engine[closeups[id].aim].focus.clone().add(engine.root.position);
 const aspect=Math.max(.35,camera.aspect);
 const distance=Math.max(id==='powerCable'||id==='ssd'?2.8:3.35,2.1/(2*Math.tan(17*Math.PI/180)*aspect*.82));
 const direction=id==='ssd'?new THREE.Vector3(.22,1.12,1):id==='gpu'?new THREE.Vector3(-1,1.3,.44):id==='cooler'?new THREE.Vector3(-1,.9,.27):id==='powerCable'?new THREE.Vector3(.92,.9,.72):new THREE.Vector3(id==='cpu'?-.51:.26,id==='cpu'?1.26:.86,1);
 const position=target.clone().addScaledVector(direction.normalize(),distance);
 return {target,position};
}
function moveCamera(pose,duration=280){
 cameraMove={...fitPoseInRoom(pose),fromTarget:controls.target.clone(),fromPosition:camera.position.clone(),fromFov:camera.fov,start:performance.now(),duration:reduced.matches?0:duration};
 if(!cameraMove.duration)applyCameraMove(cameraMove.start);
 kick();
}
// A delayed browser frame must not skip the arc of a part or jump the camera.
function advanceTransition(state,now){
 const gap=Math.max(0,now-(state.lastFrame??state.start));
 state.lastFrame=Math.max(now,state.start);
 const pause=Math.min(50,Math.max(0,gap-50),200-(state.delay||0));
 state.start+=pause;state.delay=(state.delay||0)+pause;
 return Math.max(0,now-state.start);
}
function applyCameraMove(now){
 if(!cameraMove)return;
 const move=cameraMove;
 const progress=move.duration?THREE.MathUtils.clamp(advanceTransition(move,now)/move.duration,0,1):1;
 const eased=progress*progress*(3-2*progress);
 camera.position.lerpVectors(move.fromPosition,move.position,eased);
 controls.target.lerpVectors(move.fromTarget,move.target,eased);
 setCameraFov(THREE.MathUtils.lerp(move.fromFov,move.fov,eased));
 camera.lookAt(controls.target);
 camera.updateMatrixWorld();
 if(progress===1){
  cameraMove=null;
  limitCameraOrbit();
 }
}
function setCloseup(id){
 if(id){
  if(closeupView?.id===id)return;
  if(!closeupView)closeupView=cameraMove
   ?{position:cameraMove.position.clone(),target:cameraMove.target.clone(),fov:cameraMove.fov}
   :{position:camera.position.clone(),target:controls.target.clone(),fov:camera.fov};
  closeupView.id=id;showMonitor(false);
  moveCamera(closeupPose(id));
 }else if(closeupView){
  const previous=closeupView;closeupView=null;showMonitor(true);moveCamera(previous);
 }else return;
 host.style.cursor='';
 ui();
}
function showMonitor(visible){
 engine.root.getObjectByName('case-front').visible=visible;
 // The elevated monitor can occlude the socket once it has been assembled.
 for(const part of pieces){
  if(part.installed&&['lid','stand','crt','bezel','display'].includes(part.id))part.obj.visible=visible;
 }
}
function benchPose(){
 return benchCameraPose(camera.aspect,detailFov);
}
function setCameraFov(fov){
 if(camera.fov===fov)return;
 camera.fov=fov;camera.updateProjectionMatrix();
}
function fitPoseInRoom({target,position,fov=detailFov}){
 const direction=position.clone().sub(target),distance=direction.length();
 const available=roomCameraDistance(target,direction.normalize());
 if(distance<=available)return {target,position,fov};
 const tangent=Math.tan(THREE.MathUtils.degToRad(fov/2))*distance/available;
 return {target,position:target.clone().addScaledVector(direction,available),fov:THREE.MathUtils.radToDeg(2*Math.atan(tangent))};
}
function updateRoomCamera(){
 controls.update();
 cameraDirection.subVectors(camera.position,controls.target);
 const distance=cameraDirection.length();
 const available=roomCameraDistance(controls.target,cameraDirection.normalize());
 // Fit the long edge of the desk as it turns across a narrow screen. Pinch zoom
 // still changes the orbit radius independently of the framing angle.
 if(isPortraitBench(camera.aspect)&&packing==='unpacked'&&!closeupView&&!finished){
  const azimuth=Math.atan2(cameraDirection.x,cameraDirection.z);
  setCameraFov(benchCameraPose(camera.aspect,detailFov,azimuth).fov);
 }
 if(distance>available){
  camera.position.copy(controls.target).addScaledVector(cameraDirection,available);
  camera.lookAt(controls.target);
 }
}
function currentCameraPose(){
 if(packing==='closed'){
  const aspect=Math.max(.35,camera.aspect);
  const distance=Math.max(13.45,6.4/(2*Math.tan(17*Math.PI/180)*aspect*.84));
  const target=new THREE.Vector3(0,1.88,-.36);
  return {target,position:target.clone().addScaledVector(new THREE.Vector3(-.35,.76,1).normalize(),distance)};
 }
 if(finished)return bootCameraPose(camera.aspect,detailFov);
 if(closeupView)return closeupPose(closeupView.id);
 return benchPose();
}
function limitCameraOrbit({target,position}=fitPoseInRoom(currentCameraPose())){
 const azimuth=Math.atan2(position.x-target.x,position.z-target.z);
 const mobile=isPortraitBench(camera.aspect)||touchScreen.matches;
 const overview=mobile&&!closeupView&&!finished;
 const centre=overview?0:azimuth;
 const halfArc=THREE.MathUtils.degToRad(overview?(packing==='closed'?48:90):closeupView||finished?12:16);
 controls.rotateSpeed=overview&&packing==='unpacked'?Math.max(.65,.66/camera.aspect):.65;
 controls.minDistance=closeupView?2:6;
 controls.maxDistance=Math.max(controls.minDistance,position.distanceTo(target)*(closeupView?1.18:1.13));
 controls.minAzimuthAngle=centre-halfArc;
 controls.maxAzimuthAngle=centre+halfArc;
}
function fitCamera(){
 cameraMove=null;
 const pose=fitPoseInRoom(currentCameraPose());
 const {target,position,fov}=pose;
 limitCameraOrbit(pose);
 controls.target.copy(target);camera.position.copy(position);setCameraFov(fov);
 updateRoomCamera();kick();
}
function resize(){
 const width=host.clientWidth,height=host.clientHeight;
 renderer.setSize(width,height,false);composer.setSize(width,height);
 fxaa.uniforms.resolution.value.set(1/renderer.domElement.width,1/renderer.domElement.height);
 camera.aspect=width/height;camera.updateProjectionMatrix();
 bench.setPortrait(isPortraitBench(camera.aspect));kick();
}
// Keep at most two frames in flight. Never block the browser on a GPU readback.
const gl=renderer.getContext(),pendingFrames=[];
renderer.domElement.addEventListener('webglcontextlost',()=>{pendingFrames.length=0;});
function tick(now){
 frame=0;
 if(gl.isContextLost())return;
 while(pendingFrames.length){
  const fence=pendingFrames[0];
  if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)break;
  gl.deleteSync(pendingFrames.shift());
 }
 if(pendingFrames.length>=2){kick();return;}
 const dt=Math.min((now-last)/1000||.016,.05);last=now;
 animateUnboxing(now);applyCameraMove(now);animateSeating(now);animateInstallation(now);animateBoot(now);
 const swaying=sway(dt);
 const partsShaking=bench.animateRejections(now,reduced.matches);
 speed=follow(speed,running?1:0,dt,.52);angle+=speed*dt*3.5;
 if(engine.update)engine.update(reduced.matches?0:angle,finished?speed:0);host.dataset.motion=angle.toFixed(3);
 if(!cameraMove)updateRoomCamera();
 camera.updateMatrixWorld();
 const roomAnimating=workshop.userData.updateView(camera,now,reduced.matches);
 const dustInView=desk.animateDust(camera,now,reduced.matches);
 const radioAnimating=desk.animateRadio(!vinyl&&!music.paused,now,reduced.matches);
 const hinted=bench.illuminate(now,reduced.matches);
 syncHover(now,hinted);
 animateGuide(now);
 if(!opening&&(drag?.moved||installation||seating||partsShaking||feedback?.kind==='seated'))renderer.shadowMap.needsUpdate=true;
 composer.render(dt);
 const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
 if(fence)pendingFrames.push(fence);
 syncDeskControls();
 if(selected){host.dataset.partPos=screen(selected.obj.position.clone().add(engine.root.position)).toArray().join(',');host.dataset.homePos=screen(selected.home.clone().add(engine.root.position)).toArray().join(',');}
 if(document.hidden)return;
 if((running&&!reduced.matches)||bootAt!==null&&!bootReady||cameraMove||seating||installation||opening||partsShaking||swaying||feedback)kick();
 else if(((packing==='closed'||hinted||selected)&&!reduced.matches||roomAnimating||dustInView||radioAnimating)&&!frame&&rainTimer===null){
  const interval=packing==='closed'&&!reduced.matches?33:radioAnimating?42:56;
  rainTimer=setTimeout(()=>{rainTimer=null;kick();},interval);
 }
}
function kick(){
 if(rainTimer!==null){clearTimeout(rainTimer);rainTimer=null;}
 if(!frame&&!document.hidden)frame=requestAnimationFrame(tick);
}
renderer.domElement.addEventListener('webglcontextrestored',kick);
controls.addEventListener('change',kick);
reduced.addEventListener('change',kick);
function mixRoom(){rainLevel(music.paused);kick()}
document.addEventListener('visibilitychange',mixRoom);
music.addEventListener('play',mixRoom);
music.addEventListener('pause',mixRoom);

assemblyButton.onclick=()=>{
 if(packing!=='unpacked'){openPackage();return;}
 if(closeupView){if(selected)putBack();else setCloseup(null);}
};
$('#next').onclick=startProject;
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&selected){putBack();}
 if(e.key==='Enter'&&selected&&!selected.installed&&(!(e.target instanceof HTMLButtonElement)||e.target.dataset.part===selected.id)){seat(selected,!selected.obj.visible);e.preventDefault();}
 if(selected&&!drag&&!selected.installed&&!blockedBy(selected)&&e.key.startsWith('Arrow')){
  const movement={p:selected,offset:new THREE.Vector2()};
  beginCarry(movement);
  const previous=screen(selected.obj.position.clone().add(engine.root.position));
  const dx=(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*13;
  const dy=(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*13;
  moveCarriedPart(movement,{clientX:previous.x+dx,clientY:previous.y+dy});e.preventDefault();
 }
});
window.addEventListener('resize',()=>{resize();fitCamera();});document.addEventListener('visibilitychange',kick);
startProject();
