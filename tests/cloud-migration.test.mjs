import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {initializeCompanion,nameCompanion} from '../lib/system/companion.ts';
import {initialState} from '../lib/system/model.ts';
import {applyNotionCatalog} from '../lib/system/notion-catalog.ts';
import {readImport,cloudSnapshot,importCounts} from '../lib/cloud/snapshot.ts';

test('migration preserves the complete catalog, rejects invalid backups and never transfers a running clock',()=>{
 const state=applyNotionCatalog(initialState());
 const result=readImport(JSON.stringify(state));
 assert.deepEqual(importCounts(result),{sessions:0,themes:94,microtopics:438,reviews:0});
 assert.deepEqual(result.microtopics,state.microtopics);
 const active={...state,activeFocus:{id:'device-clock'}};
 assert.equal(cloudSnapshot(active).activeFocus,null);
 assert.equal(active.activeFocus.id,'device-clock');
 assert.throws(()=>readImport('{}'));
 assert.throws(()=>readImport('x'.repeat(8_000_001)));
});

test('Postgres migration isolates accounts, rejects stale saves and handles retries without duplicate revisions',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema public,auth to authenticated,anon;
 grant execute on function auth.uid() to authenticated,anon;`);
 await db.exec(await readFile(new URL('../supabase/migrations/202609110001_study_state.sql',import.meta.url),'utf8'));
 const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
 await db.query('insert into auth.users(id) values($1),($2)',[a,b]);
 await db.exec('set role authenticated');
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[a]);
 const state=applyNotionCatalog(initialState());initializeCompanion(state);nameCompanion(state,'Nox');
 const payload=JSON.stringify(cloudSnapshot(state));
 const id='33333333-3333-4333-8333-333333333333';
 const save=(revision,mutation,body=payload)=>db.query('select * from public.save_study_state($1::jsonb,$2,$3::uuid)',[body,revision,mutation]);
 assert.equal((await save(0,id)).rows[0].revision,1);
 assert.deepEqual((await db.query('select payload from public.study_state')).rows[0].payload.companion,state.companion);
 assert.equal((await save(0,id)).rows[0].revision,1);
 await assert.rejects(save(0,'44444444-4444-4444-8444-444444444444'),/SYNC_CONFLICT/);
 await assert.rejects(save(1,id,JSON.stringify({...JSON.parse(payload),version:3})),/Mutation reused/);
 await assert.rejects(db.query('update public.study_state set revision=99'),/permission denied/);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[b]);
 assert.equal((await db.query('select * from public.study_state')).rows.length,0);
 await save(0,'55555555-5555-4555-8555-555555555555');
 assert.equal((await db.query('select * from public.study_state')).rows[0].user_id,b);
 await db.query("select set_config('request.jwt.claim.sub','',false)");
 await assert.rejects(save(0,id),/Authentication required/);
 }finally{await db.close();}
});
