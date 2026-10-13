'use client';
import {useEffect,useRef,useState} from 'react';
import {claimCompanionGreeting,type CompanionHabit} from '@/lib/system/companion-personality';
import {chooseCompanionHabit,companionHabitKey,companionIdleDelay,type CompanionChoice} from '@/lib/system/companion-autonomy';
import {useVisibleMotion} from './use-visible-motion';

export function useCompanionPresence({identity,surface,enabled,focused,reducedMotion,habits,interacting=false,paused=false,phase='day',replySerial}:{identity:string;surface:'hub'|'refuge';enabled:boolean;focused:boolean;reducedMotion:boolean;habits:CompanionHabit[];interacting?:boolean;paused?:boolean;phase?:string;replySerial?:number}){
 const {ref,visible}=useVisibleMotion<HTMLDivElement>(false);
 const [greeting,setGreeting]=useState(false),[habit,setHabit]=useState<CompanionHabit|null>(null),[osReduced,setOsReduced]=useState(false);
 const [habitSerial,setHabitSerial]=useState(0),[habitSpeaks,setHabitSpeaks]=useState(false),serial=useRef(0),endHabit=useRef<(()=>void)|null>(null);
 const history=useRef<CompanionChoice[]>([]),lastSpeech=useRef(-Infinity),lighting=useRef(phase),suspended=useRef(paused),greetingTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 lighting.current=phase;suspended.current=paused;
 useEffect(()=>{history.current=[];lastSpeech.current=-Infinity;},[identity]);
 useEffect(()=>{if(greeting||interacting)lastSpeech.current=Date.now();},[greeting,interacting]);
 useEffect(()=>{if(replySerial!==undefined)lastSpeech.current=Date.now();},[replySerial]);
 useEffect(()=>{const media=window.matchMedia?.('(prefers-reduced-motion: reduce)');if(!media)return;const update=()=>setOsReduced(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
 useEffect(()=>{
  setGreeting(false);
  if(!enabled||focused||!visible||document.visibilityState==='hidden')return;
  let storage:Storage|null=null;try{storage=window.sessionStorage;}catch{/* blocked storage uses memory fallback */}
  if(!claimCompanionGreeting(storage,`the-system:companion:greeting:v1:${identity}:${surface}`))return;
  setGreeting(true);greetingTimer.current=setTimeout(()=>setGreeting(false),4200);
  return()=>{if(greetingTimer.current)clearTimeout(greetingTimer.current);};
 },[identity,surface,enabled,focused,visible]);
 const habitKey=habits.map(h=>h.motion+':'+h.object+':'+(h.scene??'')+':'+(h.durationMs??6000)+':'+h.text).join('|');
 useEffect(()=>{
  setHabit(null);setHabitSpeaks(false);
  if(!enabled||focused||reducedMotion||osReduced||!visible||interacting||greeting||surface!=='refuge'||!habits.length)return;
  let wait:ReturnType<typeof setTimeout>,finish:ReturnType<typeof setTimeout>;
  const complete=()=>{clearTimeout(finish);endHabit.current=null;setHabit(null);setHabitSpeaks(false);wait=setTimeout(begin,companionIdleDelay(Math.random));};
  const begin=()=>{
   // An open details panel holds the current gesture and prevents new ones.
   // Its clock resumes in the actor without discarding the chosen habit.
   if(suspended.current){wait=setTimeout(begin,companionIdleDelay(Math.random));return;}
   const now=Date.now(),next=chooseCompanionHabit(habits,history.current,now,lighting.current,Math.random);
   if(!next){wait=setTimeout(begin,companionIdleDelay(Math.random));return;}
   history.current=[...history.current,{key:companionHabitKey(next),at:now}].slice(-20);
   const speaks=now-lastSpeech.current>=120000&&Math.random()<.25;
   if(speaks)lastSpeech.current=now;
   setHabit(next);setHabitSpeaks(speaks);setHabitSerial(++serial.current);endHabit.current=complete;
   if(!next.scene)finish=setTimeout(complete,next.durationMs??6000);
  };
  wait=setTimeout(begin,companionIdleDelay(Math.random));
  return()=>{endHabit.current=null;clearTimeout(wait);clearTimeout(finish);};
 // The key captures the available habits, so provider heartbeats cannot restart
 // their timers while the actual repertoire is unchanged.
 },[identity,enabled,focused,reducedMotion,osReduced,visible,interacting,greeting,surface,habitKey]);
 return {ref,visible,greeting,habit,habitSpeaks,habitSerial,finishHabit:(id=serial.current)=>{if(id===serial.current)endHabit.current?.();},reduced:reducedMotion||osReduced,quiet:focused||reducedMotion||osReduced};
}
