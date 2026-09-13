import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {initialState,validateBackup} from '../lib/system/model.ts';
import {applyNotionCatalog} from '../lib/system/notion-catalog.ts';
import {recommendations} from '../lib/system/engine.ts';
test('new accounts have no academic content, while an existing catalog survives restore',()=>{
 const fresh=initialState();assert.equal(fresh.contestProfile.name,'Meu objetivo');
 for(const key of ['subjects','contestSubjects','microtopics','sessions','reviews','entries'])assert.equal(fresh[key].length,0);
 assert.ok(fresh.cycleBlocks.every(b=>b.subject===''&&!b.done));
 assert.ok(!recommendations(fresh).some(r=>r.blockId));
 const existing=applyNotionCatalog(initialState());existing.contestProfile={id:'bb',name:'Banco do Brasil'};existing.cycleBlocks[0].subject='Informática';
 const restored=validateBackup(JSON.parse(JSON.stringify(existing)));
 assert.equal(restored.microtopics.length,438);assert.equal(restored.contestSubjects.length,94);assert.equal(restored.cycleBlocks[0].subject,'Informática');
});
test('membership gates data access and a revoked user cannot save with an existing identity',async()=>{
 const db=new PGlite();const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema public,auth to authenticated;grant execute on function auth.uid() to authenticated;`);
 await db.query('insert into auth.users values($1,$2),($3,$4)',[a,'estudavel@gmail.com',b,'invited@example.test']);
 for(const name of ['202609110001_study_state.sql','20260912193415_account_access.sql'])await db.exec(await readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'));
 await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[b]);
 const save=()=>db.query('select * from public.save_study_state($1::jsonb,0,$2)',[JSON.stringify(initialState()),'33333333-3333-4333-8333-333333333333']);
 await assert.rejects(save(),/Account access inactive/);
 await assert.rejects(db.query("insert into public.app_members values($1,'other@example.test','admin',true,now())",[b]),/permission denied/);
 await db.exec('reset role');await db.query("insert into public.app_members(user_id,email) values($1,'invited@example.test')",[b]);await db.exec('set role authenticated');
 await save();assert.equal((await db.query('select * from public.study_state')).rows.length,1);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[a]);assert.equal((await db.query('select * from public.study_state')).rows.length,0);
 await db.exec('reset role');await db.query('update public.app_members set active=false where user_id=$1',[b]);await db.exec('set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[b]);
 assert.equal((await db.query('select * from public.study_state')).rows.length,0);await assert.rejects(save(),/Account access inactive/);
 }finally{await db.close();}
});
