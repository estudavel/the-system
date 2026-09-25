export type Invitation={id:string;user_id:string|null;request_id:string|null;email:string;name:string;admin_note:string;status:'pending'|'processing'|'accepted'|'revoked'|'failed';method:'link'|'email';created_at:string;expires_at:string|null;accepted_at:string|null;last_sent_at:string|null;last_attempt_at:string|null;archived_at:string|null;revoked_at:string|null;version:number;last_error?:string|null;email_confirmed_at?:string|null};
export type AccessRequest={id:string;name:string;email:string;status:string;created_at:string;admin_note:string;archived_at:string|null};
export type AccessMember={user_id:string;email:string;role:string;active:boolean;created_at:string;first_access_at?:string|null};
export type AccessEvent={id:string;actor_id:string|null;subject_user_id:string|null;subject_email:string;request_id:string|null;invitation_id:string|null;action:string;outcome:'completed'|'email_requested'|'link_generated'|'failed';detail:string;created_at:string};
export function invitationStatus(row:Invitation,now=Date.now()){return row.status==='pending'&&row.expires_at&&Date.parse(row.expires_at)<=now?'expired':row.status;}
export const accessLabels:Record<string,string>={pending:'Convite pendente',processing:'Em processamento',accepted:'Cadastro concluído',revoked:'Convite revogado',failed:'Envio não concluído',expired:'Convite expirado',request:'Solicitou acesso',declined:'Pedido recusado',archived:'Arquivado',active:'Acesso ativo',suspended:'Acesso suspenso'};
export function matchesAccess(row:{name?:string;email:string;created_at:string},query:string,from:string,to:string){const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const date=new Date(row.created_at);const day=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;return normal(`${row.name??''} ${row.email}`).includes(normal(query.trim()))&&(!from||day>=from)&&(!to||day<=to);}
export function resendWait(row:Invitation,now=Date.now()){return Math.max(0,Math.ceil((Date.parse(row.last_attempt_at??'')+60000-now)/1000))||0;}
export function invitationJourney(invitation:Invitation,member?:AccessMember){
 const ended=invitation.status==='revoked'||invitation.status==='failed';
 const awaiting=invitation.status==='pending'&&!!invitation.last_sent_at;
 return [
  {label:'Convite criado',date:invitation.created_at,state:'done'},
  {label:invitation.method==='email'?'Envio do e-mail solicitado':'Link gerado',date:invitation.last_sent_at,state:invitation.last_sent_at?'done':ended?'attention':'waiting'},
  {label:'E-mail confirmado',date:invitation.email_confirmed_at??null,state:invitation.email_confirmed_at||invitation.status==='accepted'?'done':awaiting?'waiting':ended?'attention':'waiting'},
  {label:'Cadastro concluído',date:invitation.accepted_at,state:invitation.status==='accepted'?'done':ended?'attention':'waiting'},
  {label:'Primeiro acesso registrado',date:member?.first_access_at??null,state:member?.first_access_at?'done':'waiting'}
 ] as const;
}
export const accessActionLabels:Record<string,string>={invite:'Convite criado', 'approve-request':'Solicitação aprovada','resend-invitation':'Convite renovado','edit-invitation':'Convite editado','replace-invitation-email':'E-mail do convite corrigido','revoke-invitation':'Convite revogado','archive-invitation':'Convite arquivado','revoke-archive-invitation':'Convite revogado e arquivado','edit-request':'Solicitação editada','archive-request':'Solicitação arquivada','decline-request':'Solicitação recusada',access:'Acesso alterado',registration_complete:'Cadastro concluído',first_access:'Primeiro acesso registrado'};
export function accessNeedsAttention(invitation:Invitation,now=Date.now()){const status=invitationStatus(invitation,now);return !invitation.archived_at&&(status==='failed'||status==='expired'||status==='processing'&&now-Date.parse(invitation.last_attempt_at??invitation.created_at)>5*60000);}
export type AccessPreferences={tab:'requests'|'pending'|'users'|'archived'|'history';query:string;status:string;from:string;to:string;order:'newest'|'oldest';hideCompleted:boolean;attentionOnly:boolean};
export const defaultAccessPreferences:AccessPreferences={tab:'requests',query:'',status:'all',from:'',to:'',order:'newest',hideCompleted:false,attentionOnly:false};
export function parseAccessPreferences(value:unknown):AccessPreferences{
 if(!value||typeof value!=='object')return {...defaultAccessPreferences};
 const p=value as Record<string,unknown>;
 const date=(x:unknown)=>typeof x==='string'&&(/^\d{4}-\d{2}-\d{2}$/.test(x)||x==='')?x:'';
 return {tab:['requests','pending','users','archived','history'].includes(String(p.tab))?p.tab as AccessPreferences['tab']:'requests',query:typeof p.query==='string'?p.query.slice(0,120):'',status:typeof p.status==='string'&&p.status.length<32?p.status:'all',from:date(p.from),to:date(p.to),order:p.order==='oldest'?'oldest':'newest',hideCompleted:p.hideCompleted===true,attentionOnly:p.attentionOnly===true};
}
