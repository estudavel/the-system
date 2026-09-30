'use client';
import {useState} from 'react';
import {CalendarClock,Check,Clock3,TriangleAlert} from 'lucide-react';
import {useSystem} from '@/lib/system/store';
import {today,formatDate,type Review} from '@/lib/system/model';
import {applyOverdueRecovery,planOverdueRecovery} from '@/lib/system/review-planner';
import {CardTitle,Picker} from './common';

export function ReviewRecovery({reviews}:{reviews:Review[]}){
 const {update}=useSystem();const [open,setOpen]=useState(false),[days,setDays]=useState('7'),[capacity,setCapacity]=useState('5');
 const overdue=reviews.filter(r=>!r.done&&r.due&&r.due<today());
 if(!overdue.length)return null;
 const plan=planOverdueRecovery(reviews,today(),Number(days),Number(capacity));
 return <section className="panel review-recovery"><CardTitle icon={CalendarClock} title="Organizar revisões atrasadas" aside={<span className="tag red">{overdue.length} atrasadas</span>}/><p className="muted">Veja uma proposta para distribuir os atrasos sem exceder o limite diário escolhido. Nada muda até você aplicar o plano.</p><button className="btn secondary" type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Fechar prévia':'Montar prévia'}</button>{open&&<div className="review-recovery-preview"><div className="form-grid"><Picker label="Distribuir por" value={days} onChange={setDays} options={[{value:'3',label:'3 dias'},{value:'5',label:'5 dias'},{value:'7',label:'7 dias'},{value:'14',label:'14 dias'}]}/><Picker label="Máximo de revisões por dia" value={capacity} onChange={setCapacity} options={[1,2,3,4,5,6,8,10,15,20].map(n=>({value:String(n),label:String(n)}))}/></div><div className="review-plan-days">{plan.loadByDate.filter(d=>d.existing||d.moved).map(d=><div key={d.date}><strong>{formatDate(d.date)}</strong><span>{d.existing} já previstas + {d.moved} atrasadas = {d.total}/{plan.dailyCapacity}</span></div>)}</div>{plan.moves.length>0?<p className="small muted">{plan.moves.length} atrasadas serão reagendadas. A data original e cada alteração ficam no histórico.</p>:<p className="notice">Não há espaço nesse período com o limite atual. Aumente o período ou o máximo diário para incluir mais revisões.</p>}{plan.remaining.length>0&&<p className="notice"><TriangleAlert size={15}/> {plan.remaining.length} continuarão atrasadas com estas opções.</p>}<button className="btn primary" type="button" disabled={!plan.moves.length} onClick={()=>{const count=update(s=>applyOverdueRecovery(s,plan),`${plan.moves.length} revisões redistribuídas.`);if(count)setOpen(false);}}><Check size={16}/>Aplicar plano ({plan.moves.length})</button><p className="small muted"><Clock3 size={14}/> A prévia considera também as revisões que já vencem em cada dia.</p></div>}</section>;
}
