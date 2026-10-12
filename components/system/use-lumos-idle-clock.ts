'use client';
import {useEffect,useRef,useState} from 'react';

/** Preserve elapsed visible time and limit idle rendering to twelve updates/s. */
export function useLumosIdleClock(enabled:boolean,identity:number|string){
 const elapsed=useRef(0),[seconds,setSeconds]=useState(0);
 useEffect(()=>{elapsed.current=0;setSeconds(0);},[identity]);
 useEffect(()=>{
  if(!enabled)return;
  let frame:number,previous:number|undefined,lastDraw=-Infinity;
  const tick=(time:number)=>{
   if(previous!==undefined)elapsed.current+=Math.max(0,time-previous);previous=time;
   if(elapsed.current-lastDraw>=1000/12){lastDraw=elapsed.current;setSeconds(elapsed.current/1000);}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[enabled,identity]);
 return seconds;
}
