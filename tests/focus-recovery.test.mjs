import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,stats,validateBackup,shiftDay,today} from '../lib/system/model.ts';
import {startFocus,restoreDeviceFocus,elapsedMs,resumeFocus,finishFocus,discardFocus} from '../lib/system/engine.ts';
import {openSessionSummary,saveSessionSummary,themeRecommendations} from '../lib/system/theme-agent.ts';
import {addFirstContent} from '../lib/system/first-steps.ts';
import {cloudSnapshot} from '../lib/cloud/snapshot.ts';
import {createObjective} from '../lib/system/content-organization.ts';

test('account reload recovers only the local focus at its heartbeat, with no away time or rewards',()=>{
 const local=initialState();startFocus(local,undefined,1000);
 local.activeFocus.lastSeenAt=61000;local.activeFocus.notes='Minha anotação';
 const snapshot=cloudSnapshot(local),before=stats(snapshot),original=structuredClone(local);
 snapshot.profile.name='Nome atualizado na conta';
 const restored=restoreDeviceFocus(validateBackup(snapshot),validateBackup(local));
 assert.equal(restored.activeFocus.startedAt,null);assert.equal(restored.activeFocus.recovered,true);
 assert.equal(elapsedMs(restored.activeFocus,86400000),60000);
 assert.equal(restored.activeFocus.notes,'Minha anotação');
 assert.equal(restored.profile.name,'Nome atualizado na conta');assert.deepEqual(stats(restored),before);
 assert.deepEqual(local,original);assert.equal(cloudSnapshot(restored).activeFocus,null);
 resumeFocus(restored,86400000);finishFocus(restored,false,86401000);
 assert.equal(restored.sessions.length,1);assert.equal(restored.sessions[0].seconds,61);
 assert.throws(()=>finishFocus(restored,false));
});

test('a paused summary survives an account reload and saves its exact draft once',()=>{
 const local=initialState();startFocus(local,undefined,1000);openSessionSummary(local,1801000);
 local.activeFocus.notes='Notas antes de fechar';
 Object.assign(local.activeFocus.summary,{minutes:32,durationEdited:true,activity:'questions',questions:10,hits:8,note:'Resumo revisado',objectiveResult:'partial'});
 const focusId=local.activeFocus.id,summary=structuredClone(local.activeFocus.summary);
 const restored=restoreDeviceFocus(cloudSnapshot(local),local);
 assert.equal(restored.activeFocus.phase,'summary');assert.deepEqual(restored.activeFocus.summary,summary);
 assert.equal(restored.activeFocus.notes,'Notas antes de fechar');assert.equal(stats(restored).minutes,0);
 saveSessionSummary(restored);
 assert.equal(restored.sessions[0].focusId,focusId);assert.equal(stats(restored).minutes,32);
 assert.equal(stats(restored).gold,50);assert.equal(restored.sessions[0].note,'Resumo revisado');
 assert.throws(()=>saveSessionSummary(restored));
 assert.equal(restoreDeviceFocus(cloudSnapshot(restored),local).activeFocus,null);
 discardFocus(local);assert.equal(restoreDeviceFocus(cloudSnapshot(local),local).activeFocus,null);
});

test('theme checklists and recall attempts recover against the current account catalog',()=>{
 const local=initialState();addFirstContent(local,'Meu tema','Conteúdo para aprender');
 startFocus(local,themeRecommendations(local)[0],1000);openSessionSummary(local,1501000);
 local.activeFocus.summary.selections=[{microtopicId:local.microtopics[0].id,status:'done',due:shiftDay(today(),1)}];
 const restored=restoreDeviceFocus(cloudSnapshot(local),local);saveSessionSummary(restored);
 assert.equal(restored.microtopics[0].done,true);assert.equal(restored.reviews.length,1);
 restored.reviews[0].due=today();
 startFocus(restored,themeRecommendations(restored)[0],2000000);openSessionSummary(restored,3500000);
 Object.assign(restored.activeFocus.summary.recalls[0],{attempt:'O que consegui lembrar antes de consultar.',revealed:true,rating:'good'});
 const recalled=restoreDeviceFocus(cloudSnapshot(restored),restored);
 assert.deepEqual(recalled.activeFocus.summary.recalls,restored.activeFocus.summary.recalls);
 saveSessionSummary(recalled);assert.equal(recalled.recallHistory.length,1);
 assert.equal(recalled.sessions.length,2);assert.equal(recalled.reviews.filter(x=>!x.done).length,1);
});

test('another device, a different objective, a reset or an existing clock cannot receive a stale focus',()=>{
 const local=initialState();startFocus(local,undefined,1000);local.activeFocus.lastSeenAt=61000;
 assert.equal(restoreDeviceFocus(cloudSnapshot(local),null).activeFocus,null);
 const other=cloudSnapshot(local);createObjective(other,'Outro objetivo');
 assert.equal(restoreDeviceFocus(other,local).activeFocus,null);
 const reset=cloudSnapshot(local);reset.profile.createdDay=shiftDay(today(),-1);
 assert.equal(restoreDeviceFocus(reset,local).activeFocus,null);
 const busy=cloudSnapshot(local);startFocus(busy,undefined,2000);const id=busy.activeFocus.id;
 assert.equal(restoreDeviceFocus(busy,local).activeFocus.id,id);
 const dungeon=cloudSnapshot(local);dungeon.activeDungeon={id:'existing-clock'};
 assert.equal(restoreDeviceFocus(dungeon,local).activeFocus,null);
});

test('a draft cannot restore a removed theme, resolved recall or finished cycle block',()=>{
 for(const kind of ['portal','recall','cycle']){
  const local=initialState();startFocus(local,undefined,1000);local.activeFocus.kind=kind;
  const remote=cloudSnapshot(local);
  if(kind==='portal')local.activeFocus.courseId='removed-theme';
  if(kind==='recall')local.activeFocus.reviewIds=['resolved-review'];
  if(kind==='cycle'){local.activeFocus.blockId=local.cycleBlocks[0].id;remote.cycleBlocks[0].done=true;}
  assert.equal(restoreDeviceFocus(remote,local).activeFocus,null,kind);
 }
});
