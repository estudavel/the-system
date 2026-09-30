import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../lib/system/model.ts';
import {weeklyForecast} from '../lib/system/calendar-planner.ts';

test('weekly forecast combines mission, due reviews, scheduled cycle blocks, and important dates',()=>{
 const s=initialState('2026-09-28');s.cycleBlockCount=1;
 s.missionPlans=[{effectiveFrom:'2026-09-28',activeDays:[1,2,3,4,5,6,0],goals:[{kind:'minutes',target:30},{kind:'questions',target:5}]}];
 s.reviews=[{id:'r',title:'Revisão',kind:'subject',subjectId:null,due:'2026-09-28',done:false,answer:'',completedAt:null,stage:0}];
 s.cycleBlocks[0].subject='Matemática';s.cycleBlocks[0].durationMinutes=25;s.cycleBlocks[0].plannedDate='2026-09-28';
 s.entries=[{id:'event',kind:'plan',title:'Simulado',body:'',date:'2026-09-28',done:false,createdAt:'2026-09-01T00:00:00.000Z'}];
 const week=weeklyForecast(s,'2026-10-01'),monday=week[0];
 assert.equal(monday.date,'2026-09-28');assert.equal(monday.missionMinutes,40);assert.equal(monday.reviewCount,1);assert.equal(monday.reviewMinutes,5);assert.equal(monday.cycleMinutes,25);assert.equal(monday.estimatedMinutes,70);assert.equal(monday.entries.length,1);assert.equal(week.length,7);
});

test('forecast starts on Monday and keeps rest-day load at zero',()=>{
 const s=initialState('2026-09-28');s.missionPlans=[{effectiveFrom:'2026-09-28',activeDays:[1],goals:[{kind:'minutes',target:30}]}];
 const week=weeklyForecast(s,'2026-09-30');assert.equal(week[0].date,'2026-09-28');assert.equal(week[0].missionMinutes,30);assert.equal(week[2].rest,true);assert.equal(week[2].estimatedMinutes,0);
});
