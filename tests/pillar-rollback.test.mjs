import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,recordStudy,stats,validateBackup,today} from '../lib/system/model.ts';
import {cloudSnapshot,readImport} from '../lib/cloud/snapshot.ts';

function personalState({legacy=false}={}){
 const s=initialState();
 s.pillarMode='personal';
 s.objectives[0].pillarId='retired-front';
 s.pillars=[...(legacy?s.pillars.map(p=>({...p,legacy:true,archived:true})):[]),{id:'retired-front',name:'Minha área',description:'Propósito preservado',legacy:false,archived:false}];
 s.disciplines=[{id:'rollback-discipline',name:'Disciplina',objectiveId:'personal',archived:false}];
 s.subjects=[{id:'rollback-subject',name:'Conteúdo existente',discipline:'Disciplina',objectiveId:'personal',disciplineId:'rollback-discipline',pillar:legacy?'knowledge':null,theory:true,revisions:[true,false,false,false,false],notes:'Anotação existente',updatedAt:new Date().toISOString(),archived:false}];
 recordStudy(s,'Estudo anterior','study',25,'rollback-subject',{date:today(),activity:'theory'});
 return s;
}

test('rollback keeps customized old pillars, all studies and retired front links without mutating the input',()=>{
 const input=personalState({legacy:true});input.pillars[0].name='Meu conhecimento';input.pillars[0].description='Descrição anterior';
 const before=structuredClone(input),totals=stats(input),restored=validateBackup(input);
 assert.deepEqual(input,before);
 assert.equal(restored.pillars.length,4);assert.equal(restored.pillars[0].name,'Meu conhecimento');assert.equal(restored.pillars[0].description,'Descrição anterior');
 assert.equal(restored.subjects[0].pillar,'knowledge');assert.equal(restored.subjects[0].notes,'Anotação existente');assert.deepEqual(restored.sessions,before.sessions);assert.deepEqual(stats(restored),totals);
 assert.equal(restored.retiredPersonalFronts.pillars.length,5);assert.equal(restored.retiredPersonalFronts.objectives[0].pillarId,'retired-front');
 assert.equal('pillarMode' in restored,false);assert.equal('pillarId' in restored.objectives[0],false);
});

test('a fresh personal-front state remains readable with no guessed subject assignment or lost weekly goal',()=>{
 const input=personalState();input.weeklyGoals=[{objectiveId:'personal',weekStart:'2026-09-28',minutes:120,questions:null,reviews:null,availableDays:[1,2,3],dailyMinutes:45}];
 const before=stats(input),restored=validateBackup(input);
 assert.deepEqual(restored.pillars,initialState().pillars);assert.equal(restored.subjects[0].pillar,null);assert.deepEqual(stats(restored),before);assert.deepEqual(restored.weeklyGoals,input.weeklyGoals);
 const imported=readImport(JSON.stringify(cloudSnapshot(restored)));
 assert.deepEqual(imported.retiredPersonalFronts,restored.retiredPersonalFronts);assert.deepEqual(imported.sessions,restored.sessions);assert.deepEqual(validateBackup(imported),imported);
});

test('four-pillar accounts retain their organization and do not gain experimental fronts or extra study credit',()=>{
 const input=initialState();input.pillars[2].name='Energia';
 const restored=validateBackup(input);
 assert.deepEqual(restored.pillars,input.pillars);assert.equal(restored.retiredPersonalFronts,undefined);assert.equal(restored.subjects.length,0);assert.equal(restored.sessions.length,0);assert.deepEqual(stats(restored),stats(input));
});
