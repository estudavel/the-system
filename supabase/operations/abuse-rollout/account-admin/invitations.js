// Service-only operations. The entrypoint verifies the actor before calling this module.
export async function invitationActions(admin,actor,body,redirect){
 const check=result=>{if(result.error)throw Error(result.error.message||'Não foi possível salvar.');return result.data;};
 const change=async(action,data)=>check(await admin.rpc('manage_invitation',{p_actor:actor,p_action:action,p_data:data}));
 const one=async(id)=>check(await admin.from('account_invitations').select('*').eq('id',id).single());
 const validEmail=email=>typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
 const strings=()=>{if(typeof body.name==='string'&&body.name.length>80||typeof body.note==='string'&&body.note.length>2000)throw Error('Nome ou observação muito longos.');};
 async function issue(row,method,hours){
  const held=await change('reserve',{id:row.id,version:row.version,hours});
  try{
   let authUser;
   if(held.user_id){authUser=check(await admin.auth.admin.getUserById(held.user_id))?.user;if(!authUser)throw Error('Conta vinculada indisponível.');if(authUser.app_metadata?.needs_password!==true)throw Error('A conta já concluiu o cadastro. Atualize o painel.');}
   // Recovery is only used for invitees who verified email but did not finish their password.
   const confirmed=!!authUser?.email_confirmed_at;
   const type=confirmed?'recovery':'invite';
   let generated;
   if(method==='email'){
    if(confirmed){check(await admin.auth.resetPasswordForEmail(held.email,{redirectTo:redirect}));generated={user:authUser};}
    else generated=check(await admin.auth.admin.inviteUserByEmail(held.email,{redirectTo:redirect,data:{name:held.name}}));
   }else generated=check(await admin.auth.admin.generateLink({type,email:held.email,options:{redirectTo:redirect,data:{name:held.name}}}));
   if(!generated?.user)throw Error('O serviço não confirmou a criação do convite.');
   await change('bind',{id:held.id,lockId:held.lock_id,userId:generated.user.id});
   check(await admin.auth.admin.updateUserById(generated.user.id,{app_metadata:{...generated.user.app_metadata,needs_password:true}}));
   let link;
   if(method==='link'){
    if(!generated.properties?.hashed_token)throw Error('Não foi possível obter o link.');
    if(type==='recovery')link=generated.properties.action_link;
    else{const url=new URL(redirect);url.searchParams.set('invite_token',generated.properties.hashed_token);link=url.href;}
    if(!link)throw Error('Não foi possível obter o link.');
   }
   await change('finish',{id:held.id,lockId:held.lock_id,method});
   return {ok:true,email:held.email,userId:held.user_id,invitationId:held.id,requestId:held.request_id,emailSent:method==='email',...(link?{link}:{})};
  }catch(error){
   await change('fail',{id:held.id,lockId:held.lock_id,error:'Não concluído. Confira o envio antes de tentar novamente.'}).catch(()=>{});
   throw Error('Convite não concluído. O acesso permanece bloqueado. Confira o e-mail ou gere um novo link após 60 segundos.');
  }
 }
 strings();
 if(body.action==='access-overview'){
  // Explicit pagination avoids quietly hiding records past the API's default limit.
  const all=async(table)=>{let rows=[];for(let from=0;;from+=500){const part=check(await admin.from(table).select('*').order('created_at',{ascending:false}).range(from,from+499));rows.push(...part);if(part.length<500)return rows;if(rows.length>=10000)throw Error('A lista excede o limite do painel. Contate o suporte.');}};
  const [requests,invitations,members]=await Promise.all([all('access_requests'),all('account_invitations'),all('app_members')]);
  // Only return the one confirmation timestamp needed for the admin journey.
  const identities=new Map();
  const awaiting=invitations.filter(i=>i.user_id&&i.status==='pending');
  for(let offset=0;offset<awaiting.length;offset+=8){
   await Promise.all(awaiting.slice(offset,offset+8).map(async i=>{
    const {data,error}=await admin.auth.admin.getUserById(i.user_id);
    if(!error&&data?.user)identities.set(i.id,data.user.email_confirmed_at??null);
   }));
  }
  return {requests,invitations:invitations.map(({lock_id,...row})=>({...row,email_confirmed_at:identities.get(row.id)??null})),members};
 }
 if(body.action==='requests')return {requests:check(await admin.from('access_requests').select('id,name,email,status,created_at,reviewed_at,invitation_method').order('created_at',{ascending:false}).limit(200))};
 if(body.action==='revoke-archive-invitation'){const revoked=await change('revoke',{id:body.id,version:body.version});return {invitation:await change('archive',{id:revoked.id,version:revoked.version})};}
 if(body.action==='invite'||body.action==='approve-request'){
  let email=String(body.email||'').trim().toLowerCase(),name=String(body.name||'').trim(),note=String(body.note||'');
  if(body.action==='approve-request'){const request=check(await admin.from('access_requests').select('*').eq('id',body.requestId).single());email=request.email;name=request.name;note=request.admin_note;}
  if(!validEmail(email))throw Error('Informe um e-mail válido.');
  const hours=Number(body.hours??24);if(!Number.isInteger(hours)||hours<1||hours>24)throw Error('Validade: escolha de 1 a 24 horas.');
  const row=await change('create',{email,name,note,...(body.requestId?{requestId:body.requestId}:{})});
  return issue(row,body.method==='email'?'email':'link',hours);
 }
 if(body.action==='resend-invitation')return issue(await one(body.id),body.method==='link'?'link':'email',Number(body.hours??24));
 if(body.action==='edit-invitation')return {invitation:await change('edit',{id:body.id,version:body.version,name:body.name,note:body.note,expiresAt:body.expiresAt})};
 if(body.action==='revoke-invitation'||body.action==='archive-invitation')return {invitation:await change(body.action==='revoke-invitation'?'revoke':'archive',{id:body.id,version:body.version})};
 if(body.action==='replace-invitation-email'){
  const email=String(body.email||'').trim().toLowerCase();if(!validEmail(email))throw Error('Informe um e-mail válido.');
  const row=await one(body.id);if(row.email===email)throw Error('Informe o e-mail corrigido.');
  for(const table of ['app_members','account_invitations','access_requests']){const found=check(await admin.from(table).select('email').eq('email',email).maybeSingle());if(found)throw Error('O e-mail corrigido já tem conta, convite ou solicitação. Localize-o antes de alterar.');}
  const revoked=await change('revoke',{id:row.id,version:body.version});
  const fresh=await change('create',{email,name:body.name??revoked.name,note:body.note??revoked.admin_note});
  return issue(fresh,body.method==='email'?'email':'link',Number(body.hours??24));
 }
 if(['archive-request','edit-request','decline-request'].includes(body.action)){
  const patch=body.action==='archive-request'?{archived_at:new Date().toISOString()}:body.action==='decline-request'?{status:'declined',reviewed_at:new Date().toISOString(),reviewed_by:actor}:{name:body.name,admin_note:body.note};
  const query=admin.from('access_requests').update(patch).eq('id',body.requestId);
  const rows=check(await (body.action==='decline-request'?query.eq('status','pending'):query.neq('status','processing')).select('id'));
  if(!rows.length)throw Error('Pedido alterado por outra operação. Atualize a lista.');return {ok:true,requestId:body.requestId};
 }
 return null;
}

