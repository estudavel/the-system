'use client';
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {cloudClient} from '@/lib/cloud/client';
import {cloudSnapshot} from '@/lib/cloud/snapshot';
import {type State,validateBackup} from '@/lib/system/model';
import {downloadBackup,useSystem} from '@/lib/system/store';
export type Pending={state:State;revision:number;id:string};
export const pendingKey=(id:string)=>`the-system:pending:${id}`;
type AccountContextValue={userId:string;email:string;admin:boolean;status:string;lastSaved:string|null;problem:boolean;details:ReactNode;signOut:()=>void};
const AccountContext=createContext<AccountContextValue|null>(null);
export const useAccount=()=>useContext(AccountContext);
export type CloudAccountProps={userId:string;email:string;admin:boolean;initial:{state:State;revision:number;pending?:Pending}};
export function CloudSync({userId,email,admin,initial,children}:CloudAccountProps&{children:ReactNode}){
 const {state,ready,replace,storageError}=useSystem();
 const live=useRef(state);live.current=state;
 const rev=useRef(initial.revision),baseline=useRef(JSON.stringify(cloudSnapshot(initial.state)));
 const pending=useRef<Pending|undefined>(initial.pending),busy=useRef(false),blocked=useRef(false),lastPoll=useRef(0);
 const [lastSaved,setLastSaved]=useState<string|null>(null);
 const [status,setStatus]=useState(initial.pending?'Pendente':'Salvo na conta'),[conflict,setConflict]=useState(false);
 useEffect(()=>{
  if(!ready)return;
  let mounted=true;
  const report=(s:string)=>{if(mounted)setStatus(s);};
  async function sync(){
   if(busy.current||blocked.current||storageError)return;
   busy.current=true;
   try{
    const snapshot=cloudSnapshot(live.current),serialized=JSON.stringify(snapshot);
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
     if(error){if(error.code==='40001'){blocked.current=true;if(mounted)setConflict(true);report('Conflito · cópia local preservada');return;}throw error;}
     rev.current=data[0].revision;baseline.current=JSON.stringify(p.state);pending.current=undefined;
     // Save edits made while the request was in flight before clearing the queue.
     const latest=cloudSnapshot(live.current);
     if(JSON.stringify(latest)!==baseline.current){pending.current={state:latest,revision:rev.current,id:crypto.randomUUID()};localStorage.setItem(pendingKey(userId),JSON.stringify(pending.current));report('Pendente');}
     else{localStorage.removeItem(pendingKey(userId));localStorage.removeItem(`the-system:recovery:${userId}`);setLastSaved(new Date().toLocaleString('pt-BR'));report('Salvo na conta');}
    }else if(Date.now()-lastPoll.current>15000&&!live.current.activeFocus&&navigator.onLine){
     lastPoll.current=Date.now();
     const {data,error}=await cloudClient().from('study_state').select('payload,revision').eq('user_id',userId).single();if(error)throw error;
     // Never replace an edit made while fetching the remote state.
     if(data.revision!==rev.current&&JSON.stringify(cloudSnapshot(live.current))===baseline.current&&!live.current.activeFocus&&mounted){
      const remote=validateBackup(data.payload);rev.current=data.revision;baseline.current=JSON.stringify(cloudSnapshot(remote));replace(remote);report('Atualizado da conta');
     }
    }
   }catch{report('Pendente · tentando novamente');}finally{busy.current=false;}
  }
  const timer=setInterval(()=>void sync(),1200);
  const preserve=()=>{
   const snapshot=cloudSnapshot(live.current);
   if(JSON.stringify(snapshot)!==baseline.current||pending.current){
    // Archive latest edits separately when an older request has uncertain delivery.
    try{localStorage.setItem(`the-system:recovery:${userId}`,JSON.stringify(snapshot));
     if(!pending.current)pending.current={state:snapshot,revision:rev.current,id:crypto.randomUUID()};
     localStorage.setItem(pendingKey(userId),JSON.stringify(pending.current));}catch{}
   }
  };
  const beforeUnload=(e:BeforeUnloadEvent)=>{if(pending.current||JSON.stringify(cloudSnapshot(live.current))!==baseline.current){preserve();e.preventDefault();}};
  window.addEventListener('pagehide',preserve);window.addEventListener('beforeunload',beforeUnload);window.addEventListener('online',sync);
  return()=>{mounted=false;clearInterval(timer);window.removeEventListener('pagehide',preserve);window.removeEventListener('beforeunload',beforeUnload);window.removeEventListener('online',sync);};
 },[ready,userId,storageError,replace]);
 const details=<div className="account-sync-detail" aria-label="Sincronização"><span role="status">{storageError?'Falha no armazenamento local':status}</span>{conflict&&<><button className="text-link" onClick={()=>downloadBackup(state)}>Exportar cópia local</button><button className="text-link" onClick={()=>{if(window.confirm('Carregar a versão da conta? Sua cópia atual será arquivada neste dispositivo.')){try{localStorage.setItem(`${pendingKey(userId)}:archive:${Date.now()}`,JSON.stringify(live.current));localStorage.removeItem(pendingKey(userId));window.location.reload();}catch{setStatus('Exporte sua cópia antes de continuar.');}}}}>Carregar conta</button></>}</div>;
 const signOut=()=>{
  if(storageError||busy.current||pending.current||JSON.stringify(cloudSnapshot(live.current))!==baseline.current){setStatus('Aguarde salvar ou exporte sua cópia antes de sair.');window.location.hash='account';return;}
  void cloudClient().auth.signOut().then(({error})=>{if(error)setStatus('Não foi possível sair. Tente novamente.');});
 };
 const problem=!!storageError||conflict||(!['Salvo na conta','Atualizado da conta','Sincronizando…'].includes(status));
 return <AccountContext.Provider value={{userId,email,admin,status:storageError?'Falha no armazenamento local':status,lastSaved,problem,details,signOut}}>{children}</AccountContext.Provider>;
}
