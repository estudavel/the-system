import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {invitationActions} from '../supabase/functions/account-admin/invitations.js';
import {adminMfaError,boundedJson} from '../supabase/functions/_shared/admin-mfa.js';
import {PGlite} from '@electric-sql/pglite';
import {enforceBudget,trafficAddress,budgetResponse} from '../supabase/functions/_shared/abuse.js';
const sql=await readFile(new URL('../supabase/schema/access-requests.sql',import.meta.url),'utf8');
const code=(await readFile(new URL('../supabase/functions/account-admin/index.js',import.meta.url),'utf8')).replace(/^import .*;\n/gm,'');
function handler(client){let fn;new Function('Deno','createClient','invitationActions','adminMfaError','boundedJson','enforceBudget','trafficAddress','budgetResponse',code)({env:{get:()=> 'synthetic-service-key'},serve:f=>fn=f},()=>client,invitationActions,adminMfaError,boundedJson,enforceBudget,trafficAddress,budgetResponse);return fn;}
const request=body=>new Request('https://example.test',{method:'POST',headers:{Origin:'https://estudavel.app','Content-Type':'application/json'},body:JSON.stringify(body)});
test('anonymous requests cannot read the queue or approve users; validation precedes storage',async()=>{
 let submissions=0;const run=handler({auth:{getUser:async()=>({data:{user:null},error:true})},rpc:async(name)=>{if(name==='reserve_abuse_budget')return {data:0,error:null};submissions++;return {error:null};}});
 assert.equal((await run(request({action:'request-access',name:'Ana',email:'ana@example.test'}))).status,200);
 assert.equal(submissions,1);
 assert.equal((await run(request({action:'request-access',name:'',email:'invalid'}))).status,400);
 assert.equal(submissions,1);
 for(const action of ['requests','approve-request','decline-request','invite'])assert.equal((await run(request({action}))).status,401);
});
test('an authenticated member cannot review access requests',async()=>{
 const run=handler({rpc:async()=>({data:0}),auth:{getUser:async()=>({data:{user:{id:'member'}},error:null})},from:()=>({select:()=>({eq:()=>({single:async()=>({data:{role:'member',active:true},error:null})})})})});
 for(const action of ['requests','approve-request','decline-request'])assert.equal((await run(request({action}))).status,403);
});
test('request queue deduplicates email without granting membership or anonymous table access',async()=>{
 const db=new PGlite();try{
 await db.exec('create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);grant usage on schema public to service_role;');await db.exec(sql);
 await db.exec('set role service_role');
 await db.query('select public.submit_access_request($1,$2)',['Ana','ANA@example.test']);
 await db.query('select public.submit_access_request($1,$2)',['Another name','ana@example.test']);
 const rows=(await db.query('select name,email,status from public.access_requests')).rows;
 assert.deepEqual(rows,[{name:'Ana',email:'ana@example.test',status:'pending'}]);
 await db.exec('reset role');assert.equal((await db.query('select count(*)::int as n from auth.users')).rows[0].n,0);
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(db.query('select * from public.access_requests'),/permission denied/);await assert.rejects(db.query("select public.submit_access_request('B','b@example.test')"),/permission denied/);await db.exec('reset role');}
 }finally{await db.close();}
});
