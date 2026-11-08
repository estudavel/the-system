'use client';
import {AdminMfaBoundary} from './account-mfa';
import {useEffect,useState} from 'react';
import {AccessRequestsAdmin} from './access-requests-admin';
import {LoginBackdrop} from './login-backdrop';
import {cloudClient} from '@/lib/cloud/client';
type Member={user_id:string;email:string;role:string;active:boolean};
export async function accountAction(body:Record<string,unknown>){
 const {data,error}=await cloudClient().functions.invoke('account-admin',{body});
 if(error){let message='Não foi possível concluir. Confira sua conexão e tente novamente.';try{const body=await error.context?.json();if(typeof body?.error==='string')message=body.error;}catch{}throw Error(message);}if(data?.error)throw Error(data.error);return data;
}
export function AccessManager({userId}:{userId:string}){return <AdminMfaBoundary><section className="panel settings-panel account-admin"><h2>Administração</h2><a className="btn secondary" href="#security">Central de segurança</a><AccessRequestsAdmin action={accountAction} userId={userId}/></section></AdminMfaBoundary>;}
export function PasswordSetup({onDone}:{onDone:()=>void}){
 const [password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[passwordSaved,setPasswordSaved]=useState(false);
 return <main className="cloud-screen"><LoginBackdrop/><section className="panel cloud-panel"><h1>Defina sua senha</h1><p>Seu acesso é pessoal. Seus conteúdos e seu progresso ficam na sua conta.</p><form onSubmit={async e=>{e.preventDefault();if(password!==confirm){setMessage('As senhas precisam ser iguais.');return;}setBusy(true);try{if(!passwordSaved){const {error}=await cloudClient().auth.updateUser({password});if(error)throw error;setPasswordSaved(true);}await accountAction({action:'password-configured'});const {data:refreshed,error:refreshError}=await cloudClient().auth.refreshSession();if(refreshError||!refreshed.session||refreshed.user?.app_metadata?.needs_password===true)throw Error('Session not synchronized');window.history.replaceState({},'',window.location.pathname);onDone();}catch{setMessage('Não foi possível concluir todas as etapas. Confira a conexão e tente novamente; uma senha já salva não será enviada outra vez.');}finally{setBusy(false);}}}><label className="field">Nova senha<input type="password" minLength={10} required disabled={busy||passwordSaved} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><label className="field">Repita a senha<input type="password" minLength={10} required autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>{message&&<p role="alert">{message}</p>}<button className="btn primary" disabled={busy}>{busy?'Finalizando…':passwordSaved?'Tentar finalizar acesso':'Salvar senha e entrar'}</button></form></section></main>;
}
