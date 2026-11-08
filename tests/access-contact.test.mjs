import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {authLinkFailure} from '../lib/cloud/auth-link.ts';
const require=createRequire(import.meta.url),ts=require('typescript');
const jsx=(type,props,key)=>({type,props,key});
const stub=name=>Object.assign(()=>null,{displayName:name});
const icons=new Proxy({},{get:(_,name)=>stub(String(name))});
function hooks(){
 let cursor=0;const slots=[],effects=[];
 return {reset(){cursor=0;},flush(){effects.splice(0).forEach(fn=>fn());},api:{
  useState(v){const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],next=>slots[i]=typeof next==='function'?next(slots[i]):next];},
  useRef(v){const i=cursor++;return slots[i]??={current:v};},useCallback(fn){return fn;},
  useEffect(fn){const i=cursor++;if(!(i in slots)){slots[i]=true;effects.push(fn);}}
 }};
}
function load(file,h,modules={},env={}){
 const exports={};
 const source=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,require:id=>{
  if(id==='react')return h.api;if(id==='react/jsx-runtime')return {jsx,jsxs:jsx};if(id==='lucide-react')return icons;
  if(id in modules)return modules[id];throw Error('Missing fixture module: '+id);
 },...env});return exports;
}
function nodes(n){return Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];}
function text(n){return Array.isArray(n)?n.map(text).join(''):typeof n==='string'||typeof n==='number'?String(n):n&&typeof n==='object'?text(n.props?.children):'';}
function dom(n,key){
 if(Array.isArray(n))return n.map((child,i)=>dom(child,`fixture-${i}`));if(!n||typeof n!=='object')return n;
 if(typeof n.type==='function')return dom(n.type(n.props),key);
 const {children,...props}=n.props;return createElement(n.type,{...props,key:n.key??key},dom(children));
}
const noOp=()=>{};
function fixture(){
 const h=hooks(),calls=[],contact=load('components/system/access-contact.tsx',hooks());
 let authCallback,failRequest=false,failPassword=false,failConfigured=false,failRefresh=false;
 const user={id:'fixture-user',email:'ana@example.test',app_metadata:{needs_password:true}};
 const client={auth:{
  onAuthStateChange(fn){authCallback=fn;return {data:{subscription:{unsubscribe:noOp}}};},
  async getUser(){return {data:{user},error:null};},
  async updateUser(body){calls.push(['password',body]);return {error:failPassword?Error('offline'):null};},
  async refreshSession(){calls.push(['refresh']);return {data:{session:failRefresh?null:{},user:{...user,app_metadata:{needs_password:false}}},error:null};},
 },functions:{async invoke(name,{body}){
  calls.push([name,body]);const fail=body.action==='request-access'?failRequest:failConfigured;
  return {data:fail?{error:'Não foi possível enviar.'}:{ok:true},error:null};
 }}};
 const window={location:{href:'https://example.test/?account=1',pathname:'/',origin:'https://example.test',search:'?account=1',hash:''},history:{replaceState:noOp}};
 const storage={getItem:()=>null,setItem:noOp,removeItem:noOp};
 const account=load('components/system/account-access.tsx',hooks(),{
  './account-mfa':{AdminMfaBoundary:({children})=>children},'./access-requests-admin':{AccessRequestsAdmin:stub('AccessRequestsAdmin')},'./login-backdrop':{LoginBackdrop:stub('LoginBackdrop')},
  '@/lib/cloud/client':{cloudClient:()=>client}
 },{window});
 const modules={
  'next/dynamic':{default:()=>stub('Dynamic')},'@/lib/cloud/client':{cloudClient:()=>client,cloudConfigured:true},
  '@/lib/cloud/snapshot':{},'@/lib/system/model':{},'@/lib/system/store':{},'./app':{default:stub('SystemApp')},
  '@/components/ui/dialog':Object.fromEntries(['Dialog','DialogContent','DialogHeader','DialogTitle','DialogDescription'].map(name=>[name,stub(name)])),
  '@/lib/system/visitor':{visitorState:()=>({}),visitorIntent:()=>({})},
  './privacy':{PrivacyLink:stub('PrivacyLink')},'./access-contact':contact,'./login-backdrop':{LoginBackdrop:stub('LoginBackdrop')},
  './cloud-sync':{},'@/lib/cloud/auth-link':{authLinkFailure}
 };
 const Cloud=load('components/system/cloud-app.tsx',h,modules,{window,sessionStorage:storage,URL,URLSearchParams,setTimeout:fn=>{fn();return 0;}}).default;
 function render(){h.reset();return Cloud();}
 render();h.flush();
 return {client,account,contact,calls,window,render,
  async auth(event='SIGNED_IN'){authCallback(event,event==='SIGNED_OUT'?null:{user});await Promise.resolve();},
  passwordSetup(onDone){const ph=hooks(),module=load('components/system/account-access.tsx',ph,{
   './account-mfa':{AdminMfaBoundary:({children})=>children},'./access-requests-admin':{AccessRequestsAdmin:stub('AccessRequestsAdmin')},'./login-backdrop':{LoginBackdrop:stub('LoginBackdrop')},'@/lib/cloud/client':{cloudClient:()=>client}
  },{window});return {render(){ph.reset();return module.PasswordSetup({onDone});}};},
  accessRequest(){const rh=hooks(),module=load('components/system/access-request.tsx',rh,{'./privacy':{PrivacyNotice:stub('PrivacyNotice'),privacyContact:'support@example.test'},'./account-access':account,'./access-contact':contact});return {render(){rh.reset();return module.AccessRequestForm({onBack:noOp});}};},
  fail(name,value){if(name==='request')failRequest=value;if(name==='password')failPassword=value;if(name==='configured')failConfigured=value;if(name==='refresh')failRefresh=value;}
 };
}
const input=(tree,name)=>{const label=nodes(tree).find(n=>n.type==='label'&&text(n).startsWith(name));assert.ok(label);return nodes(label).find(n=>n.type==='input');};
const submit=tree=>{const form=nodes(tree).find(n=>n.type==='form');assert.ok(form);return form.props.onSubmit({preventDefault:noOp});};

test('access request shows Sammy only after success and preserves submitted details and the existing approval flow',async()=>{
 const f=fixture(),h=f.accessRequest();let tree=h.render();assert.ok(!nodes(tree).some(n=>n.type===f.contact.SammyAccessContact));
 input(tree,'Como podemos').props.onChange({target:{value:'Ana'}});input(tree,'Seu e-mail').props.onChange({target:{value:'ana@example.test'}});
 await submit(h.render());tree=h.render();
 assert.ok(nodes(tree).some(n=>n.type===f.contact.SammyAccessContact));assert.match(text(tree),/Solicitação enviada/);assert.match(text(tree),/Após a aprovação/);
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls.at(-1))),['account-admin',{action:'request-access',name:'Ana',email:'ana@example.test',website:''}]);
 const html=renderToStaticMarkup(dom(tree));assert.match(html,/Sammy no Discord/);assert.match(html,/agilizar a análise/);assert.match(html,/e-mail usado/);assert.match(html,/não cria uma conta automaticamente/);
});

test('failed access requests keep the form and do not show a sent or Discord success message',async()=>{
 const f=fixture(),h=f.accessRequest();f.fail('request',true);await submit(h.render());const tree=h.render();
 assert.ok(nodes(tree).some(n=>n.type==='form'));assert.ok(nodes(tree).some(n=>n.props?.role==='alert'));
 assert.ok(!nodes(tree).some(n=>n.type===f.contact.SammyAccessContact));assert.doesNotMatch(text(tree),/Solicitação enviada/);
});

test('registration confirmation follows all password steps, shows Discord help and continues to the account once',async()=>{
 const f=fixture();await f.auth();const setup=f.render(),h=f.passwordSetup(setup.props.onDone);
 assert.equal(setup.type.displayName,'Dynamic');let tree=h.render();input(tree,'Nova senha').props.onChange({target:{value:'fixture-password'}});input(tree,'Repita a senha').props.onChange({target:{value:'fixture-password'}});
 await submit(h.render());tree=f.render();assert.equal(tree.props.title,'Cadastro concluído');
 assert.ok(nodes(tree).some(n=>n.type===f.contact.SammyAccessContact&&n.props.registered));
 const html=renderToStaticMarkup(dom(tree));assert.match(html,/Sammy no Discord/);assert.match(html,/e-mail usado no cadastro/);assert.match(html,/Entrar no Sistema/);
 const frame=tree.type(tree.props);nodes(frame).find(n=>n.type==='button'&&text(n)==='Entrar no Sistema').props.onClick();
 assert.equal(f.render().type.name,'Account');assert.deepEqual(f.calls.map(x=>x[0]),['password','account-admin','refresh']);
});

test('partial password setup never reports registration success and retry does not resend the saved password',async()=>{
 const f=fixture();await f.auth();const h=f.passwordSetup(f.render().props.onDone);let tree=h.render();input(tree,'Nova senha').props.onChange({target:{value:'fixture-password'}});input(tree,'Repita a senha').props.onChange({target:{value:'fixture-password'}});
 f.fail('configured',true);await submit(h.render());assert.equal(f.render().type.displayName,'Dynamic');assert.ok(nodes(h.render()).some(n=>n.props?.role==='alert'));
 f.fail('configured',false);await submit(h.render());assert.equal(f.render().props.title,'Cadastro concluído');assert.equal(f.calls.filter(x=>x[0]==='password').length,1);
});

test('password recovery does not show new-registration confirmation, and sign-out clears a registration notice',async()=>{
 const f=fixture();await f.auth('PASSWORD_RECOVERY');f.render().props.onDone();assert.equal(f.render().type.name,'Account');
 await f.auth('SIGNED_OUT');assert.notEqual(f.render().props.title,'Cadastro concluído');
 await f.auth();f.render().props.onDone();assert.equal(f.render().props.title,'Cadastro concluído');
 await f.auth('SIGNED_OUT');await f.auth();assert.notEqual(f.render().props.title,'Cadastro concluído');
});
