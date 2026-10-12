import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {refugeTimeOfDay} from '../lib/system/refuge.ts';
import {initialState,validateBackup,recordStudy} from '../lib/system/model.ts';

test('refuge lighting follows local clock boundaries, including midnight',()=>{
 for(const [hour,minute,phase] of [[0,0,'night'],[4,59,'night'],[5,0,'dawn'],[7,59,'dawn'],[8,0,'day'],[16,59,'day'],[17,0,'dusk'],[18,59,'dusk'],[19,0,'night'],[23,59,'night']]){
  assert.equal(refugeTimeOfDay(new Date(2026,9,7,hour,minute)),phase);
 }
});

test('old backups remain valid and lighting choices roundtrip without changing studies',()=>{
 const state=initialState();recordStudy(state,'Meu estudo','study',5);
 const old=validateBackup(JSON.parse(JSON.stringify(state)));
 assert.equal(old.version,2);assert.equal(old.preferences.refugeLighting,undefined);
 for(const mode of ['auto','dawn','day','dusk','night']){
  const changed=structuredClone(old);changed.preferences.refugeLighting=mode;
  const restored=validateBackup(JSON.parse(JSON.stringify(changed)));
  assert.equal(restored.preferences.refugeLighting,mode);
  assert.deepEqual(restored.sessions,old.sessions);assert.deepEqual(restored.profile,old.profile);
  assert.equal(restored.companion,undefined);
 }
 assert.throws(()=>validateBackup({...old,preferences:{...old.preferences,refugeLighting:'invalid'}}));
});

test('automatic clock refreshes after a hidden tab and stops timers in manual mode and on exit',()=>{
 const ts=createRequire(import.meta.url)('typescript'),slots=[],effects=[],timers=new Map(),events=new Map();
 let cursor=0,dirty=false,mode='auto',now=new Date(2026,9,7,7,59).getTime(),nextTimer=0,output;
 class LocalDate extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const hooks={
  useState(initial){const i=cursor++;if(!(i in slots))slots[i]=initial;return [slots[i],value=>{if(slots[i]!==value){slots[i]=value;dirty=true;}}];},
  useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((value,n)=>value!==old.deps[n])){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}},
 };
 const document={visibilityState:'visible',addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:(name,fn)=>{if(events.get(name)===fn)events.delete(name);}};
 const exports={},source=ts.transpileModule(readFileSync(new URL('../components/system/use-refuge-lighting.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(source,{exports,Date:LocalDate,document,require:id=>id==='react'?hooks:{refugeTimeOfDay},setTimeout:(fn,ms)=>{const id=++nextTimer;timers.set(id,{fn,at:now+ms});return id;},clearTimeout:id=>timers.delete(id)});
 function render(next=mode){mode=next;for(let i=0;i<10;i++){cursor=0;dirty=false;output=exports.useRefugeLighting(mode);while(effects.length)effects.shift()();if(!dirty)return output;}throw Error('Unstable lighting hook');}
 assert.equal(render(),'dawn');assert.equal(timers.size,1);
 now=new Date(2026,9,7,8,0).getTime();const [id,timer]=[...timers][0];timers.delete(id);timer.fn();assert.equal(render(),'day');
 document.visibilityState='hidden';events.get('visibilitychange')();assert.equal(timers.size,0);
 now=new Date(2026,9,7,20,0).getTime();document.visibilityState='visible';events.get('visibilitychange')();assert.equal(render(),'night');assert.equal(timers.size,1);
 assert.equal(render('dusk'),'dusk');assert.equal(timers.size,0);assert.equal(events.size,0);
 assert.equal(render('auto'),'night');assert.equal(timers.size,1);
 slots.forEach(slot=>slot?.cleanup?.());assert.equal(timers.size,0);assert.equal(events.size,0);
});
