import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,stats,validateBackup,today,shiftDay} from '../lib/system/model.ts';
import {cloudSnapshot,readImport} from '../lib/cloud/snapshot.ts';
import {achievements,achievementHighlights,achievementRemaining,initializeAchievementHistory,recordAchievementUnlocks,trackAchievement} from '../lib/system/achievements.ts';
import {chooseEmblem,currentEmblem} from '../lib/system/identity.ts';

const date=today();
const find=(s,id)=>achievements(s,date).find(x=>x.id===id);
function session(s,id,extra={}){s.sessions.push({id,subjectId:null,title:'Estudo real',date,minutes:25,kind:'study',activity:'theory',...extra});}
function dungeon(s,id,extra={}){
 const key='key-'+id;s.dungeonKeys.push({id:key,objectiveId:'personal',grantedOn:date,grantedAt:date+'T12:00:00.000Z',status:'used',rank:'C',targetQuestions:20,targetMinutes:40,disciplineId:null,title:'Dungeon',reason:'Prontidão',usedAt:date+'T13:00:00.000Z',simulationId:id});
 s.simulations.push({id,dungeonKeyId:key,objectiveId:'personal',disciplineId:null,title:'Dungeon',questions:20,hits:16,minutes:25,date,...extra});
}

test('thirty achievements preserve legacy IDs and a fresh account earns nothing from organization',()=>{
 const s=initialState();s.objectives[0].name='Meu novo objetivo';s.disciplines.push({id:'discipline',objectiveId:'personal',name:'Disciplina',archived:false});
 const rows=achievements(s);assert.equal(rows.length,30);assert.equal(new Set(rows.map(x=>x.id)).size,30);
 assert.deepEqual(rows.slice(0,10).map(x=>x.id),['despertar','teoria','batalhas','precisao','recalls','microtemas','corrente','quests','maestria','ciclo']);
 assert.ok(rows.every(x=>!x.unlocked&&x.current===0));assert.equal(stats(s).xp,0);
});

test('a Dungeon needs a saved result linked to a used key; linked time and questions count once',()=>{
 const s=initialState();s.dungeonKeys.push({id:'available',status:'available',simulationId:null});
 assert.equal(find(s,'dungeon-first').current,0);
 dungeon(s,'sim');session(s,'linked',{kind:'simulation',simulationId:'sim',minutes:25,questions:20,hits:16});session(s,'duplicate-linked',{kind:'simulation',simulationId:'sim',minutes:25,questions:20,hits:16});
 assert.equal(find(s,'dungeon-first').current,1);assert.equal(find(s,'dungeon-precision').unlocked,true);
 assert.equal(find(s,'hours-10').current,25);assert.equal(find(s,'batalhas-500').current,20);
 s.simulations[0].questions=19;s.simulations[0].hits=19;assert.equal(find(s,'dungeon-precision').unlocked,false);
 s.simulations=[];assert.equal(find(s,'dungeon-first').current,0);
});

test('simulation improvement requires comparable objectives, disciplines and sufficient samples',()=>{
 const s=initialState();s.simulations=[{id:'first',objectiveId:'personal',disciplineId:'math',title:'Primeiro',questions:20,hits:10,minutes:25,date:shiftDay(date,-1)},{id:'next',objectiveId:'other',disciplineId:'math',title:'Outro objetivo',questions:20,hits:12,minutes:25,date}];
 assert.equal(find(s,'simulation-growth').unlocked,false);
 s.simulations[1].objectiveId='personal';s.simulations[1].disciplineId='language';assert.equal(find(s,'simulation-growth').unlocked,false);
 s.simulations[1].disciplineId='math';assert.equal(find(s,'simulation-growth').unlocked,true);
 s.simulations[1].questions=10;s.simulations[1].hits=10;assert.equal(find(s,'simulation-growth').unlocked,false);
});

test('memory sequences and recoveries deduplicate events and keep different series separate',()=>{
 const s=initialState();s.reviews=[{id:'r',seriesId:'series',microtopicId:'micro',done:true,completedAt:date+'T12:00:00.000Z'}];
 s.recallHistory=[{id:'hard',reviewId:'h',seriesId:'series',date:shiftDay(date,-2),rating:'hard',nextDue:shiftDay(date,-1)},{id:'good',reviewId:'g',seriesId:'other',date:shiftDay(date,-1),rating:'good',nextDue:date}];
 assert.equal(find(s,'memory-recovery').current,0);
 s.recallHistory.push({id:'incomplete',reviewId:'incomplete',seriesId:'series',date,rating:'good',stage:0,nextDue:null});assert.equal(find(s,'memory-first').current,0);
 s.recallHistory.push({id:'finish',reviewId:'r',seriesId:'series',date,rating:'good',stage:4,nextDue:null});
 assert.equal(find(s,'memory-recovery').current,1);assert.equal(find(s,'memory-first').current,1);
 s.recallHistory.push({...s.recallHistory.at(-1)});assert.equal(find(s,'memory-first').current,1);assert.equal(find(s,'recalls-50').current,4);
});

test('an expedition joins activities within seven days of the same objective and discipline',()=>{
 const s=initialState();session(s,'theory',{objectiveId:'personal',disciplineId:'math',date:shiftDay(date,-6)});session(s,'questions',{objectiveId:'personal',disciplineId:'math',activity:'questions',questions:10,hits:5,date:shiftDay(date,-2)});session(s,'review',{objectiveId:'other',disciplineId:'math',activity:'review'});
 assert.equal(find(s,'expedition').unlocked,false);s.sessions[2].objectiveId='personal';assert.equal(find(s,'expedition').unlocked,true);
 s.sessions[0].date=shiftDay(date,-7);assert.equal(find(s,'expedition').unlocked,false);
});

test('sedimented knowledge requires stable content, three dates and an actual study plus review',()=>{
 const s=initialState();for(let i=0;i<3;i++)session(s,'s'+i,{courseId:'course',date:shiftDay(date,-i)});
 assert.equal(find(s,'sediment').unlocked,false);s.sessions[0].activity='review';assert.equal(find(s,'sediment').unlocked,true);
 s.sessions[0].courseId='different';assert.equal(find(s,'sediment').unlocked,false);
 s.sessions[0].courseId='course';s.sessions[1].date=s.sessions[2].date;assert.equal(find(s,'sediment').unlocked,false);
});

test('new consistency achievements ignore daily claims, empty records and future dates',()=>{
 const s=initialState();for(let i=0;i<30;i++)session(s,'claim'+i,{kind:'daily',minutes:100,date:shiftDay(date,-i)});
 session(s,'empty',{minutes:0});session(s,'future',{date:shiftDay(date,1)});
 assert.equal(find(s,'presence-30').current,0);assert.equal(find(s,'hours-10').current,0);
 for(let i=0;i<30;i++)session(s,'study'+i,{date:shiftDay(date,-i*2)});
 assert.equal(find(s,'presence-30').unlocked,true);
});

test('four steady weeks must be consecutive and closed',()=>{
 const s=initialState(),monday=shiftDay(date,-((new Date(date+'T12:00:00').getDay()+6)%7)),first=shiftDay(monday,-28);
 for(let week=0;week<4;week++)for(let day=0;day<4;day++)session(s,week+'-'+day,{date:shiftDay(first,week*7+day)});
 assert.equal(find(s,'pace-weeks').current,4);s.sessions=s.sessions.filter(x=>x.id!=='1-0');assert.equal(find(s,'pace-weeks').current,2);
 const current=initialState();for(let day=0;day<4;day++)session(current,'d'+day,{date:shiftDay(monday,day)});
 assert.equal(achievements(current,shiftDay(monday,3)).find(x=>x.id==='pace-weeks').current,0);
});

test('emblems and legacy cosmetic fields roundtrip without changing study rewards',()=>{
 const s=initialState();initializeAchievementHistory(s);session(s,'long',{minutes:3000});
 const before=stats(s),unlocks=recordAchievementUnlocks(s,date);assert.ok(unlocks.some(x=>x.id==='hours-50'));assert.deepEqual(recordAchievementUnlocks(s,date),[]);
 trackAchievement(s,'dungeon-first');chooseEmblem(s,'achievement:hours-50');assert.equal(currentEmblem(s).title,'Tempo de monarca');
 const restored=readImport(JSON.stringify(cloudSnapshot(s)));assert.equal(restored.profile.trackedAchievement,'dungeon-first');assert.deepEqual(restored.achievementHistory,s.achievementHistory);assert.deepEqual(stats(restored),before);
 assert.throws(()=>trackAchievement(s,'unknown'),/indisponível/);
 s.achievementHistory.push({...s.achievementHistory[0]});assert.throws(()=>validateBackup(s),/conquistas duplicadas/);
});

test('old progress establishes a quiet baseline, and corrected evidence can relock a badge',()=>{
 const s=initialState();session(s,'existing');const before=stats(s);initializeAchievementHistory(s);
 assert.equal(s.achievementHistory.find(x=>x.id==='despertar').unlockedOn,null);assert.deepEqual(recordAchievementUnlocks(s,date),[]);assert.deepEqual(stats(s),before);
 s.sessions=[];assert.equal(find(s,'despertar').unlocked,false);assert.ok(s.achievementHistory.some(x=>x.id==='despertar'));
 const empty=initialState();trackAchievement(empty,'hours-10');const highlights=achievementHighlights(achievements(empty),'hours-10');assert.equal(highlights.length,3);assert.equal(new Set(highlights.map(x=>x.category)).size,3);assert.ok(highlights.every(x=>x.available&&!x.unlocked&&x.id!=='hours-10'));
 session(empty,'first');assert.equal(achievementRemaining(find(empty,'teoria')),'Faltam 3 matérias');
});
