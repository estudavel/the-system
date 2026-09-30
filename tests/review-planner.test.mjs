import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,today,shiftDay} from '../lib/system/model.ts';
import {applyOverdueRecovery,estimateMinutesPerReview,intervalFeedback,planOverdueRecovery,recurringDifficulty,reviewLoad} from '../lib/system/review-planner.ts';

const review=(id,due,seriesId=id)=>({id,seriesId,title:id,kind:'recall',subjectId:null,objectiveId:'personal',due,done:false,answer:'',completedAt:null,stage:0});

test('review load separates overdue, today, future and undated items',()=>{
 const date='2026-09-25',rows=[review('late','2026-09-23'),review('today',date),review('future','2026-09-28'),review('none',null)];
 const load=reviewLoad(rows,date);assert.equal(load.overdue.length,1);assert.equal(load.dueToday.length,1);assert.equal(load.urgent.length,2);assert.equal(load.future.length,1);assert.equal(load.undated.length,1);
});

test('effort estimate uses median real session minutes per recall and has a clear fallback',()=>{
 const s=initialState();assert.deepEqual(estimateMinutesPerReview(s),{minutes:5,samples:0,estimated:false});
 s.recallHistory=[0,1,2].map((i)=>({id:`h${i}`,reviewId:`r${i}`,seriesId:`s${i}`,title:'Recall',stage:0,rating:'good',attempt:'try',date:`2026-09-${20+i}`,nextDue:null}));
 s.sessions=[4,6,20].map((minutes,i)=>({id:`s${i}`,date:`2026-09-${20+i}`,kind:'recall',activity:'review',minutes,seconds:minutes*60,subjectId:null,title:'Recall'}));
 assert.deepEqual(estimateMinutesPerReview(s),{minutes:6,samples:3,estimated:true});
});

test('effort estimate attributes linked review sessions and ignores unrelated review activity',()=>{
 const s=initialState();
 s.recallHistory=[{id:'h1',reviewId:'r1',seriesId:'r1',title:'R1',stage:0,rating:'good',attempt:'',date:'2026-09-20',nextDue:null},{id:'h2',reviewId:'r2',seriesId:'r2',title:'R2',stage:0,rating:'good',attempt:'',date:'2026-09-20',nextDue:null}];
 s.sessions=[{id:'linked',date:'2026-09-20',kind:'portal',activity:'review',minutes:8,seconds:480,reviewIds:['r1','r2'],subjectId:null,title:'Dois recalls'},{id:'other',date:'2026-09-20',kind:'review',activity:'review',minutes:30,seconds:1800,subjectId:null,title:'Revisão geral'}];
 assert.deepEqual(estimateMinutesPerReview(s),{minutes:4,samples:1,estimated:true});
});

test('recovery preview balances overdue reviews within capacity and leaves overflow overdue',()=>{
 const date='2026-09-25',rows=[review('old','2026-09-20'),review('new','2026-09-24'),review('today',date),review('future',shiftDay(date,1)),review('later',shiftDay(date,2))];
 const plan=planOverdueRecovery(rows,date,3,2);assert.equal(plan.moves.length,2);assert.equal(plan.remaining.length,0);assert.deepEqual(plan.moves.map(x=>x.toDate),[date,shiftDay(date,1)]);assert.ok(plan.loadByDate.every(x=>x.total<=2));
 const tight=planOverdueRecovery(rows,date,1,2);assert.equal(tight.moves.length,1);assert.equal(tight.remaining.length,1);
});

test('applying a recovery plan changes only still-matching pending reviews and records every original date',()=>{
 const s=initialState(),date=today(),a=review('late-a',shiftDay(date,-3)),b=review('late-b',shiftDay(date,-1)),oldBDue=b.due;s.reviews=[a,b];const plan=planOverdueRecovery(s.reviews,date,3,1);s.reviews[0].due=shiftDay(date,-4);const changed=applyOverdueRecovery(s,plan,'2026-09-25T12:00:00.000Z');assert.equal(changed,1);assert.equal(s.reviewReschedules.length,1);assert.equal(s.reviewReschedules[0].fromDate,oldBDue);assert.equal(s.reviewReschedules[0].source,'recovery');
});

test('recurring difficulty uses the most recent three evaluations in one series',()=>{
 const s=initialState(),r=review('next','2026-09-25','same');s.recallHistory=[['a','hard'],['b','good'],['c','hard'],['old','hard']].map(([id,rating],i)=>({id,reviewId:id,seriesId:'same',title:'T',stage:0,rating,attempt:'',date:`2026-09-${String(21+i).padStart(2,'0')}`,nextDue:null}));
 assert.deepEqual(recurringDifficulty(s,r),{recent:3,hard:2,recurring:true,lastRating:'hard'});
});

test('interval tracking reports manual changes and next-review outcome samples',()=>{
 const s=initialState();s.recallHistory=[{id:'a',reviewId:'a',seriesId:'s',title:'T',stage:0,rating:'hard',attempt:'',date:'2026-09-20',suggestedDue:'2026-09-21',nextDue:'2026-09-23',followUpRating:'good'},{id:'b',reviewId:'b',seriesId:'s',title:'T',stage:0,rating:'easy',attempt:'',date:'2026-09-23',suggestedDue:'2026-09-26',nextDue:'2026-09-26'}];
 assert.deepEqual(intervalFeedback(s),{suggestions:2,changed:1,changeRate:50,evaluated:1,helpful:1,helpfulRate:100});
});
