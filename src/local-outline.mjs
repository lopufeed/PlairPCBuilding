import {Box3,Vector4} from 'three';
import {OutlinePass} from 'three/addons/postprocessing/OutlinePass.js';

// Keep the full-size targets and the original blur kernels. Only shade pixels
// within reach of the silhouette, leaving a separate guard band for blur taps.
export class LocalOutline extends OutlinePass{
 bounds=new Box3();
 saved=new Vector4();
 buffers=[this.renderTargetDepthBuffer,this.renderTargetMaskBuffer,
  this.renderTargetMaskDownSampleBuffer,this.renderTargetBlurBuffer1,
  this.renderTargetBlurBuffer2,this.renderTargetEdgeBuffer1,this.renderTargetEdgeBuffer2];

 render(renderer,write,read,dt,mask){
  const {renderCamera:camera,bounds}=this;
  bounds.makeEmpty();
  for(const node of this.selectedObjects)bounds.expandByObject(node);
  if(bounds.isEmpty())return;
  bounds.applyMatrix4(camera.matrixWorldInverse);
  if(bounds.max.z>=-camera.near){
   for(const target of this.buffers)target.scissorTest=false;
   return super.render(renderer,write,read,dt,mask);
  }
  bounds.applyMatrix4(camera.projectionMatrix);
  const crop=(target,pad)=>{
   const {width:w,height:h}=target;
   const x=Math.max(0,Math.floor((bounds.min.x+1)*w/2-pad*w/read.width));
   const y=Math.max(0,Math.floor((bounds.min.y+1)*h/2-pad*h/read.height));
   const right=Math.min(w,Math.ceil((bounds.max.x+1)*w/2+pad*w/read.width));
   const top=Math.min(h,Math.ceil((bounds.max.y+1)*h/2+pad*h/read.height));
   target.scissor.set(x,y,Math.max(0,right-x),Math.max(0,top-y));
   target.scissorTest=true;
  };
  for(const target of this.buffers)crop(target,72);
  const test=read.scissorTest;
  this.saved.copy(read.scissor);
  crop(read,32);
  try{super.render(renderer,write,read,dt,mask)}
  finally{
   read.scissor.copy(this.saved);read.scissorTest=test;
   renderer.setRenderTarget(read);
  }
 }
}
