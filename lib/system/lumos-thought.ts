import type {LumosDestination,RefugeRect} from './lumos-activities.ts';
import type {LumosSequence} from './lumos-sequences.ts';
import heads from './lumos-head-registration.json' with {type:'json'};

export type LumosThoughtView={width:number;height:number;left:number;top:number;scale:number};
/** The bubble uses viewport-sized text while its anchor follows the illustrated head. */
export function lumosThoughtPosition(view:LumosThoughtView,origin:RefugeRect,position:LumosDestination,drawing:{sequence:LumosSequence;index:number},height=56,measuredWidth=260){
 const size=origin.width,anchor=heads[drawing.sequence][drawing.index],headX=position.facing==='right'?1-anchor.x/256:anchor.x/256;
 const x=view.left+(origin.left+size/2+position.x+(headX-.5)*size*position.scale)*view.scale;
 const y=view.top+(origin.top+size*.875+position.y+(anchor.y-224)*size*position.scale/256)*view.scale;
 const maxWidth=Math.min(260,view.width-32),width=Math.min(maxWidth,Math.max(48,measuredWidth));
 const center=Math.max(width/2+16,Math.min(view.width-width/2-16,x));
 const bottom=Math.max(height+16,Math.min(view.height-32,y-24));
 return {left:(center-view.left)/view.scale-origin.left,top:(bottom-view.top)/view.scale-origin.top,
  width,maxWidth,scale:1/view.scale,tail:Math.max(12,Math.min(width-24,x-center+width/2-8)),head:{x,y},screen:{center,bottom}};
}
