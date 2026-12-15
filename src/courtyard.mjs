import * as THREE from 'three';

// Static cladding and independently lit apartments use two shared batches
export function makeCourtyard(parent,cube,cx,back){
 const blocks=[],panes=[],rooms=[];
 let neighbourWindow;
 const random=i=>THREE.MathUtils.euclideanModulo(Math.sin(i*37.81+4.7)*43758.545,1);
 const matrix=(x,y,z,w,h,d)=>new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z);
 function slab(color,...dimensions){blocks.push([color,matrix(...dimensions)])}
 function apartment(x,y,z,w,h,far=false){
  const n=rooms.length,seed=13*n;
  const dark=new THREE.Color(far?0x435675:0x23344c);
  const warm=new THREE.Color([0xffc583,0xffdb9c,0xf89c6c,0xffe6bb,0x93d4ed][Math.floor(random(seed)*5)]);
  if(far)warm.lerp(dark,.38);
  const period=(far?2:1)*(65+random(seed+1)*115);
  rooms.push({dark,warm,period,phase:random(seed+2)*period,duration:period*(.23+random(seed+3)*.41),last:-1});
  panes.push([dark,matrix(x,y,z,w,h,.018)]);
 }
 const ink=0x20324b,edge=0xa4b6c7;
 const pavement=-.21,clearance=.12;
 // Stop at the bottom of a complete storey, including projecting balcony trim.
 const lowestTrim=.396,storey=.81;
 for(let i=0;i<15;i++){
  const x=cx-14+i*2,top=3.3+random(i)*2.1,z=back-5.8;
  slab(i%2?0x506886:0x59728d,x,top-5,z,1.96,10,.4);
  slab(0x687f98,x-.5,top+.13,z,.59,.26,.36);
  for(let r=0;r<8;r++){
   const y=top-.39-r*.59;
   if(y-.16<pavement+clearance)break;
   for(let c=0;c<4;c++)apartment(x-.72+c*.47,y,z+.22,.19,.32,true);
  }
 }
 for(let i=-3;i<=3;i++){
  const x=cx+.65+i*3.93,z=back-3.63+.59*Math.sin(i*4.3),roof=[3.5,2.4,3.54,2.96,3.73,2.6,3.2][i+3];
  const green=i%3===0;
  const paint=green?[0x638d79,0x769c7c,0x89a984]:[0x869bb3,0x96a8bd,0x778da7];
  slab(green?0x355d59:0x50647e,x,roof-5,z-.66,3.54,10,1.32);
  for(let k=0;k<12;k++){
   const px=x-1.6225+k*.295;
   slab(paint[(k*7+i*i)%3],px,roof-5,z+.02,.292,10,.046);
  }
  slab(ink,x,roof,z-.57,3.64,.13,1.45);
  slab(edge,x,roof+.082,z-.57,3.67,.04,1.48);
  slab(0x51637a,x-.92,roof+.32,z-.65,.88,.51,.73);
  slab(edge,x-.92,roof+.59,z-.65,.93,.055,.77);
  for(const dx of [.32,.66,1.32]){
   slab(0x647b93,x+dx,roof+.29,z-.32,.13,.43,.14);
   slab(edge,x+dx,roof+.51,z-.32,.21,.08,.2);
  }
  const bay=x+(i%2?1.27:-1.27);
  const first=roof-.79;
  const floors=1+Math.floor((first-lowestTrim-pavement-clearance)/storey);
  const sill=first-(floors-1)*storey-lowestTrim;
  const bayTop=roof-.4;
  slab(ink,bay,(bayTop+sill)/2,z+.18,.94,bayTop-sill,.35);
  slab(green?0x395b59:0x44576e,x,(sill+pavement)/2,z+.035,3.54,sill-pavement,.09);
  for(let r=0;r<floors;r++){
   const y=first-r*storey;
   slab(0x637b8b,x,y-.393,z+.049,3.53,.014,.01);
   for(let c=0;c<3;c++){
    const px=x+(i%2?-.4:.4)+(c-1)*.79;
    slab(ink,px,y,z+.064,.425,.68,.045);
    apartment(px,y+.035,z+.1,.343,.515);
    slab(0x354763,px,y+.14,z+.12,.37,.025,.02);
    slab(edge,px,y-.28,z+.115,.46,.033,.12);
   }
   if(i===0&&r===1)neighbourWindow=rooms.length;
   apartment(bay,y,z+.37,.84,.68);
   for(const dx of [-.22,0,.22])slab(ink,bay+dx,y,z+.396,.024,.72,.034);
   slab(0x455975,bay,y-.21,z+.41,.89,.032,.04);
   slab(ink,bay,y-.352,z+.25,.98,.088,.48);
  }
 }
 function batch(data,name){
  const mesh=new THREE.InstancedMesh(cube,new THREE.MeshBasicMaterial({toneMapped:false}),data.length);
  mesh.name=name;
  data.forEach(([color,m],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new THREE.Color(color))});
  parent.add(mesh);return mesh;
 }
 slab(0x263646,cx,-.34,back-1.6,32,.08,2.7);
 // Continue the pavement to the recessed facades so the gaps have a ground plane.
 slab(0x667688,cx,pavement-.06,back-2.67,32,.12,.43);
 slab(0x465970,cx,pavement-.06,back-4.385,32,.12,3);
 for(let i=-9;i<=9;i++)slab(0x85969a,cx+i*1.36,-.292,back-1.53,.61,.012,.044);
 batch(blocks,'rainy-street-building');
 const cars=[];
 for(const direction of [-1,1]){
  const body=blocks.length;
  slab(direction===1?0xab5e4d:0x52859a,0,.14,0,.99,.22,.46);
  slab(0x314759,-.05,.31,0,.58,.18,.39);
  slab(0x88afbe,-.05,.40,0,.52,.025,.4);
  for(const x of [-.32,.32])for(const z of [-.21,.21])slab(0x202335,x,.076,z,.16,.15,.07);
  for(const z of [-.145,.145]){
   slab(0xffedb5,.50,.17,z,.042,.09,.11);
   slab(0xff5541,-.50,.17,z,.035,.075,.10);
  }
  for(let k=0;k<8;k++)slab([0xb4a681,0x928e77,0x777a70,0x666969,0x505c61,0x43535b,0x374852,0x30414d][k],.57+k*.095,.014,0,.098,.01,.40+k*.035);
  const car=batch(blocks.splice(body),'passing-car');
  car.rotation.y=direction===1?0:Math.PI;
  car.position.set(cx-direction*12,-.30,back-1.57+direction*.48);
  cars.push({car,direction});
 }
 const windows=batch(panes,'apartment-lights'),color=new THREE.Color();
 windows.instanceColor.setUsage(THREE.DynamicDrawUsage);
 // A profile behind the window mullions, with a coat collar and relaxed shoulders
 const coat=new THREE.MeshBasicMaterial({color:0x273148,transparent:true,depthWrite:false,side:THREE.DoubleSide});
 const profile=new THREE.Shape();
 profile.moveTo(-.088,-.29);profile.lineTo(-.091,-.073);
 profile.quadraticCurveTo(-.088,-.022,-.038,-.014);
 profile.lineTo(-.025,.018);profile.bezierCurveTo(-.081,.089,-.025,.158,.037,.119);
 profile.quadraticCurveTo(.054,.107,.051,.081);profile.lineTo(.065,.059);
 profile.lineTo(.053,.056);profile.lineTo(.046,.032);profile.lineTo(.024,.03);
 profile.lineTo(.024,.002);profile.quadraticCurveTo(.093,-.012,.094,-.087);
 profile.lineTo(.078,-.29);profile.closePath();
 const neighbour=new THREE.Mesh(new THREE.ShapeGeometry(profile),coat);
 neighbour.renderOrder=1;parent.add(neighbour);
 function update(time){
  const walk=(time*.001+28)%41,t=walk/4.5;
  neighbour.visible=t<1;
  if(neighbour.visible){
   const direction=Math.floor((time*.001+28)/41)%2?1:-1;
   coat.opacity=.83*THREE.MathUtils.smoothstep(Math.min(t,1-t),0,.22);
   neighbour.scale.x=direction;
   neighbour.position.set(cx+.65-1.27+direction*(t-.5)*.64,2.96-.79-.81+.009*Math.sin(walk*11),back-3.63+.386);
  }
  cars.forEach(({car,direction},i)=>{
   const t=(time*.001+(i?18:5))%(i?31:23);
   car.visible=t<15;
   car.position.x=cx+direction*(t*1.6-12);
  });
  let changed=false;
  for(let i=0;i<rooms.length;i++){
   const room=rooms[i],t=(time*.001+room.phase)%room.period;
   const glow=i===neighbourWindow?.88:THREE.MathUtils.smoothstep(Math.min(t,room.duration-t),0,1.35);
   if(glow===room.last)continue;
   windows.setColorAt(i,color.copy(room.dark).lerp(room.warm,glow));
   room.last=glow;changed=true;
  }
  if(changed)windows.instanceColor.needsUpdate=true;
 }
 update(0);
 return update;
}
