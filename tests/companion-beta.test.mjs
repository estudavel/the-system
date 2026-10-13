import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as model from '../lib/system/model.ts';
import * as beta from '../lib/system/companion-beta.ts';
import {initializeCompanion,nameCompanion} from '../lib/system/companion.ts';
import {readImport,cloudSnapshot} from '../lib/cloud/snapshot.ts';
const ts=createRequire(import.meta.url)('typescript');
const jsx=(type,props)=>({type,props});
function expand(node){if(Array.isArray(node))return node.map(expand);if(!node||typeof node!=='object')return node;if(typeof node.type==='function')return expand(node.type(node.props));return {...node,props:{...node.props,children:expand(node.props?.children)}};}
const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='string'?n:n&&typeof n==='object'?text(n.props?.children):'';
function fixture(){
 let state=model.initialState(),ready=true,visitor=false,enabled=true,failed=false,cursor=0,writes=0;const slots=[],visits=[];
 const hooks={useId(){const i=cursor++;return slots[i]??='beta-'+i;},useState(value){const i=cursor++;if(!(i in slots))slots[i]=value;return [slots[i],next=>{slots[i]=next;}];}};
 const exports={},store={useSystem:()=>({state,ready,visitor,companionEnabled:enabled,update:fn=>{if(failed)return false;const next=structuredClone(state);fn(next);state=next;writes++;return true;}})};
 vm.runInNewContext(ts.transpileModule(readFileSync('components/system/companion-beta.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>id==='react'?hooks:id==='react/jsx-runtime'?{jsx,jsxs:jsx}:({'@/lib/system/store':store,'@/lib/system/companion-beta':beta,'@/components/ui/dialog':Object.fromEntries(['Dialog','DialogContent','DialogHeader','DialogTitle','DialogDescription'].map(x=>[x,x]))}[id]??{})});
 const Preview=()=>null;
 return {get state(){return state;},get writes(){return writes;},visits,Preview,setState:s=>state=s,set:values=>{ready=values.ready??ready;visitor=values.visitor??visitor;enabled=values.enabled??enabled;failed=values.failed??failed;},welcome(){cursor=0;return expand(exports.CompanionWelcome({Preview,onMeet:()=>visits.push('companion')}));},badge(){cursor=0;return expand(exports.CompanionBetaBadge());}};
}
function button(tree,label){const result=nodes(tree).find(n=>n.type==='button'&&text(n)===label);assert.ok(result,label);return result;}

test('orientation introduces Lumos without finishing or resetting its draft, preserves records on dismissal and stays dismissed after backup restore',()=>{
 const h=fixture();assert.match(text(h.welcome()),/Conheça a Lumos/);
 const state=h.state;initializeCompanion(state);nameCompanion(state,'Aurora');model.recordStudy(state,'Meu estudo','study',25);state.onboarding={step:2,name:'Meu nome',objective:'Meu objetivo',subject:'Tema',topic:'Conteúdo'};
 assert.match(text(h.welcome()),/Conheça a Lumos/);assert.notEqual(state.preferences.onboardingDismissed,true);
 const before=structuredClone(state);const welcome=h.welcome();assert.match(text(welcome),/Conheça a Lumos/);assert.match(text(welcome),/Ela está em beta/);
 button(welcome,'Agora não').props.onClick();assert.equal(h.writes,1);assert.equal(h.visits.length,0);assert.equal(h.welcome(),null);
 before.preferences.lumosBetaSeen=true;assert.deepEqual(h.state,before);
 const restored=readImport(JSON.stringify(cloudSnapshot(h.state)));assert.equal(restored.preferences.lumosBetaSeen,true);assert.deepEqual(restored.companion,before.companion);assert.deepEqual(restored.sessions,before.sessions);h.setState(restored);assert.equal(h.welcome(),null);
});

test('welcome waits for readiness and active clocks, excludes read-only/disabled paths, and enters the refuge only after a successful acknowledgement',()=>{
 const h=fixture();h.state.preferences.onboardingDismissed=true;
 h.set({ready:false});assert.equal(h.welcome(),null);h.set({ready:true,visitor:true});assert.equal(h.welcome(),null);h.set({visitor:false,enabled:false});assert.equal(h.welcome(),null);h.set({enabled:true});
 h.state.activeFocus={id:'unsaved'};assert.equal(h.welcome(),null);h.state.activeFocus=null;h.state.activeDungeon={id:'unsaved'};assert.equal(h.welcome(),null);h.state.activeDungeon=null;
 h.set({failed:true});button(h.welcome(),'Conhecer a Lumos').props.onClick();assert.equal(h.visits.length,0);assert.equal(h.state.preferences.lumosBetaSeen,undefined);
 h.set({failed:false});button(h.welcome(),'Conhecer a Lumos').props.onClick();assert.deepEqual(h.visits,['companion']);assert.equal(h.state.preferences.lumosBetaSeen,true);assert.equal(h.welcome(),null);
});

test('the beta badge reopens information and feedback guidance after dismissal without writing visitor data',()=>{
 const h=fixture();h.state.preferences.lumosBetaSeen=true;
 let tree=h.badge();const trigger=nodes(tree).find(n=>n.props?.['aria-label']==='Sobre a Lumos em beta');assert.ok(trigger);trigger.props.onClick();tree=h.badge();assert.equal(nodes(tree).find(n=>n.type==='Dialog').props.open,true);assert.match(text(tree),/Sammy no Discord/);assert.match(text(tree),/aparelho ou navegador/);
 button(tree,'Entendi').props.onClick();assert.equal(nodes(h.badge()).find(n=>n.type==='Dialog').props.open,false);assert.equal(h.writes,0);
 h.set({visitor:true});h.state.preferences.lumosBetaSeen=undefined;nodes(h.badge()).find(n=>n.props?.['aria-label']).props.onClick();button(h.badge(),'Entendi').props.onClick();assert.equal(h.writes,0);assert.equal(h.state.preferences.lumosBetaSeen,undefined);
 h.set({enabled:false});assert.equal(h.badge(),null);
});

test('beta acknowledgement is optional and typed; legacy data and previously earned relationship fields remain valid',()=>{
 const old=model.initialState();assert.equal(model.validateBackup(old).preferences.lumosBetaSeen,undefined);
 beta.acknowledgeLumosBeta(old);assert.equal(model.validateBackup(old).preferences.lumosBetaSeen,true);
 const invalid=structuredClone(old);invalid.preferences.lumosBetaSeen='yes';assert.throws(()=>model.validateBackup(invalid));
});
