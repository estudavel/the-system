'use client';
import {useId} from 'react';
import contacts from '@/lib/system/lumos-ground-registration.json';
import type {LumosSequence} from '@/lib/system/lumos-sequences';
import type {LumosFacing} from '@/lib/system/lumos-activities';

/** Neutral contact on the floor, independent of the creature's theme tint. */
export function LumosGroundShadow({sequence,index,facing='left'}:{sequence:LumosSequence;index:number;facing?:LumosFacing}){
 const gradient=`lumos-ground-${useId()}`,pads=contacts[sequence][index];
 const left=Math.min(...pads.map(p=>p.x-p.rx)),right=Math.max(...pads.map(p=>p.x+p.rx));
 const floor=pads.reduce((sum,p)=>sum+p.y,0)/pads.length;
 return <g className="lumos-ground-shadow" data-sequence={sequence} data-frame={index} transform={facing==='right'?'translate(256 0) scale(-1 1)':undefined} pointerEvents="none">
  <defs><radialGradient id={gradient}><stop stopColor="#211a12" stopOpacity=".56"/><stop offset=".55" stopColor="#211a12" stopOpacity=".3"/><stop offset="1" stopColor="#211a12" stopOpacity="0"/></radialGradient></defs>
  <ellipse data-ground="ambient" cx={(left+right)/2} cy={floor+1.5} rx={(right-left)*.56} ry={7} fill={`url(#${gradient})`} opacity=".45"/>
  {pads.map((pad,i)=><ellipse key={i} data-ground="contact" cx={pad.x} cy={pad.y+.5} rx={pad.rx} ry={3.25} fill={`url(#${gradient})`}/>)}
 </g>;
}
