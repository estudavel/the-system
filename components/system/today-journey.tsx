'use client';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Swords,Flame,ArrowUpRight,Route} from 'lucide-react';
import {Dialog,DialogTrigger,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {useSystem} from '@/lib/system/store';
import {dailyJourney,journeyDuration} from '@/lib/system/journey';

export function TodayJourney({navigate}:{navigate:(id:string)=>void}) {
 const {state}=useSystem(),journey=dailyJourney(state);
 const [open,setOpen]=useState(false),[celebrate,setCelebrate]=useState(false);
 const previous=useRef({date:journey.date,completed:journey.completed});
 useEffect(()=>{
  const gained=previous.current.date===journey.date&&journey.completed>previous.current.completed;
  previous.current={date:journey.date,completed:journey.completed};
  if(!gained)return;
  setCelebrate(true);
  const timeout=setTimeout(()=>setCelebrate(false),1500);
  return()=>clearTimeout(timeout);
 },[journey.date,journey.completed]);
 const metrics=[
  {label:'Tempo estudado',value:journeyDuration(journey.seconds),icon:Clock3,active:journey.seconds>0},
  {label:'Caçadas concluídas',value:String(journey.completed).padStart(2,'0'),icon:Swords,active:journey.completed>0},
  {label:'Sequência atual',value:`${journey.streak} ${journey.streak===1?'dia':'dias'}`,icon:Flame,active:journey.streak>0},
 ];
 return <Dialog open={open} onOpenChange={setOpen}>
  <DialogTrigger asChild><button type="button" className={`panel today-journey ${celebrate?'journey-celebrate':''}`} aria-label={`Jornada de hoje: ${journeyDuration(journey.seconds)}, ${journey.completed} caçadas concluídas, sequência de ${journey.streak} dias. Ver registros.`}>
   <span className="journey-heading"><span><Route size={15} aria-hidden="true"/>Jornada de hoje</span><ArrowUpRight size={14} aria-hidden="true"/></span>
   <span className="journey-metrics">{metrics.map(({label,value,icon:Icon,active})=><span className={`journey-metric ${active?'is-active':''}`} key={label}><Icon size={21} strokeWidth={1.5} aria-hidden="true"/><span><strong>{value}</strong><span className="journey-label">{label}</span></span></span>)}</span>
   <span className="journey-path" aria-hidden="true"><span className="journey-sweep"/>{metrics.map(m=><i key={m.label} className={m.active?'is-active':''}/>)}</span>
  </button></DialogTrigger>
  <DialogContent className="system-modal journey-dialog"><DialogHeader><DialogTitle>Jornada de hoje</DialogTitle><DialogDescription>{journeyDuration(journey.seconds)} registrados · {journey.completed} {journey.completed===1?'caçada concluída':'caçadas concluídas'}.</DialogDescription></DialogHeader>
   {journey.sessions.length?<ul className="journey-records">{[...journey.sessions].reverse().map(s=><li key={s.id}><Clock3 size={17} aria-hidden="true"/><div><h3>{s.title}</h3><p>{s.completed===false?'Interrompida':'Concluída'}{s.questions?` · ${s.questions} questões · ${s.hits??0} acertos`:''}</p>{s.note&&<p className="journey-note">{s.note}</p>}</div><strong>{journeyDuration(s.seconds??s.minutes*60)}</strong></li>)}</ul>:<p className="journey-empty">Sua primeira caçada de hoje aparecerá aqui quando você salvar a sessão.</p>}
   <p className="journey-streak-note"><Flame size={16} aria-hidden="true"/><span>Sequência de {journey.streak} {journey.streak===1?'dia':'dias'}. Estudos registrados ou missões diárias concluídas mantêm sua sequência.</span></p>
   <button className="btn secondary" onClick={()=>{setOpen(false);navigate('metrics');}}>Abrir histórico completo<ArrowUpRight size={15}/></button>
  </DialogContent>
 </Dialog>;
}
