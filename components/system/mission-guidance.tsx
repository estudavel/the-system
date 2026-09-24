'use client';
import {useSystem} from '@/lib/system/store';
import {daily,isMaintenanceDay,claimDaily} from '@/lib/system/model';
import {startFocus} from '@/lib/system/engine';
export function MissionGuidance({navigate,openFocus}:{navigate:(id:string)=>void;openFocus:()=>void}){
 const {state,update}=useSystem(),q=daily(state);if(q.claimed||q.rest||!q.steps.length)return null;
 const pending=q.items?.filter(x=>!x.waived&&x.progress<x.target)??[],ready=q.steps.every(Boolean);
 const descriptions=pending.map(x=>`${Math.ceil((x.target-x.progress)*10)/10} ${x.unit} · ${x.kind==='minutes'?'teoria':x.title}`);
 const next=pending[0];
 const go=()=>{if(ready){update(claimDaily,'Missão resgatada. HP restaurado.');return;}if(!next){navigate('today');return;}
 if(next.kind==='minutes'||next.kind==='questions'||(next.kind==='reviews'&&next.unit==='min')){if(state.activeFocus){openFocus();return;}if(update(s=>{startFocus(s,undefined,Date.now(),Math.max(1,Math.min(180,next.unit==='min'?Math.ceil(next.target-next.progress):25)));const f=s.activeFocus!;f.title=next.title;f.subtitle='Próxima etapa da missão diária';f.summary!.activity=next.kind==='minutes'?'theory':next.kind==='questions'?'questions':isMaintenanceDay(s)&&!s.sessions.some(x=>x.kind!=='daily'&&x.minutes>0&&x.date<q.date)?'theory':'review';}))openFocus();return;}
 navigate(({reviews:'reviews',recalls:'reviews',dungeons:'simulations',errors:'errors',cycle:'cycle'} as Record<string,string>)[next.kind]??'today');};
 return <aside className="mission-guidance"><div><strong>{ready?'Missão concluída · falta resgatar':isMaintenanceDay(state)?'Seu compromisso de manutenção':'Para concluir sua missão de hoje'}</strong><p>{ready?'Suas etapas estão completas. Resgate a recompensa uma única vez.':descriptions.length?descriptions.join(' · '):`${q.steps.filter(x=>!x).length} etapas pendentes. Confira a missão de hoje.`}</p>{state.activeFocus&&!ready&&<p className="small muted">Há uma sessão aberta. Retome-a antes de iniciar outra atividade.</p>}</div><button className="btn secondary" onClick={go}>{ready?'Resgatar missão':state.activeFocus&&next&&['minutes','questions'].includes(next.kind)?'Retomar sessão':next?`Continuar · ${next.kind==='minutes'?'Teoria':next.kind==='questions'?'Questões':next.title}`:'Ver etapas'}</button></aside>;
}
