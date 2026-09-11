import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,today,shiftDay} from '../lib/system/model.ts';
import {dailyJourney,journeyDuration} from '../lib/system/journey.ts';
const row=(id,extra={})=>({id,title:id,date:today(),kind:'study',subjectId:null,minutes:10,...extra});
test('today counts saved study time and completed hunts without daily or other-date records',()=>{
 const s=initialState();
 s.sessions=[row('precise',{minutes:1,seconds:45}),row('legacy'),row('interrupted',{minutes:3,completed:false}),row('quest',{kind:'daily'}),row('yesterday',{date:shiftDay(today(),-1)}),row('future',{date:shiftDay(today(),1)})];
 const j=dailyJourney(s);
 assert.equal(j.seconds,825);assert.equal(j.completed,2);assert.equal(j.sessions.length,3);assert.equal(j.streak,2);
 assert.equal(journeyDuration(j.seconds),'13 min');assert.equal(journeyDuration(45),'< 1 min');assert.equal(journeyDuration(3660),'1 h 1 min');
});
test('empty day has no fabricated progress and yesterday keeps the existing streak alive',()=>{
 const s=initialState();assert.equal(dailyJourney(s).completed,0);assert.equal(dailyJourney(s).seconds,0);assert.equal(dailyJourney(s).streak,0);
 s.sessions=[row('yesterday',{date:shiftDay(today(),-1)})];assert.equal(dailyJourney(s).streak,1);assert.equal(dailyJourney(s).seconds,0);
 s.sessions=[];assert.equal(dailyJourney(s).streak,0);
});
