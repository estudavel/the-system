'use client';
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import {ShieldCheck,LockKeyhole,ArrowLeft,RefreshCw,Check,Clock,EyeOff} from 'lucide-react';
import {cloudClient} from '@/lib/cloud/client';
import {useAccount} from './cloud-sync';
import {PageHeading} from './common';
import {SecurityPasswordReset} from './security-password-reset';
type Control={id:string;title:string;status:'pending'|'reviewed'|'unverified';priority:'high'|'normal';detail:string};
type LiveCheck={id:string;title:string;status:'verified'|'pending'|'unverified';detail:string};
type Diagnostics={checkedAt:string|null;source:string;checks:LiveCheck[];error?:string};
type Overview={diagnostics?:Diagnostics;auditDate:string;controls:Control[];checkedAt:string;expiresAt:string;scope:string};
const labels={pending:'Pendente',reviewed:'Examinado na auditoria',unverified:'Não verificado'};
export function SecurityCenter(){
 const account=useAccount();const [configured,setConfigured]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[overview,setOverview]=useState<Overview|null>(null),[filter,setFilter]=useState('all');
 const [password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[currentPassword,setCurrentPassword]=useState('');
 const [resetting,setResetting]=useState(false);
 const session=useRef(''),inFlight=useRef(false),epoch=useRef(0);
 const clear=useCallback(()=>{epoch.current++;session.current='';setOverview(null);setPassword('');setConfirmation('');setCurrentPassword('');},[]);
 const call=useCallback(async(action:string,body:Record<string,string>={})=>{
  const {data,error}=await cloudClient().functions.invoke('security-center',{body:{action,...body},headers:session.current?{'x-admin-session':session.current}:{}});
  if(error){let message='Não foi possível consultar a central. Tente novamente.';try{const response=await error.context?.json();if(typeof response?.error==='string')message=response.error;}catch{}if(error.context?.status===403)clear();throw Error(message);}
  if(!data||data.error)throw Error(data?.error??'Resposta indisponível.');return data;
 },[clear]);
 const check=useCallback(async()=>{if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');try{const data=await call('status');setConfigured(data.configured===true);}catch(e){setError(e instanceof Error?e.message:'Não foi possível consultar.');}finally{inFlight.current=false;setBusy(false);}},[call]);
 useEffect(()=>{if(account?.admin!==true)return;void check();},[account?.admin,check]);
 useEffect(()=>{
  if(account?.admin!==true)return;
  const hide=()=>{if(document.visibilityState==='hidden'){if(session.current)void call('lock').catch(()=>{});clear();}};
  document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',clear);
  const {data:{subscription}}=cloudClient().auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')clear();});
  return()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',clear);if(session.current)void call('lock').catch(()=>{});clear();subscription.unsubscribe();};
 },[account?.admin,call,clear]);
 useEffect(()=>{if(!overview)return;const timer=setTimeout(()=>{clear();setError('O acesso expirou. Desbloqueie novamente.');},Math.max(0,Date.parse(overview.expiresAt)-Date.now()));return()=>clearTimeout(timer);},[overview,clear]);
 if(account?.admin!==true)return null;
 if(resetting)return <SecurityPasswordReset onDone={()=>{clear();setResetting(false);setConfigured(true);setError('Senha da central redefinida. Desbloqueie com a nova senha.');}} onCancel={()=>setResetting(false)}/>;
 async function unlock(event:FormEvent){
  event.preventDefault();if(inFlight.current)return;
  if(password.length<14||password.length>128){setError('Use de 14 a 128 caracteres.');return;}
  if(!configured&&password!==confirmation){setError('As senhas administrativas precisam ser iguais.');return;}
  const ticket=epoch.current;inFlight.current=true;setBusy(true);setError('');
  try{const result=await call(configured?'unlock':'setup',{password,...(!configured?{currentPassword}:{})});
   setPassword('');setConfirmation('');setCurrentPassword('');setConfigured(true);
   // A hidden/unmounted page must never reopen after an in-flight password check.
   if(ticket!==epoch.current)return;
   session.current=result.session;const data=await call('overview');if(ticket===epoch.current)setOverview(data);
  }catch(e){if(!configured)setConfigured(null);setPassword('');setConfirmation('');setCurrentPassword('');setError(e instanceof Error?e.message:'Não foi possível desbloquear.');}finally{inFlight.current=false;setBusy(false);}
 }
 return <><PageHeading eyebrow="ADMINISTRAÇÃO" title="Central de segurança" description="Acompanhe controles e pendências, com acesso adicional protegido."/><div className="security-toolbar"><a className="text-link" href="#account"><ArrowLeft size={16}/>Minha conta</a>{overview&&<button className="btn secondary" onClick={()=>{void call('lock').catch(()=>{});clear();}}><LockKeyhole size={16}/>Bloquear central</button>}</div>
 {!overview?<section className="panel settings-panel security-lock"><LockKeyhole size={30} aria-hidden="true"/><h2>{configured===false?'Defina sua senha administrativa':'Desbloquear central'}</h2><p className="muted">{configured===false?'Escolha uma senha exclusiva, diferente da usada para entrar na conta.':'Sua conta administrativa continua autenticada. Confirme a senha exclusiva para acessar esta área.'}</p>{configured===null?<button className="btn secondary" disabled={busy} onClick={()=>void check()}><RefreshCw size={16}/>{busy?'Conferindo acesso…':'Conferir acesso'}</button>:<form className="form-stack" onSubmit={unlock} aria-label={configured?'Desbloquear central':'Definir senha administrativa'}>
 {!configured&&<label className="field">Senha de entrada na conta<input type="password" autoComplete="current-password" value={currentPassword} required disabled={busy} onChange={e=>setCurrentPassword(e.target.value)}/></label>}
 <label className="field">{configured?'Senha administrativa':'Nova senha administrativa'}<input type="password" autoComplete={configured?'current-password':'new-password'} minLength={14} maxLength={128} required disabled={busy} value={password} onChange={e=>setPassword(e.target.value)}/></label>
 {!configured&&<label className="field">Repita a senha administrativa<input type="password" autoComplete="new-password" minLength={14} maxLength={128} required disabled={busy} value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></label>}
 <p className="small muted">De 14 a 128 caracteres. Após cinco tentativas, novas tentativas ficam limitadas por até 15 minutos.</p><button className="btn primary" disabled={busy}>{busy?'Confirmando…':configured?'Desbloquear por 10 minutos':'Definir senha e abrir central'}</button></form>}<button className="text-link" disabled={busy} onClick={()=>{clear();setResetting(true);}}>Trocar ou recuperar senha da central</button><p className="small muted security-expiry"><EyeOff size={16}/>A central bloqueia ao sair desta tela, ocultar a aba ou após 10 minutos.</p></section>:<>
 <section className="panel settings-panel"><h2>Verificações atuais</h2><p>Consulta de metadados do banco, sem ler os seus estudos. Cada resultado informa somente o alcance realmente conferido.</p><button className="btn secondary" disabled={busy} onClick={async()=>{if(inFlight.current)return;const ticket=epoch.current;inFlight.current=true;setBusy(true);try{const next=await call('overview');if(ticket===epoch.current)setOverview(next);}catch{setError('Não foi possível atualizar as verificações.');}finally{inFlight.current=false;setBusy(false);}}}>Atualizar verificações</button>{overview.diagnostics?.checkedAt?<p className="small muted">Conferido em {new Date(overview.diagnostics.checkedAt).toLocaleString('pt-BR')}. Origem: catálogo do banco.</p>:<p className="notice">{overview.diagnostics?.error||'Verificações atuais aguardam atualização do backend.'}</p>}{overview.diagnostics?.checks.map(c=><article className="panel panel-padding" key={c.id}><h3>{c.title}</h3><span className="tag">{c.status==='verified'?'Conferido agora':c.status==='pending'?'Pendente':'Não verificado'}</span><p>{c.detail}</p></article>)}</section><section className="panel settings-panel security-summary"><div className="security-heading"><ShieldCheck size={25}/><div><h2>Referência da auditoria anterior</h2><p className="muted">Conta administrativa e senha exclusiva verificadas pelo servidor.</p></div></div><p>As observações abaixo pertencem à auditoria datada. As verificações atuais aparecem separadamente acima.</p><div className="security-metrics"><div><strong>{overview.controls.length}</strong><span>frentes acompanhadas</span></div><div><strong>{overview.controls.filter(c=>c.status==='pending').length}</strong><span>pendências da auditoria</span></div><div><strong>{overview.controls.filter(c=>c.status==='unverified').length}</strong><span>sem verificação concluída</span></div></div><p className="small muted">Referência: auditoria de {new Date(overview.auditDate+'T12:00:00').toLocaleDateString('pt-BR')}. Estes registros não representam monitoramento automático. O acesso atual confirma sua identidade; cada verificação de infraestrutura tem alcance próprio.</p></section>
 <div className="security-filters" role="group" aria-label="Filtrar controles">{[['all','Todos'],['pending','Pendentes'],['unverified','Não verificados'],['reviewed','Examinados']].map(([value,label])=><button key={value} type="button" className={`btn secondary ${filter===value?'is-selected':''}`} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{label}</button>)}</div>
 <div className="security-control-grid">{overview.controls.filter(c=>filter==='all'||c.status===filter).map(c=><article className="panel settings-panel security-control" key={c.id}><div className="security-control-heading"><h2>{c.title}</h2><span className={`security-state state-${c.status}`}>{c.status==='reviewed'?<Check size={14}/>:<Clock size={14}/>} {labels[c.status]}</span></div><p>{c.detail}</p>{c.priority==='high'&&<span className="small muted">Próximo lote prioritário</span>}</article>)}</div><section className="panel settings-panel"><h2>Próximas entregas</h2><p>Separar ambientes, planejar atualização e recuperação, corrigir integridade e fortalecer autenticação. A ativação de cada medida dependerá de implementação e validação próprias.</p><p className="muted">Não há comandos de alteração de banco, permissões ou restauração nesta central.</p></section></>}
 {error&&<p className="notice" role="alert">{error}</p>}</>;
}
