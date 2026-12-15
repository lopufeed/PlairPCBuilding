import {Vector3} from 'three';

export function carryPosition(ray,plane,table,obstacles,point){
 if(!ray.intersectPlane(plane,point))return null;
 let distance=ray.origin.distanceTo(point);
 const contact=new Vector3();
 if(table.distanceToPoint(point)<0&&ray.intersectPlane(table,contact)){
  distance=Math.min(distance,ray.origin.distanceTo(contact));
 }
 for(const obstacle of obstacles){
  if(!obstacle.containsPoint(ray.origin)&&ray.intersectBox(obstacle,contact)){
   distance=Math.min(distance,ray.origin.distanceTo(contact));
  }
 }
 return ray.at(distance,point);
}
