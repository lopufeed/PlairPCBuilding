import * as THREE from 'three';

const bands=new THREE.DataTexture(new Uint8Array([75,122,184,255]),4,1,THREE.RedFormat);
bands.minFilter=THREE.NearestFilter;
bands.magFilter=THREE.NearestFilter;
bands.generateMipmaps=false;
bands.needsUpdate=true;

function inkEdges(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  float edge=1.0-abs(dot(normalize(vViewPosition),normal));
  outgoingLight=mix(outgoingLight,vec3(.023,.016,.047),.57*smoothstep(.74,.97,edge));
  outgoingLight+=vec3(.062,.052,.044)*smoothstep(.39,.73,edge)*(1.-smoothstep(.74,.97,edge))*max(0.,normal.y);
  #include <opaque_fragment>`);
}
export function shadeParts(root){
 const remapped=new Map();
 root.traverse(object=>{
  const material=object.material;
  // Screen and indicator materials keep the live emissive values written by the device
  if(!object.isMesh||!material?.isMeshStandardMaterial||material.userData.keepFinish||material.emissive.getHex()!==0)return;
  if(!remapped.has(material)){
   const color=material.color.clone().multiplyScalar(1.08);
   remapped.set(material,new THREE.MeshToonMaterial({
    color,gradientMap:bands,side:material.side,transparent:material.transparent,opacity:material.opacity
   }));
  }
  object.material=remapped.get(material);
  object.material.onBeforeCompile=inkEdges;
 });
 return remapped.keys();
}
