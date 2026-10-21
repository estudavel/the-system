import type {CompanionHabit} from './companion-personality.ts';

export type CompanionChoice={key:string;at:number};
export const companionHabitKey=(habit:CompanionHabit)=>habit.scene??`${habit.motion}:${habit.object??''}`;
const intervals:Record<string,number>={sit:60000,water:240000,plant:180000,stone:150000,present:420000,sleep:300000};
const unit=(random:()=>number)=>Math.max(0,Math.min(.999999,random()));
export const companionIdleDelay=(random=Math.random)=>35000+Math.round(unit(random)*30000);

/** Session-only curiosity. Does not read or write study records or rewards. */
export function chooseCompanionHabit(habits:CompanionHabit[],history:CompanionChoice[],now:number,phase='day',random=Math.random,near?:string|null){
 const recent=history.slice(-2),night=phase==='night'||phase==='dusk';
 const choices=habits.flatMap(habit=>{
  const key=companionHabitKey(habit),previous=[...history].reverse().find(h=>h.key===key);
  if(previous&&now-previous.at<(intervals[key]??180000))return [];
  if(history.at(-1)?.key===key&&habits.length>1)return [];
  let weight=habit.scene?1:.25;
  if(habit.scene==='sit')weight=2;
  if(habit.scene==='sleep')weight=night?3:1;
  if(habit.scene==='water')weight=night?.8:1.7;
  if(habit.scene==='plant')weight=1.6;
  if(habit.scene==='present')weight=.35;
  // After arriving somewhere, a quiet nearby pause is more likely than another crossing.
  if(near){
   if(habit.scene==='sit')weight*=3;
   if(habit.scene==='sleep'&&(near==='visitor'||near==='water'))weight*=1.5;
   if(habit.scene==='plant'&&near==='water'||habit.scene==='water'&&near==='plant')weight*=.6;
   if(habit.scene==='stone'&&near!=='stone')weight*=.5;
  }
  if(history.at(-1)?.key==='sleep'&&habit.scene==='water')weight*=1.5;
  if(recent.some(h=>h.key===key))weight*=.35;
  return [{habit,weight}];
 });
 let pick=unit(random)*choices.reduce((sum,c)=>sum+c.weight,0);
 for(const choice of choices){pick-=choice.weight;if(pick<0)return choice.habit;}
 return null;
}

/** Routine gestures are silent; discoveries and occasional environmental thoughts may speak. */
export function companionHabitSpeaks(habit:CompanionHabit,now:number,lastSpeech:number,random=Math.random){
 return (!habit.scene||habit.scene==='present')&&now-lastSpeech>=180000&&unit(random)<.2;
}
