'use client';
import {useEffect,useState} from 'react';
import {accessActionLabels,type AccessEvent,type AccessMember} from '@/lib/cloud/invitation-view';

type Action=(body:Record<string,unknown>)=>Promise<any>;
const resultLabels={completed:'Concluído',email_requested:'Envio solicitado',link_generated:'Link gerado',failed:'Não concluído'} as const;

export function AccessHistory({action,members}:{action:Action;members:AccessMember[]}){
 const [events,setEvents]=useState<AccessEvent[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState(''),[hasMore,setHasMore]=useState(false);
 async function load(offset:number){setLoading(true);setError('');try{const result=await action({action:'access-history',offset});setEvents(previous=>offset?[...previous,...result.events]:result.events);setHasMore(result.hasMore);}catch{setError('Não foi possível carregar o histórico. Tente novamente.');}finally{setLoading(false);}}
 useEffect(()=>{void load(0);},[]);
 return <section className="access-history" aria-label="Histórico administrativo"><p className="small muted">Ações registradas a partir desta atualização. Os estados anteriores continuam nas fichas de convites e solicitações.</p>{error&&<p role="alert">{error} <button className="text-link" onClick={()=>void load(events.length)}>Tentar novamente</button></p>}{!loading&&!error&&events.length===0&&<p className="muted">Nenhuma ação registrada até agora.</p>}<ol>{events.map(event=><li key={event.id}><div><strong>{accessActionLabels[event.action]??event.action}</strong><span className="tag">{resultLabels[event.outcome]}</span></div><p>{event.subject_email||'Conta não identificada'}{event.detail?` · ${event.detail}`:''}</p><small>{new Date(event.created_at).toLocaleString('pt-BR')} · {members.find(m=>m.user_id===event.actor_id)?.email??'Conta administrativa anterior'}</small></li>)}</ol>{loading&&<p role="status">Carregando histórico…</p>}{hasMore&&!loading&&<button className="btn secondary" onClick={()=>void load(events.length)}>Carregar ações anteriores</button>}</section>;
}
