'use client';
import {useEffect,useRef,useState} from 'react';
import {refugeStudyRitualPose,type RefugeStudyRitualKind} from '@/lib/system/refuge-study-ritual';

export function useLumosRitualPose(kind:string|null,id:string|undefined,visible:boolean,quiet:boolean){
 const elapsed=useRef(0),key=`${kind}:${id}`;
 const initial=kind?refugeStudyRitualPose(kind as RefugeStudyRitualKind,0):{amount:0,stretch:0};
 const [snapshot,setSnapshot]=useState({key,...initial});
 useEffect(()=>{elapsed.current=0;setSnapshot({key,...initial});},[key]);
 useEffect(()=>{
  if(!kind||!visible||quiet)return;
  let id:number,previous:number|undefined;
  const tick=(time:number)=>{if(previous!==undefined)elapsed.current+=Math.max(0,time-previous);previous=time;setSnapshot({key,...refugeStudyRitualPose(kind as RefugeStudyRitualKind,elapsed.current)});id=requestAnimationFrame(tick);};
  id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id);
 },[key,visible,quiet]);
 return snapshot.key===key?snapshot:initial;
}
