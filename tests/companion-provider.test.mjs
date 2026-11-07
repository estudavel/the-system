import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as model from '../lib/system/model.ts';
import * as companion from '../lib/system/companion.ts';
import * as engine from '../lib/system/engine.ts';
import * as dungeon from '../lib/system/dungeon.ts';
import * as appearance from '../lib/system/appearance.ts';
const ts=createRequire(import.meta.url)('typescript');

// Execute the actual provider with controlled React hooks and device storage.
// This exercises the companion feature boundary without network or browser claims.
function provider(enabled,seed=model.initialState(),local=null){
 const slots=[],effects=[],storage=new Map(local?[['test-account',JSON.stringify(local)]]:[]);let cursor=0,dirty=false,output;
 const same=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>x===b[i]);
 const hooks={createContext:()=>({Provider:'Provider'}),useContext:()=>null,
  useRef(value){const i=cursor++;return slots[i]??={current:value};},
  useState(value){const i=cursor++;if(!(i in slots))slots[i]=typeof value==='function'?value():value;return [slots[i],v=>{const next=typeof v==='function'?v(slots[i]):v;if(slots[i]!==next){slots[i]=next;dirty=true;}}];},
  useCallback(fn,deps){const i=cursor++;if(!slots[i]||!same(slots[i].deps,deps))slots[i]={fn,deps};return slots[i].fn;},
  useEffect(fn,deps){const i=cursor++;if(!slots[i]||!same(slots[i].deps,deps)){const previous=slots[i];slots[i]={deps};effects.push(()=>{previous?.cleanup?.();slots[i].cleanup=fn();});}}
 };
 const exports={},toast={success(){},error(){}};
 const source=ts.transpileModule(readFileSync(new URL('../lib/system/store.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,require(id){if(id==='react')return hooks;if(id==='react/jsx-runtime')return {jsx:(type,props)=>({type,props})};if(id==='sonner')return {toast};return ({'./model':model,'./companion':companion,'./engine':engine,'./dungeon':dungeon,'./appearance':appearance})[id]??(()=>{throw Error(id);})();},structuredClone,Date,JSON,crypto,
  document:{documentElement:{style:{setProperty(){}},dataset:{}}},window:{addEventListener(){},removeEventListener(){}},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){}});
 const props={seed,companionEnabled:enabled,storageKey:'test-account',children:null};
 function render(){for(let i=0;i<10;i++){cursor=0;dirty=false;output=exports.SystemProvider(props);while(effects.length)effects.shift()();if(!dirty)return;}throw Error('Render did not settle');}
 render();
 return {get value(){return output.props.value;},storage,act(fn){const ok=output.props.value.update(fn);render();return ok;}};
}

test('disabled account path never initializes a companion on load, edit, or restore',()=>{
 const s=model.initialState(),h=provider(false,s);
 assert.equal(h.value.ready,true);assert.equal(h.value.state.companion,undefined);assert.equal(h.value.companionMoment,null);
 assert.equal(h.act(next=>{next.profile.name='Meu nome';}),true);assert.equal(h.value.state.companion,undefined);
 assert.equal(JSON.parse(h.storage.get('test-account')).companion,undefined);
 assert.equal(h.value.replace(s),true);assert.equal(JSON.parse(h.storage.get('test-account')).companion,undefined);
});

test('enabled provider initializes without historical rewards and records a saved study atomically',()=>{
 const s=model.initialState();model.recordStudy(s,'Anterior','study',25);
 const h=provider(true,s);assert.equal(h.value.state.companion.studyDays.length,0);assert.deepEqual(h.value.state.sessions,s.sessions);
 assert.equal(h.act(next=>model.recordStudy(next,'Novo estudo','study',25)),true);
 assert.equal(h.value.companionMoment.seconds,1500);assert.equal(h.value.companionMoment.memoryId,'light');
 assert.equal(JSON.parse(h.storage.get('test-account')).companionMoment,undefined);
 assert.equal(h.value.state.sessions.length,2);assert.equal(h.value.state.companion.studyDays.length,1);
 const saved=JSON.parse(h.storage.get('test-account'));assert.equal(saved.companion.memories.filter(x=>x.id==='light').length,1);
 assert.equal(saved.sessions.length,2);assert.equal(s.sessions.length,1);assert.equal(s.companion,undefined);
});

test('real account provider restores the device focus draft over its cloud snapshot without replacing account records',()=>{
 const local=model.initialState();engine.startFocus(local,undefined,1000);local.activeFocus.lastSeenAt=61000;local.activeFocus.notes='Continuar daqui';
 const seed=structuredClone(local);seed.activeFocus=null;seed.profile.name='Nome da conta';
 const h=provider(false,seed,local),saved=JSON.parse(h.storage.get('test-account'));
 assert.equal(h.value.ready,true);assert.equal(h.value.state.profile.name,'Nome da conta');
 assert.equal(saved.activeFocus.notes,'Continuar daqui');assert.equal(saved.activeFocus.startedAt,null);
 assert.equal(saved.activeFocus.accumulatedMs,60000);assert.equal(saved.activeFocus.recovered,true);
 assert.equal(saved.sessions.length,0);assert.equal(model.stats(saved).gold,0);assert.equal(seed.activeFocus,null);
});

test('an import callback obtained before a focus starts cannot replace its draft or IDs',()=>{
 const h=provider(false),importEarlier=h.value.replace;
 h.act(s=>engine.startFocus(s,undefined,1000));const before=JSON.stringify(h.value.state),stored=h.storage.get('test-account');
 assert.equal(importEarlier(model.initialState(),{importing:true}),false);assert.equal(JSON.stringify(h.value.state),before);assert.equal(h.storage.get('test-account'),stored);
});
test('an import cannot replace a paused Dungeon, while an idle import still works',()=>{
 const h=provider(false);h.act(s=>{s.dungeonKeys.push({id:'synthetic-key',objectiveId:s.activeObjectiveId,grantedOn:model.today(),status:'available',usedAt:null,simulationId:null,targetQuestions:10,targetMinutes:25});dungeon.startDungeon(s,'synthetic-key',1000);dungeon.pauseDungeon(s,2000);s.activeDungeon.draft.hits=3;});
 const before=JSON.stringify(h.value.state),stored=h.storage.get('test-account');assert.equal(h.value.replace(model.initialState(),{importing:true}),false);assert.equal(JSON.stringify(h.value.state),before);assert.equal(h.storage.get('test-account'),stored);
 const idle=provider(false),incoming=model.initialState();incoming.profile.name='Imported';assert.equal(idle.value.replace(incoming,{importing:true}),true);assert.equal(JSON.parse(idle.storage.get('test-account')).profile.name,'Imported');
});
