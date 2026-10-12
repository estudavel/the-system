'use client';
import {useEffect,useState,type CSSProperties,type RefObject} from 'react';
import {refugeStudyLightPath} from '@/lib/system/refuge-study-ritual';

export function RefugeStudyLight({scene,actor,planted,visible}:{scene:RefObject<HTMLDivElement|null>;actor:RefObject<HTMLDivElement|null>;planted:boolean;visible:boolean}){
 const [path,setPath]=useState<ReturnType<typeof refugeStudyLightPath>|null>(null);
 useEffect(()=>{
  const landscape=scene.current?.querySelector<HTMLElement>('.refuge-landscape'),origin=actor.current?.querySelector<HTMLElement>('.refuge-creature-travel');
  if(!landscape||!origin)return;
  const plant=landscape.querySelector<HTMLElement>('.refuge-plant-spot'),discovery=landscape.querySelector<HTMLElement>('.refuge-discovery-spot');
  const measure=()=>setPath(refugeStudyLightPath(landscape.getBoundingClientRect(),origin.getBoundingClientRect(),plant?.getBoundingClientRect()??null,discovery?.getBoundingClientRect()??null,planted));
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
  resize?.observe(landscape);resize?.observe(origin);if(plant)resize?.observe(plant);const floor=landscape.querySelector<HTMLElement>('.refuge-immersive-presence');if(floor)resize?.observe(floor);measure();
  window.addEventListener('resize',measure);return()=>{resize?.disconnect();window.removeEventListener('resize',measure);};
 },[scene,actor,planted]);
 if(!path)return null;
 const vars=Object.fromEntries(path.points.flatMap((p,i)=>[[`--ritual-x${i}`,`${p.x}px`],[`--ritual-y${i}`,`${p.y}px`]])) as CSSProperties;
 return <div className="refuge-study-light-route" data-motion-visible={visible} data-target={path.target} style={vars} aria-hidden="true">
  {[0,1,2].map(i=><span key={i} className="refuge-study-spark" style={{'--spark-delay':`${i*.12}s`} as CSSProperties}/>)}
  <span className="refuge-study-arrival" style={{left:`${path.points[4].x}px`,top:`${path.points[4].y}px`}}/>
 </div>;
}
