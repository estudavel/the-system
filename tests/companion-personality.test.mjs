import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,recordStudy,shiftDay,today,stats,validateBackup} from '../lib/system/model.ts';
import {studyTogetherForDays} from './helpers/companion-state.mjs';
import {initializeCompanion,syncCompanion,companionDiscoveriesView,companionSavedMoment,companionMilestones} from '../lib/system/companion.ts';
import {companionHabits,companionPet,claimCompanionGreeting} from '../lib/system/companion-personality.ts';
import {cloudSnapshot,readImport} from '../lib/cloud/snapshot.ts';
const date=today();

test('new discoveries and gifts unlock on alternate study dates, remain unique, and preserve studies and rewards',()=>{
 const s=initialState(),start=shiftDay(date,-40);initializeCompanion(s,start);
 for(let i=0;i<16;i++){
  const on=shiftDay(start,i*2);recordStudy(s,'Juntos','study',25,null,{date:on});
  const profile=structuredClone(s.profile),before=stats(s),sessions=structuredClone(s.sessions);
  syncCompanion(s,on);
  for(const m of companionMilestones)assert.equal(s.companion.memories.some(x=>x.id===m.id),i+1>=m.days);
  assert.deepEqual(s.profile,profile);assert.deepEqual(stats(s),before);assert.deepEqual(s.sessions,sessions);
  assert.deepEqual(syncCompanion(s,on),[]);
 }
 assert.equal(s.version,2);
 assert.equal(s.companion.memories.find(m=>m.id==='leaf').date,shiftDay(start,16));
 const restored=readImport(JSON.stringify(cloudSnapshot(s)));
 assert.deepEqual(restored.companion,s.companion);
});

test('upgrade enriches existing qualifying dates without replaying historical account records or future dates',()=>{
 const s=initialState();studyTogetherForDays(s,16,date);
 const prior=structuredClone(s.sessions),days=[...s.companion.studyDays],before=stats(s);
 s.companion.memories=s.companion.memories.filter(m=>!companionMilestones.some(x=>x.id===m.id));
 const earned=syncCompanion(s,date);
 assert.equal(earned.length,6);assert.deepEqual(s.sessions,prior);assert.deepEqual(s.companion.studyDays,days);assert.deepEqual(stats(s),before);
 assert.deepEqual(syncCompanion(s,date),[]);assert.equal(validateBackup(s).version,2);
 const fresh=initialState();recordStudy(fresh,'Antes','study',100);initializeCompanion(fresh,date);syncCompanion(fresh,date);
 assert.equal(companionDiscoveriesView(fresh.companion).filter(d=>d.unlocked).length,0);
 fresh.companion.studyDays=Array.from({length:16},(_,i)=>shiftDay(date,i+1));syncCompanion(fresh,date);
 assert.equal(fresh.companion.memories.length,1);
});

test('hints lead to actual discoveries, habits use owned objects, and petting never changes saved data',()=>{
 const s=initialState();studyTogetherForDays(s,4,date);
 const first=companionDiscoveriesView(s.companion)[0];assert.equal(first.hinted,true);assert.equal(first.unlocked,false);
 assert.deepEqual(companionHabits(s.companion).map(h=>h.motion),['spark','sprout','listen']);
 assert.equal(companionHabits(s.companion).at(-1).object,null);
 studyTogetherForDays(s,16,date);assert.equal(companionDiscoveriesView(s.companion).every(d=>d.unlocked),true);
 const before=structuredClone(s);
 assert.equal(companionPet(0,'left').motion,'pet-left');assert.equal(companionPet(0,'right').motion,'pet-right');assert.equal(companionPet(1).motion,'nuzzle');
 companionHabits(s.companion);companionDiscoveriesView(s.companion);assert.deepEqual(s,before);
});

test('ritual reacts to a new saved study, never to daily claims, old-row edits, duplicated Dungeon links or reloads',()=>{
 const s=initialState();initializeCompanion(s,date);const next=structuredClone(s);
 recordStudy(next,'Breve','study',1,null);const earned=syncCompanion(next,date);
 assert.equal(companionSavedMoment(s,next,earned,date).seconds,60);assert.equal(next.companion.studyDays.length,0);
 assert.equal(companionSavedMoment(next,next,[],date),null);
 const edited=structuredClone(next);edited.sessions[0].minutes=60;assert.equal(companionSavedMoment(next,edited,[],date),null);
 const claimed=structuredClone(next);recordStudy(claimed,'Resgate','daily',15,null);assert.equal(companionSavedMoment(next,claimed,[],date),null);
 const dungeon=structuredClone(next);dungeon.simulations.push({id:'sim',date,minutes:5,title:'Expedição',questions:10,hits:8});
 const moment=companionSavedMoment(next,dungeon,[],date);assert.equal(moment.id,'simulation:sim');
 const linked=structuredClone(dungeon);recordStudy(linked,'Ligação','simulation',5,null,{simulationId:'sim'});assert.equal(companionSavedMoment(dungeon,linked,[],date),null);
});

test('reception stays scoped to tab, journey and surface, and survives denied storage',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 assert.equal(claimCompanionGreeting(storage,'test-personality:hub'),true);assert.equal(claimCompanionGreeting(storage,'test-personality:hub'),false);
 assert.equal(claimCompanionGreeting(storage,'test-personality:refuge'),true);
 const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
 assert.equal(claimCompanionGreeting(denied,'test-personality:denied'),true);assert.equal(claimCompanionGreeting(denied,'test-personality:denied'),false);
 values.set('test-personality:already','seen');assert.equal(claimCompanionGreeting(storage,'test-personality:already'),false);
});
