import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,stats,today,shiftDay,validateBackup} from '../lib/system/model.ts';
import {applyNotionCatalog} from '../lib/system/notion-catalog.ts';
import {themeRecommendations,recommendationForTime,openSessionSummary,saveSessionSummary} from '../lib/system/theme-agent.ts';
import {startFocus,resumeFocus,recoverFocus,discardFocus} from '../lib/system/engine.ts';
const at=Date.now();
function setup(){const s=applyNotionCatalog(initialState()),item=themeRecommendations(s).find(x=>x.kind==='portal');startFocus(s,item,at);return {s,item,micros:s.microtopics.filter(m=>m.courseId===item.courseId)};}
test('agent has one academic entry per theme and grouped recalls keep individual stages',()=>{
 const {s,micros,item}=setup();assert.equal(themeRecommendations(s).filter(x=>x.courseId&&x.kind!=='recall').length,94);
 assert.equal(s.activeFocus.title,item.title);assert.equal(s.activeFocus.microtopicId,null);discardFocus(s);
 for(const [i,m] of micros.slice(0,2).entries())s.reviews.push({id:'r'+i,title:m.title,kind:'recall',subjectId:null,microtopicId:m.id,stage:i,due:today(),done:false,completedAt:null,answer:'Referência'});
 const queue=themeRecommendations(s);assert.equal(queue[0].kind,'recall');assert.equal(queue[0].reviewIds.length,2);assert.equal(queue[0].title,item.title);assert.equal(queue.filter(x=>x.courseId===item.courseId).length,1);
});
test('available time selects a bounded action and its objective survives recovery and saving',()=>{
 const {s,micros}=setup();discardFocus(s);
 for(let i=0;i<4;i++)s.reviews.push({id:`time-r${i}`,title:micros[i].title,kind:'recall',subjectId:null,microtopicId:micros[i].id,stage:0,due:today(),done:false,completedAt:null,answer:'Referência'});
 const short=recommendationForTime(s,25);assert.equal(short.kind,'recall');assert.equal(short.reviewIds.length,4);assert.equal(short.goalMinutes,25);assert.match(short.objective,/antes de conferir/);
 startFocus(s,short,at);assert.equal(s.activeFocus.objective,short.objective);
 const restored=recoverFocus(validateBackup(JSON.parse(JSON.stringify(s))));assert.equal(restored.activeFocus.recovered,true);assert.equal(restored.activeFocus.objective,short.objective);
 openSessionSummary(restored,at+15*60000);restored.activeFocus.summary.minutes=12;restored.activeFocus.summary.durationEdited=true;restored.activeFocus.summary.objectiveResult='partial';
 saveSessionSummary(restored);assert.equal(restored.sessions[0].minutes,12);assert.equal(restored.sessions[0].objectiveResult,'partial');assert.equal(restored.sessions[0].objective,short.objective);assert.equal(restored.reviews.filter(r=>r.done).length,0);
});
test('summary pauses without granting progress; save records ongoing and completed microtopics once',()=>{
 const {s,micros}=setup();openSessionSummary(s,at+40*60000);assert.equal(s.activeFocus.startedAt,null);assert.equal(stats(s).minutes,0);
 const d=s.activeFocus.summary;d.selections=[{microtopicId:micros[0].id,status:'done',due:shiftDay(today(),1)},{microtopicId:micros[1].id,status:'ongoing',due:shiftDay(today(),1)}];
 d.activity='questions';d.questions=10;d.hits=8;d.note='Caçada de teste';
 const before=stats(s),receipt=saveSessionSummary(s),after=stats(s);
 assert.equal(after.minutes,40);assert.equal(after.gold,50);assert.equal(after.questions,10);
 assert.equal(receipt.seconds,2400);assert.equal(receipt.questions,10);assert.equal(receipt.hits,8);
 assert.equal(receipt.goldGained,after.gold-before.gold);assert.equal(receipt.xpGained,after.xp-before.xp);
 assert.equal(s.sessions.length,1);assert.equal(s.sessions[0].studied.length,2);assert.equal(s.microtopics.find(x=>x.id===micros[0].id).done,true);assert.equal(s.microtopics.find(x=>x.id===micros[1].id).done,false);
 assert.equal(s.reviews.length,1);assert.equal(s.reviews[0].due,shiftDay(today(),1));assert.throws(()=>saveSessionSummary(s));validateBackup(s);
});
test('general theme study creates time but no microtopic completions or reviews',()=>{
 const {s,item}=setup();openSessionSummary(s,at+10*60000);saveSessionSummary(s);
 assert.equal(s.reviews.length,0);assert.equal(s.microtopics.filter(x=>x.done).length,0);
 assert.equal(themeRecommendations(s).find(x=>x.courseId===item.courseId).kind,'reinforcement');
});
test('invalid summary is atomic and corrected duration, notes and selections survive recovery',()=>{
 const {s,micros}=setup();openSessionSummary(s,at+25*60000);const d=s.activeFocus.summary;
 d.minutes=30;d.durationEdited=true;d.activity='questions';d.questions=3;d.hits=4;
 const snapshot=structuredClone(s);assert.throws(()=>saveSessionSummary(s));assert.deepEqual(s,snapshot);
 d.hits=2;d.selections=[{microtopicId:micros[0].id,status:'done',due:shiftDay(today(),2)}];
 const restored=recoverFocus(validateBackup(JSON.parse(JSON.stringify(s))));assert.equal(restored.activeFocus.phase,'summary');assert.equal(restored.activeFocus.summary.minutes,30);
 restored.activeFocus.phase='focus';resumeFocus(restored,at+35*60000);openSessionSummary(restored,at+40*60000);
 assert.equal(restored.activeFocus.summary.minutes,30);assert.equal(restored.activeFocus.summary.selections.length,1);
 saveSessionSummary(restored);assert.equal(restored.reviews[0].due,shiftDay(today(),2));
});
test('grouped recall saves one timed session and leaves unperformed reviews pending',()=>{
 const {s,micros}=setup();discardFocus(s);
 for(const [i,m] of micros.slice(0,2).entries())s.reviews.push({id:'r'+i,title:m.title,kind:'recall',subjectId:null,microtopicId:m.id,stage:i,due:today(),done:false,completedAt:null,answer:'Referência'});
 startFocus(s,themeRecommendations(s)[0],at);s.activeFocus.summary.recalls[0].attempt='Lembrei do conceito';s.activeFocus.summary.recalls[0].revealed=true;
 openSessionSummary(s,at+15*60000);saveSessionSummary(s);
 assert.equal(s.sessions.length,1);assert.equal(stats(s).minutes,15);assert.equal(s.recallHistory.length,1);
 assert.equal(s.reviews.find(x=>x.id==='r1').done,false);assert.equal(s.reviews.filter(x=>x.done).length,1);
});
test('discarding the summary discards checklist, corrected time and questions',()=>{
 const {s,micros}=setup();openSessionSummary(s,at+60*60000);s.activeFocus.summary.selections=[{microtopicId:micros[0].id,status:'done',due:shiftDay(today(),1)}];
 discardFocus(s);assert.equal(s.sessions.length,0);assert.equal(s.reviews.length,0);assert.equal(stats(s).gold,0);assert.equal(stats(s).conquered,0);
});

test('first session receipt guides only the first saved study, never a discarded attempt',()=>{
 const {s,item}=setup();openSessionSummary(s,at+10*60000);const receipt=saveSessionSummary(s);assert.equal(receipt.firstStudy,true);
 startFocus(s,item,at+11*60000);openSessionSummary(s,at+12*60000);assert.equal(saveSessionSummary(s).firstStudy,false);
 const {s:empty,item:other}=setup();discardFocus(empty);startFocus(empty,other,at);openSessionSummary(empty,at+60000);assert.equal(saveSessionSummary(empty).firstStudy,true);
});

test('time recommendation respects an explicit daily theme choice and keeps reviews pending',()=>{
 const s=applyNotionCatalog(initialState()),queue=themeRecommendations(s),choice=queue.at(-1),other=queue[0];
 const micro=s.microtopics.find(m=>m.courseId===other.courseId);
 s.reviews.push({id:'urgent-choice-test',title:micro.title,kind:'recall',subjectId:null,microtopicId:micro.id,stage:0,due:today(),done:false,completedAt:null,answer:'Material'});
 s.agentChoice={id:choice.id,date:today()};const before=structuredClone(s);
 const recommendation=recommendationForTime(s,40);
 assert.equal(recommendation.id,choice.id);assert.equal(recommendation.goalMinutes,40);assert.ok(recommendation.objective);assert.deepEqual(s,before);
 s.agentChoice=null;assert.equal(recommendationForTime(s,25).kind,'recall');
});
