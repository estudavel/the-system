import { createClient } from 'npm:@supabase/supabase-js@2.116.0';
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
  const {data:actor,error:memberError}=await admin.from('app_members').select('role,active').eq('user_id',user.id).single();
  if(memberError||!actor?.active)return reply({error:'Acesso não autorizado.'},403);
  if(body.action==='password-configured'){
   const {error}=await admin.auth.admin.updateUserById(user.id,{app_metadata:{...user.app_metadata,needs_password:false}});
   return error?reply({error:'Não foi possível finalizar o cadastro.'},500):reply({ok:true});
  }
  if(actor.role!=='admin')return reply({error:'Somente o administrador pode gerenciar acessos.'},403);
  if(body.action==='requests'){
   const {data,error}=await admin.from('access_requests').select('id,name,email,status,created_at,reviewed_at,invitation_method').order('created_at',{ascending:false}).limit(200);
   return error?reply({error:'Não foi possível carregar as solicitações.'},500):reply({requests:data});
  }
  if(body.action==='decline-request'){
   const {data,error}=await admin.from('access_requests').update({status:'declined',reviewed_at:new Date().toISOString(),reviewed_by:user.id}).eq('id',body.requestId).eq('status','pending').select('id');
   return error||!data?.length?reply({error:'Este pedido já foi analisado. Atualize a lista.'},409):reply({ok:true});
  }
  if(body.action==='approve-request'){
   const method=body.method==='link'?'link':'email';
   const {data:claimed,error:claimError}=await admin.from('access_requests').update({status:'processing'}).eq('id',body.requestId).eq('status','pending').select('id,email,name');
   if(claimError||!claimed?.length)return reply({error:'Este pedido já foi analisado ou está em processamento. Atualize a lista.'},409);
   const request=claimed[0];let finished=false;
   try{
    const {data:existing,error:lookupError}=await admin.from('app_members').select('user_id').eq('email',request.email).maybeSingle();
    if(lookupError)throw Error('Não foi possível conferir o cadastro.');
    if(existing)throw Error('Este e-mail já tem uma conta. Gerencie o acesso na lista de usuários.');
    const result=method==='email'?await admin.auth.admin.inviteUserByEmail(request.email,{redirectTo:authRedirect,data:{name:request.name}}):await admin.auth.admin.generateLink({type:'invite',email:request.email,options:{redirectTo:authRedirect,data:{name:request.name}}});
    if(result.error||!result.data?.user)throw Error(method==='email'?'O e-mail não foi enviado. O pedido continua pendente. Confira o serviço de e-mail ou use “Aprovar e copiar convite”.':'Não foi possível gerar o convite. Confira se o e-mail já está cadastrado.');
    const invite=result.data;
    const {error:metadataError}=await admin.auth.admin.updateUserById(invite.user.id,{app_metadata:{...invite.user.app_metadata,needs_password:true}});
    if(metadataError)throw Error('O convite foi iniciado, mas a configuração da conta falhou. Tente novamente ou confira o cadastro no Supabase.');
    const {error:memberError}=await admin.from('app_members').insert({user_id:invite.user.id,email:request.email,role:'member',active:true});
    if(memberError)throw Error('O convite foi iniciado, mas o acesso não foi ativado. Confira o cadastro antes de reenviar.');
    const {error:finishError}=await admin.from('access_requests').update({status:'approved',reviewed_at:new Date().toISOString(),reviewed_by:user.id,invitation_method:method}).eq('id',request.id);
    if(finishError)throw Error('A conta foi criada, mas não foi possível atualizar o pedido. Confira a lista de usuários.');
    finished=true;
    if(method==='email')return reply({ok:true,emailSent:true});
    if(!invite.properties?.hashed_token)throw Error('Conta aprovada, mas não foi possível obter o link. Confira o cadastro.');
    const link=new URL(authRedirect);link.searchParams.set('invite_token',invite.properties.hashed_token);
    return reply({ok:true,link:link.href,email:request.email});
   }catch(error){return reply({error:error.message||'Não foi possível aprovar este pedido.'},400);}
   finally{if(!finished)await admin.from('access_requests').update({status:'pending'}).eq('id',request.id).eq('status','processing');}
  }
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
   const {data,error}=await admin.auth.admin.generateLink({type:'invite',email,options:{redirectTo:authRedirect}});
   if(error||!data?.user||!data.properties?.hashed_token)return reply({error:'Não foi possível gerar o convite. Confira se o e-mail já está cadastrado.'},400);
   const {error:metadataError}=await admin.auth.admin.updateUserById(data.user.id,{app_metadata:{needs_password:true}});
   const {error:insertError}=await admin.from('app_members').insert({user_id:data.user.id,email,role:'member',active:true});
   if(insertError||metadataError)return reply({error:'O convite ficou incompleto. Contate o administrador antes de tentar novamente.'},500);
   // Token is shown only to the authenticated administrator for deliberate sharing.
   const link=new URL(authRedirect);link.searchParams.set('invite_token',data.properties.hashed_token);
   return reply({link:link.href});
  }
  return reply({error:'Ação desconhecida.'},400);
 }catch{return reply({error:'Não foi possível concluir a solicitação.'},500);}
});
