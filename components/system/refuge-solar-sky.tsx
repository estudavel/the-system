'use client';
import {useId,type CSSProperties} from 'react';
import {refugeNightSkies} from '@/lib/system/refuge-night-sky';
import {refugeSuns} from '@/lib/system/refuge-sun';

export function RefugeSolarSky({phase}:{phase:'dawn'|'dusk'}){
 const id=useId(),dawn=phase==='dawn';
 return <>{(Object.keys(refugeSuns) as (keyof typeof refugeSuns)[]).map(shape=>{
  const sky=refugeNightSkies[shape],sun=refugeSuns[shape][phase],clip=`refuge-solar-clip-${id}-${shape}`,disc=`refuge-solar-disc-${id}-${shape}`,halo=`refuge-solar-halo-${id}-${shape}`;
  return <svg key={shape} className="refuge-solar-sky" data-sky-shape={shape} data-solar-phase={phase} viewBox={`0 0 ${sky.width} ${sky.height}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
   <defs>
    <clipPath id={clip}><path d={sky.path} clipRule="evenodd"/></clipPath>
    <radialGradient id={disc}><stop offset="0" stopColor={dawn?'#fffbe5':'#fff3bb'}/><stop offset=".65" stopColor={dawn?'#ffe4ad':'#ffcf7b'}/><stop offset="1" stopColor={dawn?'#f6bd78':'#ee924a'}/></radialGradient>
    <radialGradient id={halo}><stop offset="0" stopColor={dawn?'#ffedb8':'#ffc47b'} stopOpacity=".5"/><stop offset=".4" stopColor={dawn?'#ffe4ad':'#ffb969'} stopOpacity=".22"/><stop offset="1" stopColor="#ffb969" stopOpacity="0"/></radialGradient>
   </defs>
   <g clipPath={`url(#${clip})`}><g key={phase} className="refuge-solar-orbit" style={{'--refuge-sun-from':`${sun.fromY-sun.y}px`} as CSSProperties}>
    <circle className="refuge-sun-halo" cx={sun.x} cy={sun.y} r={sun.radius*2.6} fill={`url(#${halo})`}/>
    <circle className="refuge-sun-disc" cx={sun.x} cy={sun.y} r={sun.radius} fill={`url(#${disc})`}/>
   </g></g>
  </svg>;
 })}</>;
}
