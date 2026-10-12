import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,recordStudy,shiftDay,stats,today,validateBackup,syncDerived} from '../lib/system/model.ts';
import {initializeCompanion,syncCompanion,visitCompanion,companionView,companionStudy,nameCompanion} from '../lib/system/companion.ts';
import {cloudSnapshot,readImport} from '../lib/cloud/snapshot.ts';
const date=today();
const has=(s,id)=>s.companion.memories.some(x=>x.id===id);
const study=(s,minutes=25,day=date,extra={})=>recordStudy(s,'Estudo','study',minutes,null,{date:day,activity:'theory',...extra});

test('old backups and current studies are preserved when a relationship starts',()=>{
 const s=initialState();study(s,30);study(s,20,shiftDay(date,-1));
 const monday=shiftDay(date,-((new Date(date+'T12:00:00').getDay()+6)%7));
 s.weeklyGoals.push({objectiveId:'personal',weekStart:monday,minutes:5,questions:null,reviews:null,availableDays:[1],dailyMinutes:5});
 const before=structuredClone(s),oldStats=stats(s);visitCompanion(s,date);syncCompanion(s,date);
 assert.equal(s.version,2);assert.equal(s.companion.studyDays.length,0);assert.equal(has(s,'light'),false);
 assert.deepEqual(s.sessions,before.sessions);assert.deepEqual(s.profile,before.profile);assert.deepEqual(stats(s),oldStats);
 study(s,5);syncCompanion(s,date);assert.equal(has(s,'weekly'),false);
 assert.deepEqual(validateBackup(before).sessions,before.sessions);
 const fresh=initialState();initializeCompanion(fresh);assert.equal(fresh.subjects.length,0);assert.equal(fresh.contestSubjects.length,0);assert.equal(stats(fresh).xp,0);
});

test('opening focus, claiming a daily, empty and future records never advance a chapter',()=>{
 const s=initialState();initializeCompanion(s,date);
 study(s,100,date,{kind:'daily'});study(s,0);study(s,30,shiftDay(date,1));
 s.activeFocus={id:'running-but-unsaved'};assert.deepEqual(syncCompanion(s,date),[]);assert.equal(s.companion.studyDays.length,0);
});

test('saved minutes aggregate by date, seconds are authoritative, and repeated sessions cannot farm chapters',()=>{
 const s=initialState();initializeCompanion(s,date);study(s,12);study(s,12);
 assert.deepEqual(syncCompanion(s,date),[]);study(s,100,date,{seconds:60,completed:false});
 assert.deepEqual(syncCompanion(s,date),['light']);assert.deepEqual(s.companion.studyDays,[date]);
 study(s,60);assert.deepEqual(syncCompanion(s,date),[]);assert.equal(companionView(s,date).chapter,1);
});

test('alternating days complete the five encounters and pauses preserve every earned memory',()=>{
 const start=shiftDay(date,-8),s=initialState();initializeCompanion(s,start);
 for(let i=0;i<5;i++){const day=shiftDay(start,i*2);study(s,25,day);syncCompanion(s,day);}
 assert.equal(companionView(s,date).chapter,5);assert.equal(companionView(s,date).bond,'Confiança');assert.equal(has(s,'gift'),true);
 const memories=structuredClone(s.companion.memories),before=stats(s);s.companion.lastVisitOn=date;
 visitCompanion(s,shiftDay(date,4));assert.equal(companionView(s,shiftDay(date,4)).returning,true);
 assert.deepEqual(s.companion.memories,memories);assert.deepEqual(stats(s),before);
});

test('a linked Dungeon and its session count once; an available key is not a completed expedition',()=>{
 const s=initialState();initializeCompanion(s,date);
 s.dungeonKeys.push({id:'key',objectiveId:'personal',status:'available',simulationId:null});assert.deepEqual(syncCompanion(s,date),[]);
 s.simulations.push({id:'sim',dungeonKeyId:'key',objectiveId:'personal',title:'Dungeon',minutes:15,questions:10,hits:8,date});
 study(s,15,date,{kind:'simulation',simulationId:'sim'});assert.deepEqual(syncCompanion(s,date),[]);
 s.simulations[0].minutes=25;s.dungeonKeys[0].status='used';s.dungeonKeys[0].simulationId='sim';
 const before=stats(s);assert.deepEqual(syncCompanion(s,date),['light','dungeon']);assert.deepEqual(stats(s),before);assert.equal(companionView(s,date).todayMinutes,25);
});

test('review memories use saved activity and weekly goals stay scoped to their objective',()=>{
 const s=initialState();initializeCompanion(s,shiftDay(date,-6));study(s,25,date,{activity:'review'});
 const monday=shiftDay(date,-((new Date(date+'T12:00:00').getDay()+6)%7));
 s.objectives.push({id:'other',name:'Outro',archived:false});s.weeklyGoals.push({objectiveId:'other',weekStart:monday,minutes:5,questions:null,reviews:null,availableDays:[1],dailyMinutes:5});
 syncCompanion(s,date);assert.equal(has(s,'memory'),true);assert.equal(has(s,'weekly'),false);
 study(s,25,date,{objectiveId:'other'});syncCompanion(s,date);assert.equal(has(s,'weekly'),true);
});

test('name, memories and visibility roundtrip through the account payload and backup',()=>{
 const s=initialState();initializeCompanion(s,date);study(s);syncCompanion(s,date);nameCompanion(s,'  Nox  ');
 s.companion.visibleInHub=false;const before=stats(s),restored=readImport(JSON.stringify(cloudSnapshot(syncDerived(s))));
 assert.deepEqual(restored.companion,s.companion);assert.deepEqual(stats(restored),before);assert.throws(()=>nameCompanion(s,' '));
 const bad=structuredClone(s);bad.companion.studyDays.push(date);assert.throws(()=>validateBackup(bad));
 const duplicate=structuredClone(s);duplicate.companion.memories.push({...duplicate.companion.memories[0]});assert.throws(()=>validateBackup(duplicate));
});

test('the proposed 25-minute study keeps a real review binding and uses a free target for empty accounts',()=>{
 const s=initialState();assert.equal(companionStudy(s).goalMinutes,25);assert.equal(companionStudy(s).subjectId,null);
 s.reviews.push({id:'review',kind:'recall',title:'Meu conteúdo',subjectId:null,objectiveId:'personal',due:date,done:false,answer:'',completedAt:null});
 const next=companionStudy(s);assert.equal(next.kind,'recall');assert.deepEqual(next.reviewIds,['review']);assert.equal(next.goalMinutes,25);
});
