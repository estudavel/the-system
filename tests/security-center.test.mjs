import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createSecurityHandler} from '../supabase/functions/security-center/handler.js';
import {digest,passwordHash,randomHex,equalHash} from '../supabase/functions/security-center/crypto.js';
const adminId='11111111-1111-4111-8111-111111111111';
const otherId='22222222-2222-4222-8222-222222222222';
const jwt=id=>'e30.'+Buffer.from(JSON.stringify({sub:id,session_id:'synthetic-session',aal:'aal2',amr:[{method:'totp',timestamp:Math.floor(Date.now()/1000)}]})).toString('base64url')+'.synthetic';
async function fixture(){
 const db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create table public.app_members(user_id uuid primary key,role text,active boolean,invitation_expires_at timestamptz);grant select on public.app_members to service_role;insert into auth.users values('${adminId}'),('${otherId}');insert into public.app_members values('${adminId}','admin',true,null),('${otherId}','member',true,null);`);
 await db.exec(await readFile('supabase/migrations/20261105205306_admin_security_center.sql','utf8'));
 await db.exec(`create table public.access_events(actor_id uuid,subject_user_id uuid,action text,outcome text,detail text);grant insert,select on public.access_events to service_role;`);
 const hardening=await readFile('supabase/migrations/20261107214135_security_hardening.sql','utf8');await db.exec(hardening.slice(hardening.indexOf('create function public.admin_security_reset'),hardening.indexOf('create function public.admin_security_diagnostics')));
 let user={id:adminId,email:'synthetic@example.test',factors:[{factor_type:'totp',status:'verified'}]},membership={role:'admin',active:true};
 const service={auth:{getUser:async()=>({data:{user},error:null})},from:()=>{const q={select:()=>q,eq:()=>q,single:async()=>({data:membership,error:null})};return q;},rpc:async(name,args)=>{if(name==='reserve_abuse_budget')return {data:0,error:null};try{await db.exec('set role service_role');const result=name==='admin_security_reset'?await db.query('select public.admin_security_reset($1,$2,$3) as result',[args.p_user,args.p_salt,args.p_hash]):await db.query(`select public.${name}($1,$2,$3::jsonb) as result`,[args.p_user,args.p_action,JSON.stringify(args.p_data)]);return{data:result.rows[0].result,error:null};}catch(error){return{error};}finally{await db.exec('reset role');}}};
 const handler=createSecurityHandler({admin:service,budgetSecret:'synthetic-key',reauthenticate:async(_,p)=>p==='synthetic-current-password'});
 const request=(action,extra={},session='',token=jwt(adminId),origin='https://thesystem.estudavel.chatgpt.site')=>handler(new Request('https://example.test',{method:'POST',headers:{origin,authorization:'Bearer '+token,'content-type':'application/json','x-admin-session':session},body:JSON.stringify({action,...extra})}));
 return{db,request,identity:u=>user=u,membership:m=>membership=m,close:()=>db.close()};
}
test('service-only credential store is closed to anonymous and authenticated roles',async()=>{const f=await fixture();try{for(const role of ['anon','authenticated']){await f.db.exec('set role '+role);await assert.rejects(f.db.query("select public.admin_security_store($1,'status','{}')",[adminId]),{code:'42501'});await assert.rejects(f.db.query('select * from private.admin_security_credentials'),{code:'42501'});await f.db.exec('reset role');}}finally{await f.close();}});
test('server rejects missing identity, member, inactive admin, spoofed body and untrusted origin',async()=>{const f=await fixture();try{f.identity(null);assert.equal((await f.request('status')).status,401);f.identity({id:adminId});f.membership({role:'member',active:true});assert.equal((await f.request('status',{role:'admin'})).status,403);f.membership({role:'admin',active:false});assert.equal((await f.request('status')).status,403);f.membership({role:'admin',active:true});assert.equal((await f.request('status',{},'',jwt(otherId))).status,401);assert.equal((await f.request('status',{},'',jwt(adminId),'https://untrusted.example.test')).status,403);}finally{await f.close();}});
test('setup reauthenticates, hashes secret, guards data, binds session and invalidates lock/expiry',async()=>{const f=await fixture();try{
 assert.deepEqual(await (await f.request('status')).json(),{configured:false});assert.equal((await f.request('overview')).status,403);
 assert.equal((await f.request('setup',{currentPassword:'wrong',password:'synthetic-administrative-secret'})).status,401);
 const setup=await f.request('setup',{currentPassword:'synthetic-current-password',password:'synthetic-administrative-secret'});assert.equal(setup.status,200);const result=await setup.json();assert.match(result.session,/^[a-f0-9]{64}$/);
 const row=(await f.db.query('select * from private.admin_security_credentials')).rows[0];assert.notEqual(row.password_hash,'synthetic-administrative-secret');assert.notEqual(row.session_hash,result.session);assert.equal(row.session_hash,await digest(result.session));
 const overview=await f.request('overview',{},result.session);assert.equal(overview.status,200);assert.equal((await overview.json()).controls.length,12);
 const differentJwt='e30.'+Buffer.from(JSON.stringify({sub:adminId,session_id:'other-session'})).toString('base64url')+'.synthetic';assert.equal((await f.request('overview',{},result.session,differentJwt)).status,403);
 assert.equal((await f.request('lock',{},result.session)).status,200);assert.equal((await f.request('overview',{},result.session)).status,403);
 assert.equal((await f.request('unlock',{password:'wrong-password-long'})).status,401);
 const opened=await (await f.request('unlock',{password:'synthetic-administrative-secret'})).json();assert.ok(opened.session);
 await f.db.exec("update private.admin_security_credentials set session_expires_at=now()-interval '1 second'");assert.equal((await f.request('overview',{},opened.session)).status,403);
 }finally{await f.close();}});
test('five attempts are limited persistently and membership revocation closes a valid handle',async()=>{const f=await fixture();try{
 for(let i=0;i<5;i++)assert.equal((await f.request('setup',{currentPassword:'wrong',password:'synthetic-administrative-secret'})).status,401);
 assert.equal((await f.request('setup',{currentPassword:'synthetic-current-password',password:'synthetic-administrative-secret'})).status,429);
 await f.db.exec("update private.admin_security_credentials set window_started=now()-interval '16 minutes'");const setup=await (await f.request('setup',{currentPassword:'synthetic-current-password',password:'synthetic-administrative-secret'})).json();assert.ok(setup.session);
 await f.db.exec("update public.app_members set active=false where user_id='"+adminId+"'");assert.equal((await f.request('overview',{},setup.session)).status,503);
 }finally{await f.close();}});
test('password hashing uses a unique salt and fixed-length comparison',async()=>{const salt=randomHex(),a=await passwordHash('synthetic-administrative-secret',salt);assert.equal(equalHash(a,a),true);assert.equal(equalHash(a,await passwordHash('wrong-administrative-secret',salt)),false);assert.notEqual(a,await passwordHash('synthetic-administrative-secret',randomHex()));});

test('reset requires verified MFA, a fresh code and account password, then invalidates the old handle',async()=>{
 const f=await fixture();try{
  const setup=await(await f.request('setup',{currentPassword:'synthetic-current-password',password:'synthetic-administrative-secret'})).json();
  const token=claims=>'e30.'+Buffer.from(JSON.stringify({sub:adminId,session_id:'synthetic-session',...claims})).toString('base64url')+'.synthetic';
  assert.equal((await f.request('reset-password',{currentPassword:'synthetic-current-password',password:'synthetic-new-central-secret'},'',token({aal:'aal1'}))).status,403);
  assert.equal((await f.request('reset-password',{currentPassword:'synthetic-current-password',password:'synthetic-new-central-secret'},'',token({aal:'aal2',amr:[{method:'totp',timestamp:1}]}))).status,403);
  assert.equal((await f.request('reset-password',{currentPassword:'wrong',password:'synthetic-new-central-secret'})).status,401);
  assert.equal((await f.request('reset-password',{currentPassword:'synthetic-current-password',password:'synthetic-new-central-secret'})).status,200);
  assert.equal((await f.request('overview',{},setup.session)).status,403);
  assert.equal((await f.request('unlock',{password:'synthetic-administrative-secret'})).status,401);
  assert.ok((await(await f.request('unlock',{password:'synthetic-new-central-secret'})).json()).session);
  const history=(await f.db.query('select * from public.access_events')).rows;assert.equal(history.length,1);assert.doesNotMatch(JSON.stringify(history),/synthetic-current-password|synthetic-new-central-secret/);
 }finally{await f.close();}
});

test('administrator without MFA can unlock with the exclusive password; enrollment then requires the code',async()=>{
 const f=await fixture();try{
  const token='e30.'+Buffer.from(JSON.stringify({sub:adminId,session_id:'optional-mfa-session',aal:'aal1'})).toString('base64url')+'.synthetic';
  const send=(action,body={},session='')=>f.request(action,body,session,token);
  f.identity({id:adminId,email:'synthetic@example.test',factors:[]});
  assert.equal((await send('status')).status,200);
  assert.equal((await send('overview')).status,403);
  assert.equal((await send('setup',{currentPassword:'wrong',password:'synthetic-exclusive-password'})).status,401);
  const result=await(await send('setup',{currentPassword:'synthetic-current-password',password:'synthetic-exclusive-password'})).json();assert.ok(result.session);
  assert.equal((await send('overview',{},result.session)).status,200);
  assert.equal((await send('lock',{},result.session)).status,200);
  assert.equal((await send('unlock',{password:'wrong-exclusive-password'})).status,401);
  const opened=await(await send('unlock',{password:'synthetic-exclusive-password'})).json();assert.ok(opened.session);
  f.identity({id:adminId,email:'synthetic@example.test',factors:[{factor_type:'totp',status:'verified'}]});
  assert.equal((await send('overview',{},opened.session)).status,403);
 }finally{await f.close();}
});
