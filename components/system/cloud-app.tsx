'use client';
import dynamic from 'next/dynamic';
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import type {User} from '@supabase/supabase-js';
import {cloudClient,cloudConfigured} from '@/lib/cloud/client';
import {cloudSnapshot,readImport,importCounts} from '@/lib/cloud/snapshot';
import {initialState,validateBackup,type State} from '@/lib/system/model';
import {downloadBackup} from '@/lib/system/store';
import SystemApp from './app';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {visitorState,visitorIntent,type VisitorIntent} from '@/lib/system/visitor';
import {PrivacyLink} from './privacy';
import {SammyAccessContact} from './access-contact';
import {LoginBackdrop} from './login-backdrop';
const AccessRequestForm=dynamic(()=>import('./access-request').then(m=>m.AccessRequestForm));
const PasswordSetup=dynamic(()=>import('./account-access').then(m=>m.PasswordSetup));
import {pendingKey,type Pending} from './cloud-sync';
import {authLinkFailure} from '@/lib/cloud/auth-link';
type Loaded={state:State;revision:number;pending?:Pending};

export default function CloudApp(){
 const [demo]=useState(()=>visitorState()),[loginOpen,setLoginOpen]=useState(false),[intent,setIntent]=useState<VisitorIntent|null>(null);
 const requestAccess=useCallback((action?:'focus'|'agent')=>{const next=visitorIntent(window.location.hash.slice(1)||'hub',action);setIntent(next);try{sessionStorage.setItem('the-system:visitor-intent',JSON.stringify(next));}catch{}setLoginOpen(true);},[]);
 const resumed=useCallback(()=>{setIntent(null);try{sessionStorage.removeItem('the-system:visitor-intent');}catch{}},[]);
 useEffect(()=>{if(new URLSearchParams(window.location.search).get('account')==='1'){setLoginOpen(true);setIntent(visitorIntent(window.location.hash.slice(1)||'account'));return;}try{const raw=sessionStorage.getItem('the-system:visitor-intent');if(raw){const next=JSON.parse(raw);if(typeof next.view==='string')setIntent(visitorIntent(next.view,next.action==='focus'||next.action==='agent'?next.action:undefined));}}catch{}},[]);
 const recoveryMode=useRef(false);
 const [user,setUser]=useState<User|null>(null),[checking,setChecking]=useState(true),[setup,setSetup]=useState(false),[authError,setAuthError]=useState(''),[registrationDone,setRegistrationDone]=useState(false);
 useEffect(()=>{
  if(!cloudConfigured){setChecking(false);return;}
  const client=cloudClient();
  let active=true,authVersion=0;
  const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
   const version=++authVersion;
   setUser(session?.user??null);
   if(event==='SIGNED_OUT'){recoveryMode.current=false;setSetup(false);setRegistrationDone(false);setLoginOpen(false);resumed();}
   if(event==='PASSWORD_RECOVERY'){recoveryMode.current=true;setSetup(true);}
   else if(session?.user.app_metadata?.needs_password===true&&!recoveryMode.current){
    // Cached SIGNED_IN events can fire when a tab regains focus. Verify the
    // server flag outside the auth callback before replacing the study screen.
    setTimeout(()=>{if(!active||version!==authVersion)return;void client.auth.getUser().then(({data,error})=>{
     if(active&&version===authVersion&&!error&&data.user?.id===session.user.id&&!recoveryMode.current){
      const needsPassword=data.user.app_metadata?.needs_password===true;
      setSetup(needsPassword);
     }
    }).catch(()=>{});},0);
   }
   setChecking(false);
  });
  const url=new URL(window.location.href),token=url.searchParams.get('invite_token'),linkProblem=authLinkFailure(url.hash);
  if(linkProblem){window.history.replaceState({},'',url.pathname);setAuthError(linkProblem==='expired'?'Este link expirou ou já foi usado.':'Este link de acesso não é válido.');}
  if(token){window.history.replaceState({},'',url.pathname);void client.auth.verifyOtp({token_hash:token,type:'invite'}).then(({error})=>{if(error)setAuthError('Este convite expirou ou já foi usado.');else setSetup(true);}).catch(()=>setAuthError('Não foi possível conferir o convite. Verifique sua conexão e solicite outro link se o problema continuar.'));}
  return()=>{active=false;authVersion++;subscription.unsubscribe();};
 },[]);
 if(!cloudConfigured)return <Frame title="Portal em preparação"><p>A conexão da sua conta está sendo configurada. Seus registros continuam disponíveis no endereço anterior.</p></Frame>;
 if(checking)return <Frame title="Abrindo o portal…"/>;
 if(user&&registrationDone)return <Frame title="Cadastro concluído"><p>Seu cadastro foi finalizado. Você já pode continuar para o Sistema.</p><SammyAccessContact registered/><button type="button" className="btn primary" onClick={()=>setRegistrationDone(false)}>Entrar no Sistema</button></Frame>;
 if(user&&setup)return <PasswordSetup onDone={()=>{const registered=!recoveryMode.current;recoveryMode.current=false;setSetup(false);if(registered)setRegistrationDone(true);}}/>;
 if(authError&&!user)return <Frame title="Não foi possível abrir o link"><p>{authError}</p><p className="small muted">Se você já definiu uma senha, entre normalmente. Se ainda está criando sua conta, peça ao administrador a renovação do convite. Um link antigo não precisa ser enviado novamente.</p><div className="button-row"><button className="btn secondary" onClick={()=>setAuthError('')}>Entrar com minha senha</button><a className="btn secondary" href="mailto:suporte@estudavel.app?subject=Renova%C3%A7%C3%A3o%20de%20convite%20The%20System">Pedir novo link ao suporte</a></div></Frame>;
 return user?<Account key={user.id} user={user} intent={intent} onResumed={resumed}/>:<><SystemApp key="visitor" seed={demo} storageKey="the-system:visitor" onAccess={requestAccess}/><Dialog open={loginOpen} onOpenChange={open=>{setLoginOpen(open);if(!open)resumed();}}><DialogContent className="system-modal visitor-login-modal"><DialogHeader><DialogTitle>Sua jornada começa aqui</DialogTitle><DialogDescription>Entre para registrar seus estudos e acompanhar sua evolução.</DialogDescription></DialogHeader><Login embedded/><LoginBackdrop/></DialogContent></Dialog></>;
}
function Frame({title,children}:{title:string;children?:React.ReactNode}){return <main id="main-content" className="cloud-screen"><LoginBackdrop/><section className="panel cloud-panel"><div className="auth-sigil" aria-hidden="true">◇</div><span className="eyebrow auth-brand">THE SYSTEM</span><h1>{title}</h1>{children}</section></main>;}
function Login({embedded=false}:{embedded?:boolean}){
 const [requesting,setRequesting]=useState(false);
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{const {error}=await cloudClient().auth.signInWithPassword({email,password});if(error)throw error;}catch{setError('Não foi possível entrar. Confira seu e-mail, senha e conexão.');}finally{setBusy(false);}}
 if(requesting)return <AccessRequestForm onBack={()=>setRequesting(false)}/>;
 const form=<><p className="muted">Use sua conta para continuar com seus próprios conteúdos.</p><form className="auth-form" onSubmit={submit}><label className="field">E-mail<input type="email" autoComplete="username" required placeholder="seu@email.com" value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="field">Senha<input type="password" autoComplete="current-password" required placeholder="Sua senha" value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert">{error}</p>}<button className="btn primary" disabled={busy}>{busy?'Entrando…':'Entrar no Sistema'}</button><button type="button" className="text-link" disabled={busy||!email} onClick={async()=>{setBusy(true);try{const {error}=await cloudClient().auth.resetPasswordForEmail(email,{redirectTo:window.location.origin});if(error)throw error;setError('Se a conta existir, você receberá as instruções de recuperação por e-mail.');}catch{setError('Não foi possível enviar a recuperação. Tente novamente mais tarde.');}finally{setBusy(false);}}}>Esqueci minha senha</button><button type="button" className="btn secondary request-access-button" disabled={busy} onClick={()=>setRequesting(true)}>Ainda não tem conta? Solicitar acesso</button><PrivacyLink/></form></>;return embedded?form:<Frame title="Desperte seu potencial">{form}</Frame>;
}
function Account({user,intent,onResumed}:{user:User;intent:VisitorIntent|null;onResumed:()=>void}){
 const [member,setMember]=useState<{role:string;active:boolean}|null>(null);
 const [loaded,setLoaded]=useState<Loaded|null>(null),[error,setError]=useState(''),[empty,setEmpty]=useState(false),[candidate,setCandidate]=useState<State|null>(null),[busy,setBusy]=useState(false),[conflict,setConflict]=useState<Pending|null>(null);
 const accessRecorded=useRef(false);
 async function load(){
  setError('');setBusy(true);
  try{
   const {data:access,error:accessError}=await cloudClient().from('app_members').select('role,active,invitation_expires_at').eq('user_id',user.id).maybeSingle();if(accessError)throw accessError;setMember(access);if(!access?.active||(access.invitation_expires_at&&Date.parse(access.invitation_expires_at)<=Date.now())){setError('Esta conta não tem um convite ativo. Fale com o administrador.');return;}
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
 useEffect(()=>{if(!loaded||accessRecorded.current)return;accessRecorded.current=true;void cloudClient().functions.invoke('account-admin',{body:{action:'first-access'}}).catch(()=>{});},[loaded]);
 async function importState(state:State){
  setBusy(true);setError('');
  const pending:Pending={state:cloudSnapshot(state),revision:0,id:crypto.randomUUID()};
  try{
   localStorage.setItem(pendingKey(user.id),JSON.stringify(pending));
   const {data,error}=await cloudClient().rpc('save_study_state',{p_payload:pending.state,p_expected_revision:0,p_mutation_id:pending.id});if(error)throw error;
   localStorage.removeItem(pendingKey(user.id));setLoaded({state:pending.state,revision:data[0].revision});
  }catch{setError('O envio não foi confirmado. Sua cópia foi preservada. Use “Tentar novamente” para conferir antes de repetir.');}finally{setBusy(false);}
 }
 if(loaded)return <SystemApp intent={intent} onResumed={onResumed} seed={loaded.state} storageKey={`the-system:account:${user.id}`} account={{userId:user.id,email:user.email??'',admin:member?.role==='admin',initial:loaded}}/>;
 if(conflict)return <Frame title="Duas versões da sua jornada"><p>Há alterações neste dispositivo e na sua conta. Exporte a cópia local antes de carregar a versão da conta.</p><button className="btn secondary" onClick={()=>downloadBackup(conflict.state)}>Exportar cópia local</button><button className="btn secondary" onClick={()=>{if(window.confirm('Carregar a conta? A cópia local será arquivada neste dispositivo.')){localStorage.setItem(`${pendingKey(user.id)}:archive:${Date.now()}`,JSON.stringify(conflict));localStorage.removeItem(pendingKey(user.id));setConflict(null);void load();}}}>Carregar versão da conta</button></Frame>;
 if(!empty)return <Frame title="Carregando sua jornada">{error&&<p role="alert">{error}</p>}<button className="btn secondary" disabled={busy} onClick={()=>void load()}>Tentar novamente</button><button className="text-link" onClick={()=>void cloudClient().auth.signOut()}>Sair</button></Frame>;
 const counts=candidate?importCounts(candidate):null;
 return <Frame title="Sua jornada começa aqui"><p>Você começa sem matérias, temas, microtemas ou histórico. Pode cadastrar seus próprios conteúdos ou importar um backup seu.</p><p>No System anterior, abra Configurações e exporte seu backup. Selecione o arquivo aqui para conferir os registros antes de importar.</p>{member?.role==='admin'&&<button className="btn secondary" disabled={busy} onClick={()=>{try{const raw=localStorage.getItem('the-system:v1');if(!raw)throw Error();setCandidate(readImport(raw));setError('');}catch{setError('Não há um backup válido neste navegador. Importe o arquivo JSON.');}}}>Recuperar meus dados anteriores deste navegador</button>}<label className="field">Backup do System<input type="file" accept=".json,application/json" disabled={busy} onChange={async e=>{try{const f=e.target.files?.[0];if(f){if(f.size>8_000_000)throw Error('Arquivo grande demais.');setCandidate(readImport(await f.text()));setError('');}}catch{setCandidate(null);setError('Esse arquivo não é um backup válido do System.');}}}/></label>{counts&&<><p>{counts.sessions} sessões · {counts.themes} temas · {counts.microtopics} microtemas · {counts.reviews} revisões</p><p>O portal em andamento não será transferido. Conclua a sessão no endereço anterior antes de exportar.</p><button className="btn primary" disabled={busy} onClick={()=>void importState(candidate!)}>Confirmar importação</button></>}{error&&<><p role="alert">{error}</p><button className="btn secondary" disabled={busy} onClick={()=>void load()}>Tentar novamente</button></>}<button className="btn secondary" disabled={busy} onClick={()=>{if(!candidate||window.confirm('Começar sem importar o backup selecionado? O arquivo original será preservado.')){const fresh=initialState();fresh.profile.name='Novo caçador';void importState(fresh);}}}>Começar do zero</button><button className="text-link" onClick={()=>void cloudClient().auth.signOut()}>Sair da conta</button></Frame>;
}
