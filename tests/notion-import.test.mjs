import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,stats,validateBackup,recordStudy} from '../lib/system/model.ts';
import {applyNotionCatalog,notionCatalog} from '../lib/system/notion-catalog.ts';
import {recommendations,coursePriority,startFocus,discardFocus} from '../lib/system/engine.ts';

test('imports all 94 themes and 438 children with eight disciplines and no invented progress',()=>{
 const s=applyNotionCatalog(initialState());
 assert.equal(s.contestSubjects.length,94);assert.equal(s.microtopics.length,438);
 assert.equal(new Set(s.contestSubjects.map(c=>c.discipline)).size,8);
 assert.equal(s.microtopics.filter(m=>m.done).length,0);assert.equal(s.sessions.length,0);
 assert.equal(stats(s).xp,0);assert.equal(stats(s).gold,0);
 assert.equal(validateBackup(s).microtopics.length,438);
 for(const c of s.contestSubjects)assert.ok(Number.isFinite(coursePriority(c).score));
});
test('preserves source decimal percentages and theme to microtopic focus context',()=>{
 const s=applyNotionCatalog(initialState());
 const micro=s.microtopics.find(m=>m.title==='Câmbio comercial e câmbio turismo');
 const course=s.contestSubjects.find(c=>c.id===micro.courseId);
 assert.equal(course.name,'7 — MERCADO DE CÂMBIO');assert.equal(course.weight,1.5);
 assert.equal(course.macro,15);assert.equal(micro.incidence,25.64);
 assert.equal(coursePriority(course,micro).score,57.69);
 const recommendation=recommendations(s).find(r=>r.microtopicId===micro.id);
 startFocus(s,recommendation);assert.equal(s.activeFocus.title,micro.title);
 assert.equal(s.activeFocus.subtitle,course.name);discardFocus(s);
 const sameNames=s.microtopics.filter(m=>m.title==='Cálculo do principal (C)');
 assert.equal(sameNames.length,2);assert.notEqual(sameNames[0].courseId,sameNames[1].courseId);
});
test('merges existing themes without replacing IDs, completions, settings or study history',()=>{
 const s=initialState(),course=notionCatalog.courses[0],micro=notionCatalog.microtopics.find(m=>m.courseId===course.id);
 s.contestSubjects.push({...course,id:'existing-theme',weight:2});
 s.microtopics.push({...micro,id:'existing-micro',courseId:'existing-theme',done:true,completedAt:new Date().toISOString(),notes:'Minhas notas'});
 recordStudy(s,'Estudo anterior','study',35);s.preferences.primary='#abcdef';
 const history=structuredClone(s.sessions),profile=structuredClone(s.profile);
 applyNotionCatalog(s);
 assert.equal(s.contestSubjects.length,94);assert.equal(s.microtopics.length,438);
 assert.equal(s.contestSubjects[0].weight,2);assert.equal(s.microtopics[0].done,true);
 assert.equal(s.microtopics[0].notes,'Minhas notas');assert.equal(s.preferences.primary,'#abcdef');
 assert.deepEqual(s.sessions,history);assert.deepEqual(s.profile,profile);
 assert.equal(s.microtopics[0].courseId,'existing-theme');validateBackup(s);
});
test('catalog migration is idempotent and backup round trips do not restore deleted content',()=>{
 const s=applyNotionCatalog(initialState()),before=structuredClone(s);
 applyNotionCatalog(s);assert.deepEqual(s,before);
 s.microtopics.pop();const restored=validateBackup(JSON.parse(JSON.stringify(s)));
 applyNotionCatalog(restored);assert.equal(restored.microtopics.length,437);
 assert.equal(restored.catalogImports.length,1);
});
