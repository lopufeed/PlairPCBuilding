import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Plane,Ray,Vector3} from 'three';
import {carryPosition} from '../src/carry-position.mjs';

const desk=new Plane(new Vector3(0,1,0),-.35);

test('dragging over the chassis stops before the inflated obstacle on the same sight line',()=>{
 const origin=new Vector3(4,5,3);
 const slot=new Vector3(0,.71,0);
 const ray=new Ray(origin,slot.clone().sub(origin).normalize());
 const plane=new Plane().setFromNormalAndCoplanarPoint(ray.direction,slot);
 const shell=new Box3(new Vector3(-2.70,-.2,-2.16),new Vector3(2.70,1.61,2.1));
 const point=carryPosition(ray,plane,desk,[shell],new Vector3());
 assert.ok(Math.abs(point.y-shell.max.y)<1e-8);
 assert.ok(ray.distanceSqToPoint(point)<1e-12);
});

test('dragging outside the chassis stays above the table and preserves a clear placement plane',()=>{
 const ray=new Ray(new Vector3(8,5,0),new Vector3(0,-1,0));
 const normal=new Vector3(0,1,0);
 assert.ok(carryPosition(ray,new Plane(normal,1),desk,[],new Vector3()).y>=.35-1e-8);
 assert.deepEqual(carryPosition(ray,new Plane(normal,-2),desk,[],new Vector3()).toArray(),[8,2,0]);
});
