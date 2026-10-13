'use client';
import {useEffect,useState} from 'react';
import {refugeAssets,type RefugeAsset} from '@/lib/system/refuge-assets';

// Share completed decodes and in-flight requests across SVG parts and surfaces.
const decoded=new Map<RefugeAsset,string>();
const pending=new Map<RefugeAsset,Promise<string>>();
export function loadRefugeImage(key:RefugeAsset):Promise<string>{
 const cached=decoded.get(key);if(cached)return Promise.resolve(cached);
 const request=pending.get(key);if(request)return request;
 const asset=refugeAssets[key];
 const load=(src:string)=>new Promise<string>((resolve,reject)=>{
  if(typeof Image==='undefined'){reject(new Error('Image unavailable'));return;}
  const image=new Image();
  image.decoding='async';
  image.fetchPriority=key.startsWith('refuge-illustrated-')?'high':key.endsWith('-atlas')?'low':'auto';
  image.onload=()=>{
   const finish=()=>{image.onload=null;image.onerror=null;resolve(src);};
   if(typeof image.decode==='function')image.decode().then(finish,()=>{image.onload=null;image.onerror=null;reject(new Error('Image decode failed'));});
   else finish();
  };
  image.onerror=()=>{image.onload=null;image.onerror=null;reject(new Error('Image load failed'));};
  image.src=src;
 });
 const next=load(asset.src).catch(()=>load(asset.fallback)).then(src=>{decoded.set(key,src);return src;}).finally(()=>pending.delete(key));
 pending.set(key,next);return next;
}
export function useRefugeImages(keys:RefugeAsset[]){
 const identity=keys.join('|');
 const [snapshot,setSnapshot]=useState<{identity:string;ready:boolean;failed:boolean;srcs:Partial<Record<RefugeAsset,string>>}>({identity:'',ready:false,failed:false,srcs:{}});
 useEffect(()=>{
  let current=true;
  const selected=identity.split('|').filter(Boolean) as RefugeAsset[];
  setSnapshot({identity,ready:false,failed:false,srcs:{}});
  Promise.all(selected.map(async key=>[key,await loadRefugeImage(key)] as const)).then(entries=>{
   if(current)setSnapshot({identity,ready:true,failed:false,srcs:Object.fromEntries(entries)});
  },()=>{if(current)setSnapshot({identity,ready:false,failed:true,srcs:{}});});
  return()=>{current=false;};
 },[identity]);
 if(keys.length&&keys.every(key=>decoded.has(key)))return {identity,ready:true,failed:false,srcs:Object.fromEntries(keys.map(key=>[key,decoded.get(key)!]))};
 return snapshot.identity===identity?snapshot:{identity,ready:false,failed:false,srcs:{}};
}
