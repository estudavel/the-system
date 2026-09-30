import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,recordStudy,awardDungeonKey,today,shiftDay,stats,validateBackup} from '../lib/system/model.ts';
import {startDungeon,pauseDungeon,resumeDungeon,completeDungeonCombat,finishDungeon,dungeonElapsed,recoverDungeon,restoreDeviceDungeon,updateDungeonDraft,dungeonAnalysis,insidePortal} from '../lib/system/dungeon.ts';
import {startFocus} from '../lib/system/engine.ts';
import {switchObjective} from '../lib/system/content-organization.ts';
import {systemNotices,markNoticesRead} from '../lib/system/notifications.ts';
import {cloudSnapshot} from '../lib/cloud/snapshot.ts';
import {createSnapshotCache} from '../lib/cloud/sync-cache.ts';

function prepared(){const s=initialState();for(let i=2;i>=0;i--)recordStudy(s,'Estudo','study',30,null,{date:shiftDay(today(),-i),activity:'questions',questions:5,hits:2});return {s,key:awardDungeonKey(s)};}

test('combat pauses, resumes and completes once; no reward or key consumption before valid save',()=>{
 const {s,key}=prepared(),before=stats(s);startDungeon(s,key.id,1000);
 assert.equal(key.status,'available');assert.equal(stats(s).gold,before.gold);
 pauseDungeon(s,61000);assert.equal(dungeonElapsed(s.activeDungeon,121000),60000);
 resumeDungeon(s,121000);completeDungeonCombat(s,181000);
 assert.equal(s.activeDungeon.phase,'result');assert.equal(s.activeDungeon.draft.minutes,2);
 updateDungeonDraft(s,{hits:11});assert.throws(()=>finishDungeon(s));
 assert.equal(s.simulations.length,0);assert.equal(key.status,'available');assert.ok(s.activeDungeon);
 updateDungeonDraft(s,{hits:4});const row=finishDungeon(s);
 assert.equal(s.activeDungeon,null);assert.equal(row.minutes,2);assert.equal(key.status,'used');
 assert.equal(s.sessions.filter(x=>x.simulationId===row.id).length,1);
 assert.equal(stats(s).gold-before.gold,30);assert.throws(()=>finishDungeon(s));
 assert.equal(validateBackup(JSON.parse(JSON.stringify(s))).simulations[0].id,row.id);
});

test('device clock recovery stops at the last heartbeat and excludes away time',()=>{
 const {s,key}=prepared();startDungeon(s,key.id,1000);s.activeDungeon.lastSeenAt=61000;
 const recovered=recoverDungeon(validateBackup(JSON.parse(JSON.stringify(s))));
 assert.equal(recovered.activeDungeon.startedAt,null);assert.equal(recovered.activeDungeon.recovered,true);
 assert.equal(dungeonElapsed(recovered.activeDungeon,86400000),60000);
 resumeDungeon(recovered,86400000);assert.equal(dungeonElapsed(recovered.activeDungeon,86401000),61000);
});

test('clock belongs to the device and restores only when the same account key remains available',()=>{
 const {s,key}=prepared();startDungeon(s,key.id,1000);s.activeDungeon.lastSeenAt=61000;
 const snapshot=cloudSnapshot(s);assert.equal(snapshot.activeDungeon,null);
 const restored=restoreDeviceDungeon(structuredClone(snapshot),s);assert.equal(restored.activeDungeon.accumulatedMs,60000);
 const used=structuredClone(snapshot);used.dungeonKeys[0].status='used';assert.equal(restoreDeviceDungeon(used,s).activeDungeon,null);
 const other=initialState();assert.equal(restoreDeviceDungeon(other,s).activeDungeon,null);
 const cache=createSnapshotCache(),first=cache(s);const heartbeat={...s,activeDungeon:{...s.activeDungeon,lastSeenAt:71000}};
 assert.equal(cache(heartbeat),first);const read={...heartbeat,notificationReads:['key:'+key.id]};assert.notEqual(cache(read),first);
});

test('unfinished dungeon blocks parallel clocks and objective changes; cancellation preserves key',()=>{
 const {s,key}=prepared();startFocus(s,undefined,1000);assert.throws(()=>startDungeon(s,key.id,2000));s.activeFocus=null;
 startDungeon(s,key.id,2000);assert.throws(()=>startFocus(s));assert.throws(()=>startDungeon(s,key.id));
 assert.throws(()=>switchObjective(s,'personal'));s.activeDungeon=null;assert.equal(key.status,'available');startFocus(s,undefined,3000);
});

test('result draft survives restore and rejects invalid numbers without damaging the last draft',()=>{
 const {s,key}=prepared();startDungeon(s,key.id,1000);completeDungeonCombat(s,61000);
 updateDungeonDraft(s,{questions:20,hits:12,minutes:1.25,date:''});
 assert.throws(()=>updateDungeonDraft(s,{questions:10.5}));assert.equal(s.activeDungeon.draft.questions,20);
 const copy=validateBackup(JSON.parse(JSON.stringify(s)));assert.equal(copy.activeDungeon.draft.hits,12);
 assert.equal(copy.activeDungeon.draft.date,'');assert.throws(()=>finishDungeon(copy));assert.equal(copy.dungeonKeys[0].status,'available');
 updateDungeonDraft(copy,{date:today()});assert.equal(finishDungeon(copy).hits,12);
});

test('analysis compares only earlier results in the same objective and discipline, weighted by questions',()=>{
 const s=initialState(),row=(id,questions,hits,extra={})=>({id,title:id,questions,hits,minutes:20,date:today(),objectiveId:'personal',disciplineId:'math',...extra});
 s.simulations=[row('a',10,5),row('b',30,24),row('other',100,100,{disciplineId:'law'}),row('other-objective',100,0,{objectiveId:'other'}),row('current',20,18),row('later',100,0)];
 const analysis=dungeonAnalysis(s,s.simulations[4]);assert.equal(analysis.samples,2);assert.equal(analysis.previous,72.5);assert.equal(analysis.delta,17.5);assert.equal(analysis.errors,2);assert.equal(analysis.suggestion.destination,'errors');
 s.simulations[4].hits=20;assert.equal(dungeonAnalysis(s,s.simulations[4]).suggestion.destination,'contests');
 assert.equal(dungeonAnalysis(s,s.simulations[0]).delta,null);
});

test('notices change with pending actions, are scoped to objective, and read status never removes pending work',()=>{
 const {s,key}=prepared();s.reviews.push({id:'due',title:'Revisão real',objectiveId:'personal',kind:'subject',subjectId:null,due:shiftDay(today(),-1),done:false,answer:'',completedAt:null},{id:'other',title:'Outro objetivo',objectiveId:'other',kind:'subject',subjectId:null,due:shiftDay(today(),-1),done:false,answer:'',completedAt:null});
 let items=systemNotices(s);assert.ok(items.find(x=>x.id==='key:'+key.id));assert.match(items.find(x=>x.target==='reviews').title,/1 revisão/);
 markNoticesRead(s,items.map(x=>x.id));assert.equal(systemNotices(s).length,items.length);assert.equal(systemNotices(s).filter(x=>!s.notificationReads.includes(x.id)).length,0);
 startDungeon(s,key.id,1000);items=systemNotices(s);assert.equal(items.filter(x=>x.target==='simulations').length,1);assert.equal(items.find(x=>x.target==='simulations').reference,key.id);
 completeDungeonCombat(s,61000);assert.equal(systemNotices(s).find(x=>x.target==='simulations').action,'Concluir resultado');
 updateDungeonDraft(s,{hits:5});const row=finishDungeon(s);items=systemNotices(s);assert.equal(items.some(x=>x.target==='simulations'),false);assert.equal(items.find(x=>x.target==='analysis').reference,row.id);
 s.reviews[0].done=true;assert.equal(systemNotices(s).some(x=>x.target==='reviews'),false);
});

test('drop detection handles inclusive edges and misses for mouse/touch pointer coordinates',()=>{
 const rect={left:100,top:50,right:180,bottom:130};assert.equal(insidePortal(100,50,rect),true);assert.equal(insidePortal(180,130,rect),true);assert.equal(insidePortal(99,80,rect),false);assert.equal(insidePortal(140,131,rect),false);
});
