'use client';
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {syncRetryDelay} from '@/lib/cloud/sync-backoff';
import {cloudClient} from '@/lib/cloud/client';
import {createSnapshotCache,readRemoteChange} from '@/lib/cloud/sync-cache';
import {type State,validateBackup} from '@/lib/system/model';
import {downloadBackup,useSystem} from '@/lib/system/store';
import {pausedExitState,preserveAccountExit,exitContentSignature} from '@/lib/cloud/exit-recovery';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
export type Pending={state:State;revision:number;id:string};
export const pendingKey=(id:string)=>`the-system:pending:${id}`;
type AccountContextValue={userId:string;email:string;admin:boolean;status:string;lastSaved:string|null;problem:boolean;details:ReactNode;signOut:()=>void};
const AccountContext=createContext<AccountContextValue|null>(null);
export const useAccount=()=>useContext(AccountContext);
export type CloudAccountProps={userId:string;email:string;admin:boolean;initial:{state:State;revision:number;pending?:Pending}};
export function CloudSync({userId,email,admin,initial,children}:CloudAccountProps&{children:ReactNode}){
 const {state,ready,replace,storageError,storageKey,pauseForExit}=useSystem();
 const live=useRef(state);live.current=state;
 const [snapshotFor]=useState(createSnapshotCache);
 const [initialBaseline]=useState(()=>snapshotFor(initial.state).serialized);
 const rev=useRef(initial.revision),baseline=useRef(initialBaseline);
 const runSync=useRef<()=>void>(()=>{});
 const pending=useRef<Pending|undefined>(initial.pending),busy=useRef(false),blocked=useRef(false),lastPoll=useRef(0);
 const [lastSaved,setLastSaved]=useState<string|null>(null);
 const [status,setStatus]=useState(initial.pending?'Pendente':'Salvo na conta'),[conflict,setConflict]=useState(false);
 const leaving=useRef(false),exitBusy=useRef(false),exported=useRef('');
 const [exitOpen,setExitOpen]=useState(false),[exiting,setExiting]=useState(false),[exitError,setExitError]=useState(''),[exportRequested,setExportRequested]=useState(false),[exportConfirmed,setExportConfirmed]=useState(false);
 useEffect(()=>{
  if(!ready)return;
  let mounted=true,nextAttempt=0,failures=0;
  const report=(s:string)=>{if(mounted)setStatus(s);};
  async function sync(){
   if(busy.current||blocked.current||storageError||leaving.current||Date.now()<nextAttempt)return;
   busy.current=true;
   try{
    const {snapshot,serialized}=snapshotFor(live.current);
    // Keep an uncertain request unchanged until acknowledged; then send newer edits.
    if(!pending.current&&serialized!==baseline.current){
     pending.current={state:snapshot,revision:rev.current,id:crypto.randomUUID()};
    }
    if(pending.current){
     localStorage.setItem(pendingKey(userId),JSON.stringify(pending.current));
     if(!navigator.onLine){report('Sem conexão · cópia local');return;}
     report('Sincronizando…');
     const p=pending.current;
     const {data,error}=await cloudClient().rpc('save_study_state',{p_payload:p.state,p_expected_revision:p.revision,p_mutation_id:p.id});
     // A late response must not erase the recovery queue after leaving the account.
     if(!mounted||leaving.current)return;
     if(error){failures++;nextAttempt=Date.now()+syncRetryDelay(error,failures);if(error.message?.includes('STUDY_RATE_LIMIT')){report('Aguardando para sincronizar · cópia local preservada');return;}if(error.code==='40001'){blocked.current=true;if(mounted)setConflict(true);report('Conflito · cópia local preservada');return;}throw error;}
     failures=0;nextAttempt=0;
     rev.current=data[0].revision;baseline.current=JSON.stringify(p.state);pending.current=undefined;
     // Save edits made while the request was in flight before clearing the queue.
     const {snapshot:latest,serialized:latestSerialized}=snapshotFor(live.current);
     if(latestSerialized!==baseline.current){pending.current={state:latest,revision:rev.current,id:crypto.randomUUID()};localStorage.setItem(pendingKey(userId),JSON.stringify(pending.current));report('Pendente');}
     else{localStorage.removeItem(pendingKey(userId));localStorage.removeItem(`the-system:recovery:${userId}`);setLastSaved(new Date().toLocaleString('pt-BR'));report('Salvo na conta');}
    }else if(Date.now()-lastPoll.current>30000&&!live.current.activeFocus&&!live.current.activeDungeon&&navigator.onLine&&document.visibilityState!=='hidden'){
     lastPoll.current=Date.now();
     const data=await readRemoteChange(cloudClient(),userId,rev.current);
     // Never replace an edit made while fetching the remote state.
     if(data&&data.revision!==rev.current&&snapshotFor(live.current).serialized===baseline.current&&!live.current.activeFocus&&!live.current.activeDungeon&&mounted&&!leaving.current){
      const remote=validateBackup(data.payload);rev.current=data.revision;baseline.current=snapshotFor(remote).serialized;replace(remote);report('Atualizado da conta');
     }
    }
   }catch{if(Date.now()>=nextAttempt){failures++;nextAttempt=Date.now()+syncRetryDelay({},failures);}report('Pendente · tentando novamente');}finally{busy.current=false;}
  }
  runSync.current=()=>void sync();
  // Edits are debounced below. This lightweight timer only retries failed
  // saves and checks the remote revision; unchanged states reuse the cache.
  const timer=setInterval(()=>{if(document.visibilityState!=='hidden')void sync();},15000);
  const visible=()=>{if(document.visibilityState!=='hidden'){lastPoll.current=0;void sync();}else preserve();};
  const preserve=()=>{
   const {snapshot,serialized}=snapshotFor(live.current);
   if(serialized!==baseline.current||pending.current){
    // Archive latest edits separately when an older request has uncertain delivery.
    try{localStorage.setItem(`the-system:recovery:${userId}`,JSON.stringify(snapshot));
     if(!pending.current)pending.current={state:snapshot,revision:rev.current,id:crypto.randomUUID()};
     localStorage.setItem(pendingKey(userId),JSON.stringify(pending.current));}catch{}
   }
  };
  const beforeUnload=(e:BeforeUnloadEvent)=>{if(pending.current||snapshotFor(live.current).serialized!==baseline.current){preserve();e.preventDefault();}};
  document.addEventListener('visibilitychange',visible);
  window.addEventListener('pagehide',preserve);window.addEventListener('beforeunload',beforeUnload);window.addEventListener('online',sync);
  return()=>{mounted=false;runSync.current=()=>{};clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('pagehide',preserve);window.removeEventListener('beforeunload',beforeUnload);window.removeEventListener('online',sync);};
 },[ready,userId,storageError,replace,snapshotFor]);
 useEffect(()=>{if(!ready||storageError)return;const timer=setTimeout(()=>runSync.current(),1200);return()=>clearTimeout(timer);},[state,ready,storageError]);
 const details=<div className="account-sync-detail" aria-label="Sincronização"><span role="status">{storageError?'Falha no armazenamento local':status}</span>{conflict&&<><button className="text-link" onClick={()=>downloadBackup(state)}>Exportar cópia local</button><button className="text-link" onClick={()=>{if(window.confirm('Carregar a versão da conta? Sua cópia atual será arquivada neste dispositivo.')){try{localStorage.setItem(`${pendingKey(userId)}:archive:${Date.now()}`,JSON.stringify(live.current));localStorage.removeItem(pendingKey(userId));window.location.reload();}catch{setStatus('Exporte sua cópia antes de continuar.');}}}}>Carregar conta</button></>}</div>;
 const unsaved=()=>!!pending.current||snapshotFor(live.current).serialized!==baseline.current;
 const closeExit=()=>{if(exitBusy.current)return;setExitOpen(false);setExitError('');setExportRequested(false);setExportConfirmed(false);exported.current='';leaving.current=false;runSync.current();};
 const finishExit=async(mode:'device'|'export')=>{
  if(exitBusy.current)return;
  exitBusy.current=true;leaving.current=true;setExiting(true);setExitError('');
  try{
   if(mode==='device')pending.current=preserveAccountExit({state:live.current,userId,storageKey,revision:rev.current,pending:pending.current,unsaved:unsaved(),storageError,storage:localStorage});
   else{
    if(!exportConfirmed||exported.current!==exitContentSignature(live.current))throw Error('Exporte a cópia atual e confira se o arquivo foi salvo antes de sair.');
    try{pending.current=preserveAccountExit({state:live.current,userId,storageKey,revision:rev.current,pending:pending.current,unsaved:unsaved(),storageError,storage:localStorage});}catch{/* The user explicitly confirmed the exported recovery file. */}
   }
   // Existing SDK removes its local session even when server revocation fails.
   // Revocation of an already issued access token still depends on its expiry.
   const {error}=await cloudClient().auth.signOut({scope:'local'});
   if(error)throw Error('O encerramento no servidor não foi confirmado. Se a tela de entrada não apareceu, tente sair novamente.');
  }catch(e){setExitOpen(true);setExitError(e instanceof Error?e.message:'Não foi possível guardar a cópia. Exporte e confira seu backup antes de sair.');}
  finally{exitBusy.current=false;setExiting(false);}
 };
 const signOut=()=>{
  if(exitBusy.current)return;
  if(live.current.activeFocus||live.current.activeDungeon)live.current=pauseForExit();
  if(storageError||busy.current||unsaved()||live.current.activeFocus||live.current.activeDungeon){leaving.current=true;setExitError('');setExitOpen(true);return;}
  void finishExit('device');
 };
 const problem=!!storageError||conflict||(!['Salvo na conta','Atualizado da conta','Sincronizando…'].includes(status));
 return <AccountContext.Provider value={{userId,email,admin,status:storageError?'Falha no armazenamento local':status,lastSaved,problem,details,signOut}}>{children}<Dialog open={exitOpen} onOpenChange={open=>{if(!open)closeExit();}}><DialogContent className="system-modal"><DialogHeader><DialogTitle>Guardar sua jornada antes de sair</DialogTitle><DialogDescription>Há alterações ou uma sessão em andamento neste aparelho. O foco ou a Dungeon fica pausado enquanto você escolhe como preservar sua cópia.</DialogDescription></DialogHeader><p>Guardar neste dispositivo preserva os rascunhos e pausa o foco ou a Dungeon. A cópia poderá ser retomada ao entrar com a mesma conta. Ela permanece neste perfil do navegador.</p><button className="btn primary" disabled={exiting||!!storageError} onClick={()=>void finishExit('device')}>{exiting?'Encerrando…':'Guardar neste dispositivo e sair'}</button><div className="form-stack"><button className="btn secondary" disabled={exiting} onClick={()=>{try{const copy=pausedExitState(live.current);downloadBackup(copy);exported.current=exitContentSignature(copy);setExportRequested(true);setExportConfirmed(false);setExitError('');}catch{setExitError('Não foi possível gerar o backup. Tente novamente; você continua nesta conta.');}}}>Exportar backup antes de sair</button>{exportRequested&&<><p className="small muted">Download solicitado. Confira o arquivo antes de continuar. As cópias locais existentes serão mantidas.</p><label className="backup-acknowledgement"><input type="checkbox" checked={exportConfirmed} disabled={exiting} onChange={e=>setExportConfirmed(e.target.checked)}/><span>Conferi que o arquivo foi salvo no meu dispositivo.</span></label><button className="btn secondary" disabled={exiting||!exportConfirmed} onClick={()=>void finishExit('export')}>Sair com o backup conferido</button></>}</div><p className="small muted">Esta ação encerra a sessão atual. A confirmação do encerramento no servidor depende de conexão; outros dispositivos continuam conectados.</p>{exitError&&<p className="notice" role="alert">{exitError}</p>}<button className="text-link" disabled={exiting} onClick={closeExit}>Continuar nesta conta</button></DialogContent></Dialog></AccountContext.Provider>;
}
