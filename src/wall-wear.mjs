import * as THREE from 'three';

// Local paper tears and scuffs, all drawn in one mesh
export function makeWallWear({left,right,back}){
 const positions=[],colors=[];
 function patch(side,u,y,w,h,fold=true){
  const point=([a,b],offset)=>{
   const x=u+w*a,t=y+h*b,z=.125+offset;
   return side===0?[x,t,back+z]:[side<0?left+z:right-z,t,x];
  };
  function face(color,points,offset){
   const tint=new THREE.Color(color);
   const triangles=THREE.ShapeUtils.triangulateShape(points.map(([x,y])=>new THREE.Vector2(x,y)),[]);
   for(const triangle of triangles)for(const i of triangle){
    positions.push(...point(points[i],offset));
    colors.push(tint.r,tint.g,tint.b);
   }
  }
  const edge=[[0,.08],[.14,.36],[.21,.31],[.39,.84],[.43,.68],[.62,1],[.76,.55],[.73,.42],[1,.17],[.78,.21],[.59,.03],[.36,.14],[.25,0]];
  face(0x53434b,edge,0);
  face(side===1?0x929284:0xaf8b79,edge.map(([a,b])=>[.5+(a-.5)*.94,.4+(b-.4)*.89]),.003);
  if(fold){
   face(0x795b54,[[.39,.83],[.62,1],[.76,.55],[.58,.26]],.006);
   face(0xd0b097,[[.39,.84],[.62,1],[.76,.55],[.60,.43]],.011);
   face(0x94766c,[[.78,.78],[.85,.99],[.92,.74],[.83,.63]],.002);
  }
 }
 // The bottom of the wallpaper meets the timber rail at y = -.306
 patch(0,-8.92,-.30,1.12,.42);
 patch(0,-7.91,-.29,.49,.14,false);
 patch(0,-4.58,1.04,-.43,.17,false);
 patch(0,.64,.59,-.34,.31);
 patch(0,6.42,.49,.70,.23);
 patch(0,7.03,.44,.49,.055,false);
 patch(0,9.24,-.30,-1.16,.27,false);
 patch(-1,3.98,-.28,-1.12,.35);
 patch(-1,3.18,.18,-.71,.06,false);
 patch(-1,5.63,1.03,.51,.11,false);
 patch(-1,9.76,-.30,.87,.41);
 patch(1,1.46,-.30,.84,.30);
 patch(1,2.52,-.19,.67,.06,false);
 patch(1,5.86,.24,-.65,.17,false);
 patch(1,7.25,-.30,-1.22,.31);
 patch(1,10.48,.61,.41,.13,false);
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 const wear=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}));
 wear.name='worn-wallpaper';wear.receiveShadow=true;
 return wear;
}
