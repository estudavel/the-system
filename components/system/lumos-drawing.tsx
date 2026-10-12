'use client';
import {useId} from 'react';
import {lumosSequences,type LumosSequence,type LumosFrame} from '@/lib/system/lumos-sequences';
import type {LumosFacing} from '@/lib/system/lumos-activities';

/** One complete illustrated body per frame. No separately assembled joints. */
export function LumosDrawing({src,sequence,index,frame,facing='left',motionKey=0}:{src:string;sequence:LumosSequence;index:number;frame:LumosFrame;facing?:LumosFacing;motionKey?:number|string}){
 const clip=`lumos-frame-${useId()}`,atlas=lumosSequences[sequence];
 return <g data-model="lumos-whole-body" data-sequence={sequence} data-frame={index} transform={facing==='right'?'translate(256 0) scale(-1 1)':undefined}>
  <g key={motionKey} className="lumos-full-body">
   <svg data-part="complete" x={frame.drawX} y={frame.drawY} width={frame.drawWidth} height={frame.drawHeight} viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`} overflow="hidden">
    <defs><clipPath id={clip}><path d={frame.clip}/></clipPath></defs>
    <image clipPath={`url(#${clip})`} href={src} width={atlas.width} height={atlas.height}/>
   </svg>
  </g>
 </g>;
}
