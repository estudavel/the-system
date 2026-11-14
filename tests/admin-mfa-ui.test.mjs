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
const flush=()=>new Promise(setImmediate);
function fixture(file,name,api,props={}){
 let cursor=0,initial=true;const slots=[],effects=[],cleanups=[],listeners=new Map();
 const document={visibilityState:'visible',addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:(k)=>listeners.delete(k)};
 const react={useCallback:f=>f,useState(v){const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return[slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useRef(v){const i=cursor++;return slots[i]??={current:v};},useEffect(fn){if(initial)effects.push(fn);}};
 const cache=new Map();function load(path){if(cache.has(path))return cache.get(path);const exports={};cache.set(path,exports);const source=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,document,Date,setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},require(id){if(id==='react')return react;if(id==='react/jsx-runtime')return{jsx,jsxs:jsx};if(id==='@/lib/cloud/client')return{cloudClient:()=>({auth:{mfa:api,onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}})};if(id.startsWith('./'))return load('components/system/'+id.slice(2)+(id.includes('use-private')?'.ts':'.tsx'));throw Error(id);}});return exports;}
 const component=load('components/system/'+file)[name];
 const render=()=>{cursor=0;const tree=component(props);if(initial){initial=false;for(const fn of effects){const c=fn();if(c)cleanups.push(c);}}return tree;};
 return {render,hide(){document.visibilityState='hidden';listeners.get('visibilitychange')?.();},close(){cleanups.forEach(f=>f());}};
}
const verified={id:'verified',status:'verified',factor_type:'totp',friendly_name:'Reserva'};
test('enrollment completion after hiding cannot reveal a QR or secret',async()=>{
 let resolve;const api={listFactors:async()=>({data:{all:[],totp:[]}}),enroll:()=>new Promise(r=>resolve=r)};
 const f=fixture('account-mfa.tsx','AccountMfa',api,{api});f.render();await flush();button(f.render(),'Adicionar autenticador').props.onClick();f.hide();resolve({data:{id:'pending',totp:{qr_code:'synthetic-private-qr',secret:'synthetic-secret'}}});await flush();const tree=f.render();assert.doesNotMatch(text(tree),/synthetic-secret/);assert.equal(nodes(tree).filter(n=>n.type==='img').length,0);f.close();
});
test('challenge uses a verified factor and hidden completion cannot unlock the screen',async()=>{
 let resolve,calls=0;const api={listFactors:async()=>({data:{all:[verified],totp:[verified,{id:'pending',status:'unverified'}]}}),challengeAndVerify:()=>new Promise(r=>resolve=r)};
 const f=fixture('account-mfa.tsx','MfaChallenge',api,{api,onDone:()=>calls++});f.render();await flush();let tree=f.render();assert.equal(nodes(tree).filter(n=>n.type==='select').length,0);input(tree,'Código de verificação').props.onChange({target:{value:'123456'}});const promise=nodes(f.render()).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});f.hide();resolve({data:{},error:null});await promise;assert.equal(calls,0);assert.equal(input(f.render(),'Código de verificação').props.value,'');f.close();
});
test('reset requires matching distinct passwords and clears all secrets on failure',async()=>{
 let calls=0;const f=fixture('security-password-reset.tsx','SecurityPasswordReset',{}, {onDone(){throw Error('must not complete');},onCancel(){},reset:async()=>{calls++;throw Error('Synthetic rejection');}});
 const confirm=()=>nodes(f.render()).find(n=>typeof n.type==='function').props.onDone();confirm();let tree=f.render();for(const [label,value] of [['Senha de entrada na conta','current-synthetic'],['Nova senha da central','different-synthetic-secret'],['Repita a nova senha','mismatch-synthetic']])input(tree,label).props.onChange({target:{value}});
 await nodes(f.render()).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});assert.equal(calls,0);input(f.render(),'Repita a nova senha').props.onChange({target:{value:'different-synthetic-secret'}});await nodes(f.render()).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});assert.equal(calls,1);confirm();tree=f.render();assert.ok(nodes(tree).filter(n=>n.type==='input').every(n=>n.props.value===''));f.close();
});
test('administrative boundary fails closed when assurance lookup rejects',async()=>{
 const api={getAuthenticatorAssuranceLevel:async()=>{throw Error('offline');}};const f=fixture('account-mfa.tsx','AdminMfaBoundary',api,{children:'protected-content'});f.render();await flush();const tree=f.render();assert.doesNotMatch(text(tree),/protected-content/);assert.match(text(tree),/Não foi possível conferir/);f.close();
});

test('administrator without enabled MFA reaches the protected screen with an aal1 session',async()=>{
 const api={getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:'aal1',nextLevel:'aal1'},error:null})};
 const f=fixture('account-mfa.tsx','AdminMfaBoundary',api,{children:'exclusive-password-screen'});f.render();await flush();const tree=f.render();assert.match(text(tree),/exclusive-password-screen/);assert.doesNotMatch(text(tree),/ative e confirme|Código de verificação/);f.close();
});
test('an opted-in administrator still confirms MFA and an aal2 session can continue',async()=>{
 for(const currentLevel of ['aal1','aal2']){
  const api={getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel,nextLevel:'aal2'},error:null})};
  const f=fixture('account-mfa.tsx','AdminMfaBoundary',api,{children:'exclusive-password-screen'});f.render();await flush();const tree=f.render();
  if(currentLevel==='aal1'){assert.doesNotMatch(text(tree),/exclusive-password-screen/);assert.match(text(tree),/autenticador que você ativou/);}else assert.match(text(tree),/exclusive-password-screen/);f.close();
 }
});
test('enrollment remains optional and opening its settings never enrolls a factor',async()=>{
 let enrollments=0;const api={listFactors:async()=>({data:{all:[],totp:[]}}),enroll:async()=>{enrollments++;throw Error('must be explicit');}};
 const f=fixture('account-mfa.tsx','AccountMfa',api,{api});f.render();await flush();assert.match(text(f.render()),/opcional/);assert.equal(enrollments,0);f.close();
});
