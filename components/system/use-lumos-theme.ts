'use client';
import {useEffect,useRef,useState} from 'react';

// Theme reactions are presentation only. Mounting or restoring does not replay them.
export function useLumosTheme(themeKey:string,quiet:boolean,visible:boolean){
 const previous=useRef(themeKey),turn=useRef(0);
 const [pulse,setPulse]=useState(0),[active,setActive]=useState(false),[osReduced,setOsReduced]=useState(false);
 useEffect(()=>{const media=window.matchMedia?.('(prefers-reduced-motion: reduce)');if(!media)return;const update=()=>setOsReduced(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
 useEffect(()=>{
  const changed=previous.current!==themeKey;previous.current=themeKey;setActive(false);
  if(!changed||quiet||osReduced||!visible||document.visibilityState==='hidden')return;
  setPulse(++turn.current);setActive(true);const timer=setTimeout(()=>setActive(false),3600);
  return()=>clearTimeout(timer);
 },[themeKey,quiet,osReduced,visible]);
 return {pulse,active,quiet:quiet||osReduced};
}
