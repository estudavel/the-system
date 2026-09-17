import { createClient } from 'npm:@supabase/supabase-js@2.116.0';
import {invitationActions} from './invitations.js';
const origins=new Set(['https://the-system-awakened.estudavel.chatgpt.site','https://estudavel.vercel.app','https://estudavel.app','https://www.estudavel.app','https://system-ten-blue.vercel.app','https://system-estudavels-projects.vercel.app','https://system-git-migration-vercel-supabase-estudavels-projects.vercel.app']);
// Canonical destination; also allow this URL in Supabase Auth settings.
const authRedirect='https://www.estudavel.app';
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(origins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}:{})};
 const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:origins.has(origin)?204:403,headers});
 if(req.method!=='POST'||!origins.has(origin))return reply({error:'Origem não autorizada.'},403);
 try{
  const admin=createClient(Deno.env.get('SUPABASE_URL'),Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
  const raw=await req.text();if(raw.length>4096)return reply({error:'Solicitação inválida.'},400);
  const body=JSON.parse(raw);
  if(body.action==='request-access'){
   const name=String(body.name||'').trim(),email=String(body.email||'').trim().toLowerCase();
   if(body.website)return reply({ok:true});
   if(!name||name.length>80||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return reply({error:'Informe seu nome e um e-mail válido.'},400);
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
   return error?reply({error:'Não foi possível finalizar o cadastro.'},500):reply({ok:true});
  }
  if(actor.role!=='admin')return reply({error:'Somente o administrador pode gerenciar acessos.'},403);
  const invitationResult=await invitationActions(admin,user.id,body,authRedirect);
  if(invitationResult)return reply(invitationResult);
  if(body.action==='list'){
   const {data,error}=await admin.from('app_members').select('user_id,email,role,active,created_at').order('created_at');
   return error?reply({error:'Não foi possível carregar os acessos.'},500):reply({members:data});
  }
  if(body.action==='access'){
   if(body.userId===user.id||typeof body.active!=='boolean')return reply({error:'Não é possível alterar seu próprio acesso.'},400);
   const {data:invitation,error:invitationError}=await admin.from('account_invitations').select('status').eq('user_id',body.userId).maybeSingle();
   if(invitationError||(invitation&&invitation.status!=='accepted'))return reply({error:'Gerencie este acesso pela lista de convites.'},400);
   const {data,error}=await admin.from('app_members').update({active:body.active}).eq('user_id',body.userId).eq('role','member').select('user_id');
   return error||!data?.length?reply({error:'Não foi possível alterar este acesso.'},400):reply({ok:true});
  }
  return reply({error:'Ação desconhecida.'},400);
 }catch(error){return reply({error:error instanceof Error?error.message:'Não foi possível concluir a solicitação.'},400);}
});
