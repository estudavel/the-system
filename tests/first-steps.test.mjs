import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,validateBackup,stats} from '../lib/system/model.ts';
import {addFirstContent,needsFirstSteps,shouldOpenFirstSteps} from '../lib/system/first-steps.ts';
import {displayTerm} from '../lib/system/terminology.ts';
test('first content is explicit, idempotent and gives no study credit',()=>{const s=initialState(),before=stats(s);assert.equal(needsFirstSteps(s),true);addFirstContent(s,' Inglês ',' Conversação ');addFirstContent(s,'inglês','conversação');assert.equal(s.contestSubjects.length,1);assert.equal(s.microtopics.length,1);assert.equal(s.microtopics[0].done,false);assert.equal(s.sessions.length,0);assert.deepEqual(stats(s),before);assert.equal(needsFirstSteps(s),false);assert.equal(validateBackup(s).microtopics.length,1);});
test('invalid first content is rejected before changing the catalog',()=>{const s=initialState();assert.throws(()=>addFirstContent(s,'Matemática',' '));assert.throws(()=>addFirstContent(s,'x'.repeat(121),'Teste'));assert.equal(s.contestSubjects.length,0);});
test('legacy accounts and language preferences preserve records and empty catalogs',()=>{const old=initialState();const restored=validateBackup(old);assert.equal(restored.contestSubjects.length,0);restored.preferences.languageMode='plain';restored.preferences.onboardingDismissed=true;const copy=validateBackup(restored);assert.equal(copy.preferences.languageMode,'plain');assert.equal(needsFirstSteps(copy),false);assert.equal(displayTerm('Absorção de mana','plain'),'Estudo de teoria');assert.equal(displayTerm('Absorção de mana'),'Absorção de mana');assert.equal(displayTerm('Meu conteúdo','plain'),'Meu conteúdo');});

test('first entry opens once; visitors, returning users and active sessions are not interrupted',()=>{const s=initialState();assert.equal(shouldOpenFirstSteps(s),true);assert.equal(shouldOpenFirstSteps(s,true),false);s.preferences.onboardingSeen=true;assert.equal(shouldOpenFirstSteps(validateBackup(s)),false);delete s.preferences.onboardingSeen;s.preferences.onboardingDismissed=true;assert.equal(shouldOpenFirstSteps(s),false);delete s.preferences.onboardingDismissed;addFirstContent(s,'Biologia','Células');assert.equal(shouldOpenFirstSteps(s),false);const active=initialState();active.activeFocus={id:'active'};assert.equal(shouldOpenFirstSteps(active),false);});

test('onboarding drafts survive backup restore without creating study progress',()=>{
 const s=initialState();s.onboarding={step:1,name:'Ana',objective:'Inglês',subject:'Conversação',topic:'Apresentações'};
 const restored=validateBackup(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(restored.onboarding,s.onboarding);assert.equal(restored.sessions.length,0);assert.equal(restored.contestSubjects.length,0);
});
test('first study checklist uses real records and ignores reward-only sessions',async()=>{
 const {firstStudyProgress,canResumeFirstSteps}=await import('../lib/system/first-steps.ts');
 const s=initialState();assert.deepEqual(firstStudyProgress(s).map(x=>x.done),[false,false,false,false]);
 s.onboarding={step:2,name:'Ana',objective:'Idioma',subject:'Inglês',topic:'Verbos'};addFirstContent(s,'Inglês','Verbos');
 assert.equal(canResumeFirstSteps(s),true);assert.deepEqual(firstStudyProgress(s).map(x=>x.done),[true,false,false,false]);
 s.sessions.push({id:'reward',kind:'daily',minutes:10});assert.equal(firstStudyProgress(s)[1].done,false);
 s.sessions.push({id:'study',kind:'study',minutes:10});assert.equal(firstStudyProgress(s)[1].done,true);
 s.preferences.onboardingDismissed=true;assert.equal(canResumeFirstSteps(s),false);
});
