import {refugeSceneLayout,refugeGroundEdge} from './refuge-scene.ts';
import contacts from './lumos-ground-registration.json' with {type:'json'};
import paws from './lumos-paw-registration.json' with {type:'json'};
export type LumosActivity='sit'|'sniff'|'drink'|'nap';
export type LumosActivityPhase='approach'|'settle'|'enjoy'|'rise'|'return';
export type LumosFacing='left'|'right';
// Measured against the complete final drawings in the 256×256 actor canvas.
export const lumosActivities={sit:{nose:{x:.261,y:.536}},sniff:{nose:{x:.282,y:.613}},drink:{nose:{x:.263,y:.853}},nap:{nose:{x:.29,y:.764}}} as const;
export type RefugeRect={left:number;top:number;width:number;height:number;portrait?:boolean;clip?:{left:number;top:number;right:number;bottom:number}};
export type LumosDestination={x:number;y:number;scale:number;facing:LumosFacing;stand?:LumosDestination;poses?:{x:number;y:number}[]};
export type LumosTerrain={scene:RefugeRect;origin:RefugeRect};
export const lumosGroundPivot=.875;
const walkPads=[...contacts.idle.flat(),...contacts.walk.flat()];
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function lumosPawOffset(activity:LumosActivity|undefined,index:number,facing:LumosFacing,scale:number,size:number){
 const p=paws[activity??'idle'][index].front;
 return {x:((facing==='right'?256-p.x:p.x)-128)*size*scale/256,y:(p.y-224)*size*scale/256};
}
/** Applied to actual travel, not only to tests. Every walking paw stays on earth. */
export function refugeWalkingPosition<T extends LumosDestination>(position:T,{scene,origin}:LumosTerrain):T{
 const size=origin.width,clip=scene.clip??{left:scene.left,top:scene.top,right:scene.left+scene.width,bottom:scene.top+scene.height},ax=origin.left+size/2,ay=origin.top+origin.height*lumosGroundPivot;
 const x=clamp(position.x,clip.left+10+size*position.scale/2-ax,clip.right-10-size*position.scale/2-ax);
 let floor=-Infinity;
 for(const pad of walkPads)for(const px of [pad.x-Math.max(2,pad.rx-4),pad.x+Math.max(2,pad.rx-4)]){
  const fx=ax+x+((position.facing==='right'?256-px:px)-128)*size*position.scale/256;
  floor=Math.max(floor,scene.top+refugeGroundEdge(scene.width,scene.height,fx-scene.left,scene.portrait??scene.width<=600)-(pad.y-224)*size*position.scale/256-ay+5);
 }
 return {...position,x,y:clamp(Math.max(position.y,floor),clip.top+size*position.scale*lumosGroundPivot+8-ay,clip.bottom-size*position.scale*(1-lumosGroundPivot)-8-ay)};
}
/** The muzzle reaches the near bank; paws stay on the dry side of the water. */
export function refugeActivityDestinations(scene:RefugeRect,origin:RefugeRect,plant:RefugeRect|null,stage:string){
 const bank=refugeSceneLayout(scene.width,scene.height,scene.portrait??scene.width<=600).drink,water={x:scene.left+bank.x,y:scene.top+bank.y};
 function target(point:{x:number;y:number},activity:LumosActivity,scale:number):LumosDestination{
  const facing:LumosFacing=point.x>origin.left+origin.width/2?'right':'left',nose=lumosActivities[activity].nose;
  const mouthX=origin.left+origin.width*.5+((facing==='left'?nose.x:1-nose.x)-.5)*origin.width*scale;
  const mouthY=origin.top+origin.height*lumosGroundPivot+(nose.y-lumosGroundPivot)*origin.height*scale;
  const x=clamp(point.x-mouthX,scene.left+12-(origin.left+origin.width*(1-scale)/2),scene.left+scene.width-12-(origin.left+origin.width*(1+scale)/2));
  const y=point.y-mouthY,final={x:Math.round(x*100)/100,y:Math.round(y*100)/100,scale,facing};
  const last=lumosPawOffset(activity,11,facing,scale,origin.width),neutral=lumosPawOffset(undefined,0,facing,scale,origin.width);
  const ground={x:final.x+last.x,y:final.y+last.y},rawStand={...final,x:ground.x-neutral.x,y:ground.y-neutral.y},stand=refugeWalkingPosition(rawStand,{scene,origin});
  const standGround={x:stand.x+neutral.x,y:stand.y+neutral.y};
  const poses=paws[activity].map((_,i)=>{if(i>=10)return {x:final.x,y:final.y};const offset=lumosPawOffset(activity,i,facing,scale,origin.width),t=i/11;return {x:standGround.x+(ground.x-standGround.x)*t-offset.x,y:standGround.y+(ground.y-standGround.y)*t-offset.y};});
  return {...final,stand:{x:stand.x,y:stand.y,scale,facing},poses};
 }
 const flower=plant?{x:plant.left+plant.width*.5,y:plant.top+plant.height*(['bud','bloom'].includes(stage)?.28:stage==='leaves'?.42:stage==='sprout'?.52:.66)}:water;
 // Stop on the actor's side of the flower, rather than burying the face in its soil.
 const clearance=Math.max(14,origin.width*.12),side=flower.x>origin.left+origin.width/2?1:-1;
 const sniffPoint={x:flower.x-side*clearance,y:flower.y-8};
 return {
  sniff:target(sniffPoint,'sniff',.82),drink:target(water,'drink',.82),
  nap:{x:origin.width*.08,y:origin.height*.015,scale:1,facing:'left' as const},
  sit:{x:0,y:0,scale:1,facing:'left' as const},
 };
}
