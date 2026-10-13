'use client';
import {useId} from 'react';
import {refugeNightSkies} from '@/lib/system/refuge-night-sky';
import {refugeMoons} from '@/lib/system/refuge-moon';

export function RefugeNightSky(){
 const id=useId();
 return <>{(Object.keys(refugeNightSkies) as (keyof typeof refugeNightSkies)[]).map(shape=>{
  const sky=refugeNightSkies[shape],moon=refugeMoons[shape];
  const clip=`refuge-sky-${id}-${shape}`,gradient=`refuge-sky-depth-${id}-${shape}`,disc=`refuge-moon-disc-${id}-${shape}`,halo=`refuge-moon-halo-${id}-${shape}`,moonClip=`refuge-moon-clip-${id}-${shape}`;
  return <svg key={shape} className="refuge-night-sky" data-sky-shape={shape} viewBox={`0 0 ${sky.width} ${sky.height}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
   <defs><clipPath id={clip}><path d={sky.path} clipRule="evenodd"/></clipPath><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#020308"/><stop offset="1" stopColor="#060a12"/></linearGradient>
    <clipPath id={moonClip}><circle cx={moon.x} cy={moon.y} r={moon.radius}/></clipPath>
    <radialGradient id={disc} cx=".35" cy=".3"><stop offset="0" stopColor="#f0f2f7"/><stop offset=".65" stopColor="#d3dbe8"/><stop offset="1" stopColor="#a3b0c7"/></radialGradient>
    <radialGradient id={halo}><stop offset="0" stopColor="#dce8ff" stopOpacity=".22"/><stop offset=".4" stopColor="#c2d7ff" stopOpacity=".08"/><stop offset="1" stopColor="#c2d7ff" stopOpacity="0"/></radialGradient>
   </defs>
   <g clipPath={`url(#${clip})`}><rect width={sky.width} height={sky.height} fill={`url(#${gradient})`}/>{sky.stars.map(([x,y,r,opacity],index)=><circle key={index} cx={x} cy={y} r={r} opacity={opacity} fill="#e1ebff"/>)}
    <circle className="refuge-moon-halo" cx={moon.x} cy={moon.y} r={moon.radius*2.6} fill={`url(#${halo})`}/>
    <g className="refuge-moon" clipPath={`url(#${moonClip})`}>
     <circle className="refuge-moon-disc" cx={moon.x} cy={moon.y} r={moon.radius} fill={`url(#${disc})`}/>
     {([[-.35,-.18,.2],[.3,.3,.16],[.18,-.4,.1],[-.28,.42,.12],[.54,-.05,.08]] as const).map(([x,y,r],index)=><circle key={index} cx={moon.x+x*moon.radius} cy={moon.y+y*moon.radius} r={r*moon.radius} fill="#6e7f9e" opacity=".18"/>)}
    </g>
   </g>
  </svg>;
 })}</>;
}
