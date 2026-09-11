import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,today,shiftDay,stats,validateBackup} from '../lib/system/model.ts';
import {applyNotionCatalog} from '../lib/system/notion-catalog.ts';
import {themeRecommendations,deferRecommendation,restoreRecommendation,chooseRecommendation,openStudiedSummary,saveSessionSummary} from '../lib/system/theme-agent.ts';
import {discardFocus} from '../lib/system/engine.ts';
const setup=()=>applyNotionCatalog(initialState());
test('deferring changes only the queue, survives backup and expires tomorrow',()=>{
 const s=setup(),first=themeRecommendations(s)[0],before=stats(s);
 deferRecommendation(s,first.id);assert.ok(!themeRecommendations(s).some(x=>x.id===first.id));assert.ok(themeRecommendations(s,today(),true).some(x=>x.id===first.id));
 assert.deepEqual(stats(s),before);assert.equal(s.microtopics.filter(x=>x.done).length,0);
 assert.equal(validateBackup(s).agentDeferrals[0].id,first.id);
 assert.ok(themeRecommendations(s,shiftDay(today(),1)).some(x=>x.id===first.id));
 restoreRecommendation(s,first.id);assert.equal(themeRecommendations(s)[0].id,first.id);
});
test('explicit choice restores a deferred item and lasts only for today',()=>{
 const s=setup(),original=themeRecommendations(s)[0],choice=themeRecommendations(s).at(-1);
 deferRecommendation(s,choice.id);chooseRecommendation(s,choice.id);
 assert.equal(themeRecommendations(s)[0].id,choice.id);assert.equal(s.agentDeferrals.length,0);
 assert.equal(themeRecommendations(s,shiftDay(today(),1))[0].id,original.id);
 const snapshot=structuredClone(s);assert.throws(()=>chooseRecommendation(s,'missing'));assert.deepEqual(s,snapshot);
});
test('already studied opens a paused empty summary and grants nothing until valid save',()=>{
 const s=setup(),item=themeRecommendations(s)[0],before=stats(s);openStudiedSummary(s,item,Date.now());
 assert.equal(s.activeFocus.phase,'summary');assert.equal(s.activeFocus.startedAt,null);assert.equal(s.activeFocus.summary.minutes,0);assert.deepEqual(stats(s),before);
 assert.throws(()=>saveSessionSummary(s));assert.throws(()=>deferRecommendation(s,item.id));assert.throws(()=>chooseRecommendation(s,item.id));
 discardFocus(s);assert.deepEqual(stats(s),before);
});
test('saved receipt includes every scheduled date and choice clears after saving',()=>{
 const s=setup(),item=themeRecommendations(s).find(x=>s.microtopics.filter(m=>m.courseId===x.courseId).length>=4);
 chooseRecommendation(s,item.id);openStudiedSummary(s,item);const d=s.activeFocus.summary;d.minutes=30;
 const micros=s.microtopics.filter(m=>m.courseId===item.courseId).slice(0,4);
 d.selections=micros.map((m,i)=>({microtopicId:m.id,status:'done',due:shiftDay(today(),i+1)}));
 const receipt=saveSessionSummary(s);assert.equal(receipt.scheduled.length,4);assert.equal(receipt.title,item.title);assert.equal(receipt.seconds,1800);assert.equal(s.agentChoice,null);
 for(const [i,row] of receipt.scheduled.entries()){assert.equal(row.due,shiftDay(today(),i+1));assert.ok(s.reviews.some(r=>r.title===row.title&&r.due===row.due&&!r.done));}
 assert.equal(s.sessions.length,1);assert.throws(()=>saveSessionSummary(s));
});
test('older backups gain default controls without losing records',()=>{
 const s=setup();delete s.agentChoice;delete s.agentDeferrals;const result=validateBackup(s);
 assert.equal(result.agentChoice,null);assert.deepEqual(result.agentDeferrals,[]);assert.equal(result.contestSubjects.length,94);
});

test('receipt distinguishes completed recall series from unperformed pending recalls',()=>{
 const s=setup(),item=themeRecommendations(s).find(x=>s.microtopics.filter(m=>m.courseId===x.courseId).length>=2),micros=s.microtopics.filter(m=>m.courseId===item.courseId).slice(0,2);
 micros.forEach((m,i)=>s.reviews.push({id:'receipt-recall-'+i,title:m.title,kind:'recall',subjectId:null,microtopicId:m.id,stage:4,due:today(),done:false,completedAt:null,answer:'Material'}));
 const recall=themeRecommendations(s)[0];openStudiedSummary(s,recall);const d=s.activeFocus.summary;d.minutes=5;d.recalls[0].attempt='Minha lembrança';d.recalls[0].revealed=true;
 const receipt=saveSessionSummary(s);assert.equal(receipt.scheduled.length,1);assert.equal(receipt.scheduled[0].due,null);assert.equal(receipt.pendingRecalls,1);assert.equal(s.reviews.filter(x=>!x.done).length,1);
});
