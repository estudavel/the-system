'use client';
import {themeRecommendations as recommendations,openSessionSummary} from '@/lib/system/theme-agent';
import {useVisibleMotion} from './use-visible-motion';
import {useEffect,useState,useRef} from 'react';
import {Orbit,ArrowUpRight,Play,Pause,Timer,Brain,Check,LogOut,ShieldAlert,Radio,Radar,NotebookPen,Target,Trash2,ChevronDown,ScanLine} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from '@/components/ui/alert-dialog';
import {toast} from 'sonner';
import {useSystem} from '@/lib/system/store';
import {today,formatDate,subjectStats} from '@/lib/system/model';
import {elapsedMs,pauseFocus,resumeFocus,finishFocus,discardFocus,type Recommendation,type Rating} from '@/lib/system/engine';
import {RankTag} from './rank-tag';
import {AgentAdjustments,DeferredRecommendations} from './agent-adjustments';
import {SessionSummary,RecallChecklist,type SessionReceipt} from './session-summary';
import {PageHeading,CardTitle,Bar,Picker,Blank} from './common';
export function CommandCard({start,navigate,compact=false}:{start:(r:Recommendation,mode?:'summary')=>void;navigate:(id:string)=>void;compact?:boolean}) {
 const {state}=useSystem();
 const next=recommendations(state)[0],active=state.activeFocus;
 const {ref:motionRef,visible:motionVisible}=useVisibleMotion<HTMLDivElement>();
 const [entering,setEntering]=useState(false);
 const entryTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(entryTimer.current!==null)clearTimeout(entryTimer.current);},[]);
 const enter=()=>{
  if(entryTimer.current!==null)return;
  if(state.preferences.reducedMotion||window.matchMedia('(prefers-reduced-motion: reduce)').matches){start(next);return;}
  setEntering(true);
  entryTimer.current=setTimeout(()=>{entryTimer.current=null;setEntering(false);start(next);},220);
 };
 return <div ref={motionRef} data-motion-visible={motionVisible} className={compact?'command-embedded':'panel command-panel'}>
  <div className="command-label"><Radio size={15} aria-hidden="true"/><span className="eyebrow">COMANDO DO SISTEMA</span>{!compact&&<button className="text-link command-queue-link" onClick={()=>navigate('agent')}>Ver fila<ArrowUpRight size={15}/></button>}</div>
  {next||active?<div className="command-target-row">
   <div className="command-target-copy">
    <h2>{active?.title??next.title}</h2>
    <div className="command-meta"><p className="command-subtitle">{active?.subtitle??next.subtitle}</p>{next&&!active&&<RankTag rank={next.rank}/>}</div>
    {active?<p className="command-resume-note">Caçada em andamento</p>:<details className="command-details" key={next.id}><summary>Por que este tema?<ChevronDown size={14} aria-hidden="true"/></summary><p className="command-reason">{next.reason}</p><AgentAdjustments next={next} start={start}/></details>}
   </div>
   <button type="button" className={`portal-entry ${entering?'is-entering':''}`} disabled={entering} aria-label={active?'Retomar caçada':`Entrar no portal: ${next.title}`} onClick={enter}>
    <span className="portal-entry-art" aria-hidden="true"><span className="portal-entry-ring ring-outer"/><span className="portal-entry-ring ring-inner"/><span className="portal-entry-core"><Play size={22}/></span></span>
    <span className="portal-entry-label">{entering?'Abrindo…':active?'Retomar':'Entrar'}</span>
   </button>
  </div>:<><h2>{state.agentDeferrals.some(x=>x.until>today())?'Sugestões adiadas por hoje.':'Pronto para um novo alvo.'}</h2><p className="muted">{state.agentDeferrals.some(x=>x.until>today())?'Restaure uma sugestão abaixo ou abra seus temas para escolher o que estudar.':'Adicione um tema ao concurso ou programe seu próximo recall.'}</p><button className="btn primary" onClick={()=>navigate('contests')}>Definir próximo portal<ArrowUpRight size={16}/></button></>}
  <DeferredRecommendations/>{state.contestSubjects.length===0&&<button className="text-link command-hint" onClick={()=>navigate('contests')}>Cadastre seu edital para priorizar por incidência.</button>}
 </div>;
}
export function AgentQueue({start,navigate}:{start:(r:Recommendation,mode?:'summary')=>void;navigate:(id:string)=>void}){const {state}=useSystem();const rows=recommendations(state);return <><PageHeading eyebrow="COMANDANTE DE ESTUDOS" title="Comando do Sistema" description="Proteja a memória, estude o próximo tema e avance no ciclo."/><CommandCard start={start} navigate={navigate}/><section className="panel"><CardTitle icon={Orbit} title="Fila de portais" help="Uma entrada por tema. Recalls devidos primeiro; depois temas por rank e ciclo. A prioridade considera score do tema, incompletude e bônus de 15% para retomada dentro do rank. Cada recall mantém seu próprio estágio."/><div className="agent-queue">{rows.length===0?<Blank icon={Orbit} title="Nenhum portal pendente" description="Adicione um tema e um microtema ao seu objetivo para receber uma sugestão. Nenhum conteúdo é adicionado automaticamente." action={()=>navigate('contests')}/>:rows.map((r,i)=><article className="queue-item" key={r.id}><span className="queue-position">{String(i+1).padStart(2,'0')}</span><div className="record-content"><h3>{r.title}</h3><p className="muted small">{r.subtitle}</p><p className="queue-reason">{r.reason}</p></div><div className="queue-controls"><RankTag rank={r.rank}/><span className="small mono muted">{r.priority.toFixed(2)} prioridade</span><button className="btn secondary" onClick={()=>start(r)}><Play size={15}/>Estudar</button></div></article>)}</div></section></>;}
function clock(total:number){const s=Math.max(0,Math.floor(total)),h=Math.floor(s/3600);return h?`${h}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`:`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
export function PortalFocus({open,setOpen,onSaved}:{open:boolean;setOpen:(v:boolean)=>void;onSaved:(receipt:SessionReceipt)=>void}){
 const {state,update}=useSystem();const f=state.activeFocus;
 const [now,setNow]=useState(Date.now()),[rating,setRating]=useState<Rating>('good'),[discardOpen,setDiscardOpen]=useState(false);
 const wasRunning=useRef(false),returnControl=useRef<HTMLButtonElement>(null),focusFrame=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!open)return;setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(timer);},[open]);
 useEffect(()=>{setRating('good');setDiscardOpen(false);},[f?.id]);
 if(!f)return null;
 const seconds=elapsedMs(f,now)/1000,goal=f.goalMinutes*60,extra=Math.max(0,seconds-goal),review=state.reviews.find(r=>r.id===f.reviewId),paused=f.startedAt===null;
 const save=(_complete:boolean)=>{if(update(s=>openSessionSummary(s))){setNow(Date.now());focusFrame.current?.scrollTo({top:0});}};
 const requestDiscard=()=>{if(discardOpen)return;wasRunning.current=f.startedAt!==null;if(update(s=>pauseFocus(s))){setNow(Date.now());setDiscardOpen(true);}};
 const cancelDiscard=()=>{if(wasRunning.current)update(s=>resumeFocus(s));wasRunning.current=false;setNow(Date.now());setDiscardOpen(false);};
 const confirmDiscard=()=>{if(update(s=>discardFocus(s))){wasRunning.current=false;setDiscardOpen(false);setOpen(false);toast('Caçada descartada. Nenhum tempo ou progresso foi registrado.');}};
 return <Dialog open={open} onOpenChange={v=>{if(!v)requestDiscard();}}><DialogContent ref={focusFrame} className="immersive-focus top-0 left-0 translate-x-0 translate-y-0 max-w-none sm:max-w-none" showCloseButton={false} onOpenAutoFocus={e=>{e.preventDefault();focusFrame.current?.focus({preventScroll:true});}} onEscapeKeyDown={e=>{e.preventDefault();if(!discardOpen)requestDiscard();}} onInteractOutside={e=>e.preventDefault()}>
 <div className="portal-orbits" aria-hidden="true"><span/><span/><span/></div>
 <div className="focus-corner-brand" aria-hidden="true">THE SYSTEM <span>／ FOCUS</span></div>
 <div className="focus-viewport">{f.phase==='summary'?<SessionSummary onBack={()=>{update(s=>{s.activeFocus!.phase='focus';});focusFrame.current?.scrollTo({top:0});}} onDiscard={requestDiscard} onSaved={receipt=>{setOpen(false);onSaved(receipt);}}/>:<section className={`focus-stage ${f.kind==='recall'?'is-recall':''}`}>
 <DialogHeader className="immersive-heading"><div className="focus-kicker"><ScanLine size={17}/><span>{f.kind==='recall'?'RECALL EM FOCO':'PORTAL EM FOCO'}</span></div><DialogTitle className="focus-mantra">{f.kind==='recall'?<>lembre.<br/>desperte.</>:<>uma coisa.<br/>agora.</>}</DialogTitle><DialogDescription className="focus-context"><span>{f.subtitle}</span><strong>{f.title}</strong></DialogDescription></DialogHeader>
 {f.recovered&&<p className="focus-recovery"><ShieldAlert size={16}/>Caçada recuperada. Retome quando estiver pronto.</p>}
 <div className={`immersive-clock ${paused?'is-paused':''}`}><div className="focus-time" role="timer" aria-label={`${Math.floor(seconds/60)} minutos estudados${paused?', pausado':''}`}>{extra>0?'+':''}{clock(extra>0?extra:goal-seconds)}</div><p>{paused?'PAUSADO':extra>0?'TEMPO EXTRA · A CAÇADA CONTINUA':'TEMPO RESTANTE'} <span>· META DE {f.goalMinutes} MIN</span></p><span className="focus-elapsed">{clock(seconds)} estudados</span></div>
 {f.kind==='recall'&&f.summary&&<div className="immersive-recall"><RecallChecklist/></div>}
 {f.kind==='recall'&&!f.summary&&<section className="recall-practice immersive-recall"><label className="field">Antes de consultar: o que você consegue lembrar?<textarea rows={3} value={f.attempt} onChange={e=>update(s=>{s.activeFocus!.attempt=e.target.value;})} placeholder="Escreva sua resposta de memória..."/></label>{!f.answerRevealed?<button className="btn secondary" disabled={!f.attempt.trim()} onClick={()=>update(s=>{s.activeFocus!.answerRevealed=true;})}><Brain size={16}/>Conferir resposta / material</button>:<><div className="recall-answer"><span className="eyebrow">CONFERÊNCIA</span><p className="preserve-lines">{review?.answer||'Nenhuma resposta cadastrada. Confira seu material antes de classificar.'}</p></div><Picker label="Como foi lembrar?" value={rating} onChange={v=>setRating(v as Rating)} options={[{value:'hard',label:'Difícil · voltar ou manter estágio'},{value:'good',label:'Bom · avançar um estágio'},{value:'easy',label:'Fácil · avançar dois estágios'}]}/></>}</section>}
 <div className="immersive-actions"><button className="btn primary" disabled={seconds<=0} onClick={()=>save(true)}><Check size={17}/>Finalizar sessão</button><button ref={returnControl} className="btn ghost" onClick={()=>{update(s=>paused?resumeFocus(s):pauseFocus(s));setNow(Date.now());}}>{paused?<Play size={16}/>:<Pause size={16}/>} {paused?'Retomar caçada':'Pausar'}</button></div>
 {f.courseId&&f.kind!=='recall'&&<details className="focus-options"><summary>Conteúdos deste tema<ChevronDown size={15}/></summary><ul className="focus-options-body">{state.microtopics.filter(m=>m.courseId===f.courseId).map(m=><li key={m.id}>{m.title}{m.done?' · Concluído':''}</li>)}</ul></details>}
 <details className="focus-options"><summary>Meta e notas da caçada<ChevronDown size={15}/></summary><div className="focus-options-body"><Picker label="Meta de tempo" value={String(f.goalMinutes)} options={[15,25,40,60].map(v=>({value:String(v),label:`${v} minutos`}))} onChange={v=>update(s=>{s.activeFocus!.goalMinutes=Number(v);})}/><label className="field">Nota da caçada (opcional)<textarea rows={2} value={f.notes} onChange={e=>update(s=>{s.activeFocus!.notes=e.target.value;})} placeholder="O que aprendeu? O que precisa voltar?"/></label></div></details>
 <div className="focus-exits"><button className="text-link" onClick={()=>save(false)}><LogOut size={15}/>Revisar e salvar tempo</button><button className="text-link discard-link" onClick={requestDiscard}><Trash2 size={14}/>Sair sem salvar</button></div><p className="focus-footnote">{f.goalMinutes} min é a meta, não o limite. Sua caçada pode continuar.</p>
 </section>}</div>
 <AlertDialog open={discardOpen} onOpenChange={v=>{if(!v)cancelDiscard();}}><AlertDialogContent className="system-modal focus-discard-confirm" onEscapeKeyDown={e=>{e.preventDefault();cancelDiscard();}} onCloseAutoFocus={e=>{e.preventDefault();returnControl.current?.focus({preventScroll:true});}}><AlertDialogHeader><span className="discard-symbol"><ShieldAlert size={24}/></span><span className="eyebrow">CONFIRMAÇÃO DO SISTEMA</span><AlertDialogTitle>Sair sem salvar esta caçada?</AlertDialogTitle><AlertDialogDescription>Os {clock(seconds)} estudados, as notas e a tentativa de recall desta caçada serão descartados. Esta caçada não concluirá o alvo nem concederá XP. Seus registros anteriores serão preservados.</AlertDialogDescription></AlertDialogHeader><p className="small muted">O cronômetro está pausado enquanto você decide.</p><AlertDialogFooter><AlertDialogCancel className="btn secondary">Voltar à caçada</AlertDialogCancel><AlertDialogAction className="btn danger" onClick={e=>{e.preventDefault();confirmDiscard();}}>Descartar e sair</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
 </DialogContent></Dialog>;
}
export function RadarPage({start,navigate}:{start:(r:Recommendation,mode?:'summary')=>void;navigate:(id:string)=>void}){const {state}=useSystem();const rows=recommendations(state).filter(x=>x.kind!=='cycle'),errors=state.errors.filter(e=>!e.done),weak=state.subjects.filter(s=>!s.archived&&subjectStats(state,s).questions>0&&subjectStats(state,s).accuracy<75);return <><PageHeading eyebrow="PROTEÇÃO DA MEMÓRIA" title="Radar do caçador" description="Cada sinal tem um motivo. Escolha um alvo ou siga o comando do Sistema."/>{rows.length+errors.length+weak.length===0?<section className="panel"><Blank icon={Radar} title="Radar limpo" description="Seus recalls, portais e dificuldades aparecerão aqui quando houver dados." action={()=>navigate('contests')} label="Cadastrar um portal"/></section>:<div className="record-list">{rows.map(r=><article className="panel review-row" key={r.id}><div className="record-content"><h3>{r.title}</h3><p className="muted small">{r.reason}</p></div><RankTag rank={r.rank}/><button className="btn secondary" onClick={()=>start(r)}><Play size={15}/>Abrir portal</button></article>)}{errors.map(e=><article className="panel review-row" key={e.id}><NotebookPen size={19} className="red"/><div className="record-content"><h3>{e.title}</h3><p className="muted small">Debuff: erro ainda não revisado.</p></div><button className="btn secondary" onClick={()=>navigate('errors')}>Revisar erro</button></article>)}{weak.map(s=><article className="panel review-row" key={s.id}><Target size={19} className="red"/><div className="record-content"><h3>{s.name}</h3><p className="muted small">Precisão de {subjectStats(state,s).accuracy.toFixed(1)}%, abaixo de 75%.</p></div><button className="btn secondary" onClick={()=>navigate('training')}>Reforçar matéria</button></article>)}</div>}</>;}
