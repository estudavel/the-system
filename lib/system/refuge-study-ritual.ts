import type {RefugeRect} from './lumos-activities.ts';
import {refugeSceneLayout} from './refuge-scene.ts';

export type RefugeStudyRitualKind='enter'|'saved';
export const refugeStudyRitualDuration={enter:1600,saved:6400} as const;
/** Continuous pose progress for the shared complete-body sequences. */
export function refugeStudyRitualPose(kind:RefugeStudyRitualKind,elapsed:number){
 const t=Math.max(0,elapsed),ease=(n:number)=>{const p=Math.max(0,Math.min(1,n));return p*p*(3-2*p);};
 if(kind==='enter')return {amount:ease(t/1600),stretch:0};
 const amount=t<1100?1-.8*ease(t/1100):.2*(1-ease((t-1100)/500));
 const stretch=t<1100?0:t<1600?ease((t-1100)/500):t<2300?1:1-ease((t-2300)/500);
 return {amount,stretch};
}
export function refugeStudyRitualFrame(kind:RefugeStudyRitualKind,elapsed:number){
 const time=Math.max(0,elapsed),done=time>=refugeStudyRitualDuration[kind];
 if(kind==='enter')return {frame:Math.min(7,Math.floor(time/190)),phase:done?'complete':'settle',done} as const;
 if(time<1140)return {frame:7-Math.min(5,Math.floor(time/190)),phase:'rise',done:false} as const;
 if(time<2600)return {frame:1,phase:'stretch',done:false} as const;
 return {frame:0,phase:done?'complete':'look',done} as const;
}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
/** Ambient effects and interactions share the illustrated scene's landmarks. */
export function refugeSceneGeometry(width:number,height:number,portrait=width<=600){
 return refugeSceneLayout(width,height,portrait);
}
/** A visual route only: it never grants growth, records or rewards. */
export function refugeStudyLightPath(scene:RefugeRect,actor:RefugeRect,plant:RefugeRect|null,discovery:RefugeRect|null,planted:boolean){
 const local=(rect:RefugeRect,x:number,y:number)=>({x:rect.left-scene.left+rect.width*x,y:rect.top-scene.top+rect.height*y});
 const start=local(actor,.43,.62),geometry=refugeSceneGeometry(scene.width,scene.height);
 const end=planted&&plant?local(plant,.5,.38):discovery?local(discovery,.5,.38):{x:clamp(geometry.rightRune.x,24,scene.width-24),y:clamp(geometry.rightRune.y,80,scene.height-80)};
 const control={x:(start.x+end.x)/2,y:Math.max(24,Math.min(start.y,end.y)-Math.min(100,scene.height*.14))};
 const points=[0,.25,.5,.75,1].map(t=>({x:(1-t)**2*start.x+2*(1-t)*t*control.x+t*t*end.x,y:(1-t)**2*start.y+2*(1-t)*t*control.y+t*t*end.y}));
 return {points,target:planted&&plant?'plant':'runes'} as const;
}
