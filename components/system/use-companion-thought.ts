'use client';
import {useEffect,useRef,useState} from 'react';

/** A thought belongs to one event, then leaves the refuge quiet again. */
export function useCompanionThought(id:string|null,text:string|null,visible:boolean,duration=5000){
 const [thought,setThought]=useState<{id:string;text:string}|null>(null);
 const seen=useRef(new Set<string>());
 useEffect(()=>{
  setThought(null);
  if(!id||!text||!visible||seen.current.has(id))return;
  seen.current.add(id);if(seen.current.size>100)seen.current.delete(seen.current.values().next().value!);
  setThought({id,text});
  const timer=setTimeout(()=>setThought(null),duration);
  return()=>clearTimeout(timer);
 },[id,text,visible,duration]);
 return visible&&thought?.id===id?thought.text:null;
}
