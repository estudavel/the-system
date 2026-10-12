import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,today,shiftDay,scheduleMissionPlan,daily,claimDaily,stats,validateBackup} from '../lib/system/model.ts';
import {missionWeek,missionClaims,cancelPendingMissionPlan,missionRhythms} from '../lib/system/mission-routine.ts';
const all=[0,1,2,3,4,5,6];
test('week preview applies the pending plan tomorrow and never awards progress',()=>{
 const s=initialState(),now=today(),tomorrow=shiftDay(now,1),weekday=new Date(tomorrow+'T12:00:00').getDay();
 scheduleMissionPlan(s,{activeDays:all.filter(x=>x!==weekday),goals:[{kind:'minutes',target:25}]});
 const before=structuredClone(s),week=missionWeek(s);
 assert.equal(week.length,7);assert.equal(week[0].personalized,false);assert.equal(week[1].rest,true);assert.equal(week[2].goals[0].target,25);assert.equal(week[6].date,shiftDay(now,6));assert.deepEqual(s,before);
});
test('cancel only removes tomorrow and restores the prior schedule without changing rewards',()=>{
 const s=initialState();scheduleMissionPlan(s,{activeDays:all,goals:[{kind:'minutes',target:25}]},shiftDay(today(),-1));
 scheduleMissionPlan(s,{activeDays:[1],goals:[{kind:'questions',target:10}]});
 const before=stats(s),todayMission=daily(s);cancelPendingMissionPlan(s);
 assert.equal(s.missionPlans.length,1);assert.equal(missionWeek(s)[1].goals[0].kind,'minutes');assert.deepEqual(daily(s),todayMission);assert.deepEqual(stats(s),before);assert.throws(()=>cancelPendingMissionPlan(s));
 assert.equal(validateBackup(s).missionPlans.length,1);
});
test('cancel cannot remove a configuration that has already started',()=>{
 const s=initialState();scheduleMissionPlan(s,{activeDays:all,goals:[{kind:'minutes',target:25}]},shiftDay(today(),-1));
 const before=structuredClone(s);assert.throws(()=>cancelPendingMissionPlan(s));assert.deepEqual(s,before);
});
test('history uses saved claims and keeps their targets after the next plan changes',()=>{
 const s=initialState();scheduleMissionPlan(s,{activeDays:all,goals:[{kind:'minutes',target:25}]},shiftDay(today(),-1));
 s.sessions.push({id:'first',title:'Teoria',date:today(),kind:'study',activity:'theory',subjectId:null,minutes:25});
 claimDaily(s);const saved=missionClaims(s);
 scheduleMissionPlan(s,{activeDays:all,goals:[{kind:'minutes',target:25}]});
 assert.deepEqual(missionClaims(s),saved);assert.equal(saved[0].items[0].target,25);assert.throws(()=>claimDaily(s));
 assert.deepEqual(missionClaims(validateBackup(s)),saved);
});
test('history ignores unclaimed checklists and preserves legacy claims',()=>{
 const s=initialState();s.quests=[{date:today(),claimed:false,steps:Array(6).fill(true)},{date:shiftDay(today(),-1),claimed:true,steps:Array(6).fill(true)}];
 assert.deepEqual(missionClaims(s),[{date:shiftDay(today(),-1),items:null}]);
});
test('recovery rhythm provides a real 25-minute goal, not automatic rewards',()=>{
 const s=initialState();scheduleMissionPlan(s,{activeDays:all,goals:missionRhythms.recovery.goals},shiftDay(today(),-1));
 assert.equal(daily(s).items[0].target,25);assert.deepEqual(daily(s).steps,[false]);assert.throws(()=>claimDaily(s));
});
