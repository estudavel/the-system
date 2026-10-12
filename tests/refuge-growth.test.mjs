import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,recordStudy,shiftDay,stats,today,validateBackup} from '../lib/system/model.ts';
import {syncCompanion,visitCompanion} from '../lib/system/companion.ts';
import {studyTogetherForDays,growTestGarden} from './helpers/companion-state.mjs';
import {plantRefugeSeed,refugeGrowthView,syncRefugeGrowth,refugePlantLocations,examineRefugeDiscovery,refugeCaveView,refugeElementView} from '../lib/system/refuge.ts';
import {cloudSnapshot,readImport} from '../lib/cloud/snapshot.ts';
const date=today();
function prepared(location='lake'){const s=initialState();studyTogetherForDays(s,5,date);plantRefugeSeed(s,location,date);return s;}
const study=(s,day,minutes=25,extra={})=>recordStudy(s,'Estudo real de teste','study',minutes,null,{date:day,activity:'theory',...extra});

test('the new seed follows the first story, and upgrades preserve old studies, bond and memories without retroactive growth',()=>{
 const s=initialState();studyTogetherForDays(s,4,date);assert.equal(refugeGrowthView(s,date).stage,'waiting');assert.equal(s.companion.refuge,undefined);
 studyTogetherForDays(s,20,shiftDay(date,-8));delete s.companion.refuge;
 const before=structuredClone(s),oldStats=stats(s);syncRefugeGrowth(s,date);
 assert.deepEqual(s.companion.refuge,{seedFoundOn:date,planting:null});
 const expected=structuredClone(before);expected.companion.refuge=s.companion.refuge;assert.deepEqual(s,expected);assert.deepEqual(stats(s),oldStats);
 assert.equal(refugeGrowthView(s,date).stage,'seed');syncRefugeGrowth(s,date);assert.deepEqual(s,expected);
 const fresh=initialState();syncRefugeGrowth(fresh,date);assert.equal(fresh.companion,undefined);
});

test('all planting places are equal, planting grants nothing, and invalid or repeated planting is atomic',()=>{
 const early=initialState();studyTogetherForDays(early,4,date);const earlyBefore=structuredClone(early);assert.throws(()=>plantRefugeSeed(early,'lake',date));assert.deepEqual(early,earlyBefore);
 for(const place of refugePlantLocations){
  const s=initialState();studyTogetherForDays(s,5,date);const before=structuredClone(s),rewards=stats(s);
  assert.throws(()=>plantRefugeSeed(s,'unknown',date));assert.throws(()=>plantRefugeSeed(s,place.id,shiftDay(date,-1)));assert.deepEqual(s,before);
  plantRefugeSeed(s,place.id,date);assert.equal(refugeGrowthView(s,date).stage,'planted');assert.equal(refugeGrowthView(s,date).location.id,place.id);assert.deepEqual(s.sessions,before.sessions);assert.deepEqual(s.companion.memories,before.companion.memories);assert.deepEqual(stats(s),rewards);
  const planted=structuredClone(s);assert.throws(()=>plantRefugeSeed(s,'nook',date));assert.deepEqual(s,planted);
  for(const delta of [1,3]){const day=shiftDay(date,delta);study(s,day);syncCompanion(s,day);}
  assert.equal(refugeGrowthView(s,shiftDay(date,3)).stage,'sprout');assert.deepEqual(s.companion.refuge.planting.growthDays,[shiftDay(date,1),shiftDay(date,3)]);
 }
});

test('growth uses saved aggregate minutes once per later date, excluding planting day, claims, empty and future studies',()=>{
 const s=prepared();study(s,date,60);syncCompanion(s,date);assert.deepEqual(s.companion.refuge.planting.growthDays,[]);
 const day=shiftDay(date,1);study(s,day,12);study(s,day,12);syncCompanion(s,day);assert.equal(refugeGrowthView(s,day).days,0);
 study(s,day,100,{seconds:60});const rewards=stats(s);syncCompanion(s,day);assert.equal(refugeGrowthView(s,day).days,1);assert.deepEqual(stats(s),rewards);
 study(s,day,30);syncCompanion(s,day);assert.equal(refugeGrowthView(s,day).days,1);
 const next=shiftDay(date,2);study(s,next,0);study(s,next,100,{kind:'daily'});study(s,shiftDay(date,9),60);syncCompanion(s,next);assert.equal(refugeGrowthView(s,next).days,1);
 s.activeFocus={id:'unsaved'};syncCompanion(s,next);assert.equal(refugeGrowthView(s,next).days,1);s.activeFocus=null;
 for(const delta of [4,6,8]){const d=shiftDay(date,delta);study(s,d);syncCompanion(s,d);}
 const planting=s.companion.refuge.planting;assert.equal(refugeGrowthView(s,shiftDay(date,8)).stage,'leaves');assert.equal(planting.sproutedOn,shiftDay(date,4));assert.equal(planting.leavesOn,shiftDay(date,8));assert.equal(planting.growthDays.length,4);
});

test('edits, backup restores and pauses preserve earned growth and never duplicate its dates or memories',()=>{
 const s=prepared();for(const delta of [1,2,4,6]){const day=shiftDay(date,delta);study(s,day);syncCompanion(s,day);}
 const on=shiftDay(date,6),originalPlanting=structuredClone(s.companion.refuge.planting);
 study(s,shiftDay(date,3));syncCompanion(s,on);
 assert.equal(s.companion.refuge.planting.sproutedOn,originalPlanting.sproutedOn);assert.equal(s.companion.refuge.planting.leavesOn,originalPlanting.leavesOn,'A later backdated study cannot rewrite an earned stage date');
 const planting=structuredClone(s.companion.refuge.planting),memories=structuredClone(s.companion.memories);
 const restored=readImport(JSON.stringify(cloudSnapshot(s)));assert.equal(restored.version,2);assert.deepEqual(restored.companion,s.companion);
 for(let i=0;i<3;i++)syncCompanion(restored,on);assert.deepEqual(restored.companion.refuge.planting,planting);assert.deepEqual(restored.companion.memories,memories);
 restored.sessions.forEach(row=>{row.minutes=0;row.seconds=0;});syncCompanion(restored,shiftDay(on,2));visitCompanion(restored,shiftDay(on,7));syncCompanion(restored,shiftDay(on,7));
 assert.deepEqual(restored.companion.refuge.planting,planting);assert.equal(refugeGrowthView(restored,shiftDay(on,7)).stage,'leaves');assert.deepEqual(restored.companion.memories,memories);
 const old=structuredClone(s);delete old.companion.refuge;assert.equal(validateBackup(old).companion.refuge,undefined);assert.deepEqual(validateBackup(old).sessions,old.sessions);
});

test('malformed growth snapshots are rejected while old backups remain valid',()=>{
 const s=prepared();for(const delta of [1,2,3,4]){const day=shiftDay(date,delta);study(s,day);syncCompanion(s,day);}
 const invalid=mutate=>{const copy=structuredClone(s);mutate(copy.companion.refuge);assert.throws(()=>validateBackup(copy));};
 invalid(r=>r.planting.growthDays.push(r.planting.growthDays[0]));invalid(r=>r.planting.growthDays.reverse());invalid(r=>r.planting.growthDays[0]=date);invalid(r=>r.planting.sproutedOn=null);invalid(r=>r.planting.leavesOn=r.planting.plantedOn);invalid(r=>r.planting.plantedOn=shiftDay(r.seedFoundOn,-1));invalid(r=>r.planting.location='outside');invalid(r=>{r.planting.growthDays.push(shiftDay(date,8));});

});

test('six and eight unique saved dates grow a bud and flower, preserving milestones through backdating and pause',()=>{
 const start=shiftDay(date,-18),s=initialState();studyTogetherForDays(s,5,start);plantRefugeSeed(s,'lake',start);
 for(let i=1;i<=8;i++){
  const day=shiftDay(start,i*2);study(s,day);syncCompanion(s,day);
  assert.equal(refugeGrowthView(s,day).stage,i<2?'planted':i<4?'sprout':i<6?'leaves':i<8?'bud':'bloom');
  if(i===6)assert.equal(refugeGrowthView(s,day).target,8);
 }
 assert.equal(s.companion.refuge.planting.buddedOn,shiftDay(start,12));assert.equal(s.companion.refuge.planting.bloomedOn,shiftDay(start,16));
 const earned=structuredClone(s.companion.refuge.planting);study(s,shiftDay(start,1));syncCompanion(s,date);assert.equal(s.companion.refuge.planting.buddedOn,earned.buddedOn);assert.equal(s.companion.refuge.planting.bloomedOn,earned.bloomedOn);
 const latest=structuredClone(s.companion.refuge);s.sessions=[];syncCompanion(s,shiftDay(date,14));assert.deepEqual(s.companion.refuge,latest);assert.equal(refugeCaveView(s,shiftDay(date,14)).vegetation,'blossoms');
});

test('inscription then crystal require the flower and explicit examination; repeated visits do not farm or rewrite dates',()=>{
 const s=initialState();growTestGarden(s,'leaves',date);const before=structuredClone(s);
 assert.throws(()=>examineRefugeDiscovery(s,'stone',date));assert.throws(()=>examineRefugeDiscovery(s,'crystal',date));assert.deepEqual(s,before);
 growTestGarden(s,'bloom',date);const academics=cloudSnapshot(s);assert.equal(refugeCaveView(s,date).revealed,true);assert.equal(refugeCaveView(s,date).crystalAvailable,false);
 assert.throws(()=>examineRefugeDiscovery(s,'crystal',date));assert.equal(examineRefugeDiscovery(s,'stone',date),true);assert.equal(refugeCaveView(s,date).crystalAvailable,true);
 assert.equal(examineRefugeDiscovery(s,'stone',shiftDay(date,2)),false);assert.equal(s.companion.refuge.inscriptionReadOn,date);
 assert.equal(examineRefugeDiscovery(s,'crystal',date),true);assert.equal(examineRefugeDiscovery(s,'crystal',shiftDay(date,3)),false);assert.equal(s.companion.refuge.crystalFoundOn,date);
 const after=cloudSnapshot(s);delete academics.companion;delete after.companion;assert.deepEqual(after,academics,'Examination cannot mutate academic records, rewards, objectives or timers');
 const restored=readImport(JSON.stringify(cloudSnapshot(s)));assert.deepEqual(restored.companion.refuge,s.companion.refuge);
 for(const element of ['lake','moss','stone','crystal'])assert.ok(refugeElementView(restored,element,date).thought.length>20);
 restored.activeFocus={id:'unsaved'};const frozen=structuredClone(restored.companion.refuge);assert.throws(()=>examineRefugeDiscovery(restored,'stone',date));assert.deepEqual(restored.companion.refuge,frozen);
});

test('new milestone fields remain additive for v111 snapshots, with invalid discovery chronology rejected',()=>{
 const s=initialState();growTestGarden(s,'bloom',date);delete s.companion.refuge.planting.buddedOn;delete s.companion.refuge.planting.bloomedOn;
 const old=validateBackup(s);assert.equal(old.companion.refuge.planting.bloomedOn,undefined);const original=structuredClone(old.companion);syncCompanion(old,date);
 assert.deepEqual(old.companion.studyDays,original.studyDays);assert.deepEqual(old.companion.memories,original.memories);assert.equal(old.companion.refuge.planting.bloomedOn,date);
 const invalid=fn=>{const copy=structuredClone(old);fn(copy.companion.refuge);assert.throws(()=>validateBackup(copy));};
 invalid(r=>r.planting.buddedOn=r.planting.plantedOn);invalid(r=>r.planting.bloomedOn=null);invalid(r=>r.inscriptionReadOn=shiftDay(date,-1));invalid(r=>r.crystalFoundOn=date);
 examineRefugeDiscovery(old,'stone',date);examineRefugeDiscovery(old,'crystal',date);const copy=structuredClone(old);copy.companion.refuge.crystalFoundOn=shiftDay(date,-1);assert.throws(()=>validateBackup(copy));
});

test('weekly cave flowers use the existing earned memory and fictional scenarios preserve unrelated weekly goals',()=>{
 const s=initialState();growTestGarden(s,'planted',date);assert.equal(refugeCaveView(s,date).vegetation,'resting');
 s.companion.memories.push({id:'weekly',date:shiftDay(date,1)});assert.equal(refugeCaveView(s,date).weeklyOn,null);assert.equal(refugeCaveView(s,shiftDay(date,1)).vegetation,'blossoms');s.companion.memories=s.companion.memories.filter(m=>m.id!=='weekly');
 const ownGoal={objectiveId:'personal',weekStart:'2026-10-05',minutes:1000,questions:null,reviews:null,availableDays:[1,2,3],dailyMinutes:25};s.weeklyGoals.push(ownGoal);
 growTestGarden(s,'weekly',date);assert.ok(s.companion.memories.some(m=>m.id==='weekly'));assert.equal(refugeCaveView(s,date).weeklyOn,date);assert.deepEqual(s.weeklyGoals.find(g=>g.objectiveId==='personal'),ownGoal);validateBackup(s);
 growTestGarden(s,'seed',date);assert.deepEqual(s.weeklyGoals,[ownGoal]);assert.equal(refugeCaveView(s,date).weeklyOn,null);assert.equal(s.objectives.filter(o=>o.id==='test-companion:weekly').length,1);validateBackup(s);
});
