import {BoxGeometry} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function softBox(width,height,depth,radius=.065){
 const smallest=Math.min(width,height,depth);
 if(smallest<.11)return new BoxGeometry(width,height,depth);
 return new RoundedBoxGeometry(width,height,depth,1,Math.min(radius,smallest*.23));
}
