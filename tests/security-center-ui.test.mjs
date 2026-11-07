import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const jsx=(type,props)=>({type,props});
const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='string'?n:n&&typeof n==='object'?text(n.props?.children):'';
const button=(tree,label)=>nodes(tree).find(n=>n.type==='button'&&text(n)===label);
const input=(tree,label)=>nodes(nodes(tree).find(n=>n.type==='label'&&text(n)===label)).find(n=>n.type==='input');
function fixture(admin=true){
 let cursor=0,clientCalls=0;const slots=[],calls=[],effects=[],listeners=new Map(),document={visibilityState:'visible',addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener(){}};
 const react={useState(v){const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return[slots[i],n=>slots[i]=typeof n==='function'?n(slots[i]):n];},useRef(v){const i=cursor++;return slots[i]??={current:v};},useCallback:f=>f,useEffect(fn){effects.push(fn);}};
 const api={auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},functions:{invoke:async(_,options)=>{
  calls.push(options);const action=options.body.action;
  return{data:action==='status'?{configured:false}:action==='setup'?{session:'synthetic-handle',expiresAt:'2100-01-01T00:00:00Z'}:action==='overview'?{auditDate:'2026-11-05',expiresAt:'2100-01-01T00:00:00Z',controls:[{id:'test',title:'Synthetic control',status:'unverified',priority:'high',detail:'Synthetic detail'}]}:{ok:true},error:null};
 }}};
 const generic=new Proxy({},{get:(_,name)=>String(name)}),exports={};
 const source=ts.transpileModule(readFileSync('components/system/security-center.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,document,window:{addEventListener(){},removeEventListener(){}},Date,setTimeout(){return 1;},clearTimeout(){},require(id){if(id==='react')return react;if(id==='react/jsx-runtime')return{jsx,jsxs:jsx};if(id==='./cloud-sync')return{useAccount:()=>admin===null?null:{admin}};if(id==='@/lib/cloud/client')return{cloudClient:()=>{clientCalls++;return api;}};return generic;}});
 const render=()=>{cursor=0;effects.length=0;return exports.SecurityCenter();};
 return{render,calls,effects,listeners,document,get clientCalls(){return clientCalls;}};
}
test('ordinary accounts and visitors render nothing and never initialize the protected client',()=>{for(const role of [false,null]){const f=fixture(role);assert.equal(f.render(),null);for(const effect of f.effects)effect();assert.equal(f.calls.length,0);assert.equal(f.clientCalls,0);assert.equal(f.listeners.size,0);}});
test('setup validates confirmation, sends only on submit and removes secrets when locked',async()=>{const f=fixture();await button(f.render(),'Conferir acesso').props.onClick();await new Promise(setImmediate);let tree=f.render();assert.match(text(tree),/Defina sua senha/);
 input(tree,'Senha de entrada na conta').props.onChange({target:{value:'synthetic-current-password'}});input(tree,'Nova senha administrativa').props.onChange({target:{value:'synthetic-administrative-secret'}});input(tree,'Repita a senha administrativa').props.onChange({target:{value:'different-synthetic-password'}});
 await nodes(f.render()).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});assert.equal(f.calls.filter(c=>c.body.action==='setup').length,0);
 tree=f.render();input(tree,'Repita a senha administrativa').props.onChange({target:{value:'synthetic-administrative-secret'}});await nodes(f.render()).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});
 tree=f.render();assert.match(text(tree),/Synthetic control/);assert.equal(f.calls.filter(c=>c.body.action==='setup').length,1);assert.equal(f.calls.find(c=>c.body.action==='overview').headers['x-admin-session'],'synthetic-handle');
 button(tree,'Bloquear central').props.onClick();tree=f.render();assert.doesNotMatch(text(tree),/Synthetic control/);assert.equal(input(tree,'Senha administrativa').props.value,'');
});
test('hiding the page removes protected content and calls lock',async()=>{const f=fixture();await button(f.render(),'Conferir acesso').props.onClick();await new Promise(setImmediate);let tree=f.render();for(const label of ['Senha de entrada na conta','Nova senha administrativa','Repita a senha administrativa'])input(tree,label).props.onChange({target:{value:label==='Senha de entrada na conta'?'synthetic-current-password':'synthetic-administrative-secret'}});await nodes(f.render()).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});tree=f.render();assert.match(text(tree),/Synthetic control/);f.effects[1]();f.document.visibilityState='hidden';f.listeners.get('visibilitychange')();assert.doesNotMatch(text(f.render()),/Synthetic control/);assert.equal(f.calls.at(-1).body.action,'lock');});
