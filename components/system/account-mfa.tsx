'use client';
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {cloudClient} from '@/lib/cloud/client';
import {usePrivateAction} from './use-private-action';
type Factor={id:string;friendly_name?:string;status:string};
export type MfaApi=Pick<ReturnType<typeof cloudClient>['auth']['mfa'],'listFactors'|'enroll'|'unenroll'|'challengeAndVerify'|'getAuthenticatorAssuranceLevel'>;
export function AccountMfa({api}:{api?:MfaApi}={}){
 const mfa=()=>api??cloudClient().auth.mfa;
 const [factors,setFactors]=useState<Factor[]>([]),[pending,setPending]=useState(''),[qr,setQr]=useState(''),[secret,setSecret]=useState(''),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const ticket=usePrivateAction(()=>{setQr('');setSecret('');setCode('');setPending('');setBusy(false);});
 const load=useCallback(async(valid:()=>boolean)=>{const {data,error}=await (api??cloudClient().auth.mfa).listFactors();if(error)throw error;if(valid())setFactors(data.all.filter(f=>f.factor_type==='totp'));},[api]);
 useEffect(()=>{const valid=ticket();void Promise.resolve().then(()=>load(valid)).catch(()=>{if(valid())setMessage('Não foi possível conferir os autenticadores.');});},[load,ticket]);
 const act=async(fn:(valid:()=>boolean)=>Promise<void>)=>{if(busy)return;const valid=ticket();setBusy(true);setMessage('');try{await fn(valid);}catch{if(valid())setMessage('Não foi possível concluir. Confira o código e sua conexão antes de tentar novamente.');}finally{if(valid())setBusy(false);}};
 return <section id="account-mfa" className="panel settings-panel account-mfa">
  <h2>Autenticação em duas etapas · opcional</h2><p>Você escolhe se deseja ativar um aplicativo autenticador. Sem ele, entre na central com sua conta administrativa e a senha exclusiva. Ao confirmar um autenticador, o código também será solicitado nas próximas sessões administrativas.</p>
  <p className="small muted">Cadastre também um autenticador de reserva em outro aparelho. O Sistema não guarda uma cópia que permita recuperar o segredo do seu aplicativo.</p>
  {factors.map(f=><div key={f.id} className="button-row"><span>{f.friendly_name||'Aplicativo autenticador'} · {f.status==='verified'?'Confirmado':'Configuração pendente'}</span>{f.status!=='verified'&&<button className="text-link" disabled={busy} onClick={()=>void act(async valid=>{
   const latest=await mfa().listFactors();if(!valid())return;if(latest.error||latest.data.all.some(x=>x.id===f.id&&x.status==='verified'))throw Error();
   const {error}=await mfa().unenroll({factorId:f.id});if(error)throw error;if(!valid())return;setPending('');setQr('');setSecret('');await load(valid);
  })}>Remover configuração pendente</button>}</div>)}
  {!pending?<button className="btn secondary" disabled={busy} onClick={()=>void act(async valid=>{
   const {data,error}=await mfa().enroll({factorType:'totp',friendlyName:`Autenticador ${factors.length+1}`});if(error)throw error;if(!valid())return;
   setPending(data.id);setQr(data.totp.qr_code);setSecret(data.totp.secret);await load(valid);
  })}>{busy?'Preparando…':'Adicionar autenticador'}</button>:<form className="form-stack" onSubmit={e=>{e.preventDefault();void act(async valid=>{
   const {error}=await mfa().challengeAndVerify({factorId:pending,code});if(error)throw error;if(!valid())return;
   setPending('');setQr('');setSecret('');setCode('');await load(valid);if(valid())setMessage('Autenticador confirmado. Guarde seu acesso de reserva em um local seguro.');
  });}}>
   <p>Escaneie o QR com seu aplicativo. Este segredo é pessoal: não envie prints nem copie para o chat.</p>
   {qr&&<img className="mfa-qr" width={200} height={200} alt="QR de configuração do seu autenticador" src={qr.startsWith('data:image/')?qr:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`}/>}
   <details><summary>Digitar chave no aplicativo</summary><p className="mfa-secret">{secret}</p></details>
   <label className="field">Código do aplicativo<input value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} disabled={busy}/></label>
   <button className="btn primary" disabled={busy||code.length!==6}>Confirmar autenticador</button>
  </form>}
  {factors.some(f=>f.status==='verified')&&<MfaChallenge api={api} onDone={()=>setMessage('Segundo fator confirmado para esta sessão.')}/>}
  <p className="small muted">Se optar pelo 2FA e perder todos os autenticadores, procure suporte para recuperar esse acesso. Seus estudos e registros serão preservados.</p>
  {message&&<p className="notice" role="status">{message}</p>}
 </section>;
}
export function MfaChallenge({onDone,api}:{onDone:()=>void;api?:MfaApi}){
 const [factors,setFactors]=useState<Factor[]>([]),[factor,setFactor]=useState(''),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const ticket=usePrivateAction(()=>{setCode('');setBusy(false);});
 useEffect(()=>{const valid=ticket();void (api??cloudClient().auth.mfa).listFactors().then(({data,error})=>{
  if(!valid())return;if(error){setError('Não foi possível conferir os autenticadores.');return;}
  const list=data.totp.filter(f=>f.status==='verified');setFactors(list);setFactor(list[0]?.id??'');
 }).catch(()=>{if(valid())setError('Não foi possível conferir os autenticadores.');});},[api,ticket]);
 return <form className="form-stack" onSubmit={async e=>{
  e.preventDefault();if(busy||!factor||!/^\d{6}$/.test(code))return;const valid=ticket();setBusy(true);setError('');
  try{const {error}=await (api??cloudClient().auth.mfa).challengeAndVerify({factorId:factor,code});if(error)throw error;if(valid()){setCode('');onDone();}}
  catch{if(valid()){setCode('');setError('Código não confirmado. Confira o aplicativo e tente novamente.');}}
  finally{if(valid())setBusy(false);}
 }}>{factors.length>1&&<label className="field">Autenticador<select value={factor} onChange={e=>setFactor(e.target.value)}>{factors.map(f=><option key={f.id} value={f.id}>{f.friendly_name||'Aplicativo autenticador'}</option>)}</select></label>}
  <label className="field">Código de verificação<input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} disabled={busy} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/></label>
  <button className="btn secondary" disabled={busy||!factor||code.length!==6}>{busy?'Conferindo…':'Confirmar segundo fator'}</button>{error&&<p role="alert">{error}</p>}
 </form>;
}
export function AdminMfaBoundary({children}:{children:ReactNode}){
 const [allowed,setAllowed]=useState<boolean|null>(null),[failed,setFailed]=useState(false);
 const ticket=usePrivateAction(()=>setAllowed(false));
 const sequence=useRef(0);
 const check=useCallback(()=>{const request=++sequence.current,valid=ticket();void cloudClient().auth.mfa.getAuthenticatorAssuranceLevel().then(({data,error})=>{
  if(valid()&&request===sequence.current){setFailed(!!error);setAllowed(!error&&(data?.currentLevel==='aal2'||(data?.currentLevel==='aal1'&&data?.nextLevel==='aal1')));}
 }).catch(()=>{if(valid()&&request===sequence.current){setFailed(true);setAllowed(false);}});},[ticket]);
 useEffect(()=>{
  check();const timer=setInterval(check,30000);let queued:ReturnType<typeof setTimeout>|undefined;
  const subscription=cloudClient().auth.onAuthStateChange(()=>{setAllowed(false);clearTimeout(queued);queued=setTimeout(check,0);});
  return()=>{clearInterval(timer);clearTimeout(queued);subscription.data.subscription.unsubscribe();};
 },[check]);
 if(allowed)return <>{children}</>;
 return <section className="panel settings-panel"><h2>Confirme seu acesso administrativo</h2><p>{failed?'Não foi possível conferir sua sessão.':allowed===null?'Conferindo a proteção da sessão…':'Confirme o aplicativo autenticador que você ativou para esta conta. O cadastro é opcional; contas sem 2FA ativado acessam a central com a senha exclusiva.'}</p><a className="btn secondary" href="#account">Configurar em Minha conta</a>{allowed===false&&<MfaChallenge onDone={check}/>}<button className="text-link" onClick={check}>Conferir novamente</button></section>;
}
