'use client';
import {useState} from 'react';
import {useSystem} from '@/lib/system/store';
import {daily,isMaintenanceDay,claimDaily,shiftDay,today} from '@/lib/system/model';
import {startFocus,type Recommendation} from '@/lib/system/engine';
import {missionFocusTargets} from '@/lib/system/mission-targets';

export function MissionGuidance({navigate,openFocus}:{navigate:(id:string)=>void;openFocus:()=>void}){
 const {state,update}=useSystem(),q=daily(state),[targetId,setTargetId]=useState('');
 if(q.claimed||q.rest||!q.steps.length)return null;
 const pending=q.items?.filter(x=>!x.waived&&x.progress<x.target)??[],ready=q.steps.every(Boolean);
 const descriptions=pending.map(x=>`${Math.ceil((x.target-x.progress)*10)/10} ${x.unit} · ${x.kind==='minutes'?'teoria':x.title}`);
 const next=pending[0],focusStep=next&&(next.kind==='minutes'||next.kind==='questions'||next.kind==='reviews'&&next.unit==='min');
 const targets=focusStep?missionFocusTargets(state,next.kind as 'minutes'|'questions'|'reviews'):[];
 const selected=targets.find(x=>x.id===targetId)??targets[0];
 const review=next?.kind==='reviews'&&next.unit!=='min'||next?.kind==='recalls'?state.reviews.filter(r=>!r.done&&(!r.due||r.due<=q.date)&&((next.kind==='recalls')===(r.kind==='recall'))).sort((a,b)=>(a.due??q.date).localeCompare(b.due??q.date))[0]:null;
 const start=(target?:Recommendation)=>{
  if(!next)return;
  if(state.activeFocus){openFocus();return;}
  if(update(s=>{
   const goal=Math.max(1,Math.min(180,next.unit==='min'?Math.ceil(next.target-next.progress):25));
   startFocus(s,target,Date.now(),goal);
   const f=s.activeFocus!;
   f.subtitle=`Missão diária · ${target?.subtitle??'estudo livre'}`;
   f.summary!.activity=next.kind==='minutes'?'theory':next.kind==='questions'?'questions':isMaintenanceDay(s)&&s.sessions.some(x=>x.kind!=='daily'&&x.minutes>0&&x.date<q.date)?'review':'theory';
   if(target?.microtopicId)f.summary!.selections=[{microtopicId:target.microtopicId,status:'ongoing',due:shiftDay(today(),1)}];
  }))openFocus();
 };
 const go=()=>{
  if(ready){update(claimDaily,'Missão resgatada. HP restaurado.');return;}
  if(!next){navigate('today');return;}
  if(focusStep){if(selected)start(selected);else navigate('contests');return;}
  navigate(({reviews:'reviews',recalls:'reviews',dungeons:'simulations',errors:'errors',cycle:'cycle'} as Record<string,string>)[next.kind]??'today');
 };
 return <aside className="mission-guidance"><div className="mission-guidance-copy"><strong>{ready?'Missão concluída · falta resgatar':isMaintenanceDay(state)?'Seu compromisso de manutenção':'Para concluir sua missão de hoje'}</strong><p>{ready?'Suas etapas estão completas. Resgate a recompensa uma única vez.':descriptions.length?descriptions.join(' · '):`${q.steps.filter(x=>!x).length} etapas pendentes. Confira a missão de hoje.`}</p>
 {!ready&&focusStep&&selected&&!state.activeFocus&&<label className="mission-target-choice"><span className="small muted">Conteúdo da próxima caçada</span><select value={selected.id} onChange={e=>setTargetId(e.target.value)} aria-label="Conteúdo da próxima caçada">{targets.map(t=><option key={t.id} value={t.id}>{t.title}{t.subtitle?` · ${t.subtitle}`:''}</option>)}</select><span className="small muted">{next.kind==='questions'?'Registre as questões e acertos ao salvar.':'Ao terminar, confira o tempo e salve a caçada.'}</span></label>}
 {!ready&&focusStep&&!selected&&!state.activeFocus&&<p>Nenhum conteúdo cadastrado para vincular a esta caçada. Você pode adicionar um conteúdo ou estudar com foco livre.</p>}
 {!ready&&review&&!state.activeFocus&&<p>Próxima revisão: <strong>{review.title}</strong>.</p>}
 {state.activeFocus&&!ready&&<p className="small muted">Há uma sessão aberta. Retome-a antes de iniciar outra atividade.</p>}</div>
 <div className="mission-guidance-actions"><button className="btn secondary" onClick={state.activeFocus&&!ready?openFocus:go}>{ready?'Resgatar missão':state.activeFocus?'Retomar sessão':focusStep?selected?`Iniciar · ${next.kind==='minutes'?'Teoria':next.kind==='questions'?'Questões':'Revisão'}`:'Cadastrar conteúdo':next?`Continuar · ${next.title}`:'Ver etapas'}</button>
 {!ready&&focusStep&&!selected&&!state.activeFocus&&<button className="text-link" onClick={()=>start()}>Foco livre sem conteúdo</button>}</div></aside>;
}
