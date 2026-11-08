'use client';
import {useState} from 'react';
import {cloudClient} from '@/lib/cloud/client';
import {MfaChallenge,type MfaApi} from './account-mfa';
import {usePrivateAction} from './use-private-action';
async function resetPassword(currentPassword:string,password:string){
 const {data,error}=await cloudClient().functions.invoke('security-center',{body:{action:'reset-password',currentPassword,password}});
 if(error||!data?.ok){
  let message='Não foi possível redefinir. Confirme novamente o código e sua senha de entrada.';
  try{const body=await error?.context?.json();if(typeof body?.error==='string')message=body.error;}catch{}
  throw Error(message);
 }
}
export function SecurityPasswordReset({onDone,onCancel,mfa,reset=resetPassword}:{onDone:()=>void;onCancel:()=>void;mfa?:MfaApi;reset?:(current:string,password:string)=>Promise<void>}){
 const [confirmed,setConfirmed]=useState(false),[current,setCurrent]=useState(''),[password,setPassword]=useState(''),[repeat,setRepeat]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const clear=()=>{setConfirmed(false);setCurrent('');setPassword('');setRepeat('');setBusy(false);};
 const ticket=usePrivateAction(clear);
 return <section className="panel settings-panel security-lock"><h2>Redefinir senha da central</h2><p>Confirme um código atual do autenticador e a senha de entrada da sua conta. A senha exclusiva da central será substituída e seus desbloqueios anteriores serão encerrados.</p>
  {!confirmed?<MfaChallenge api={mfa} onDone={()=>setConfirmed(true)}/>:<form className="form-stack" onSubmit={async e=>{
   e.preventDefault();if(busy)return;if(password!==repeat){setError('As novas senhas precisam ser iguais.');return;}if(password===current){setError('Use uma senha diferente da sua senha de entrada.');return;}
   const valid=ticket();setBusy(true);setError('');
   try{await reset(current,password);if(valid()){clear();onDone();}}
   catch(e){if(valid()){clear();setError(e instanceof Error?e.message:'Não foi possível redefinir.');}}
   finally{if(valid())setBusy(false);}
  }}>
   <label className="field">Senha de entrada na conta<input type="password" autoComplete="current-password" required value={current} disabled={busy} onChange={e=>setCurrent(e.target.value)}/></label>
   <label className="field">Nova senha da central<input type="password" autoComplete="new-password" required minLength={14} maxLength={128} value={password} disabled={busy} onChange={e=>setPassword(e.target.value)}/></label>
   <label className="field">Repita a nova senha<input type="password" autoComplete="new-password" required minLength={14} maxLength={128} value={repeat} disabled={busy} onChange={e=>setRepeat(e.target.value)}/></label>
   <button className="btn primary" disabled={busy}>{busy?'Confirmando…':'Redefinir senha exclusiva'}</button>
  </form>}{error&&<p className="notice" role="alert">{error}</p>}<button className="text-link" disabled={busy} onClick={()=>{clear();onCancel();}}>Cancelar</button>
 </section>;
}
