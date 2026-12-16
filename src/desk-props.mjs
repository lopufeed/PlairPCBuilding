import {t} from './locale.mjs';
import * as THREE from 'three';
import {softBox} from './soft-box.mjs';

const paperCenter=new THREE.Vector3(-.96,.045,-3.73);
const radioCenter=new THREE.Vector3(1.97,.42,-3.89);
const width=768,height=480;

function drawComputerSheet(context,score,best){
 context.fillStyle='#ecdfbc';context.fillRect(0,0,width,height);
 context.strokeStyle='#b8aa87';context.lineWidth=3;context.strokeRect(20,20,width-40,height-40);
 context.beginPath();
 for(let x=32;x<width-24;x+=24){context.moveTo(x,25);context.lineTo(x,height-25);}
 for(let y=32;y<height-24;y+=24){context.moveTo(25,y);context.lineTo(width-25,y);}
 context.strokeStyle='#c8c0a3';context.lineWidth=1.6;context.stroke();
 context.save();
 context.translate(331,33);
 context.lineJoin='round';context.lineCap='round';context.lineWidth=6.5;
 context.strokeStyle='#34575c';
 // CRT, desktop case and keyboard form one simple drawing
 for(const [color,points] of [
  ['#d6cba8',[[79,33],[134,17],[363,29],[363,202],[320,229],[79,219]]],
  ['#eadcb6',[[79,33],[320,43],[320,229],[79,219]]],
  ['#c5c6a9',[[100,59],[296,67],[296,197],[100,191]]],
  ['#d6cba8',[[72,230],[338,238],[365,204],[390,226],[353,300],[63,286]]],
  ['#eadcb6',[[72,230],[338,238],[353,300],[63,286]]],
  ['#eadcb6',[[39,316],[322,326],[349,367],[18,359]]],
 ]){
  context.beginPath();
  for(const [i,[x,y]] of points.entries()){if(i===0)context.moveTo(x,y);else context.lineTo(x,y);}
  context.closePath();context.fillStyle=color;context.fill();context.stroke();
 }
 context.lineWidth=5;
 context.strokeStyle='#638881';
 context.beginPath();context.moveTo(132,103);context.lineTo(156,119);context.lineTo(132,135);
 context.moveTo(172,134);context.lineTo(209,135);context.stroke();
 context.strokeStyle='#59635c';
 context.beginPath();context.moveTo(95,264);context.lineTo(180,268);
 context.moveTo(210,269);context.lineTo(250,271);
 context.moveTo(68,334);context.lineTo(288,342);
 context.moveTo(48,347);context.lineTo(311,355);context.stroke();
 context.fillStyle='#638881';context.beginPath();context.arc(319,279,7,0,Math.PI*2);context.fill();
 context.restore();
 context.save();
 context.strokeStyle='#89998e';context.lineWidth=3;context.setLineDash([12,10]);
 context.beginPath();context.moveTo(372,424);context.lineTo(710,424);
 context.moveTo(716,68);context.lineTo(716,406);context.stroke();
 context.restore();
 if(score!==null){
  context.save();context.translate(171,285);context.rotate(-.07);
  context.textAlign='center';context.fillStyle='#496869';
  context.font='600 35px "Segoe UI", sans-serif';context.fillText(t('СЧЁТ','SCORE'),0,-93);
  context.font='italic 700 102px "Segoe UI", sans-serif';
  context.fillStyle='#365759';context.fillText(String(score),0,0,268);
  context.strokeStyle='#6b8580';context.lineWidth=4;
  context.beginPath();context.moveTo(-124,19);context.quadraticCurveTo(-22,25,120,14);context.stroke();
  if(best){context.font='600 31px "Segoe UI",sans-serif';context.fillText(t('РЕКОРД ','BEST ')+best,0,78,278)}
  context.restore();
 }
}

function makeMusicNotes(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const context=canvas.getContext('2d');
 context.fillStyle=context.strokeStyle='#fff5de';context.lineWidth=5;context.lineCap='round';
 context.beginPath();context.ellipse(22,46,12,8,-.4,0,Math.PI*2);context.fill();
 context.beginPath();context.moveTo(32,44);context.lineTo(32,9);
 context.bezierCurveTo(35,18,53,18,50,31);context.stroke();
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 return [0xffd69a,0xffe6ab,0xffc58a].map(color=>{
  const material=new THREE.SpriteMaterial({map:texture,color,transparent:true,depthWrite:false,toneMapped:false});
  const note=new THREE.Sprite(material);note.visible=false;return note;
 });
}

export function makeDeskProps(){
 const root=new THREE.Group(),materials=new Map();
 const material=color=>{
  if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.83}));
  return materials.get(color);
 };
 function block(color,pos,size,parent=root){
  const mesh=new THREE.Mesh(softBox(...size,.055),material(color));
  mesh.position.set(...pos);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  return mesh;
 }
 function cylinder(color,pos,r,h,parent=root,axis='y'){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,18),material(color));
  mesh.position.set(...pos);if(axis==='z')mesh.rotation.x=Math.PI/2;
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 }
 const [px,py,pz]=paperCenter.toArray();
 const paperModel=new THREE.Group(),radioModel=new THREE.Group();
 root.add(paperModel,radioModel);
 block(0xa96344,[px,.016,pz],[3.02,.045,1.80],paperModel);
 block(0xe4cda2,[px,.043,pz],[2.96,.035,1.75],paperModel);
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d',{willReadFrequently:true});
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 const page=new THREE.Mesh(new THREE.PlaneGeometry(2.96,1.75),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
 page.rotation.x=-Math.PI/2;page.position.set(px,py+.017,pz);paperModel.add(page);
 const pencil=block(0xd7a45e,[px+1.66,.049,pz+.60],[.59,.043,.048]);pencil.rotation.y=-.45;

 const [rx,ry,rz]=radioCenter.toArray();
 block(0x986346,[rx,.246,rz],[1.45,.49,.59],radioModel);
 block(0xe0c18c,[rx,.255,rz+.292],[1.38,.422,.045],radioModel);
 for(let i=0;i<8;i++)block(0x654735,[rx-.56+i*.078,.263,rz+.322],[.032,.22,.022],radioModel);
 cylinder(0x51392b,[rx+.41,.269,rz+.339],.116,.054,radioModel,'z');
 cylinder(0xd0a466,[rx+.41,.269,rz+.371],.079,.024,radioModel,'z');
 block(0x524438,[rx+.40,ry,rz+.16],[.27,.065,.044],radioModel);
 const sticker=block(0xffdf9e,[rx-.37,.498,rz+.015],[.34,.011,.22],radioModel);
 sticker.rotation.y=-.23;
 cylinder(0xe57653,[rx-.405,.506,rz+.01],.067,.01,radioModel);
 block(0x659794,[rx+.057,.498,rz-.033],[.15,.011,.17],radioModel).rotation.y=.19;
 const radioLed=new THREE.MeshStandardMaterial({color:0x544d35,emissive:0xffbc62,emissiveIntensity:0});
 const indicator=new THREE.Mesh(new THREE.BoxGeometry(.061,.039,.022),radioLed);
 indicator.position.set(rx+.62,.363,rz+.338);radioModel.add(indicator);
 const musicNotes=makeMusicNotes();
 root.add(...musicNotes);

 const lampX=-5.74,lampZ=-4.14;
 const base=cylinder(0x53463c,[lampX,.055,lampZ],.33,.11);
 const stem=cylinder(0x8c694d,[lampX,.79,lampZ],.045,1.44);
 const shade=new THREE.Mesh(new THREE.CylinderGeometry(.19,.39,.33,18,1,true),material(0xd0a46d));
 shade.material.side=THREE.DoubleSide;
 shade.material.emissive.setHex(0xec8f43);
 shade.material.emissiveIntensity=.33;
 shade.position.set(lampX,1.55,lampZ);root.add(shade);
 const pool=new THREE.PointLight(0xffbb78,5.6,5.5,1.45);
 pool.position.set(lampX,1.35,lampZ+.08);root.add(pool);
 const lamp=[base,stem,shade];
 let lampOn=true;
 function toggleLamp(){
  lampOn=!lampOn;
  pool.intensity=lampOn?5.6:0;
  shade.material.emissiveIntensity=lampOn?.33:0;
  shade.material.color.setHex(lampOn?0xd0a46d:0x846650);
 }
 for(const piece of lamp){
  piece.userData.activate=toggleLamp;piece.userData.highlight=()=>lamp;
 }
 // A handful of dust motes drifting through the cone of the desk lamp
 const dustGeometry=new THREE.BufferGeometry();
 const motes=new THREE.BufferAttribute(new Float32Array(16*3),3).setUsage(THREE.DynamicDrawUsage);
 dustGeometry.setAttribute('position',motes);
 const dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({
  color:0xffdfa1,size:.038,transparent:true,opacity:.58,depthWrite:false,toneMapped:false
 }));
 dust.position.set(lampX,.65,lampZ+.22);
 dustGeometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1.1);
 root.add(dust);
 const lampZone=new THREE.Sphere(dust.position,1.1);
 const frustum=new THREE.Frustum(),projection=new THREE.Matrix4();
 const idlePage=canvas.cloneNode(),idleTexture=new THREE.CanvasTexture(idlePage);
 idleTexture.colorSpace=THREE.SRGBColorSpace;
 drawComputerSheet(idlePage.getContext('2d'),null,0);
 const firstPage=canvas.cloneNode(),firstTexture=new THREE.CanvasTexture(firstPage);
 firstTexture.colorSpace=THREE.SRGBColorSpace;
 let firstBest,lastScore,lastBest,lastRadioFrame=-Infinity;
 return {
  root,radioModel,
  animateDust(camera,time,reduced){
   dust.visible=lampOn&&!reduced&&frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsSphere(lampZone);
   if(!dust.visible)return false;
   const t=time*.001;
   for(let i=0;i<motes.count;i++){
    const angle=t*(.22+.04*(i%5))+i*2.4;
    const h=Math.sin(t*.38+i*4.3),radius=(.28-.12*h)*(1+.12*(i%5));
    motes.setXYZ(i,Math.sin(angle)*radius,h*.52,Math.cos(angle*1.19)*radius);
   }
   motes.needsUpdate=true;
   return true;
  },
  primeScore(renderer,best){
   firstBest=best;
   drawComputerSheet(firstPage.getContext('2d'),100,best);
   firstTexture.needsUpdate=true;
   renderer.initTexture(firstTexture);
   this.setScore(0,best);
   renderer.initTexture(texture);
  },
  setScore(score,best){
   if(score===100&&best===firstBest){page.material.map=firstTexture;return;}
   page.material.map=score===null?idleTexture:texture;
   if(score===null)return;
   if(score===lastScore&&best===lastBest)return;
   lastScore=score;lastBest=best;
   drawComputerSheet(context,score,best);texture.needsUpdate=true;
  },
  animateRadio(on,now,reduced){
   if(on)lastRadioFrame=now;
   const fade=on ? 1 : reduced ? 0 : THREE.MathUtils.clamp(1-(now-lastRadioFrame)/400,0,1);
   radioLed.emissiveIntensity=on ? .8 : 0;
   musicNotes.forEach((note,i)=>{
    note.visible=fade>0&&(!reduced||i===0);
    if(!note.visible)return;
    const phase=reduced ? .30 : (now/1720+i/musicNotes.length)%1;
    const drift=Math.sin(phase*Math.PI)*.25;
    note.position.set(rx+.08-phase*.51+drift,.55+phase*1.31,rz-.06-phase*.98+Math.sin(i*2.4)*.11);
    note.scale.setScalar(.37+phase*.16);
    note.material.opacity=fade*(reduced ? .85 : Math.min(1,phase*9,(1-phase)*3));
    note.material.rotation=-.18+phase*.33;
   });
   return fade>0&&!reduced;
  }
 };
}
