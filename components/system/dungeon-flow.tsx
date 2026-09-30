'use client';
import {useEffect,useState,type FormEvent} from 'react';
import {Play,Pause,Check,Clock3} from 'lucide-react';
import {useSystem} from '@/lib/system/store';
import {type DungeonKey,today} from '@/lib/system/model';
import {startDungeon,pauseDungeon,resumeDungeon,completeDungeonCombat,finishDungeon,updateDungeonDraft,dungeonElapsed,type DungeonRun} from '@/lib/system/dungeon';

function DungeonClock({run,goal}:{run:DungeonRun;goal:number}){
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{if(run.startedAt===null)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[run.id,run.startedAt]);
 const seconds=Math.floor(dungeonElapsed(run,now)/1000),minutes=Math.floor(seconds/60);
 return <div className="dungeon-clock"><Clock3 size={22} aria-hidden="true"/><strong role="timer" aria-live="off">{String(minutes).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</strong><span>{run.startedAt===null?'Pausado':'Combate em andamento'} · referência {goal} min</span>{minutes>=goal&&<p role="status">Tempo de referência atingido. Termine no seu ritmo.</p>}</div>;
}
export function DungeonFlow({dungeonKey,onSaved,onClose}:{dungeonKey:DungeonKey;onSaved:(id:string)=>void;onClose:()=>void}){
 const {state,update}=useSystem(),run=state.activeDungeon?.keyId===dungeonKey.id?state.activeDungeon:null;
 const abandon=()=>{if(window.confirm('Abandonar esta tentativa e apagar o tempo e o rascunho? A chave continuará disponível.')){if(update(s=>{s.activeDungeon=null;},'Tentativa descartada. Sua chave foi preservada.'))onClose();}};
 function submit(event:FormEvent){event.preventDefault();let id='';if(update(s=>{id=finishDungeon(s).id;},'Dungeon concluída. Resultado salvo e chave usada.'))onSaved(id);}
 return <div className="form-stack dungeon-flow"><ol className="dungeon-steps" aria-label="Etapas do desafio">{['Preparação','Combate','Resultado'].map((label,i)=><li key={label} aria-current={i===(run?run.phase==='combat'?1:2:0)?'step':undefined}>{i+1}. {label}</li>)}</ol>
  {!run?<><h3>Prepare sua caçada</h3><p className="muted">{dungeonKey.title}</p><p>Separe pelo menos <strong>{dungeonKey.targetQuestions} questões</strong> do seu material. A referência de tempo é <strong>{dungeonKey.targetMinutes} minutos</strong>; você poderá pausar quando precisar.</p><p className="small muted">As questões são resolvidas no seu material. Ao terminar, registre questões, acertos e tempo. Abrir o portal não concede gold nem consome a chave.</p>{state.activeFocus&&<p className="notice">Finalize sua sessão de foco antes de começar esta Dungeon.</p>}<button type="button" className="btn primary" disabled={!!state.activeFocus} onClick={()=>update(s=>startDungeon(s,dungeonKey.id))}><Play size={16}/>Iniciar combate</button></>:<>
   {run.recovered&&<p className="notice">Seu progresso foi recuperado neste dispositivo. O cronômetro ficou pausado; retome quando estiver pronto.</p>}
   {run.phase==='combat'?<><DungeonClock run={run} goal={dungeonKey.targetMinutes}/><p className="muted">Resolva suas questões sem consultar o gabarito. Confira os acertos ao encerrar o combate.</p><div className="button-row"><button className="btn secondary" onClick={()=>update(s=>run.startedAt===null?resumeDungeon(s):pauseDungeon(s))}>{run.startedAt===null?<Play size={16}/>:<Pause size={16}/>} {run.startedAt===null?'Retomar':'Pausar'}</button><button className="btn primary" onClick={()=>update(s=>completeDungeonCombat(s))}><Check size={16}/>Encerrar combate</button></div><p className="small muted">O cronômetro continua ao consultar seu material em outra aba. Ao fechar esta janela, ele será pausado. Sua tentativa permanece neste dispositivo.</p></>:<form className="form-stack" onSubmit={submit}>
    <h3>Resultado da Dungeon</h3><p className="small muted">Tempo medido: {(run.accumulatedMs/60000).toFixed(2)} min. Ajuste o tempo se resolveu parte do desafio fora do cronômetro.</p>

    <div className="form-grid"><label className="field">Questões<input required type="number" min={dungeonKey.targetQuestions} max="10000" value={run.draft.questions} onChange={e=>update(s=>{updateDungeonDraft(s,{questions:Number(e.target.value)});})}/></label><label className="field">Acertos<input required type="number" min="0" max={run.draft.questions} value={run.draft.hits} onChange={e=>update(s=>{updateDungeonDraft(s,{hits:Number(e.target.value)});})}/></label></div>
    <label className="field">Tempo realizado (minutos)<input required type="number" min="0.01" max="1440" step="0.01" value={run.draft.minutes} onChange={e=>update(s=>{updateDungeonDraft(s,{minutes:Number(e.target.value)});})}/></label>
    <label className="field">Data<input required type="date" max={today()} value={run.draft.date} onChange={e=>update(s=>{updateDungeonDraft(s,{date:e.target.value});})}/></label>
    <p className="notice">{run.draft.questions?(run.draft.hits/run.draft.questions*100).toFixed(1):0}% de acertos · {run.draft.questions+run.draft.hits*5} gold ao salvar</p><p className="small muted">Registre estas questões apenas aqui para evitar contagem duplicada. A chave será usada ao salvar.</p>
    <button className="btn primary" type="submit" disabled={run.draft.hits>run.draft.questions||run.draft.questions<dungeonKey.targetQuestions||run.draft.minutes<=0}>Salvar resultado e usar chave</button>
    <button className="btn secondary" type="button" onClick={()=>update(s=>{s.activeDungeon!.phase='combat';})}>Voltar ao combate pausado</button>
   </form>}
   <div className="button-row"><button className="btn ghost" type="button" onClick={onClose}>Guardar e continuar depois</button><button className="text-link" type="button" onClick={abandon}>Abandonar tentativa</button></div>
  </>}
 </div>;
}
