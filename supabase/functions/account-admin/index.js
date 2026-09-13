import { createClient } from 'npm:@supabase/supabase-js@2.116.0';
const origins=new Set(['https://the-system-awakened.estudavel.chatgpt.site','https://estudavel.vercel.app','https://system-ten-blue.vercel.app','https://system-estudavels-projects.vercel.app','https://system-git-migration-vercel-supabase-estudavels-projects.vercel.app']);
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(origins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}:{})};
 const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:origins.has(origin)?204:403,headers});
 if(req.method!=='POST'||!origins.has(origin))return reply({error:'Origem não autorizada.'},403);
 try{
  const admin=createClient(Deno.env.get('SUPABASE_URL'),Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
  const token=(req.headers.get('authorization')||'').replace(/^Bearer /i,'');
  const {data:{user},error:authError}=await admin.auth.getUser(token);
  if(authError||!user)return reply({error:'Entre novamente na sua conta.'},401);
  const {data:actor,error:memberError}=await admin.from('app_members').select('role,active').eq('user_id',user.id).single();
  if(memberError||!actor?.active)return reply({error:'Acesso não autorizado.'},403);
  const body=await req.json();
  if(body.action==='password-configured'){
   const {error}=await admin.auth.admin.updateUserById(user.id,{app_metadata:{...user.app_metadata,needs_password:false}});
   return error?reply({error:'Não foi possível finalizar o cadastro.'},500):reply({ok:true});
  }
  if(actor.role!=='admin')return reply({error:'Somente o administrador pode gerenciar acessos.'},403);
  if(body.action==='list'){
   const {data,error}=await admin.from('app_members').select('user_id,email,role,active,created_at').order('created_at');
   return error?reply({error:'Não foi possível carregar os acessos.'},500):reply({members:data});
  }
  if(body.action==='access'){
   if(body.userId===user.id||typeof body.active!=='boolean')return reply({error:'Não é possível alterar seu próprio acesso.'},400);
   const {data,error}=await admin.from('app_members').update({active:body.active}).eq('user_id',body.userId).eq('role','member').select('user_id');
   return error||!data?.length?reply({error:'Não foi possível alterar este acesso.'},400):reply({ok:true});
  }
  if(body.action==='invite'){
   const email=String(body.email||'').trim().toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return reply({error:'Informe um e-mail válido.'},400);
   const {data:existing,error:lookupError}=await admin.from('app_members').select('user_id').eq('email',email).maybeSingle();
   if(lookupError)return reply({error:'Não foi possível conferir o cadastro.'},500);
   if(existing)return reply({error:'Este e-mail já tem um acesso. Gerencie-o na lista.'},409);
   const {data,error}=await admin.auth.admin.generateLink({type:'invite',email});
   if(error||!data?.user||!data.properties?.hashed_token)return reply({error:'Não foi possível gerar o convite. Confira se o e-mail já está cadastrado.'},400);
   const {error:metadataError}=await admin.auth.admin.updateUserById(data.user.id,{app_metadata:{needs_password:true}});
   const {error:insertError}=await admin.from('app_members').insert({user_id:data.user.id,email,role:'member',active:true});
   if(insertError||metadataError)return reply({error:'O convite ficou incompleto. Contate o administrador antes de tentar novamente.'},500);
   // Token is shown only to the authenticated administrator for deliberate sharing.
   const link=new URL(origin);link.searchParams.set('invite_token',data.properties.hashed_token);
   return reply({link:link.href});
  }
  return reply({error:'Ação desconhecida.'},400);
 }catch{return reply({error:'Não foi possível concluir a solicitação.'},500);}
});
