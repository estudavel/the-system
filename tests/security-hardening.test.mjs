import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {initialState,recordStudy} from '../lib/system/model.ts';
import {cloudSnapshot,readImport} from '../lib/cloud/snapshot.ts';
import {adminMfaError,boundedJson} from '../supabase/functions/_shared/admin-mfa.js';
import {accountDeviceCopies,removeAccountArchive} from '../lib/cloud/device-copies.ts';
import {secureResponse} from '../lib/cloud/security-headers.ts';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
const mutation='33333333-3333-4333-8333-333333333333';
const migration='supabase/migrations/'+(await readdir('supabase/migrations')).find(x=>x.endsWith('_security_hardening.sql'));
async function fixture(){
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema public,auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated;`);
 await db.exec(await readFile('supabase/migrations/202609110001_study_state.sql','utf8'));
 await db.exec(await readFile('supabase/migrations/20260912193415_account_access.sql','utf8'));
 await db.exec('alter table public.app_members add column invitation_expires_at timestamptz;grant select on public.app_members to service_role;');
 await db.exec(await readFile('supabase/schema/access-requests.sql','utf8'));
 await db.exec(await readFile('supabase/schema/access-history.sql','utf8'));
 await db.exec(await readFile('supabase/migrations/20261105205306_admin_security_center.sql','utf8'));
 await db.query('insert into auth.users values($1,$2),($3,$4)',[a,'a@example.test',b,'b@example.test']);
 await db.query('insert into public.app_members(user_id,email,role) values($1,$2,$3),($4,$5,$6)',[a,'a@example.test','admin',b,'b@example.test','member']);
 await db.exec(await readFile(migration,'utf8'));
 return db;
}
test('database rejects incomplete/malformed documents and preserves acknowledged state, revision and mutation',async()=>{
 const db=await fixture();try{
 const state=initialState('2026-11-07');recordStudy(state,'Synthetic preservation','study',25);const payload=cloudSnapshot(state);
 await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[a]);
 const save=(p,rev,id)=>db.query('select * from public.save_study_state($1::jsonb,$2,$3::uuid)',[JSON.stringify(p),rev,id]);
 assert.equal((await save(payload,0,mutation)).rows[0].revision,1);
 const corruptions=[{version:2},{...payload,version:'2'},{...payload,profile:{...payload.profile,hp:101}},{...payload,preferences:{...payload.preferences,primary:'url(javascript:bad)'}},{...payload,sessions:[{...payload.sessions[0],minutes:-1}]},{...payload,cycleBlocks:[]},{...payload,pillars:[]},{...payload,reviews:[null]}];
 for(const bad of corruptions)await assert.rejects(save(bad,1,crypto.randomUUID()),/Invalid study document/);
 const row=(await db.query('select payload,revision,mutation_id from public.study_state')).rows[0];assert.deepEqual(row.payload,payload);assert.equal(row.revision,1);assert.equal(row.mutation_id,mutation);
 assert.equal((await save(payload,0,mutation)).rows[0].revision,1);
 await assert.rejects(save(payload,0,crypto.randomUUID()),/SYNC_CONFLICT/);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[b]);assert.equal((await db.query('select * from public.study_state')).rows.length,0);
 await db.exec('reset role');const older=structuredClone(payload);for(const k of ['objectives','disciplines','weeklyGoals','activeFocus','activeDungeon'])delete older[k];
 assert.equal((await db.query('select private.valid_study_document($1::jsonb) as valid',[JSON.stringify(older)])).rows[0].valid,true);
 assert.doesNotThrow(()=>readImport(JSON.stringify(older)));
 }finally{await db.close();}
});
test('synthetic database dump restores studies, ACLs and isolation without touching a hosted project',async()=>{
 let db=await fixture();try{
 const state=initialState('2026-11-07');recordStudy(state,'Synthetic restore','study',31);const expected=cloudSnapshot(state);
 await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[a]);
 await db.query('select * from public.save_study_state($1::jsonb,0,$2::uuid)',[JSON.stringify(expected),mutation]);await db.exec('reset role');
 const dump=await db.dumpDataDir();await db.close();db=new PGlite({loadDataDir:dump});
 assert.deepEqual((await db.query('select payload from public.study_state')).rows[0].payload,expected);
 assert.equal((await db.query("select has_table_privilege('service_role','public.access_events','DELETE') as allowed")).rows[0].allowed,false);
 await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[b]);assert.equal((await db.query('select * from public.study_state')).rows.length,0);
 await assert.rejects(db.query('select private.valid_study_document($1::jsonb)',[JSON.stringify(expected)]),/permission denied/);
 }finally{await db.close();}
});
test('request limits are atomic, expire, and expose neither raw addresses nor public RPC access',async()=>{
 const db=await fixture();try{
 await db.exec('set role service_role');const fingerprint='a'.repeat(64);
 const take=async()=> (await db.query('select public.reserve_access_request($1) as allowed',[fingerprint])).rows[0].allowed;
 for(let i=0;i<5;i++)assert.equal(await take(),true);assert.equal(await take(),false);
 await db.exec("update private.access_request_limits set window_started=now()-interval '11 minutes' where fingerprint<>'global'");assert.equal(await take(),true);
 await db.exec('reset role');for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(take(),/permission denied/);await assert.rejects(db.query('select * from private.access_request_limits'),/permission denied/);await db.exec('reset role');}
 }finally{await db.close();}
});
test('credential recovery changes only the caller, invalidates the handle, and appends a non-secret event',async()=>{
 const db=await fixture();try{
 await db.exec('set role service_role');
 await db.query("select public.admin_security_store($1,'configure',$2::jsonb)",[a,JSON.stringify({salt:'a'.repeat(64),passwordHash:'b'.repeat(64)})]);
 await db.query("select public.admin_security_store($1,'unlock',$2::jsonb)",[a,JSON.stringify({binding:'c'.repeat(64),sessionHash:'d'.repeat(64)})]);
 await db.query('select public.admin_security_reset($1,$2,$3)',[a,'e'.repeat(64),'f'.repeat(64)]);
 const row=(await db.query('select * from private.admin_security_credentials')).rows[0];assert.equal(row.session_hash,null);assert.equal(row.password_hash,'f'.repeat(64));
 const events=(await db.query('select * from public.access_events')).rows;assert.equal(events.length,1);assert.equal(events[0].action,'security_password_reset');assert.doesNotMatch(JSON.stringify(events),/ffffffffff|eeeeeeeeee/);
 await assert.rejects(db.query("delete from public.access_events"),/permission denied/);
 const diag=(await db.query('select public.admin_security_diagnostics($1) as report',[a])).rows[0].report;assert.equal(diag.source,'database-catalog');assert.ok(diag.checkedAt);assert.equal(diag.checks.find(x=>x.id==='payload').status,'verified');
 await assert.rejects(db.query('select public.admin_security_reset($1,$2,$3)',[b,'e'.repeat(64),'f'.repeat(64)]),/Administrator required/);
 await db.exec('reset role');await db.exec('set role authenticated');await assert.rejects(db.query('select public.admin_security_reset($1,$2,$3)',[a,'e'.repeat(64),'f'.repeat(64)]),/permission denied/);
 }finally{await db.close();}
});
test('administrative MFA is opt-in, while recovery still requires a fresh verified claim',()=>{
 const now=Date.now(),user={id:a,factors:[{factor_type:'totp',status:'verified'}]};
 const token=claims=>'e30.'+Buffer.from(JSON.stringify({sub:a,session_id:'test',...claims})).toString('base64url')+'.synthetic';
 assert.ok(adminMfaError(user,token({aal:'aal1'}),now));assert.equal(adminMfaError({...user,factors:[]},token({aal:'aal1'}),now),null);
 assert.equal(adminMfaError({...user,factors:[{factor_type:'totp',status:'unverified'}]},token({aal:'aal1'}),now),null);
 assert.ok(adminMfaError({...user,factors:[]},token({aal:'aal1'}),now,true));
 assert.ok(adminMfaError({...user,id:b,factors:[]},token({aal:'aal1'}),now));
 assert.equal(adminMfaError(user,token({aal:'aal2'}),now),null);
 assert.ok(adminMfaError(user,token({aal:'aal2',amr:[{method:'totp',timestamp:Math.floor(now/1000)-301}]}),now,true));
 assert.equal(adminMfaError(user,token({aal:'aal2',amr:[{method:'totp',timestamp:Math.floor(now/1000)}]}),now,true),null);
});
test('bounded request parsing checks UTF-8 bytes before assembling JSON',async()=>{
 const make=body=>new Request('https://example.test',{method:'POST',headers:{'content-type':'application/json'},body});
 await assert.rejects(boundedJson(make(JSON.stringify({name:'á'.repeat(2500)}))),/grande demais/);
 await assert.rejects(boundedJson(make('[]')),/inválida/);assert.deepEqual(await boundedJson(make('{"ok":true}')),{ok:true});
});
test('copy controls cannot remove another account, pending saves or active recovery',()=>{
 const map=new Map([['the-system:account:a','live'],['the-system:pending:a','pending'],['the-system:recovery:a','recovery'],['the-system:pending:a:archive:1000','old'],['the-system:pending:b:archive:1000','other']]);
 const storage={get length(){return map.size;},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k)};
 assert.equal(accountDeviceCopies(storage,'a').length,4);for(const key of ['the-system:account:a','the-system:pending:a','the-system:recovery:a','the-system:pending:b:archive:1000'])assert.throws(()=>removeAccountArchive(storage,'a',key,true));
 assert.throws(()=>removeAccountArchive(storage,'a','the-system:pending:a:archive:1000',false));removeAccountArchive(storage,'a','the-system:pending:a:archive:1000',true);assert.equal(map.get('the-system:pending:a'),'pending');assert.equal(map.get('the-system:pending:b:archive:1000'),'other');
});
test('headers protect framing and referrers while preserving the body and existing response headers',async()=>{
 const r=secureResponse(new Response('body',{headers:{'content-type':'text/html','x-existing':'kept'}}),'https://example.test/');
 assert.equal(r.headers.get('x-frame-options'),'DENY');assert.equal(r.headers.get('referrer-policy'),'no-referrer');assert.equal(r.headers.get('x-existing'),'kept');assert.equal(await r.text(),'body');assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);
});
