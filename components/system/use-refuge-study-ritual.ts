'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {refugeStudyRitualFrame,type RefugeStudyRitualKind} from '@/lib/system/refuge-study-ritual';
import {useRefugeImages} from './use-refuge-images';

/** Consume live transitions once; mounting an existing session is not an entry. */
export function useRefugeStudyRitual({identity,focusId,studying,momentId,visible,reducedMotion,interrupted}:{identity:string;focusId:string|null;studying:boolean;momentId:string|null;visible:boolean;reducedMotion:boolean;interrupted:boolean}){
 const observed=useRef({identity,focusId,moments:new Set(momentId?[momentId]:[])}),elapsed=useRef(0);
 const [request,setRequest]=useState<{id:string;kind:RefugeStudyRitualKind}|null>(null),[osReduced,setOsReduced]=useState(false);
 const [sample,setSample]=useState<{id:string;frame:number;phase:string}|null>(null);
 const quiet=reducedMotion||osReduced,images=useRefugeImages(request?['lumos-v2-idle','lumos-v2-nap',...(request.kind==='saved'?['lumos-v2-stretch'] as const:[])]:[]);
 useEffect(()=>{const media=window.matchMedia?.('(prefers-reduced-motion: reduce)');if(!media)return;const refresh=()=>setOsReduced(media.matches);refresh();media.addEventListener('change',refresh);return()=>media.removeEventListener('change',refresh);},[]);
 useLayoutEffect(()=>{
  const previous=observed.current;
  if(previous.identity!==identity){observed.current={identity,focusId,moments:new Set(momentId?[momentId]:[])};setRequest(null);return;}
  const entered=!!focusId&&focusId!==previous.focusId&&studying,saved=!!momentId&&!previous.moments.has(momentId);
  previous.focusId=focusId;if(momentId)previous.moments.add(momentId);
  if(quiet||interrupted)return;
  if(saved&&!focusId)setRequest({id:momentId!,kind:'saved'});
  else if(entered)setRequest({id:focusId!,kind:'enter'});
 },[identity,focusId,studying,momentId,quiet,interrupted]);
 const requestId=request?.id,kind=request?.kind;
 useEffect(()=>{elapsed.current=0;setSample(request?{id:request.id,...refugeStudyRitualFrame(request.kind,0)}:null);},[requestId]);
 useEffect(()=>{
  if(!request)return;
  if(quiet||interrupted||images.failed||(kind==='enter'&&!studying)||(kind==='saved'&&focusId)){setRequest(null);return;}
  if(!visible||!images.ready)return;
  let frame:number,previous:number|undefined;
  const tick=(time:number)=>{
   if(previous!==undefined)elapsed.current+=Math.max(0,time-previous);previous=time;
   const next=refugeStudyRitualFrame(request.kind,elapsed.current);
   setSample(old=>old?.id===request.id&&old.frame===next.frame&&old.phase===next.phase?old:{id:request.id,...next});
   if(next.done)setRequest(null);else frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[requestId,kind,quiet,interrupted,studying,focusId,visible,images.ready,images.failed]);
 const active=!!request&&images.ready&&!quiet&&!interrupted;
 const current=sample&&sample.id===requestId?sample:null;
 return {kind:active?request.kind:null,id:requestId,frame:current?.frame??(kind==='saved'?7:0),phase:current?.phase??(kind==='saved'?'rise':'settle'),quiet};
}
