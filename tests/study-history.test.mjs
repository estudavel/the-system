import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,recordStudy,stats,today,shiftDay,awardDungeonKey,recordKeyedDungeon,validateBackup} from '../lib/system/model.ts';
import {removeSimulation,removeStudySession} from '../lib/system/study-history.ts';
import {periodStats} from '../lib/system/weekly.ts';

function prepared(){
 const s=initialState();
 for(let i=2;i>=0;i--)recordStudy(s,'Preparação','study',30,null,{date:shiftDay(today(),-i),activity:'questions',questions:5,hits:2});
 const key=awardDungeonKey(s),row=recordKeyedDungeon(s,key.id,{date:today(),minutes:30,questions:10,hits:8});
 const session=s.sessions.find(x=>x.simulationId===row.id);
 return {s,key,row,session};
}

test('deleting a linked hunt or its simulation removes the same event from global and weekly totals',()=>{
 for(const fromHistory of [true,false]){
  const {s,key,row,session}=prepared(),others=structuredClone(s.sessions.filter(x=>x.simulationId!==row.id));
  const before=stats(s),weekBefore=periodStats(s,shiftDay(today(),-6),today());
  if(fromHistory)removeStudySession(s,session.id);else removeSimulation(s,row.id);
  const after=stats(s),weekAfter=periodStats(s,shiftDay(today(),-6),today());
  assert.equal(before.minutes-after.minutes,30);assert.equal(weekBefore.minutes-weekAfter.minutes,30);
  assert.equal(after.minutes,weekAfter.minutes);assert.equal(before.questions-after.questions,10);
  assert.equal(before.gold-after.gold,50);assert.equal(s.profile.gold,after.gold);
  assert.equal(s.simulations.length,0);assert.deepEqual(s.sessions,others);
  assert.equal(key.status,'used');assert.equal(key.simulationId,null);
  assert.equal(s.profile.lastStudyDate,today());validateBackup(s);
 }
});

test('simulation removal clears every linked time row and recomputes the latest study day',()=>{
 const {s,row,session}=prepared();
 s.sessions=s.sessions.filter(x=>x.id===session.id||x.date<today());
 s.sessions.push({...session,id:'duplicate-link'});
 removeSimulation(s,row.id);
 assert.equal(s.sessions.some(x=>x.simulationId===row.id),false);
 assert.equal(s.profile.lastStudyDate,shiftDay(today(),-1));
 assert.equal(stats(s).minutes,periodStats(s,shiftDay(today(),-6),today()).minutes);
});

test('negative-gold removal is rejected atomically through either entry point',()=>{
 for(const fromHistory of [true,false]){
  const {s,row,session}=prepared();
  s.purchases.push({id:'spent',rewardId:'historic',name:'Recompensa já resgatada',cost:70,createdAt:new Date().toISOString()});
  assert.ok(stats(s).gold>=0);const before=structuredClone(s);
  assert.throws(()=>fromHistory?removeStudySession(s,session.id):removeSimulation(s,row.id),/saldo negativo/);
  assert.deepEqual(s,before);
 }
});

test('ordinary hunts and orphaned legacy links remove only their own session',()=>{
 const s=initialState();recordStudy(s,'Sessão comum','study',25);recordStudy(s,'Outra sessão','study',10);
 const kept=structuredClone(s.sessions[1]);removeStudySession(s,s.sessions[0].id);
 assert.deepEqual(s.sessions,[kept]);s.sessions[0].simulationId='already-removed';
 removeStudySession(s,kept.id);assert.equal(s.sessions.length,0);assert.equal(s.profile.lastStudyDate,null);
 assert.throws(()=>removeStudySession(s,kept.id),/não encontrada/);
});
