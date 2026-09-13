import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,validateBackup} from '../lib/system/model.ts';
import {visitorState,visitorIntent} from '../lib/system/visitor.ts';
import {themeRecommendations} from '../lib/system/theme-agent.ts';

test('public demo is schema-valid and offers an agent target without banking content',()=>{
 const demo=validateBackup(visitorState('2026-09-13'));
 assert.ok(themeRecommendations(demo,'2026-09-13').length>0);
 assert.equal(demo.profile.name,'Caçador visitante');
 assert.equal(demo.activeFocus,null);
 assert.equal(demo.catalogImports.length,0);
 assert.doesNotMatch(JSON.stringify(demo),/Banco do Brasil|estudavel@gmail|SUPABASE/);
});
test('demo states are independent and never seed fresh personal accounts',()=>{
 const demo=visitorState();const another=visitorState();
 demo.subjects[0].name='Changed';demo.sessions.length=0;
 assert.notEqual(another.subjects[0].name,'Changed');
 assert.equal(another.sessions.length,3);
 const fresh=initialState();
 for(const field of ['subjects','contestSubjects','microtopics','sessions','reviews'])assert.equal(fresh[field].length,0);
 assert.ok(fresh.cycleBlocks.every(b=>b.subject===''));
});
test('login continuation carries only a destination and safe action, never demo IDs or arbitrary payload',()=>{
 assert.deepEqual(visitorIntent('agent','agent'),{view:'agent',action:'agent'});
 assert.deepEqual(visitorIntent('hub','focus'),{view:'hub',action:'focus'});
 assert.deepEqual(visitorIntent('https://malicious.test','delete'),{view:'hub'});
 assert.deepEqual(visitorIntent('training',{courseId:'demo-theme'}),{view:'training'});
});
