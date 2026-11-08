import { createClient } from 'npm:@supabase/supabase-js@2.116.0';
import {invitationActions} from './invitations.js';
import {appendAccessEvent} from './audit.js';
import {adminMfaError,boundedJson} from '../_shared/admin-mfa.js';
const origins=new Set(['https://the-system-awakened.estudavel.chatgpt.site','https://estudavel.vercel.app','https://estudavel.app','https://www.estudavel.app','https://system-ten-blue.vercel.app','https://system-estudavels-projects.vercel.app','https://system-git-migration-vercel-supabase-estudavels-projects.vercel.app']);
// Canonical destination; also allow this URL in Supabase Auth settings.
const authRedirect='https://www.estudavel.app';
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff',...(origins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}:{})};
 const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:origins.has(origin)?204:403,headers});
 if(req.method!=='POST'||!origins.has(origin))return reply({error:'Origem não autorizada.'},403);
 let auditContext=null;
 const audit=async(admin,actor,body,outcome,result)=>{try{await appendAccessEvent(admin,actor,body,outcome,result);return true;}catch{console.error('Administrative history unavailable');return false;}};
 try{
  const admin=createClient(Deno.env.get('SUPABASE_URL'),Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
  const body=await boundedJson(req);
  if(body.action==='request-access'){
   const name=String(body.name||'').trim(),email=String(body.email||'').trim().toLowerCase();
   if(body.website)return reply({ok:true});
   if(!name||name.length>80||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return reply({error:'Informe seu nome e um e-mail válido.'},400);
   // Gateway-provided address is used only for throttling, never authorization.
   const address=(req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()||'unknown').slice(0,200);
   const signingKey=await crypto.subtle.importKey('raw',new TextEncoder().encode(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')), {name:'HMAC',hash:'SHA-256'},false,['sign']);
   const signed=await crypto.subtle.sign('HMAC',signingKey,new TextEncoder().encode('access-request:'+address));
   const fingerprint=Array.from(new Uint8Array(signed),b=>b.toString(16).padStart(2,'0')).join('');
   const limit=await admin.rpc('reserve_access_request',{p_fingerprint:fingerprint});
   if(limit.error||limit.data!==true)return reply({error:'Não foi possível registrar agora. Aguarde alguns minutos.'},429);
   const {error}=await admin.rpc('submit_access_request',{p_name:name,p_email:email});
   return error?reply({error:'Não foi possível registrar agora. Tente novamente em alguns minutos.'},429):reply({ok:true});
  }
  const token=(req.headers.get('authorization')||'').replace(/^Bearer /i,'');
  const {data:{user},error:authError}=await admin.auth.getUser(token);
  if(authError||!user)return reply({error:'Entre novamente na sua conta.'},401);
  const {data:actor,error:memberError}=await admin.from('app_members').select('role,active,invitation_expires_at').eq('user_id',user.id).single();
  if(memberError||!actor?.active||(actor.invitation_expires_at&&Date.parse(actor.invitation_expires_at)<=Date.now()))return reply({error:'Acesso não autorizado.'},403);
  if(body.action==='password-configured'){
   const {error:acceptError}=await admin.rpc('manage_invitation',{p_actor:user.id,p_action:'accept',p_data:{}});
   if(acceptError)return reply({error:acceptError.message},400);
   const {error}=await admin.auth.admin.updateUserById(user.id,{app_metadata:{...user.app_metadata,needs_password:false}});
   if(error)return reply({error:'Não foi possível finalizar o cadastro.'},500);
   const logged=await audit(admin,user.id,{action:'registration_complete',userId:user.id},'completed',{userId:user.id,email:user.email});
   return reply({ok:true,...(!logged?{auditWarning:true}:{})});
  }
  if(body.action==='first-access'){
   if(user.app_metadata?.needs_password===true)return reply({error:'Conclua o cadastro antes de entrar.'},403);
   const {data,error}=await admin.from('app_members').update({first_access_at:new Date().toISOString()}).eq('user_id',user.id).is('first_access_at',null).select('user_id,email');
   if(error)return reply({error:'Não foi possível registrar o acesso.'},500);
   if(data?.length)await audit(admin,user.id,{action:'first_access',userId:user.id},'completed',{userId:user.id,email:user.email});
   return reply({ok:true});
  }
  if(actor.role!=='admin')return reply({error:'Somente o administrador pode gerenciar acessos.'},403);
  const mfaError=adminMfaError(user,token);if(mfaError)return reply({error:mfaError,mfaRequired:true},403);
  auditContext={admin,actor:user.id,body};
  if(body.action==='access-history'){
   const offset=Number(body.offset??0);
   if(!Number.isSafeInteger(offset)||offset<0||offset>10000)return reply({error:'Página inválida.'},400);
   const {data,error}=await admin.from('access_events').select('id,actor_id,subject_user_id,subject_email,request_id,invitation_id,action,outcome,detail,created_at').order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+99);
   return error?reply({error:'Não foi possível carregar o histórico.'},500):reply({events:data,hasMore:data.length===100});
  }
  const invitationResult=await invitationActions(admin,user.id,body,authRedirect);
  if(invitationResult){const logged=await audit(admin,user.id,body,invitationResult.emailSent?'email_requested':invitationResult.link?'link_generated':'completed',invitationResult);return reply({...invitationResult,...(!logged?{auditWarning:true}:{})});}
  if(body.action==='list'){
   const {data,error}=await admin.from('app_members').select('user_id,email,role,active,created_at').order('created_at');
   return error?reply({error:'Não foi possível carregar os acessos.'},500):reply({members:data});
  }
  if(body.action==='access'){
   if(body.userId===user.id||typeof body.active!=='boolean')return reply({error:'Não é possível alterar seu próprio acesso.'},400);
   const {data:invitation,error:invitationError}=await admin.from('account_invitations').select('status').eq('user_id',body.userId).maybeSingle();
   if(invitationError||(invitation&&invitation.status!=='accepted'))return reply({error:'Gerencie este acesso pela lista de convites.'},400);
   const {data,error}=await admin.from('app_members').update({active:body.active}).eq('user_id',body.userId).eq('role','member').select('user_id,email');
   if(error||!data?.length)return reply({error:'Não foi possível alterar este acesso.'},400);
   const logged=await audit(admin,user.id,body,'completed',{userId:data[0].user_id,email:data[0].email});
   return reply({ok:true,...(!logged?{auditWarning:true}:{})});
  }
  return reply({error:'Ação desconhecida.'},400);
 }catch{if(auditContext)await audit(auditContext.admin,auditContext.actor,auditContext.body,'failed',{});return reply({error:'Não foi possível concluir a solicitação. Confira os dados e tente novamente.'},400);}
});
