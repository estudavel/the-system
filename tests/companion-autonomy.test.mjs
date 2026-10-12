import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,today} from '../lib/system/model.ts';
import {growTestGarden} from './helpers/companion-state.mjs';
import {companionRefugeHabits} from '../lib/system/companion-personality.ts';
import {chooseCompanionHabit,companionHabitKey,companionIdleDelay} from '../lib/system/companion-autonomy.ts';

test('autonomy varies choices, respects cooldowns and never fabricates studies, growth or objects',()=>{
 const s=initialState();growTestGarden(s,'bloom',today());const before=structuredClone(s),habits=companionRefugeHabits(s),history=[];
 const choices=new Set();for(let i=0;i<30;i++){
  const now=i*45000,habit=chooseCompanionHabit(habits,history,now,'day',()=>i*.37%1);
  if(!habit)continue;const key=companionHabitKey(habit);assert.notEqual(key,history.at(-1)?.key);
  if(key==='water'){const previous=history.findLast(h=>h.key===key);if(previous)assert.ok(now-previous.at>=240000);}
  choices.add(key);history.push({key,at:now});
 }
 assert.ok(choices.size>=5);assert.deepEqual(s,before);
 const fresh=initialState();assert.ok(!companionRefugeHabits(fresh).some(h=>h.scene==='plant'||h.scene==='present'));
 assert.equal(chooseCompanionHabit([],[],0),null);
 assert.equal(companionIdleDelay(()=>0),35000);assert.ok(companionIdleDelay(()=>1)<=65000);
});

test('the chosen light affects curiosity, without forcing a sleep or a fixed order',()=>{
 const habits=[{motion:'rest',scene:'sit',text:'Aqui.',object:null},{motion:'rest',scene:'sleep',text:'Soninho.',object:null}];
 let day=0,night=0;for(let i=0;i<100;i++){day+=chooseCompanionHabit(habits,[],0,'day',()=>i/100).scene==='sleep';night+=chooseCompanionHabit(habits,[],0,'night',()=>i/100).scene==='sleep';}
 assert.ok(night>day);assert.ok(day>0&&night<100);
});
