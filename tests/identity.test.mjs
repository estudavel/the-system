import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,validateBackup,stats,today} from '../lib/system/model.ts';
import {cloudSnapshot,readImport} from '../lib/cloud/snapshot.ts';
import {currentEmblem,chooseEmblem,identityEmblems} from '../lib/system/identity.ts';

test('existing backups remain valid and automatic identity follows earned levels',()=>{
 const state=validateBackup(JSON.parse(JSON.stringify(initialState())));
 assert.equal(currentEmblem(state).id,'level:scout');
 state.sessions.push({id:'focus-1',subjectId:null,title:'Estudo livre',date:today(),minutes:1000,kind:'free-focus',completed:true});
 assert.ok(stats(state).level>=5);
 assert.equal(currentEmblem(state).id,'level:ant');
 assert.equal(state.subjects.length,0);
});

test('locked emblems cannot be selected; achievement selection survives cloud and backup restoration',()=>{
 const state=initialState();
 assert.throws(()=>chooseEmblem(state,'level:wyvern'),/desbloqueado/);
 assert.throws(()=>chooseEmblem(state,'achievement:despertar'),/desbloqueado/);
 state.sessions.push({id:'first',subjectId:null,title:'Primeiro estudo',date:today(),minutes:10,kind:'free-focus',completed:true});
 const before=stats(state);
 chooseEmblem(state,'achievement:despertar');
 const restored=readImport(JSON.stringify(cloudSnapshot(state)));
 assert.equal(currentEmblem(restored).id,'achievement:despertar');
 assert.deepEqual(stats(state),before,'cosmetic selection must not award XP or gold');
 chooseEmblem(restored,'auto');
 assert.equal(currentEmblem(restored).id,'level:scout');
});

test('stale, unknown or unearned saved selections safely fall back to the current level',()=>{
 const state=initialState();
 for(const value of ['unknown','level:wyvern','achievement:maestria']){
  state.profile.emblem=value;
  assert.equal(currentEmblem(validateBackup(state)).id,'level:scout');
 }
 const available=identityEmblems(initialState()).filter(e=>e.unlocked);
 assert.equal(available.length,1);
});
