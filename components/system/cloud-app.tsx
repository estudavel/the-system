'use client';
import {useEffect,useState,type FormEvent} from 'react';
import type {User} from '@supabase/supabase-js';
import {cloudClient,cloudConfigured} from '@/lib/cloud/client';
import {cloudSnapshot,readImport,importCounts} from '@/lib/cloud/snapshot';
import {initialState,validateBackup,type State} from '@/lib/system/model';
import {downloadBackup} from '@/lib/system/store';
import SystemApp from './app';
import {CloudSync,pendingKey,type Pending} from './cloud-sync';
type Loaded={state:State;revision:number;pending?:Pending};

export default function CloudApp(){
 const [user,setUser]=useState<User|null>(null),[checking,setChecking]=useState(true);
 useEffect(()=>{
  if(!cloudConfigured){setChecking(false);return;}
  const client=cloudClient();
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{setUser(session?.user??null);setChecking(false);});
  return()=>subscription.unsubscribe();
 },[]);
 if(!cloudConfigured)return <Frame title="Portal em preparação"><p>A conexão da sua conta está sendo configurada. Seus registros continuam disponíveis no endereço anterior.</p></Frame>;
 if(checking)return <Frame title="Abrindo o portal…"/>;
 return user?<Account key={user.id} user={user}/>:<Login/>;
}
function Frame({title,children}:{title:string;children?:React.ReactNode}){return <main id="main-content" className="cloud-screen"><section className="panel cloud-panel"><span className="eyebrow">THE SYSTEM</span><h1>{title}</h1>{children}</section></main>;}
function Login(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{const {error}=await cloudClient().auth.signInWithPassword({email,password});if(error)throw error;}catch{setError('Não foi possível entrar. Confira seu e-mail, senha e conexão.');}finally{setBusy(false);}}
 return <Frame title="Retorne ao Sistema"><p>Entre na sua conta para continuar sua jornada em qualquer dispositivo.</p><form onSubmit={submit}><label className="field">E-mail<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="field">Senha<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert">{error}</p>}<button className="btn primary" disabled={busy}>{busy?'Entrando…':'Entrar no Sistema'}</button><button type="button" className="text-link" disabled={busy||!email} onClick={async()=>{setBusy(true);setError('');try{const {error}=await cloudClient().auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:window.location.origin}});if(error)throw error;setError('Se o e-mail estiver autorizado, você receberá um link para entrar.');}catch{setError('Não foi possível enviar o link. Tente novamente em instantes.');}finally{setBusy(false);}}}>Receber um link de acesso por e-mail</button></form></Frame>;
}
function Account({user}:{user:User}){
 const [loaded,setLoaded]=useState<Loaded|null>(null),[error,setError]=useState(''),[empty,setEmpty]=useState(false),[candidate,setCandidate]=useState<State|null>(null),[busy,setBusy]=useState(false),[conflict,setConflict]=useState<Pending|null>(null);
 async function load(){
  setError('');setBusy(true);
  try{
   const {data,error}=await cloudClient().from('study_state').select('payload,revision,mutation_id').eq('user_id',user.id).maybeSingle();if(error)throw error;
   const raw=localStorage.getItem(pendingKey(user.id));let pending:Pending|undefined;
   if(raw){const p=JSON.parse(raw);if(!Number.isSafeInteger(p.revision)||p.revision<0||typeof p.id!=='string')throw Error('Rascunho inválido.');readImport(JSON.stringify(p.state));pending=p as Pending;}
   const recoveryRaw=localStorage.getItem(`the-system:recovery:${user.id}`);
   const recovery=recoveryRaw?readImport(recoveryRaw):undefined;
   if(pending&&data?.mutation_id===pending.id){
    if(recovery&&JSON.stringify(recovery)!==JSON.stringify(pending.state))pending={state:recovery,revision:data.revision,id:crypto.randomUUID()};
    else{localStorage.removeItem(pendingKey(user.id));localStorage.removeItem(`the-system:recovery:${user.id}`);pending=undefined;}
   }
   if(pending&&pending.revision!==(data?.revision??0)){setConflict({...pending,state:recovery??pending.state});return;}
   if(pending){setLoaded({state:recovery??pending.state,revision:pending.revision,pending});return;}
   if(data){setLoaded({state:validateBackup(data.payload),revision:data.revision});return;}
   setEmpty(true);
  }catch{setError('Não foi possível carregar seus dados. Nenhum registro foi substituído. Tente novamente.');}finally{setBusy(false);}
 }
 useEffect(()=>{void load();},[]);
 async function importState(state:State){
  setBusy(true);setError('');
  const pending:Pending={state:cloudSnapshot(state),revision:0,id:crypto.randomUUID()};
  try{
   localStorage.setItem(pendingKey(user.id),JSON.stringify(pending));
   const {data,error}=await cloudClient().rpc('save_study_state',{p_payload:pending.state,p_expected_revision:0,p_mutation_id:pending.id});if(error)throw error;
   localStorage.removeItem(pendingKey(user.id));setLoaded({state:pending.state,revision:data[0].revision});
  }catch{setError('O envio não foi confirmado. Sua cópia foi preservada. Use “Tentar novamente” para conferir antes de repetir.');}finally{setBusy(false);}
 }
 if(loaded)return <SystemApp seed={loaded.state} storageKey={`the-system:account:${user.id}`}><CloudSync userId={user.id} initial={loaded}/></SystemApp>;
 if(conflict)return <Frame title="Duas versões da sua jornada"><p>Há alterações neste dispositivo e na sua conta. Exporte a cópia local antes de carregar a versão da conta.</p><button className="btn secondary" onClick={()=>downloadBackup(conflict.state)}>Exportar cópia local</button><button className="btn secondary" onClick={()=>{if(window.confirm('Carregar a conta? A cópia local será arquivada neste dispositivo.')){localStorage.setItem(`${pendingKey(user.id)}:archive:${Date.now()}`,JSON.stringify(conflict));localStorage.removeItem(pendingKey(user.id));setConflict(null);void load();}}}>Carregar versão da conta</button></Frame>;
 if(!empty)return <Frame title="Carregando sua jornada">{error&&<p role="alert">{error}</p>}<button className="btn secondary" disabled={busy} onClick={()=>void load()}>Tentar novamente</button></Frame>;
 const counts=candidate?importCounts(candidate):null;
 return <Frame title="Traga sua jornada"><p>No System anterior, abra Configurações e exporte seu backup. Selecione o arquivo aqui para conferir os registros antes de importar.</p><label className="field">Backup do System<input type="file" accept=".json,application/json" disabled={busy} onChange={async e=>{try{const f=e.target.files?.[0];if(f){if(f.size>8_000_000)throw Error('Arquivo grande demais.');setCandidate(readImport(await f.text()));setError('');}}catch{setCandidate(null);setError('Esse arquivo não é um backup válido do System.');}}}/></label>{counts&&<><p>{counts.sessions} sessões · {counts.themes} temas · {counts.microtopics} microtemas · {counts.reviews} revisões</p><p>O portal em andamento não será transferido. Conclua a sessão no endereço anterior antes de exportar.</p><button className="btn primary" disabled={busy} onClick={()=>void importState(candidate!)}>Confirmar importação</button></>}{error&&<><p role="alert">{error}</p><button className="btn secondary" disabled={busy} onClick={()=>void load()}>Tentar novamente</button></>}<button className="btn secondary" disabled={busy} onClick={()=>{if(window.confirm('Começar uma jornada vazia nesta conta? Os dados do site anterior continuarão lá.'))void importState(initialState());}}>Começar sem importar</button><button className="text-link" onClick={()=>void cloudClient().auth.signOut()}>Sair da conta</button></Frame>;
}
