'use client';
import {useState,useRef} from 'react';
import {UserRound,ShieldCheck,Database,Download,Upload,KeyRound,ChevronDown} from 'lucide-react';
import {cloudClient} from '@/lib/cloud/client';
import {downloadBackup,rawBackup,useSystem} from '@/lib/system/store';
import {readImport} from '@/lib/cloud/snapshot';
import type {State} from '@/lib/system/model';
import {useAccount} from './cloud-sync';
import {AccessManager} from './account-access';
import {IdentityPicker} from './hunter-identity';
import {PrivacyRequests} from './privacy';
import {PageHeading} from './common';
export function AccountPage(){
 const account=useAccount();const {state,update,replace,storageError,storageKey}=useSystem();
 const [message,setMessage]=useState(''),[candidate,setCandidate]=useState<State|null>(null);
 const [backupName,setBackupName]=useState(''),[backupError,setBackupError]=useState(''),[acknowledged,setAcknowledged]=useState(false),[exportNotice,setExportNotice]=useState('');
 const selection=useRef(0);
 if(!account)return null;
 const comparison=candidate?([['Sessões',state.sessions.length,candidate.sessions.length],['Matérias',state.subjects.length,candidate.subjects.length],['Temas',state.contestSubjects.length,candidate.contestSubjects.length],['Microtemas',state.microtopics.length,candidate.microtopics.length],['Revisões',state.reviews.length,candidate.reviews.length],['Simulados',state.simulations.length,candidate.simulations.length],['Erros',state.errors.length,candidate.errors.length],['Notas e planos',state.entries.length,candidate.entries.length]] as const):[];
 const exportCurrent=()=>{try{downloadBackup(state,storageError?rawBackup(storageKey):undefined);setExportNotice('Download solicitado. Confira se o arquivo foi guardado no seu dispositivo.');setBackupError('');}catch{setBackupError('Não foi possível gerar a cópia. Tente novamente antes de importar.');}};
 return <><PageHeading eyebrow="IDENTIDADE DO CAÇADOR" title="Minha conta" description="Seu perfil, seus dados e seus acessos."/><div className="account-grid"><IdentityPicker/><div className="account-column"><section className="panel settings-panel account-profile"><h2><UserRound size={20}/>Perfil</h2><span className="account-role"><ShieldCheck size={15}/>{account.admin?'Administrador':'Caçador'}</span><label className="field">E-mail<input readOnly value={account.email}/></label><form className="form-stack" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);update(s=>{s.profile.name=String(data.get('name')).trim()||s.profile.name;},'Perfil atualizado.');}}><label className="field">Nome<input name="name" key={state.profile.name} defaultValue={state.profile.name} required maxLength={80}/></label><button className="btn secondary">Salvar perfil</button></form></section><AccountSecurity/></div><div className="account-column"><section className="panel settings-panel account-backup"><h2><Database size={20}/>Dados e backup</h2><div className={`account-sync-card ${account.problem?'has-warning':''}`}>{account.details}<p className="muted small">{account.lastSaved?`Último salvamento nesta sessão: ${account.lastSaved}`:'O estado da sincronização é conferido automaticamente.'}</p></div><p className="muted">Exporte uma cópia dos seus estudos antes de importar dados de outro dispositivo.</p><button className="btn secondary" onClick={exportCurrent}><Download size={17}/>Exportar backup</button>{exportNotice&&<p role="status" className="small muted">{exportNotice}</p>}<label className="btn secondary file-button"><Upload size={17}/>Selecionar backup<input type="file" accept=".json,application/json" aria-label="Selecionar backup para conferir" onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;const token=++selection.current;setCandidate(null);setAcknowledged(false);setBackupName('');setBackupError('');try{if(file.size>8000000)throw Error();const parsed=readImport(await file.text());if(token!==selection.current)return;setCandidate(parsed);setBackupName(file.name);}catch{if(token===selection.current)setBackupError('Selecione um backup JSON válido do System, com até 8 MB. Seus registros atuais não foram alterados.');}}}/></label>{backupError&&<p className="notice" role="alert">{backupError}</p>}{candidate&&<div className="account-import-preview"><h3>Conferir importação</h3><p className="backup-filename">Arquivo: <strong>{backupName}</strong></p><div className="backup-comparison" role="table" aria-label="Comparação entre seus dados atuais e o backup"><div role="row" className="backup-comparison-row"><span role="columnheader">Registros</span><span role="columnheader">Atuais</span><span role="columnheader">Arquivo</span></div>{comparison.map(([label,current,incoming])=><div role="row" className="backup-comparison-row" key={label}><span role="rowheader">{label}</span><span role="cell">{current}</span><span role="cell">{incoming}</span></div>)}</div><p className="small muted">As quantidades ajudam a conferir o arquivo; números iguais não garantem conteúdos iguais. Perfil, preferências e progresso também serão substituídos. Uma sessão em andamento no backup não será transferida.</p><p className="muted">A importação substitui os estudos atuais; não soma os dois históricos. Depois, os dados importados serão sincronizados com sua conta.</p><label className="backup-acknowledgement"><input type="checkbox" checked={acknowledged} onChange={e=>setAcknowledged(e.target.checked)}/><span>Guardei uma cópia dos meus dados atuais e entendi que eles serão substituídos.</span></label><div className="button-row"><button className="btn primary" disabled={!acknowledged||!!state.activeFocus||account.problem} onClick={()=>{if(!acknowledged||state.activeFocus||account.problem)return;if(window.confirm('Substituir seus estudos pelo arquivo selecionado?')){if(replace(candidate)){setCandidate(null);setAcknowledged(false);setBackupError('');setMessage('Backup importado neste dispositivo. Acompanhe o salvamento na conta acima.');}else setBackupError('Não foi possível guardar a importação. Seus dados e o arquivo selecionado foram mantidos. Confira o espaço disponível e tente novamente.');}}}>Confirmar importação</button><button className="btn secondary" onClick={()=>{selection.current++;setCandidate(null);setAcknowledged(false);setBackupError('');}}>Cancelar</button></div>{!!state.activeFocus&&<p>Conclua a sessão em andamento antes de importar.</p>}{account.problem&&<p>Resolva a pendência de sincronização antes de importar.</p>}</div>}</section><PrivacyRequests email={account.email}/></div>{account.admin&&<AccessManager userId={account.userId}/>}</div>{message&&<p className="account-message" role="status">{message}</p>}</>;
}

/** Keep password fields separate from profile edits and mount them only on request. */
function AccountSecurity(){
 const [open,setOpen]=useState(false),[password,setPassword]=useState(''),[confirm,setConfirm]=useState('');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const disclosure=useRef<HTMLDetailsElement>(null);
 const close=()=>{
  if(disclosure.current){
   disclosure.current.open=false;
   disclosure.current.querySelector('summary')?.focus();
  }
 };
 return <section className="panel settings-panel account-security" aria-labelledby="account-security-title">
  <h2 id="account-security-title"><KeyRound size={20} aria-hidden="true"/>Segurança</h2>
  <p className="muted">Abra a alteração de senha quando precisar atualizar seu acesso.</p>
  <details className="account-password" ref={disclosure} onToggle={event=>{
   const expanded=event.currentTarget.open;
   setOpen(expanded);
   if(!expanded){setPassword('');setConfirm('');setMessage('');}
  }}>
   <summary onClick={event=>{if(busy)event.preventDefault();}} aria-disabled={busy||undefined}>
    <span>Alterar senha</span><ChevronDown size={18} aria-hidden="true"/>
   </summary>
   {open&&<form className="form-stack" aria-label="Alterar senha" onSubmit={async event=>{
    event.preventDefault();
    if(password!==confirm){setMessage('As senhas precisam ser iguais.');return;}
    setBusy(true);setMessage('');
    try{
     const {error}=await cloudClient().auth.updateUser({password});
     if(error)throw error;
     setPassword('');setConfirm('');setMessage('Senha atualizada.');
    }catch{
     setMessage('Não foi possível alterar a senha. Entre novamente ou use a recuperação na tela de login.');
    }finally{setBusy(false);}
   }}>
    <label className="field">Nova senha<input type="password" autoComplete="new-password" minLength={10} required disabled={busy} value={password} onChange={event=>setPassword(event.target.value)}/></label>
    <label className="field">Confirme a senha<input type="password" autoComplete="new-password" minLength={10} required disabled={busy} value={confirm} onChange={event=>setConfirm(event.target.value)}/></label>
    <div className="account-password-actions">
     <button className="btn secondary" disabled={busy}>{busy?'Salvando…':'Atualizar senha'}</button>
     <button className="btn secondary" type="button" disabled={busy} onClick={close}>Cancelar</button>
    </div>
    <p className="small muted account-password-status" role="status" aria-live="polite">{message}</p>
   </form>}
  </details>
 </section>;
}
