'use client';
import {useRef,useState} from 'react';
import {KeyRound,Mail,X} from 'lucide-react';
import {Dialog,DialogClose,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {cloudClient} from '@/lib/cloud/client';

type Feedback={kind:'success'|'error';text:string}|null;

export function AccountPasswordDialog({email}:{email:string}){
 const [open,setOpen]=useState(false),[mode,setMode]=useState('change');
 const [password,setPassword]=useState(''),[confirmation,setConfirmation]=useState('');
 const [busy,setBusy]=useState(false),[recoverySent,setRecoverySent]=useState(false),[feedback,setFeedback]=useState<Feedback>(null);
 const pending=useRef(false);
 const clearFields=()=>{setPassword('');setConfirmation('');setFeedback(null);};
 const changeOpen=(next:boolean)=>{
  if(pending.current)return;
  clearFields();setRecoverySent(false);setMode('change');setOpen(next);
 };
 const sendRecovery=async()=>{
  if(pending.current||recoverySent||!email.trim())return;
  pending.current=true;setBusy(true);setFeedback(null);
  try{
   const {error}=await cloudClient().auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/?account=1`});
   if(error)throw error;
   setRecoverySent(true);
   setFeedback({kind:'success',text:'Solicitação enviada. Confira sua caixa de entrada e a pasta de spam para continuar.'});
  }catch{
   setFeedback({kind:'error',text:'Não foi possível solicitar o link. Aguarde um pouco e tente novamente.'});
  }finally{pending.current=false;setBusy(false);}
 };
 return <Dialog open={open} onOpenChange={changeOpen}>
  <DialogTrigger asChild><button className="btn secondary account-password-trigger" type="button"><KeyRound size={17} aria-hidden="true"/>Trocar / Esqueci minha senha</button></DialogTrigger>
  <DialogContent className="system-modal account-password-modal" showCloseButton={false}>
   <DialogClose className="account-password-close" aria-label="Fechar" disabled={busy}><X size={18} aria-hidden="true"/></DialogClose>
   <DialogHeader><DialogTitle>Trocar ou recuperar senha</DialogTitle><DialogDescription>Atualize sua senha ou solicite um link de recuperação por e-mail.</DialogDescription></DialogHeader>
   <Tabs className="account-password-tabs" value={mode} onValueChange={value=>{
    if(pending.current)return;
    clearFields();setMode(value);
   }}>
    <TabsList aria-label="Opções de senha"><TabsTrigger value="change" disabled={busy}>Trocar senha</TabsTrigger><TabsTrigger value="recover" disabled={busy}>Esqueci minha senha</TabsTrigger></TabsList>
    <TabsContent value="change">
     <form className="form-stack" aria-label="Trocar senha" onSubmit={async event=>{
      event.preventDefault();
      if(pending.current)return;
      if(password.length<10){setFeedback({kind:'error',text:'Use pelo menos 10 caracteres na nova senha.'});return;}
      if(password!==confirmation){setFeedback({kind:'error',text:'As senhas precisam ser iguais.'});return;}
      pending.current=true;setBusy(true);setFeedback(null);
      try{
       const {error}=await cloudClient().auth.updateUser({password});
       if(error)throw error;
       setPassword('');setConfirmation('');setFeedback({kind:'success',text:'Senha atualizada.'});
      }catch{
       setFeedback({kind:'error',text:'Não foi possível alterar a senha. Entre novamente ou solicite um link na opção Esqueci minha senha.'});
      }finally{pending.current=false;setBusy(false);}
     }}>
      <label className="field">Nova senha<input type="password" autoComplete="new-password" minLength={10} required disabled={busy} value={password} onChange={event=>setPassword(event.target.value)} aria-describedby="account-password-hint"/></label>
      <p className="muted small" id="account-password-hint">Use pelo menos 10 caracteres.</p>
      <label className="field">Confirme a senha<input type="password" autoComplete="new-password" minLength={10} required disabled={busy} value={confirmation} onChange={event=>setConfirmation(event.target.value)}/></label>
      <button className="btn primary" disabled={busy}>{busy?'Salvando…':'Atualizar senha'}</button>
     </form>
    </TabsContent>
    <TabsContent value="recover" className="account-password-recovery">
     <p className="muted">Solicite um link para o e-mail da sua conta:</p>
     <p className="account-password-email">{email}</p>
     <button className="btn primary" type="button" disabled={busy||recoverySent||!email.trim()} onClick={sendRecovery}><Mail size={17} aria-hidden="true"/>{busy?'Solicitando…':recoverySent?'Link solicitado':'Enviar link de recuperação'}</button>
     {recoverySent&&!feedback&&<p className="muted small">Confira sua caixa de entrada e a pasta de spam.</p>}
    </TabsContent>
   </Tabs>
   {feedback&&<p className={`account-password-feedback ${feedback.kind==='error'?'notice':''}`} role={feedback.kind==='error'?'alert':'status'}>{feedback.text}</p>}
   <button className="btn secondary" type="button" disabled={busy} onClick={()=>changeOpen(false)}>Fechar</button>
  </DialogContent>
 </Dialog>;
}
