import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,recordStudy,claimDaily,awardDungeonKey,dungeonReadiness,recordKeyedDungeon,validateBackup,shiftDay,today,stats} from '../lib/system/model.ts';

function prepared(){
 const s=initialState(),date=today();
 for(let offset=2;offset>=0;offset--)recordStudy(s,'Estudo real','study',30,null,{date:shiftDay(date,-offset),activity:'questions',questions:5,hits:1});
 return s;
}

test('daily mission grants one key from saved history even when accuracy is low',()=>{
 const s=prepared(),before=stats(s);
 assert.equal(dungeonReadiness(s).prepared,true);
 s.quests.push({date:today(),steps:Array(6).fill(true),claimed:false});
 const key=claimDaily(s);
 assert.equal(key.rank,'D');assert.equal(key.targetQuestions,10);assert.equal(key.status,'available');
 assert.equal(stats(s).xp-before.xp,100);
 assert.equal(s.dungeonKeys.length,1);
 assert.throws(()=>claimDaily(s));
 assert.equal(awardDungeonKey(s,today()),null);
 const restored=validateBackup(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.dungeonKeys[0].id,key.id);
});

test('without sufficient history the mission still grants XP but no key',()=>{
 const s=initialState();recordStudy(s,'Primeiro estudo','study',20,null,{activity:'theory'});
 s.quests.push({date:today(),steps:Array(6).fill(true),claimed:false});
 assert.equal(claimDaily(s),null);assert.equal(s.dungeonKeys.length,0);
});

test('key is consumed only by a valid saved simulation and stays used after restore',()=>{
 const s=prepared(),key=awardDungeonKey(s);
 assert.throws(()=>recordKeyedDungeon(s,key.id,{questions:9,hits:2,minutes:25,date:today()}));
 assert.equal(key.status,'available');assert.equal(s.simulations.length,0);
 const row=recordKeyedDungeon(s,key.id,{questions:10,hits:4,minutes:28,date:today()});
 assert.equal(key.status,'used');assert.equal(key.simulationId,row.id);
 assert.equal(s.sessions.filter(x=>x.simulationId===row.id).length,1);
 assert.throws(()=>recordKeyedDungeon(s,key.id,{questions:10,hits:4,minutes:28,date:today()}));
 const restored=validateBackup(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.simulations[0].dungeonKeyId,key.id);
 assert.equal(awardDungeonKey(restored,shiftDay(today(),1)),null);
});
