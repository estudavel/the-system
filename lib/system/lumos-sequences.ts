import registration from './lumos-sequence-registration.json' with {type:'json'};
import {lumosClamp,lumosEase} from './lumos-motion.ts';
import type {LumosActivity} from './lumos-activities.ts';
import type {CompanionMotion} from './companion-personality.ts';

export type LumosSequence='idle'|'walk'|'sit'|'sniff'|'drink'|'nap'|'stretch';
export type LumosFrame={x:number;y:number;width:number;height:number;clip:string;drawX:number;drawY:number;drawWidth:number;drawHeight:number;baseline:number};
export const lumosSequences=registration as Record<LumosSequence,{width:number;height:number;frames:LumosFrame[]}>;
export const lumosAsset=(sequence:LumosSequence)=>`lumos-v2-${sequence}` as const;
export function lumosFrame({activity,amount=0,seconds=0,walking=false,walkingAmount=1,gait=0,stretch=0,quiet=false,motion='rest'}:{activity?:LumosActivity;amount?:number;seconds?:number;walking?:boolean;walkingAmount?:number;gait?:number;stretch?:number;quiet?:boolean;motion?:CompanionMotion}){
 let sequence:LumosSequence='idle',index=0;
 if(stretch>0){sequence='stretch';index=Math.round(lumosEase(stretch)*11);}
 else if(activity&&amount>0){
  sequence=activity;index=Math.round(lumosEase(amount)*11);
  // The last two complete poses provide a small inhale or lapping loop.
  // Reduced motion always keeps the final drawing still.
  if(amount>=1&&!quiet&&(activity==='sniff'||activity==='drink')){
   const cycle=activity==='drink'?1.2:3.2,t=((seconds%cycle)+cycle)%cycle/cycle;
   if(t>.32&&t<.68)index=10;
  }
 }
 else if(walking&&!quiet){
  // Distance advances the same four-beat cycle monotonically. Never rewind
  // the paws to frame zero while the body is still moving.
  sequence='walk';const phase=((gait%1+1)%1);
  index=Math.round(phase*12)%12;
 }else if(!quiet){
  // A slow breath with one short natural blink; never a scaled eye patch.
  const t=((seconds%6.4)+6.4)%6.4;
  index=t<1.6?0:t<3.2?1:t<4.8?2:t<4.9?4:t<4.98?5:t<5.1?6:t<5.18?7:t<5.28?8:t<5.65?9:t<6?10:11;
  if(['pet-left','pet-right','nuzzle'].includes(motion)&&seconds>.25&&seconds<3.7)index=6;
 }
 index=lumosClamp(index,0,lumosSequences[sequence].frames.length-1);
 return {sequence,index,asset:lumosAsset(sequence),frame:lumosSequences[sequence].frames[index]};
}
