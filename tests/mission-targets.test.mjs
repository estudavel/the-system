import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,today,shiftDay,stats} from '../lib/system/model.ts';
import {addFirstContent} from '../lib/system/first-steps.ts';
import {startFocus} from '../lib/system/engine.ts';
import {missionFocusTargets} from '../lib/system/mission-targets.ts';
import {openSessionSummary,saveSessionSummary} from '../lib/system/theme-agent.ts';

test('mission suggests a real microtopic and keeps its link when focus starts',()=>{
 const s=initialState();addFirstContent(s,'Inglês','Saudações');const before=stats(s);
 const [target]=missionFocusTargets(s,'minutes');assert.equal(target.title,'Saudações');assert.equal(target.microtopicId,s.microtopics[0].id);assert.equal(target.courseId,s.contestSubjects[0].id);
 startFocus(s,target);assert.equal(s.activeFocus.microtopicId,target.microtopicId);assert.equal(s.activeFocus.courseId,target.courseId);assert.deepEqual(stats(s),before);
 const began=s.activeFocus.startedAt;openSessionSummary(s,began+15*60000);saveSessionSummary(s);
 assert.equal(s.sessions[0].microtopicId,target.microtopicId);assert.equal(s.microtopics[0].done,false);assert.equal(s.reviews.length,0);
});
test('maintenance prefers a previously studied content, never fabricates an option for an empty catalog',()=>{
 const s=initialState();assert.deepEqual(missionFocusTargets(s,'reviews'),[]);
 addFirstContent(s,'Matemática','Porcentagem');const course=s.contestSubjects[0],micro=s.microtopics[0];
 s.sessions.push({id:'older',courseId:course.id,microtopicId:micro.id,kind:'study',title:micro.title,date:shiftDay(today(),-1),minutes:15,subjectId:null});
 const targets=missionFocusTargets(s,'reviews');assert.equal(targets[0].title,'Porcentagem');assert.equal(targets[0].courseId,course.id);
});
