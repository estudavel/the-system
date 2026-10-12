'use client';
import {useEffect,useState} from 'react';
import {refugeTimeOfDay,type RefugeLightingMode,type RefugeTimeOfDay} from '@/lib/system/refuge';

export function useRefugeLighting(mode:RefugeLightingMode='auto'){
 // The same initial phase on the server and client avoids hydration differences.
 const [automatic,setAutomatic]=useState<RefugeTimeOfDay>('day');
 useEffect(()=>{
  if(mode!=='auto')return;
  let timer:ReturnType<typeof setTimeout>|undefined;
  const refresh=()=>{
   clearTimeout(timer);
   if(document.visibilityState==='hidden')return;
   setAutomatic(refugeTimeOfDay(new Date()));
   timer=setTimeout(refresh,60000);
  };
  refresh();document.addEventListener('visibilitychange',refresh);
  return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh);};
 },[mode]);
 return mode==='auto'?automatic:mode;
}
