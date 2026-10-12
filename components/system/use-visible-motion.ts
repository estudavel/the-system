'use client';
import {useEffect,useRef,useState} from 'react';

export function useVisibleMotion<T extends HTMLElement>(initiallyVisible=true){
 const ref=useRef<T>(null);
 const [visible,setVisible]=useState(initiallyVisible);
 useEffect(()=>{
  const element=ref.current;if(!element)return;
  let inView=initiallyVisible;
  const update=()=>setVisible(inView&&document.visibilityState!=='hidden');
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;update();});
  if(!observer)inView=true;
  observer?.observe(element);update();
  document.addEventListener('visibilitychange',update);
  return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',update);};
 },[]);
 return {ref,visible};
}
