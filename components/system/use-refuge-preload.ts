'use client';
import {useEffect} from 'react';
import {preload} from 'react-dom';
import {refugeAssets} from '@/lib/system/refuge-assets';
import {refugeWorldLayout} from '@/lib/system/refuge-scene';

/** Start the same optimized background that the responsive refuge will display. */
export function preloadRefugeBackdrop(priority:'high'|'low'='high'){
 if(typeof window==='undefined')return;
 const key=refugeWorldLayout(window.innerWidth,window.innerHeight).portrait?'refuge-illustrated-tall':'refuge-illustrated-wide';
 preload(refugeAssets[key].src,{as:'image',type:'image/webp',fetchPriority:priority});
}

function canWarmRefuge(){
 if(typeof window==='undefined'||typeof document==='undefined'||document.visibilityState==='hidden')return false;
 const connection=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection;
 return !connection?.saveData&&!['slow-2g','2g'].includes(connection?.effectiveType??'');
}

export function useRefugePreload(enabled:boolean){
 useEffect(()=>{
  if(!enabled||!canWarmRefuge())return;
  let cancelled=false;
  const warm=()=>{if(!cancelled&&canWarmRefuge())preloadRefugeBackdrop('low');};
  if(typeof window.requestIdleCallback==='function'&&typeof window.cancelIdleCallback==='function'){
   const request=window.requestIdleCallback(warm,{timeout:1500});
   return()=>{cancelled=true;window.cancelIdleCallback(request);};
  }
  const timer=window.setTimeout(warm,200);
  return()=>{cancelled=true;window.clearTimeout(timer);};
 },[enabled]);
}
