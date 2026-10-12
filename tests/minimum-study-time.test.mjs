import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,today,shiftDay,scheduleMissionPlan,scheduleFirstMission,missionPlanFor,daily,recordStudy,validateBackup,stats} from '../lib/system/model.ts';
import {startFocus,recoverFocus,recommendations} from '../lib/system/engine.ts';
import {openSessionSummary,saveSessionSummary,recommendationForTime} from '../lib/system/theme-agent.ts';
import {initializeCompanion,syncCompanion,companionView} from '../lib/system/companion.ts';
import {growTestGarden} from './helpers/companion-state.mjs';
import {saveWeeklyGoal,weeklyGoalFor,weekStart,goalProgress} from '../lib/system/weekly.ts';
import {proposeCycle,applyCycle} from '../lib/system/cycle-planner.ts';
import {weeklyForecast} from '../lib/system/calendar-planner.ts';
const date=today(),all=[0,1,2,3,4,5,6];
const goal=(minutes)=>({activeDays:all,goals:[{kind:'minutes',target:minutes}]});

test('new time goals reject less than 25 atomically while count goals remain independent',()=>{
 const s=initialState(),before=structuredClone(s);
 for(const minutes of [1,5,15,24])assert.throws(()=>scheduleMissionPlan(s,goal(minutes)),/25/);
 assert.deepEqual(s,before);
 s.onboarding={step:2,name:'Ana',objective:'Idioma',subject:'',topic:''};
 const onboarding=structuredClone(s);assert.throws(()=>scheduleFirstMission(s,goal(24)),/25/);assert.deepEqual(s,onboarding);
 scheduleFirstMission(s,goal(25));assert.equal(daily(s).items[0].target,25);
 scheduleMissionPlan(s,{activeDays:all,goals:[{kind:'questions',target:1}]});
 assert.equal(missionPlanFor(s,shiftDay(date,1)).goals[0].target,1);
});

test('legacy mission targets are read as 25 for current planning without rewriting history or claimed snapshots',()=>{
 const s=initialState(shiftDay(date,-3));s.missionPlans=[{effectiveFrom:s.profile.createdDay,...goal(15)}];
 const before=structuredClone(s.missionPlans);
 assert.equal(missionPlanFor(s).goals[0].target,25);assert.equal(missionPlanFor(s,shiftDay(date,-1)).goals[0].target,15);
 const item={kind:'minutes',title:'Mana',progress:15,target:15,unit:'min',note:'Meta original'};
 s.quests.push({date,steps:Array(6).fill(true),claimed:true,items:[item]});
 assert.equal(daily(validateBackup(s)).items[0].target,15);assert.deepEqual(s.missionPlans,before);
});

test('25-minute focus saves short actual time and overtime, with no automatic completion or duplicate credit',()=>{
 const s=initialState(),at=Date.now();startFocus(s,undefined,at,5);assert.equal(s.activeFocus.goalMinutes,25);
 openSessionSummary(s,at+1499*1000);const receipt=saveSessionSummary(s);
 assert.equal(receipt.seconds,1499);assert.equal(s.sessions[0].seconds,1499);assert.equal(s.sessions[0].studied.length,0);assert.equal(s.reviews.length,0);
 assert.throws(()=>saveSessionSummary(s));
 startFocus(s,undefined,at+30*60000);openSessionSummary(s,at+85*60000);saveSessionSummary(s);
 assert.equal(s.sessions[1].minutes,55);assert.equal(stats(s).minutes,1499/60+55);
 const restored=validateBackup(s);assert.deepEqual(restored.sessions,s.sessions);
});

test('recovered legacy focus retains elapsed time and draft; starting a new one uses 25',()=>{
 const s=initialState(),at=Date.now();startFocus(s,undefined,at);s.activeFocus.goalMinutes=5;
 s.activeFocus.lastSeenAt=at+3*60000;s.activeFocus.notes='Texto que deve permanecer';
 const restored=recoverFocus(validateBackup(s));assert.equal(restored.activeFocus.accumulatedMs,3*60000);
 assert.equal(restored.activeFocus.notes,s.activeFocus.notes);assert.equal(restored.activeFocus.goalMinutes,5);
 openSessionSummary(restored,at+60*60000);saveSessionSummary(restored);assert.equal(restored.sessions[0].minutes,3);
 startFocus(restored);assert.equal(restored.activeFocus.goalMinutes,25);
});

test('Lumos aggregates shorter sessions at the exact 25-minute boundary and keeps previously earned growth',()=>{
 const s=initialState();initializeCompanion(s,date);
 recordStudy(s,'Parte 1','study',10);recordStudy(s,'Parte 2','study',15,null,{seconds:899});
 assert.deepEqual(syncCompanion(s,date),[]);assert.equal(companionView(s,date).todayMinutes,1499/60);
 recordStudy(s,'Último segundo','study',1/60,null,{seconds:1});assert.deepEqual(syncCompanion(s,date),['light']);
 assert.deepEqual(s.companion.studyDays,[date]);syncCompanion(s,date);assert.equal(s.companion.studyDays.length,1);
 const legacy=initialState();growTestGarden(legacy,'bloom',date);
 legacy.sessions.forEach(row=>{if(row.kind!=='daily'){row.minutes=5;row.seconds=300;}});
 const days=structuredClone(legacy.companion.studyDays),memories=structuredClone(legacy.companion.memories),planting=structuredClone(legacy.companion.refuge.planting);
 syncCompanion(legacy,date);assert.deepEqual(legacy.companion.studyDays,days);assert.deepEqual(legacy.companion.memories,memories);assert.deepEqual(legacy.companion.refuge.planting,planting);
});

test('weekly planning enforces 25 and reads old ongoing goals without replacing their stored values',()=>{
 const s=initialState(),g={objectiveId:'personal',weekStart:weekStart(date),minutes:15,questions:null,reviews:null,availableDays:all,dailyMinutes:5};
 for(const candidate of [g,{...g,minutes:25}])assert.throws(()=>saveWeeklyGoal(s,candidate),/25/);
 assert.equal(s.weeklyGoals.length,0);s.weeklyGoals.push(g);
 assert.equal(weeklyGoalFor(s,date).minutes,25);assert.equal(weeklyGoalFor(s,date).dailyMinutes,25);
 recordStudy(s,'Sessão curta','study',15);assert.equal(goalProgress(s,g)[0].remaining,10);
 assert.deepEqual(s.weeklyGoals[0],g);assert.deepEqual(validateBackup(s).weeklyGoals,s.weeklyGoals);
 const previous={...g,weekStart:shiftDay(g.weekStart,-7)};s.weeklyGoals.push(previous);
 assert.equal(weeklyGoalFor(s,previous.weekStart).minutes,15);
 saveWeeklyGoal(s,{...g,minutes:25,dailyMinutes:25});assert.equal(s.weeklyGoals[0].minutes,25);
});

test('legacy cycle recommendations, generation and forecast use 25 while completed block records stay intact',()=>{
 const s=initialState();s.subjects.push({id:'subject',name:'Português',discipline:'',archived:false,revisions:Array(5).fill(false),updatedAt:new Date().toISOString()});
 s.cycleBlockCount=2;s.cycleBlocks[0]={...s.cycleBlocks[0],subject:'Português',subjectId:'subject',durationMinutes:5,plannedDate:date,fixed:true};
 const original=structuredClone(s.cycleBlocks[0]),item=recommendations(s).find(x=>x.blockId===original.id);
 assert.equal(item.goalMinutes,25);assert.equal(recommendationForTime(s,25).goalMinutes,25);assert.deepEqual(s.cycleBlocks[0],original);
 assert.equal(weeklyForecast(s,date).find(x=>x.date===date).cycleMinutes,25);
 assert.throws(()=>proposeCycle(s,[{key:'subject:subject',priority:1}],50,24),/25/);
 const proposal=proposeCycle(s,[{key:'subject:subject',priority:1}],50,25);
 assert.equal(proposal.fixedMinutes,25);assert.equal(proposal.rows.length,1);
 const before=structuredClone(s);assert.throws(()=>applyCycle(s,{...proposal,rows:proposal.rows.map(r=>({...r,minutes:24}))}),/25/);assert.deepEqual(s,before);
 applyCycle(s,proposal);assert.deepEqual(s.cycleBlocks[0],original);assert.equal(s.cycleBlocks[1].durationMinutes,25);
});
