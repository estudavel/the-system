import {refugeWalkingPosition,type LumosDestination,type LumosTerrain,type LumosActivity} from './lumos-activities.ts';
import type {CompanionHabit} from './companion-personality.ts';

export type RefugeRestScene='water'|'plant'|'stone'|'visitor';
export type RefugeVisitScene=NonNullable<CompanionHabit['scene']>|'call';

/** Presentation state for this visit only. Never changes the preferred resting spot. */
export function companionRestAfter(scene:RefugeVisitScene|null,previous:RefugeRestScene|null):RefugeRestScene|null{
 return scene==='call'?'visitor':scene==='water'||scene==='plant'||scene==='stone'?scene:previous;
}

/** Choose nearby dry ground using the same bounds and art anchors as the refuge. */
export function companionPerch(rest:RefugeRestScene,terrain:LumosTerrain,targets:Record<LumosActivity,LumosDestination>,fallback:LumosDestination):LumosDestination{
 const size=terrain.origin.width;
 let perch:LumosDestination;
 if(rest==='visitor')perch={x:0,y:size*.16,scale:1.08,facing:'left'};
 else if(rest==='water'){
  const at=targets.drink.stand??targets.drink;
  perch={x:at.x-(at.facing==='right'?1:-1)*size*.18,y:at.y+size*.14,scale:.9,facing:'left'};
 }else if(rest==='plant'){
  const at=targets.sniff.stand??targets.sniff;
  perch={x:at.x-(at.facing==='right'?1:-1)*size*.15,y:at.y+size*.1,scale:.92,facing:at.facing};
 }else perch={...fallback,x:-size*.18,y:size*.02,scale:.96};
 return refugeWalkingPosition(perch,terrain);
}
