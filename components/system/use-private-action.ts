'use client';
import {useCallback,useEffect,useRef} from 'react';

/** Discard asynchronous results from a hidden page or an unmounted screen. */
export function usePrivateAction(clear:()=>void){
 const epoch=useRef(0),live=useRef(true),clearRef=useRef(clear);
 useEffect(()=>{clearRef.current=clear;});
 useEffect(()=>{
  live.current=true;
  const generation=epoch;
  const hide=()=>{if(document.visibilityState==='hidden'){epoch.current++;clearRef.current();}};
  document.addEventListener('visibilitychange',hide);
  return()=>{live.current=false;generation.current++;document.removeEventListener('visibilitychange',hide);};
 },[]);
 return useCallback(()=>{const started=epoch.current;return()=>live.current&&epoch.current===started&&document.visibilityState!=='hidden';},[]);
}
