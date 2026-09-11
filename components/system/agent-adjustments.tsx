'use client';
import {useState} from 'react';
import {Check,Clock3,Shuffle,Undo2} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {useSystem} from '@/lib/system/store';
import {today,formatDate} from '@/lib/system/model';
import {themeRecommendations,deferRecommendation,restoreRecommendation,chooseRecommendation} from '@/lib/system/theme-agent';
import type {Recommendation} from '@/lib/system/engine';
import {toast} from 'sonner';

export function AgentAdjustments({next,start}:{next:Recommendation;start:(r:Recommendation,mode?:'summary')=>void}) {
 const {state,update}=useSystem(),[open,setOpen]=useState(false),[search,setSearch]=useState('');
 const all=themeRecommendations(state,today(),true);
 const normalize=(v:string)=>v.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 const rows=all.filter(r=>r.id!==next.id&&normalize(`${r.title} ${r.subtitle}`).includes(normalize(search)));
 const recalls=all.filter(x=>x.kind==='recall').length;
 return <><div className="agent-adjustments">
  <button type="button" className="text-link" onClick={()=>start(next,'summary')}><Check size={14}/>Já estudei</button>
  <button type="button" className="text-link" onClick={()=>{if(update(s=>deferRecommendation(s,next.id)))toast('Sugestão adiada até amanhã.',{action:{label:'Desfazer',onClick:()=>{update(s=>restoreRecommendation(s,next.id));}}});}}><Clock3 size={14}/>Deixar para depois</button>
  <button type="button" className="text-link" onClick={()=>{setSearch('');setOpen(true);}}><Shuffle size={14}/>Hoje quero outro tema</button>
 </div><Dialog open={open} onOpenChange={setOpen}><DialogContent className="system-modal agent-choice-dialog"><DialogHeader><DialogTitle>Escolha seu tema de hoje</DialogTitle><DialogDescription>Sua escolha fica em primeiro até você salvar uma sessão ou o dia terminar. O restante da fila continua disponível.</DialogDescription></DialogHeader>{recalls>0&&<p className="muted small">Há {recalls} {recalls===1?'tema com recall devido':'temas com recalls devidos'}. Escolher outro tema mantém essas revisões pendentes.</p>}<label className="field">Buscar tema ou disciplina<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nome do tema ou disciplina"/></label><div className="agent-choice-list">{rows.length?rows.map(r=><button type="button" key={r.id} className="agent-choice-item" onClick={()=>{if(update(s=>chooseRecommendation(s,r.id),'Tema escolhido para hoje.'))setOpen(false);}}><span><strong>{r.title}</strong><small>{r.subtitle} · {r.kind==='recall'?'Recall devido':r.kind==='cycle'?'Ciclo de estudos':`Rank ${r.rank}`}</small></span><Check size={16} aria-hidden="true"/></button>):<p className="muted">Nenhum outro tema encontrado.</p>}</div></DialogContent></Dialog></>;
}
export function DeferredRecommendations() {
 const {state,update}=useSystem(),rows=(state.agentDeferrals??[]).filter(x=>x.until>today());
 if(!rows.length||state.activeFocus)return null;
 return <details className="agent-deferred"><summary>Sugestões adiadas · {rows.length}</summary><ul>{rows.map(r=><li key={r.id}><span>{r.title}<small>Volta em {formatDate(r.until)}</small></span><button type="button" className="text-link" aria-label={`Restaurar ${r.title} na fila`} onClick={()=>update(s=>restoreRecommendation(s,r.id))}><Undo2 size={14}/>Restaurar</button></li>)}</ul></details>;
}
