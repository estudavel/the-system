import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {enforceBudget,budgetResponse,trafficAddress} from '../supabase/functions/_shared/abuse.js';
import {syncRetryDelay} from '../lib/cloud/sync-backoff.ts';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
async function fixture(){
 const db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema private;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;`);
 await db.exec(await readFile('supabase/migrations/202609110001_study_state.sql','utf8'));
 const migration=(await readdir('supabase/migrations')).find(x=>x.endsWith('_abuse_protection.sql'));await db.exec(await readFile('supabase/migrations/'+migration,'utf8'));return db;
}
test('persistent quotas isolate scopes and identities, expire and deny client access',async()=>{
 const db=await fixture();try{
 const take=(scope,key='a'.repeat(64))=>db.query('select public.reserve_abuse_budget($1,$2) as wait',[scope,key]).then(x=>x.rows[0].wait);
 await db.exec('set role service_role');for(let i=0;i<5;i++)assert.equal(await take('access-ip'),0);assert.ok(await take('access-ip')>0);assert.equal(await take('access-ip','b'.repeat(64)),0);assert.equal(await take('access-email'),0);
 await db.exec("update private.abuse_budgets set window_started=now()-interval '11 minutes' where scope='access-ip'");assert.equal(await take('access-ip'),0);await db.exec('reset role');
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(take('access-ip'),/permission denied/);await assert.rejects(db.query('select * from private.abuse_budgets'),/permission denied/);await db.exec('reset role');}
 }finally{await db.close();}
});
test('write limit preserves acknowledged payload/revision/mutation and permits idempotent retry',async()=>{
 const db=await fixture();try{
 await db.exec(`insert into auth.users values('${a}'),('${b}');set role authenticated;select set_config('request.jwt.claim.sub','${a}',false);`);
 const payload={version:2,synthetic:true};const save=(rev,id)=>db.query('select * from public.save_study_state($1,$2,$3)',[payload,rev,id]);
 const id='33333333-3333-4333-8333-333333333333';await save(0,id);
 await db.exec('reset role');await db.exec("update private.abuse_budgets set attempts=120 where scope='study-minute'");await db.exec('set role authenticated');
 assert.equal((await save(0,id)).rows[0].revision,1);await assert.rejects(save(1,b),/STUDY_RATE_LIMIT/);
 const row=(await db.query('select payload,revision,mutation_id from public.study_state')).rows[0];assert.deepEqual(row.payload,payload);assert.equal(row.revision,1);assert.equal(row.mutation_id,id);
 await db.exec('reset role');await db.exec("update private.abuse_budgets set window_started=now()-interval '61 seconds' where scope='study-minute'");await db.exec('set role authenticated');assert.equal((await save(1,b)).rows[0].revision,2);
 }finally{await db.close();}
});
test('budgets fail closed, mask identities, and return retry guidance',async()=>{
 let seen;const admin={rpc:async(_,args)=>{seen=args;return {data:600};}};
 const budget=await enforceBudget(admin,'access-email','synthetic@example.test','synthetic-key');assert.equal(budget.status,429);assert.match(seen.p_key,/^[a-f0-9]{64}$/);assert.ok(!JSON.stringify(seen).includes('synthetic@'));
 assert.equal(budgetResponse(budget,{}).headers.get('retry-after'),'600');assert.equal((await enforceBudget({rpc:async()=>({error:true})},'access-ip','unknown','test')).status,503);
 assert.equal(trafficAddress(new Request('https://example.test',{headers:{'x-forwarded-for':'spoofed, gateway-address'}})),'gateway-address');
 assert.equal(syncRetryDelay({message:'STUDY_RATE_LIMIT',details:'600'},1,0),600000);assert.equal(syncRetryDelay({},3,0),60000);
});

test('compatible rollout enforces ingress before authentication and preserves public form/honeypot',async()=>{
 const {boundedJson}=await import('../supabase/functions/_shared/admin-mfa.js');
 const {invitationActions}=await import('../supabase/operations/abuse-rollout/account-admin/invitations.js');
 const {appendAccessEvent}=await import('../supabase/operations/abuse-rollout/account-admin/audit.js');
 const source=(await readFile('supabase/operations/abuse-rollout/account-admin/index.js','utf8')).replace(/^import .*;\n/gm,'');
 let status=0,submissions=0,authCalls=0,run;
 const client={rpc:async(name)=>{if(name==='reserve_abuse_budget')return {data:status};submissions++;return {error:null};},auth:{getUser:async()=>{authCalls++;return {data:{user:null},error:true};}}};
 new Function('Deno','createClient','invitationActions','appendAccessEvent','boundedJson','enforceBudget','trafficAddress','budgetResponse',source)({env:{get:()=> 'synthetic-key'},serve:fn=>run=fn},()=>client,invitationActions,appendAccessEvent,boundedJson,enforceBudget,trafficAddress,budgetResponse);
 const request=body=>new Request('https://example.test',{method:'POST',headers:{Origin:'https://www.estudavel.app','Content-Type':'application/json'},body:JSON.stringify(body)});
 status=60;assert.equal((await run(request({action:'list'}))).status,429);assert.equal(authCalls,0);
 status=0;assert.equal((await run(request({action:'request-access',name:'Synthetic',email:'synthetic@example.test'}))).status,200);assert.equal(submissions,1);
 assert.equal((await run(request({action:'request-access',website:'bot'}))).status,200);assert.equal(submissions,1);
 assert.equal((await run(request({action:'list'}))).status,401);assert.equal(authCalls,1);
});
test('compatible central rejects limited traffic before auth and fails closed on missing budget secret',async()=>{
 const {createSecurityHandler}=await import('../supabase/operations/abuse-rollout/security-center/handler.js');
 let authCalls=0;const admin={rpc:async()=>({data:60}),auth:{getUser:async()=>{authCalls++;return {data:{user:null}};}}};
 const req=()=>new Request('https://example.test',{method:'POST',headers:{Origin:'https://www.estudavel.app','Content-Type':'application/json'},body:'{}'});
 assert.equal((await createSecurityHandler({admin,budgetSecret:'test',reauthenticate:async()=>false})(req())).status,429);assert.equal(authCalls,0);
 assert.equal((await createSecurityHandler({admin,reauthenticate:async()=>false})(req())).status,503);
});
