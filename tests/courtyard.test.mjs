import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeCourtyard} from '../src/courtyard.mjs';

test('Near and distant windows clear the pavement along with their balcony trim',()=>{
 const scene=new THREE.Group(),cube=new THREE.BoxGeometry();
 const update=makeCourtyard(scene,cube,0,0);
 const bounds=(name)=>{
  const mesh=scene.getObjectByName(name),matrix=new THREE.Matrix4();
  return Array.from({length:mesh.count},(_,i)=>{
   mesh.getMatrixAt(i,matrix);
   return new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(),new THREE.Vector3(1,1,1)).applyMatrix4(matrix);
  });
 };
 const blocks=bounds('rainy-street-building');
 const pavement=blocks.find(b=>b.max.x>15&&b.min.z < -5).max.y;
 const panes=bounds('apartment-lights');
 const trim=blocks.filter(b=>Math.abs(b.max.x-b.min.x-.98)<.001);
 assert.ok(trim.length>=14 && panes.some(b=>b.min.z < -5) && panes.some(b=>b.min.z > -5));
 for(const b of [...panes,...trim])assert.ok(b.min.y>pavement+.1);
 update(14000);
 assert.ok(scene.children.find(o=>o.isMesh&&!o.isInstancedMesh).visible);
});
