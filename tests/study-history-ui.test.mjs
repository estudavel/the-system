import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as model from '../lib/system/model.ts';
import * as history from '../lib/system/study-history.ts';
import {periodStats} from '../lib/system/weekly.ts';
const ts=createRequire(import.meta.url)('typescript');

function report(initial){
 let state=initial,confirmation=null,error=null;
 const system={get state(){return state;},visitor:false,requestAccess(){},update(fn){
  const draft=structuredClone(state);
  try{fn(draft);state=model.syncDerived(draft);return true;}catch(e){error=e;return false;}
 }};
 const exports={},components=new Proxy({},{get:(_target,name)=>String(name)});
 const jsx=(type,props)=>({type,props});
 const source=ts.transpileModule(readFileSync(new URL('../components/system/guild.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,require(id){
  if(id==='react')return {useState:value=>[value,()=>{}]};
  if(id==='react/jsx-runtime')return {jsx,jsxs:jsx,Fragment:'Fragment'};
  if(id==='@/lib/system/store')return {useSystem:()=>system};
  if(id==='@/lib/system/model')return model;
  if(id==='@/lib/system/study-history')return history;
  if(id==='lucide-react'||id.startsWith('@/components/ui/')||id==='./common')return components;
  throw Error(id);
 },structuredClone,Date,JSON,Number,window:{location:{hash:''}}});
 const tree=exports.GuildReport({confirm:(title,description,action)=>{confirmation={title,description,action};}});
 function find(node,label){
  if(!node)return null;if(Array.isArray(node)){for(const child of node){const found=find(child,label);if(found)return found;}return null;}
  if(node.type==='button'&&node.props['aria-label']===label)return node;
  return find(node.props?.children,label);
 }
 return {click(label){const button=find(tree,label);assert.ok(button,label);button.props.onClick();},get confirmation(){return confirmation;},get state(){return state;},get error(){return error;}};
}

test('history delete explains the linked simulation and changes nothing until the owner confirms',()=>{
 const s=model.initialState(),date=model.today();
 s.simulations.push({id:'simulation',title:'Prova de 30 minutos com um nome bastante longo',questions:10,hits:8,minutes:30,date,objectiveId:'personal',dungeonKeyId:'used-key'});
 model.recordStudy(s,s.simulations[0].title,'simulation',30,null,{simulationId:'simulation'});
 s.dungeonKeys.push({id:'used-key',status:'used',simulationId:'simulation'});
 const original=structuredClone(s),h=report(s);
 h.click(`Excluir caçada ${s.sessions[0].title}`);
 assert.match(h.confirmation.title,/simulado e caçada/);
 assert.ok(h.confirmation.description.includes(s.simulations[0].title));
 assert.match(h.confirmation.description,/chave continuará usada/);
 assert.deepEqual(h.state,original);
 h.confirmation.action();assert.equal(h.error,null);
 assert.equal(h.state.simulations.length,0);assert.equal(h.state.sessions.length,0);
 assert.equal(model.stats(h.state).minutes,0);assert.equal(periodStats(h.state,date,date).minutes,0);
 assert.equal(h.state.dungeonKeys[0].status,'used');assert.equal(h.state.dungeonKeys[0].simulationId,null);
});
