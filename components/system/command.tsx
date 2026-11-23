'use client';
import {CompanionFocus} from './companion';
import {RefugeBackdrop,FocusPresentationControl} from './refuge-environment';
import {RefugeCaveLife} from './refuge-cave';
import {useRefugeLighting} from './use-refuge-lighting';
import {setFocusPresentation} from '@/lib/system/refuge';
import {themeRecommendations as recommendations,recommendationForTime,openSessionSummary} from '@/lib/system/theme-agent';
import {useVisibleMotion} from './use-visible-motion';
import {useEffect,useState,useRef,useId} from 'react';
import {Orbit,ArrowLeft,ArrowUpRight,Play,Pause,Timer,Brain,Check,LogOut,ShieldAlert,Radio,Radar,NotebookPen,Target,Trash2,ChevronDown,ScanLine} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from '@/components/ui/alert-dialog';
import {toast} from 'sonner';
import {useSystem} from '@/lib/system/store';
import {today,formatDate,subjectStats} from '@/lib/system/model';
import {minimumStudyMinutes,studyTimeChoices,studyGoalMinutes,type StudyTimeChoice} from '@/lib/system/study-time';
import {elapsedMs,pauseFocus,resumeFocus,finishFocus,discardFocus,type Recommendation,type Rating} from '@/lib/system/engine';
import {RankTag} from './rank-tag';
import {AgentAdjustments,DeferredRecommendations} from './agent-adjustments';
import {SessionSummary,RecallChecklist,type SessionReceipt} from './session-summary';
import {PageHeading,CardTitle,Bar,Picker,Blank} from './common';
export function CommandCard({start,navigate,compact=false}:{start:(r:Recommendation,mode?:'summary')=>void;navigate:(id:string)=>void;compact?:boolean}) {
 const {state}=useSystem();
 const [available,setAvailable]=useState<StudyTimeChoice|null>(null);
 const next=(available===null?recommendations(state)[0]:recommendationForTime(state,available))??undefined,active=state.activeFocus;
 const activeDungeon=state.activeDungeon;
 const {ref:motionRef,visible:motionVisible}=useVisibleMotion<HTMLDivElement>();
 const [entering,setEntering]=useState(false);
 const entryTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(entryTimer.current!==null)clearTimeout(entryTimer.current);},[]);
 const enter=()=>{
  if(entryTimer.current!==null)return;
  if(activeDungeon){navigate('simulations');return;}
  if(active){start(next!);return;}
  if(!next)return;
  if(state.preferences.reducedMotion||window.matchMedia('(prefers-reduced-motion: reduce)').matches){start(next!);return;}
  setEntering(true);
  entryTimer.current=setTimeout(()=>{entryTimer.current=null;setEntering(false);start(next!);},220);
 };
 return <div ref={motionRef} data-motion-visible={motionVisible} className={compact?'command-embedded':'panel command-panel'}>
  <div className="command-label"><Radio size={15} aria-hidden="true"/><span className="eyebrow">COMANDO DO SISTEMA</span>{!compact&&<button className="text-link command-queue-link" onClick={()=>navigate('agent')}>Ver fila<ArrowUpRight size={15}/></button>}</div>
  {!active&&!activeDungeon&&<fieldset className="study-time-selector"><legend>Quanto tempo você tem agora?</legend><div className="button-row">{studyTimeChoices.map(minutes=><button type="button" key={minutes} className={`btn ${available===minutes?'primary':'secondary'}`} aria-pressed={available===minutes} onClick={()=>setAvailable(minutes)}>{minutes} min</button>)}{available!==null&&<button type="button" className="text-link" onClick={()=>setAvailable(null)}>Seguir fila</button>}</div><p className="small muted">{available===null?'Escolha um tempo para receber uma ação concreta.':'Sugestão ajustada ao tempo escolhido. Você pode salvar antes ou continuar além da meta.'}</p></fieldset>}
  {activeDungeon?<div className="command-target-copy"><h2>Dungeon em andamento</h2><p className="muted">Retome o simulado antes de abrir outra sessão.</p><button type="button" className="btn primary" onClick={()=>navigate('simulations')}>Retomar Dungeon</button></div>:next||active?<div className="command-target-row">
   <div className="command-target-copy">
    <h2>{active?.title??next?.title}</h2>
    <div className="command-meta"><p className="command-subtitle">{active?.subtitle??next?.subtitle}</p>{next&&!active&&<RankTag rank={next.rank}/>}</div>
    <p className="command-objective"><strong>Objetivo:</strong> {active?.objective??next?.objective??(next?.kind==='recall'?'Tente lembrar antes de consultar o material.':'Estude este conteúdo e registre o que conseguiu explicar.')}</p>{!active&&next?.goalMinutes&&<p className="small muted">Meta de {next.goalMinutes} min · progresso só depois de salvar</p>}
    {active?<p className="command-resume-note">Caçada em andamento · {Math.floor(active.accumulatedMs/60000)} min contabilizados</p>:<details className="command-details" key={next!.id}><summary>Por que este tema?<ChevronDown size={14} aria-hidden="true"/></summary><p className="command-reason">{next?.reason}</p><AgentAdjustments next={next!} start={start}/></details>}
   </div>
   <button type="button" className={`portal-entry ${entering?'is-entering':''}`} disabled={entering} aria-label={active?'Retomar caçada':`Preparar portal: ${next?.title}`} onClick={enter}>
    <span className="portal-entry-art" aria-hidden="true"><span className="portal-entry-ring ring-outer"/><span className="portal-entry-ring ring-inner"/><span className="portal-entry-core"><Play size={22}/></span></span>
    <span className="portal-entry-label">{entering?'Preparando…':active?'Retomar':'Preparar'}</span>
   </button>
  </div>:<><h2>{state.agentDeferrals.some(x=>x.until>today())?'Sugestões adiadas por hoje.':'Pronto para um novo alvo.'}</h2><p className="muted">{state.agentDeferrals.some(x=>x.until>today())?'Restaure uma sugestão abaixo ou abra seus temas para escolher o que estudar.':'Adicione um tema ao concurso ou programe seu próximo recall.'}</p><button className="btn primary" onClick={()=>navigate('contests')}>Definir próximo portal<ArrowUpRight size={16}/></button></>}
  <DeferredRecommendations/>{state.contestSubjects.length===0&&<button className="text-link command-hint" onClick={()=>navigate('contests')}>Cadastre seu edital para priorizar por incidência.</button>}
 </div>;
}
export function AgentQueue({start,navigate}:{start:(r:Recommendation,mode?:'summary')=>void;navigate:(id:string)=>void}){const {state}=useSystem();const rows=recommendations(state);return <><PageHeading eyebrow="COMANDANTE DE ESTUDOS" title="Comando do Sistema" description="Proteja a memória, estude o próximo tema e avance no ciclo."/><CommandCard start={start} navigate={navigate}/><section className="panel"><CardTitle icon={Orbit} title="Fila de portais" help="Uma entrada por tema. Recalls devidos primeiro; depois temas por rank e ciclo. A prioridade considera score do tema, incompletude e bônus de 15% para retomada dentro do rank. Cada recall mantém seu próprio estágio."/><div className="agent-queue">{rows.length===0?<Blank icon={Orbit} title="Nenhum portal pendente" description="Adicione um tema e um microtema ao seu objetivo para receber uma sugestão. Nenhum conteúdo é adicionado automaticamente." action={()=>navigate('contests')}/>:rows.map((r,i)=><article className="queue-item" key={r.id}><span className="queue-position">{String(i+1).padStart(2,'0')}</span><div className="record-content"><h3>{r.title}</h3><p className="muted small">{r.subtitle}</p><p className="queue-reason">{r.reason}</p></div><div className="queue-controls"><RankTag rank={r.rank}/><span className="small mono muted">{r.priority.toFixed(2)} prioridade</span><button className="btn secondary" onClick={()=>start(r)}><Play size={15}/>Estudar</button></div></article>)}</div></section></>;}
function clock(total:number){const s=Math.max(0,Math.floor(total)),h=Math.floor(s/3600);return h?`${h}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`:`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
export function PortalFocus({open,setOpen,onSaved,inRefuge=false}:{open:boolean;setOpen:(v:boolean)=>void;onSaved:(receipt:SessionReceipt)=>void;inRefuge?:boolean}){
 const {state,update,companionEnabled}=useSystem();const f=state.activeFocus;
 const cave=companionEnabled&&(inRefuge||state.preferences.focusPresentation==='refuge'),lighting=useRefugeLighting(open&&cave?state.preferences.refugeLighting??'auto':'day');
 const [now,setNow]=useState(Date.now()),[rating,setRating]=useState<Rating>('good'),[discardOpen,setDiscardOpen]=useState(false);
 const [tool,setTool]=useState<'study'|'notes'|'recall'|null>(null),toolId=useId(),lastTool=useRef<typeof tool>(null);
 const wasRunning=useRef(false),returnControl=useRef<HTMLButtonElement>(null),focusFrame=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!open)return;setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(timer);},[open]);
 useEffect(()=>{setRating('good');setDiscardOpen(false);setTool(f?.recovered?'study':null);},[f?.id]);
 useEffect(()=>{if(open&&inRefuge)focusFrame.current?.focus({preventScroll:true});},[open,inRefuge,f?.id,f?.phase,discardOpen]);
 useEffect(()=>{if(!inRefuge)return;if(tool)focusFrame.current?.querySelector<HTMLElement>('.refuge-focus-editor')?.focus({preventScroll:true});else if(lastTool.current)focusFrame.current?.querySelector<HTMLButtonElement>(`[data-study-tool="${lastTool.current}"]`)?.focus({preventScroll:true});lastTool.current=tool;},[tool,inRefuge]);
 if(!f)return null;
 const goalMinutes=studyGoalMinutes(f.goalMinutes),companionName=state.companion?.name??'Lumos';
 const seconds=elapsedMs(f,now)/1000,goal=goalMinutes*60,extra=Math.max(0,seconds-goal),review=state.reviews.find(r=>r.id===f.reviewId),paused=f.startedAt===null;
 const save=(_complete:boolean)=>{if(update(s=>openSessionSummary(s))){setNow(Date.now());focusFrame.current?.scrollTo({top:0});}};
 const requestDiscard=()=>{if(discardOpen)return;wasRunning.current=f.startedAt!==null;if(update(s=>pauseFocus(s))){setNow(Date.now());setDiscardOpen(true);}};
 const cancelDiscard=()=>{if(wasRunning.current)update(s=>resumeFocus(s));wasRunning.current=false;setNow(Date.now());setDiscardOpen(false);};
 const confirmDiscard=()=>{if(update(s=>discardFocus(s))){wasRunning.current=false;setDiscardOpen(false);setOpen(false);toast('Caçada descartada. Nenhum tempo ou progresso foi registrado.');}};
 const heading=(<DialogHeader className="immersive-heading"><div className="focus-kicker"><ScanLine size={17}/><span>{f.kind==='recall'?'RECALL EM FOCO':'PORTAL EM FOCO'}</span></div><DialogTitle className="focus-mantra">{f.kind==='recall'?<>lembre.<br/>desperte.</>:<>uma coisa.<br/>agora.</>}</DialogTitle><DialogDescription className="focus-context"><span>{f.subtitle}</span><strong>{f.title}</strong></DialogDescription></DialogHeader>);
 const guidance=(!state.sessions.some(x=>x.kind!=='daily'&&x.minutes>0)&&<details className="study-guidance"><summary>Como registrar minha primeira caçada?</summary><p>Estude com seu material enquanto o cronômetro conta. Use Pausar quando precisar; a meta não encerra a sessão automaticamente.</p><p>Ao terminar, toque em Finalizar sessão, confira o resumo e escolha Salvar caçada. Sair sem salvar descarta o tempo e não cria progresso.</p><p>Em Meta e notas, você pode ajustar a duração desejada. Esta orientação também está em Primeiros passos no menu Sistema.</p></details>);
 const objective=(f.objective&&<p className="focus-objective"><strong>Objetivo desta sessão</strong><span>{f.objective}</span></p>);
 const recovery=(f.recovered&&<section className="focus-recovery" aria-label="Sessão recuperada"><ShieldAlert size={18}/><div><strong>Sessão interrompida: {f.title}</strong><p>{clock(seconds)} contabilizados · Última atividade: {f.objective??f.title}</p><p className="small muted">Último registro {new Date(f.lastSeenAt).toLocaleString('pt-BR')}. O tempo após esse registro não foi contado. Retomar volta a contar; encerrar leva ao resumo e só salva depois da sua confirmação. Você pode corrigir a duração nele.</p><div className="button-row"><button className="btn primary" onClick={()=>{update(s=>resumeFocus(s));setNow(Date.now());}}>Retomar sessão</button><button className="btn secondary" onClick={()=>save(false)}>Corrigir duração</button><button className="btn secondary" onClick={()=>save(false)}>Encerrar e revisar</button></div></div></section>);
 const timer=(<div className={`immersive-clock ${paused?'is-paused':''}`}><div className="focus-time" role="timer" aria-label={`${Math.floor(seconds/60)} minutos estudados${paused?', pausado':''}`}>{extra>0?'+':''}{clock(extra>0?extra:goal-seconds)}</div><p>{paused?'PAUSADO':extra>0?'TEMPO EXTRA · A CAÇADA CONTINUA':'TEMPO RESTANTE'} <span>· META DE {goalMinutes} MIN</span></p><span className="focus-elapsed">{clock(seconds)} estudados</span></div>);
 const recallList=(f.kind==='recall'&&f.summary&&<div className="immersive-recall"><RecallChecklist/></div>);
 const recallPractice=(f.kind==='recall'&&!f.summary&&<section className="recall-practice immersive-recall"><label className="field">Antes de consultar: o que você consegue lembrar?<textarea rows={3} value={f.attempt} onChange={e=>update(s=>{s.activeFocus!.attempt=e.target.value;})} placeholder="Escreva sua resposta de memória..."/></label>{!f.answerRevealed?<button className="btn secondary" disabled={!f.attempt.trim()} onClick={()=>update(s=>{s.activeFocus!.answerRevealed=true;})}><Brain size={16}/>Conferir resposta / material</button>:<><div className="recall-answer"><span className="eyebrow">CONFERÊNCIA</span><p className="preserve-lines">{review?.answer||'Nenhuma resposta cadastrada. Confira seu material antes de classificar.'}</p></div><Picker label="Como foi lembrar?" value={rating} onChange={v=>setRating(v as Rating)} options={[{value:'hard',label:'Difícil · voltar ou manter estágio'},{value:'good',label:'Bom · avançar um estágio'},{value:'easy',label:'Fácil · avançar dois estágios'}]}/></>}</section>);
 const actions=(<div className="immersive-actions"><button className="btn primary" disabled={seconds<=0} onClick={()=>save(true)}><Check size={17}/>Finalizar sessão</button><button ref={returnControl} className="btn ghost" onClick={()=>{update(s=>paused?resumeFocus(s):pauseFocus(s));setNow(Date.now());}}>{paused?<Play size={16}/>:<Pause size={16}/>} {paused?'Retomar caçada':'Pausar'}</button></div>);
 const contents=(f.courseId&&f.kind!=='recall'&&<details className="focus-options"><summary>Conteúdos deste tema<ChevronDown size={15}/></summary><ul className="focus-options-body">{state.microtopics.filter(m=>m.courseId===f.courseId).map(m=><li key={m.id}>{m.title}{m.done?' · Concluído':''}</li>)}</ul></details>);
 const notesBody=(<div className="focus-options-body"><Picker label="Meta de tempo" value={String(goalMinutes)} options={[...new Set([goalMinutes,...studyTimeChoices,90,120,180])].sort((a,b)=>a-b).map(v=>({value:String(v),label:`${v} minutos`}))} onChange={v=>update(s=>{s.activeFocus!.goalMinutes=studyGoalMinutes(Number(v));})}/><label className="field">Nota da caçada (opcional)<textarea rows={2} value={f.notes} onChange={e=>update(s=>{s.activeFocus!.notes=e.target.value;})} placeholder="O que aprendeu? O que precisa voltar?"/></label></div>);
 const notes=<details className="focus-options"><summary>Meta e notas da caçada<ChevronDown size={15}/></summary>{notesBody}</details>;
 const exits=(<div className="focus-exits"><button className="text-link" onClick={()=>save(false)}><LogOut size={15}/>Revisar e salvar tempo</button><button className="text-link discard-link" onClick={requestDiscard}><Trash2 size={14}/>Sair sem salvar</button></div>);
 const footnote=(<p className="focus-footnote">{goalMinutes} min é a meta, não o limite. Sua caçada pode continuar. A meta mínima é 25 minutos; você pode salvar uma sessão mais curta.</p>);
 const summary=<SessionSummary embedded={inRefuge} onBack={()=>{update(s=>{s.activeFocus!.phase='focus';});focusFrame.current?.querySelector('.refuge-focus-summary')?.scrollTo({top:0});focusFrame.current?.scrollTo({top:0});}} onDiscard={requestDiscard} onSaved={receipt=>{setOpen(false);onSaved(receipt);}}/>;

 const closeScene=()=>{if(update(s=>pauseFocus(s))){setNow(Date.now());setOpen(false);}};
 const toggleTool=(next:NonNullable<typeof tool>)=>setTool(previous=>previous===next?null:next);
 const toolLabel=tool==='recall'?'Praticar recall':tool==='notes'?'Meta e notas':'Sobre este estudo';
 const sceneHeading=inRefuge?<header className="refuge-focus-scene-heading"><p>{f.subtitle}</p><h2>{f.title}</h2></header>:<DialogHeader className="refuge-focus-scene-heading"><DialogDescription>{f.subtitle}</DialogDescription><DialogTitle>{f.title}</DialogTitle></DialogHeader>;
 const caveCanvas=f.phase==='summary'?<div className="refuge-focus-summary">{summary}</div>:<div className="refuge-focus-canvas" data-tool-open={!!tool}>
  <div className="refuge-focus-scene-stage">
   <div className="refuge-focus-scene-hero">{sceneHeading}{timer}<p className="refuge-focus-scene-whisper">{companionName} fica aqui com você.</p></div>
   {tool&&<section id={toolId} className="refuge-focus-editor" tabIndex={-1} aria-label={toolLabel}>
    <header className="refuge-focus-editor-heading"><h3>{toolLabel}</h3><button type="button" className="text-link" onClick={()=>setTool(null)} aria-label="Recolher informações do estudo">Recolher<ChevronDown size={15}/></button></header>
    {tool==='recall'?<>{recallList}{recallPractice}</>:tool==='notes'?notesBody:<>{recovery}{objective}{guidance}{contents}</>}
    <p className="refuge-focus-rule">Meta mínima de {minimumStudyMinutes} minutos. Você pode salvar o tempo real, mesmo se precisar parar antes.</p>
   </section>}
  </div>
  {!inRefuge&&<CompanionFocus refuge lighting={lighting}/>}
  <footer className="refuge-focus-controls">
   <nav className="refuge-focus-tools" aria-label="Informações do estudo">
    <button type="button" className="text-link" data-study-tool="study" aria-expanded={tool==='study'} aria-controls={toolId} onClick={()=>toggleTool('study')}><Brain size={15}/>Estudo</button>
    <button type="button" className="text-link" data-study-tool="notes" aria-expanded={tool==='notes'} aria-controls={toolId} onClick={()=>toggleTool('notes')}><NotebookPen size={15}/>Meta e notas</button>
    {f.kind==='recall'&&<button type="button" className="text-link" data-study-tool="recall" aria-expanded={tool==='recall'} aria-controls={toolId} onClick={()=>toggleTool('recall')}><Orbit size={15}/>Recall</button>}
   </nav>
   {actions}{exits}
  </footer>
 </div>;
 const confirmation=(<AlertDialog open={discardOpen} onOpenChange={v=>{if(!v)cancelDiscard();}}><AlertDialogContent className={`system-modal focus-discard-confirm ${cave?'refuge-focus-discard':''}`} onEscapeKeyDown={e=>{e.preventDefault();cancelDiscard();}} onCloseAutoFocus={e=>{e.preventDefault();returnControl.current?.focus({preventScroll:true});}}><AlertDialogHeader><span className="discard-symbol"><ShieldAlert size={24}/></span><span className="eyebrow">CONFIRMAÇÃO DO SISTEMA</span><AlertDialogTitle>Sair sem salvar esta caçada?</AlertDialogTitle><AlertDialogDescription>Os {clock(seconds)} estudados, as notas e a tentativa de recall desta caçada serão descartados. Esta caçada não concluirá o alvo nem concederá XP. Seus registros anteriores serão preservados.</AlertDialogDescription></AlertDialogHeader><p className="small muted">O cronômetro está pausado enquanto você decide.</p><AlertDialogFooter><AlertDialogCancel className="btn secondary">Voltar à caçada</AlertDialogCancel><AlertDialogAction className="btn danger" onClick={e=>{e.preventDefault();confirmDiscard();}}>Descartar e sair</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>);
 if(inRefuge&&cave){
  if(!open)return null;
  return <div ref={focusFrame} className="refuge-focus refuge-focus-embedded" role="region" aria-label="Estudo no refúgio" tabIndex={-1} data-lighting={lighting} data-summary={f.phase==='summary'} data-confirming={discardOpen} onKeyDown={event=>{if(event.key!=='Escape'||event.defaultPrevented)return;event.preventDefault();event.stopPropagation();if(discardOpen)cancelDiscard();else if(tool)setTool(null);else closeScene();}}>
   <header className="refuge-focus-scene-top"><button className="text-link refuge-focus-return" type="button" onClick={closeScene}><ArrowLeft size={16}/><span>Voltar ao refúgio</span></button><span>FOCO COM {companionName.toUpperCase()}</span></header>
   {discardOpen?<section className="refuge-focus-inline-confirm" role="alert"><ShieldAlert size={24}/><h2>Sair sem salvar esta caçada?</h2><p>Os {clock(seconds)} estudados e o rascunho serão descartados. Seus registros anteriores permanecem guardados.</p><p>O cronômetro está pausado enquanto você decide.</p><div className="button-row"><button type="button" className="btn secondary" onClick={cancelDiscard}>Voltar à caçada</button><button type="button" className="btn danger" onClick={confirmDiscard}>Descartar e sair</button></div></section>:caveCanvas}
  </div>;
 }
 return <Dialog open={open} onOpenChange={v=>{if(!v)requestDiscard();}}><DialogContent ref={focusFrame} className={`immersive-focus ${cave?'refuge-focus companion-scene':''} top-0 left-0 translate-x-0 translate-y-0 max-w-none sm:max-w-none`} data-lighting={cave?lighting:undefined} data-quiet={cave?true:undefined} data-summary={f.phase==='summary'} showCloseButton={false} onOpenAutoFocus={e=>{e.preventDefault();focusFrame.current?.focus({preventScroll:true});}} onEscapeKeyDown={e=>{e.preventDefault();if(!discardOpen)requestDiscard();}} onInteractOutside={e=>e.preventDefault()}>
 {cave?<><RefugeBackdrop phase={lighting}/><RefugeCaveLife studying/></>:<div className="portal-orbits" aria-hidden="true"><span/><span/><span/></div>}
 <div className="focus-top-controls"><div className="focus-corner-brand" aria-hidden="true">{cave?'SEU REFÚGIO':'THE SYSTEM'} <span>／ FOCUS</span></div>{inRefuge&&cave?<button className="refuge-glass-button refuge-focus-return" type="button" onClick={()=>{if(update(s=>pauseFocus(s))){setNow(Date.now());setOpen(false);}}}><ArrowLeft size={16}/><span>Voltar ao refúgio</span></button>:companionEnabled&&<FocusPresentationControl mode={cave?'refuge':'system'} onChange={mode=>update(s=>setFocusPresentation(s,mode))}/>}</div>
 {cave?caveCanvas:<div className="focus-viewport">{f.phase==='summary'?summary:<section className={`focus-stage ${f.kind==='recall'?'is-recall':''}`}>
  {heading}{guidance}{objective}{recovery}{timer}{recallList}{recallPractice}{actions}{contents}{notes}<CompanionFocus/>{exits}{footnote}
 </section>}</div>}
 {confirmation}
 </DialogContent></Dialog>;
}
export function RadarPage({start,navigate}:{start:(r:Recommendation,mode?:'summary')=>void;navigate:(id:string)=>void}){const {state}=useSystem();const rows=recommendations(state).filter(x=>x.kind!=='cycle'),errors=state.errors.filter(e=>!e.done),weak=state.subjects.filter(s=>!s.archived&&subjectStats(state,s).questions>0&&subjectStats(state,s).accuracy<75);return <><PageHeading eyebrow="PROTEÇÃO DA MEMÓRIA" title="Radar do caçador" description="Cada sinal tem um motivo. Escolha um alvo ou siga o comando do Sistema."/>{rows.length+errors.length+weak.length===0?<section className="panel"><Blank icon={Radar} title="Radar limpo" description="Seus recalls, portais e dificuldades aparecerão aqui quando houver dados." action={()=>navigate('contests')} label="Cadastrar um portal"/></section>:<div className="record-list">{rows.map(r=><article className="panel review-row" key={r.id}><div className="record-content"><h3>{r.title}</h3><p className="muted small">{r.reason}</p></div><RankTag rank={r.rank}/><button className="btn secondary" onClick={()=>start(r)}><Play size={15}/>Abrir portal</button></article>)}{errors.map(e=><article className="panel review-row" key={e.id}><NotebookPen size={19} className="red"/><div className="record-content"><h3>{e.title}</h3><p className="muted small">Debuff: erro ainda não revisado.</p></div><button className="btn secondary" onClick={()=>navigate('errors')}>Revisar erro</button></article>)}{weak.map(s=><article className="panel review-row" key={s.id}><Target size={19} className="red"/><div className="record-content"><h3>{s.name}</h3><p className="muted small">Precisão de {subjectStats(state,s).accuracy.toFixed(1)}%, abaixo de 75%.</p></div><button className="btn secondary" onClick={()=>navigate('training')}>Reforçar matéria</button></article>)}</div>}</>;}
