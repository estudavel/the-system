import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../lib/system/model.ts';
import {syncRetryDelay} from '../lib/cloud/sync-backoff.ts';
import {createSnapshotCache,readRemoteChange} from '../lib/cloud/sync-cache.ts';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {pausedExitState,preserveAccountExit,exitContentSignature} from '../lib/cloud/exit-recovery.ts';
const require=createRequire(import.meta.url);
const ts=require('typescript');

test('idle ticks reuse one detached snapshot; new edits never mutate an in-flight save',()=>{
 const state=initialState(),cache=createSnapshotCache(),first=cache(state);
 for(let i=0;i<1000;i++)assert.strictEqual(cache(state),first);
 assert.notStrictEqual(first.snapshot,state);
 assert.strictEqual(cache({...state,activeFocus:{id:'device-only-clock',lastSeenAt:1}}),first);
 const edited=structuredClone(state);edited.profile.name='Changed';
 const second=cache(edited);
 assert.notEqual(second.serialized,first.serialized);
 assert.equal(first.snapshot.profile.name,state.profile.name);
 assert.equal(second.snapshot.profile.name,'Changed');
});

test('unchanged remote revision never downloads the payload; changed reads use the newest paired revision',async()=>{
 const calls=[];let same=true;
 const client={from(table){assert.equal(table,'study_state');return {select(columns){calls.push(columns);return {eq(key,id){assert.equal(key,'user_id');assert.equal(id,'account-a');return {async single(){return {data:columns==='revision'?{revision:same?4:5}:{payload:{name:'new'},revision:6},error:null};}};}};}};}};
 assert.equal(await readRemoteChange(client,'account-a',4),null);
 assert.deepEqual(calls,['revision']);same=false;
 assert.deepEqual(await readRemoteChange(client,'account-a',4),{payload:{name:'new'},revision:6});
 assert.deepEqual(calls,['revision','revision','payload,revision']);
});

// Exercise the actual synchronization component with controlled hooks, storage,
// timers and transport. No credentials or production study records are used.
function harness(){
 const slots=[],effects=[],timeouts=new Map(),intervals=new Map(),listeners=new Map(),storage=new Map();
 let cursor=0,timerId=0,output,dirty=false,clock=Date.now();
 class Clock extends Date {static now(){return clock;}}
 const state=initialState(),system={state,ready:true,storageError:'',storageKey:'the-system:account:a',pauseForExit(){system.state=pausedExitState(system.state);render();return system.state;},replace(next){system.state=next;render();}};
 const sent=[],signOuts=[],downloads=[];let storageFailure=false,downloadFailure=false,signOut=async()=>({error:null});let send=async()=>({data:[{revision:1}],error:null});let read=async()=>null;
 const hooks={createContext:()=>({Provider:'Provider'}),useContext:()=>null,
  useRef(value){const i=cursor++;return slots[i]??=( {current:value});},
  useState(value){const i=cursor++;if(!(i in slots))slots[i]=typeof value==='function'?value():value;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;dirty=true;}];},
  useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((v,n)=>v!==old.deps[n])){effects.push(()=>{old?.cleanup?.();slots[i]={deps,cleanup:fn()};});}}
 };
 const events={addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:(k)=>listeners.delete(k)};
 const document={...events,visibilityState:'visible'};
 const navigator={onLine:true};
 const client={rpc:async(_name,args)=>{sent.push(args);return send(args);},auth:{signOut:async(options)=>{signOuts.push(options);return signOut();}}};
 const exports={};
 const source=ts.transpileModule(readFileSync(new URL('../components/system/cloud-sync.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,require(id){if(id==='react')return hooks;if(id==='react/jsx-runtime')return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};if(id.endsWith('/client'))return {cloudClient:()=>client};if(id.endsWith('/exit-recovery'))return {pausedExitState,preserveAccountExit,exitContentSignature};if(id.startsWith('@/components/ui/'))return new Proxy({},{get:(_,name)=>String(name)});if(id.endsWith('/sync-backoff'))return {syncRetryDelay};if(id.endsWith('/sync-cache'))return {createSnapshotCache,readRemoteChange:(...a)=>read(...a)};if(id.endsWith('/model'))return {validateBackup:v=>v};if(id.endsWith('/store'))return {useSystem:()=>system,downloadBackup:s=>{if(downloadFailure)throw Error('synthetic download failure');downloads.push(s);}};throw Error(id);},crypto,Date:Clock,JSON,document,navigator,window:{...events,location:{hash:'',reload(){}}},localStorage:{setItem:(k,v)=>{if(storageFailure)throw Error('synthetic quota');storage.set(k,v);},removeItem:k=>storage.delete(k)},setTimeout(fn){timeouts.set(++timerId,fn);return timerId;},clearTimeout:id=>timeouts.delete(id),setInterval(fn){intervals.set(++timerId,fn);return timerId;},clearInterval:id=>intervals.delete(id)});
 const props={userId:'a',email:'a@example.test',admin:false,initial:{state,revision:0},children:null};
 function render(){cursor=0;dirty=false;output=exports.CloudSync(props);while(effects.length)effects.shift()();}
 async function settle(){for(let i=0;i<12;i++){await Promise.resolve();if(dirty)render();}}
 async function tick(){for(const [id,fn] of [...timeouts]){timeouts.delete(id);fn();}await settle();}
 render();
 return {advance:ms=>clock+=ms,system,sent,signOuts,downloads,storage,document,navigator,tree:()=>output,signOut:()=>output.props.value.signOut(),failStorage:value=>storageFailure=value,failDownload:value=>downloadFailure=value,setSignOut:fn=>signOut=fn,edit(name){system.state={...system.state,profile:{...system.state.profile,name}};render();},setSend:fn=>send=fn,setRead:fn=>read=fn,tick,settle,async event(name){listeners.get(name)?.();await settle();},status:()=>output.props.value.status};
}

test('offline edit survives hidden tab; retry keeps mutation id and queues edits made during the request',async()=>{
 const h=harness();h.navigator.onLine=false;h.edit('First');await h.tick();
 assert.equal(h.sent.length,0);const first=JSON.parse(h.storage.get('the-system:pending:a'));
 h.document.visibilityState='hidden';await h.event('visibilitychange');
 assert.equal(JSON.parse(h.storage.get('the-system:recovery:a')).profile.name,'First');
 let resolve;h.setSend(()=>new Promise(r=>{resolve=r;}));h.navigator.onLine=true;await h.event('online');
 assert.equal(h.sent[0].p_mutation_id,first.id);
 h.edit('Second');await h.tick();
 resolve({data:[{revision:1}],error:null});await h.settle();
 const queued=JSON.parse(h.storage.get('the-system:pending:a'));
 assert.equal(queued.state.profile.name,'Second');assert.equal(queued.revision,1);assert.notEqual(queued.id,first.id);
 h.setSend(async()=>({data:[{revision:2}],error:null}));await h.event('online');
 assert.equal(h.storage.has('the-system:pending:a'),false);assert.equal(h.status(),'Salvo na conta');
});

test('stale write blocks retries and preserves local pending data',async()=>{
 const h=harness();h.setSend(async()=>({data:null,error:{code:'40001'}}));h.edit('Keep me');await h.tick();
 assert.match(h.status(),/Conflito/);assert.equal(JSON.parse(h.storage.get('the-system:pending:a')).state.profile.name,'Keep me');
 await h.event('online');assert.equal(h.sent.length,1);
});

test('remote response cannot overwrite an edit made while it was loading',async()=>{
 const h=harness();let resolve;h.setRead(()=>new Promise(r=>{resolve=r;}));await h.tick();
 h.edit('Local edit');const remote=initialState();remote.profile.name='Remote';
 resolve({payload:remote,revision:1});await h.settle();
 assert.equal(h.system.state.profile.name,'Local edit');
});

const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='string'?n:n&&typeof n==='object'?text(n.props?.children):'';
const button=(h,label)=>nodes(h.tree()).find(n=>n.type==='button'&&text(n)===label);
test('pending logout preserves latest edits and never clears its uncertain queue after a late save response',async()=>{
 const h=harness();let resolve;h.setSend(()=>new Promise(r=>{resolve=r;}));h.edit('First');await h.tick();const first=h.sent[0];h.edit('Second');h.signOut();await h.settle();
 assert.equal(h.signOuts.length,0);button(h,'Guardar neste dispositivo e sair').props.onClick();await h.settle();
 assert.equal(h.signOuts[0].scope,'local');assert.equal(JSON.parse(h.storage.get('the-system:recovery:a')).profile.name,'Second');
 resolve({data:[{revision:1}],error:null});await h.settle();
 assert.equal(JSON.parse(h.storage.get('the-system:pending:a')).id,first.p_mutation_id);
 assert.equal(JSON.parse(h.storage.get('the-system:account:a')).profile.name,'Second');
});
test('canceling the logout keeps the account open and resumes the existing synchronization flow',async()=>{
 const h=harness();h.navigator.onLine=false;h.edit('Keep studying');h.signOut();await h.settle();button(h,'Continuar nesta conta').props.onClick();await h.settle();
 assert.equal(h.signOuts.length,0);assert.equal(nodes(h.tree()).find(n=>n.type==='Dialog').props.open,false);
 assert.equal(JSON.parse(h.storage.get('the-system:pending:a')).state.profile.name,'Keep studying');
});
test('quota failure requires a requested and explicitly confirmed export, without pretending a failed download succeeded',async()=>{
 const h=harness();h.edit('Unsaved under quota');h.failStorage(true);h.signOut();await h.settle();button(h,'Guardar neste dispositivo e sair').props.onClick();await h.settle();assert.equal(h.signOuts.length,0);
 h.failDownload(true);button(h,'Exportar backup antes de sair').props.onClick();await h.settle();assert.equal(h.downloads.length,0);assert.equal(button(h,'Sair com o backup conferido'),undefined);
 h.failDownload(false);button(h,'Exportar backup antes de sair').props.onClick();await h.settle();assert.equal(h.downloads.length,1);assert.equal(button(h,'Sair com o backup conferido').props.disabled,true);
 nodes(h.tree()).find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange({target:{checked:true}});await h.settle();button(h,'Sair com o backup conferido').props.onClick();await h.settle();
 assert.equal(h.signOuts.length,1);assert.equal(h.downloads[0].profile.name,'Unsaved under quota');
});
test('edits after an export invalidate its confirmation before logout',async()=>{
 const h=harness();h.edit('Before export');h.signOut();await h.settle();button(h,'Exportar backup antes de sair').props.onClick();await h.settle();nodes(h.tree()).find(n=>n.type==='input').props.onChange({target:{checked:true}});await h.settle();
 h.edit('After export');button(h,'Sair com o backup conferido').props.onClick();await h.settle();assert.equal(h.signOuts.length,0);assert.match(text(h.tree()),/Exporte a cópia atual/);
});
test('a settled account leaves this session without signing out other devices',async()=>{
 const h=harness();h.signOut();await h.settle();assert.equal(h.signOuts.length,1);assert.equal(h.signOuts[0].scope,'local');assert.equal(h.storage.has('the-system:pending:a'),false);
});

test('opening the exit flow pauses the device clock and preserves its notes without recording study',async()=>{
 const h=harness();h.system.state={...h.system.state,activeFocus:{id:'synthetic-focus',startedAt:Date.now()-1500,accumulatedMs:0,lastSeenAt:Date.now(),notes:'Synthetic notes'}};h.edit('Focus in progress');h.signOut();await h.settle();
 assert.equal(h.system.state.activeFocus.startedAt,null);assert.equal(h.system.state.activeFocus.notes,'Synthetic notes');assert.equal(h.system.state.sessions.length,0);assert.equal(h.signOuts.length,0);
});

test('rate limiting keeps the exact pending mutation, waits despite edits/online events, then saves newer edits',async()=>{
 const h=harness();h.setSend(async()=>({data:null,error:{code:'P0001',message:'STUDY_RATE_LIMIT',details:'60'}}));h.edit('First pending');await h.tick();
 const pending=JSON.parse(h.storage.get('the-system:pending:a'));assert.match(h.status(),/cópia local preservada/);
 h.edit('Latest edit');await h.tick();await h.event('online');assert.equal(h.sent.length,1);assert.equal(JSON.parse(h.storage.get('the-system:pending:a')).id,pending.id);
 h.advance(62001);h.setSend(async()=>({data:[{revision:1}],error:null}));await h.event('online');assert.equal(h.sent[1].p_mutation_id,pending.id);
 const next=JSON.parse(h.storage.get('the-system:pending:a'));assert.equal(next.state.profile.name,'Latest edit');assert.equal(next.revision,1);
 h.setSend(async()=>({data:[{revision:2}],error:null}));await h.event('online');assert.equal(h.storage.has('the-system:pending:a'),false);assert.equal(h.status(),'Salvo na conta');
});
