import {enforceBudget,trafficAddress,budgetResponse} from '../_shared/abuse.js';
import {digest,equalHash,passwordAllowed,passwordHash,randomHex} from './crypto.js';
import {auditDate,controls} from './controls.js';
import {adminMfaError} from '../_shared/admin-mfa.js';
const origins=new Set(['https://thesystem.estudavel.chatgpt.site','https://www.estudavel.app']);
export function createSecurityHandler({admin,reauthenticate,now=()=>Date.now(),budgetSecret}){
 return async request=>{
  const origin=request.headers.get('origin')??'';
  const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff',...(origins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-admin-session','Access-Control-Allow-Methods':'POST, OPTIONS'}:{})};
  const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
  if(request.method==='OPTIONS')return new Response(null,{status:origins.has(origin)?204:403,headers});
  if(request.method!=='POST'||!origins.has(origin))return reply({error:'Origem não autorizada.'},403);
  try{
   if(!budgetSecret)return reply({error:'Serviço temporariamente indisponível.'},503);
   const ingress=await enforceBudget(admin,'security-ip',trafficAddress(request),budgetSecret);if(ingress)return budgetResponse(ingress,headers);
   const token=(request.headers.get('authorization')??'').replace(/^Bearer /i,'');
   if(!token||token.length>8192)return reply({error:'Entre na sua conta administrativa.'},401);
   const {data,error}=await admin.auth.getUser(token);
   if(error||!data?.user)return reply({error:'Entre novamente na sua conta.'},401);
   const user=data.user;
   const budget=await enforceBudget(admin,'security-user',user.id,budgetSecret);if(budget)return budgetResponse(budget,headers);
   const {data:member,error:memberError}=await admin.from('app_members').select('role,active,invitation_expires_at').eq('user_id',user.id).single();
   if(memberError||!member?.active||member.role!=='admin'||(member.invitation_expires_at&&Date.parse(member.invitation_expires_at)<=now()))return reply({error:'Acesso exclusivo da administração.'},403);
   // Decode session_id only after the Auth server has validated the JWT.
   let claims;try{claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{return reply({error:'Sessão inválida.'},401);}
   if(claims.sub!==user.id||typeof claims.session_id!=='string')return reply({error:'Sessão inválida.'},401);
   const mfaError=adminMfaError(user,token,now());if(mfaError)return reply({error:mfaError,mfaRequired:true},403);
   const binding=await digest(user.id+':'+claims.session_id);
   if(!request.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Solicitação inválida.'},400);
   const reader=request.body?.getReader();if(!reader)return reply({error:'Solicitação inválida.'},400);
   const parts=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return reply({error:'Solicitação grande demais.'},413);}parts.push(value);}
   const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
   let body;try{body=JSON.parse(new TextDecoder().decode(bytes));}catch{return reply({error:'Solicitação inválida.'},400);}
   if(!body||typeof body!=='object'||Array.isArray(body))return reply({error:'Solicitação inválida.'},400);
   const store=async(action,data={})=>{const r=await admin.rpc('admin_security_store',{p_user:user.id,p_action:action,p_data:data});if(r.error)throw Error('store');return r.data;};
   if(body.action==='status'){const status=await store('status');return reply({configured:status.configured});}
   if(body.action==='reset-password'){
    const recent=adminMfaError(user,token,now(),true);if(recent)return reply({error:recent,mfaRequired:true},403);
    const attempt=await store('attempt');if(!attempt.allowed)return reply({error:'Muitas tentativas. Aguarde 15 minutos.'},429);
    if(!attempt.password_hash)return reply({error:'Defina primeiro a senha da central.'},409);
    if(!passwordAllowed(body.password)||typeof body.currentPassword!=='string'||!body.currentPassword||body.password===body.currentPassword)return reply({error:'Use uma senha diferente da senha de entrada, com 14 a 128 caracteres.'},400);
    if(!await reauthenticate(user,body.currentPassword))return reply({error:'Não foi possível confirmar sua senha de entrada.'},401);
    const salt=randomHex(),hash=await passwordHash(body.password,salt);
    const result=await admin.rpc('admin_security_reset',{p_user:user.id,p_salt:salt,p_hash:hash});if(result.error)throw Error('reset');
    return reply({ok:true});
   }
   if(body.action==='setup'||body.action==='unlock'){
    const attempt=await store('attempt');
    if(!attempt.allowed)return reply({error:'Muitas tentativas. Aguarde 15 minutos antes de tentar novamente.'},429);
    if(body.action==='setup'){
     if(attempt.password_hash)return reply({error:'A senha administrativa já foi definida.'},409);
     if(!passwordAllowed(body.password)||typeof body.currentPassword!=='string'||!body.currentPassword||body.password===body.currentPassword)return reply({error:'Use uma senha administrativa diferente da sua senha de entrada, com 14 a 128 caracteres.'},400);
     if(!await reauthenticate(user,body.currentPassword))return reply({error:'Não foi possível confirmar sua senha de entrada.'},401);
     const salt=randomHex();await store('configure',{salt,passwordHash:await passwordHash(body.password,salt)});
    }else{
     if(!attempt.password_hash||!passwordAllowed(body.password))return reply({error:'Senha administrativa inválida.'},401);
     if(!equalHash(await passwordHash(body.password,attempt.salt),attempt.password_hash))return reply({error:'Senha administrativa inválida.'},401);
    }
    const session=randomHex();const result=await store('unlock',{sessionHash:await digest(session),binding});
    return reply({session,expiresAt:result.expires_at});
   }
   const session=request.headers.get('x-admin-session')??'';
   if(!/^[a-f0-9]{64}$/.test(session))return reply({error:'Desbloqueie a central para continuar.'},403);
   const access=await store('check',{sessionHash:await digest(session),binding});
   if(!access.allowed)return reply({error:'O acesso expirou. Desbloqueie a central novamente.'},403);
   if(body.action==='lock'){await store('lock');return reply({ok:true});}
   if(body.action==='overview'){const result=await admin.rpc('admin_security_diagnostics',{p_user:user.id});const diagnostics=result.error?{checkedAt:null,source:'database-catalog',checks:[],error:'Verificações do banco indisponíveis.'}:result.data;return reply({auditDate,controls,diagnostics,checkedAt:new Date(now()).toISOString(),expiresAt:access.expires_at,scope:'Consulta protegida por identidade administrativa e senha exclusiva; segundo fator exigido somente quando ativado na conta. Verificações atuais e auditoria histórica têm evidências separadas.'});}
   return reply({error:'Ação desconhecida.'},400);
  }catch{return reply({error:'Não foi possível consultar a central. Tente novamente.'},503);}
 };
}
