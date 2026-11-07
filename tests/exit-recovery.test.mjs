import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,stats,recordStudy} from '../lib/system/model.ts';
import {startFocus,restoreDeviceFocus} from '../lib/system/engine.ts';
import {pausedExitState,preserveAccountExit,exitContentSignature} from '../lib/cloud/exit-recovery.ts';
import {cloudSnapshot} from '../lib/cloud/snapshot.ts';
import {AuthClient} from '@supabase/auth-js';

test('exit preserves the uncertain mutation, latest edits, IDs and exact paused device draft separately',()=>{
 const state=initialState();recordStudy(state,'Synthetic study','study',25);startFocus(state,undefined,1000);state.activeFocus.notes='Synthetic draft';state.profile.name='Latest';
 const before=structuredClone(state),old=cloudSnapshot(state);old.profile.name='Earlier';const pending={state:old,revision:3,id:crypto.randomUUID()};
 const storage=new Map(),result=preserveAccountExit({state,userId:'a',storageKey:'device:a',revision:3,pending,unsaved:true,storageError:'',storage:{setItem:(k,v)=>storage.set(k,v)}});
 assert.equal(result.id,pending.id);assert.deepEqual(JSON.parse(storage.get('the-system:pending:a')),pending);
 assert.equal(JSON.parse(storage.get('the-system:recovery:a')).profile.name,'Latest');
 const saved=JSON.parse(storage.get('device:a'));assert.equal(saved.activeFocus.startedAt,null);assert.equal(saved.activeFocus.id,state.activeFocus.id);assert.equal(saved.activeFocus.notes,'Synthetic draft');
 assert.deepEqual(saved.sessions,state.sessions);assert.deepEqual(stats(saved),stats(state));assert.deepEqual(state,before);
 const restored=restoreDeviceFocus(cloudSnapshot(saved),saved);assert.equal(restored.activeFocus.accumulatedMs,saved.activeFocus.accumulatedMs);
});
test('failed local storage never grants a false preservation result or rewrites an uncertain mutation',()=>{
 const state=initialState(),pending={state,revision:1,id:crypto.randomUUID()},storage=new Map([['the-system:pending:a',JSON.stringify(pending)]]);
 assert.throws(()=>preserveAccountExit({state,userId:'a',storageKey:'device:a',revision:1,pending,unsaved:true,storageError:'',storage:{setItem(){throw Error('synthetic quota');}}}));
 assert.deepEqual(JSON.parse(storage.get('the-system:pending:a')),pending);
 let writes=0;assert.throws(()=>preserveAccountExit({state,userId:'a',storageKey:'device:a',revision:1,pending,unsaved:true,storageError:'load failed',storage:{setItem(){writes++;}}}));assert.equal(writes,0);
});
test('export confirmation detects changed studies and clock drafts, but tolerates heartbeat-only changes',()=>{
 const state=initialState();startFocus(state,undefined,1000);const exported=pausedExitState(state,2000);
 assert.equal(exitContentSignature(state),exitContentSignature(exported));
 const changed=structuredClone(state);changed.activeFocus.notes='Edited after export';assert.notEqual(exitContentSignature(changed),exitContentSignature(exported));
 changed.activeFocus.notes=state.activeFocus.notes;changed.profile.name='Changed';assert.notEqual(exitContentSignature(changed),exitContentSignature(exported));
});
test('installed Auth SDK removes the local session even if server logout rejects the request',async()=>{
 const storage=new Map();const token=`e30.${Buffer.from(JSON.stringify({exp:4102444800,sub:'synthetic-user'})).toString('base64url')}.synthetic`;
 storage.set('synthetic-session',JSON.stringify({access_token:token,refresh_token:'synthetic-refresh',expires_at:4102444800,token_type:'bearer',user:{id:'synthetic-user'}}));
 const auth=new AuthClient({url:'https://example.invalid/auth/v1',storageKey:'synthetic-session',storage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},autoRefreshToken:false,detectSessionInUrl:false,fetch:async()=>new Response(JSON.stringify({message:'Synthetic rejection'}),{status:400,headers:{'content-type':'application/json'}})});
 await auth.initialize();const events=[];auth.onAuthStateChange(event=>events.push(event));
 const result=await auth.signOut({scope:'local'});assert.ok(result.error);assert.equal(storage.has('synthetic-session'),false);assert.ok(events.includes('SIGNED_OUT'));
});
