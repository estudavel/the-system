import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
import * as model from '../lib/system/model.ts';
import * as visibility from '../lib/system/security-visibility.ts';
import * as releases from '../lib/system/product-releases.ts';

const require=createRequire(import.meta.url);
const jsx=(type,props)=>({type,props});
const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
const generic=new Proxy({},{get:(_,name)=>String(name)});
function compile(path,imports,extra=''){
 const exports={};
 const source=ts.transpileModule(readFileSync(path,'utf8')+extra,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,...imports.globals,require:id=>imports[id]??generic});return exports;
}
function shellFixture(admin=false){
 let account={admin},cursor=0;const slots=[],effects=[];
 const state=model.initialState('2026-11-06');
 const location={hash:'#security'},replaced=[];
 const react={useRef(v){const i=cursor++;return slots[i]??={current:v};},useState(v){const i=cursor++;if(!(i in slots))slots[i]=v;return[slots[i],n=>slots[i]=n];},useEffect(fn){effects.push(fn);}};
 const components=compile('components/system/app.tsx',{
  globals:{window:{location,history:{replaceState(_state,_unused,hash){replaced.push(hash);location.hash=hash;}},addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false}),scrollTo(){}}},
  'react':react,'react/jsx-runtime':{jsx,jsxs:jsx},
  'next/dynamic':{__esModule:true,default:loader=>loader.toString().match(/m\.(\w+)/)?.[1]??'Dynamic'},
  '@/lib/system/model':model,'@/lib/system/security-visibility':visibility,
  '@/lib/system/store':{useSystem:()=>({state,ready:true,companionEnabled:true,visitor:false})},
  './cloud-sync':{useAccount:()=>account},
  '@/components/ui/sidebar':{...generic,useSidebar:()=>({setOpenMobile(){}})},
  './use-refuge-preload':{useRefugePreload(){},preloadRefugeBackdrop(){}},
  '@/lib/system/first-steps':{canResumeFirstSteps:()=>false,shouldOpenFirstSteps:()=>false},
 },'\nexport {SideNav,SystemShell};');
 return{location,replaced,effects,setAdmin(value){account={admin:value};},
  menu(laboratory=false){return nodes(components.SideNav({view:'hub',navigate(){},laboratory})).filter(n=>n.type==='Term').map(n=>n.props.text);},
  render(props={}){cursor=0;effects.length=0;return components.SystemShell(props);}};
}

test('common accounts have no security menu or direct-route screen, even after a role change',()=>{
 const f=shellFixture(false);assert.equal(f.menu().includes('Central de segurança'),false);
 f.render();f.effects[0]();assert.equal(f.location.hash,'#hub');assert.deepEqual(f.replaced,['#hub']);
 assert.equal(nodes(f.render()).some(n=>n.type==='Dashboard'),true);
 assert.equal(nodes(f.render()).some(n=>n.type==='SecurityCenter'||n.type==='SecurityCenterLab'),false);
 f.setAdmin(true);f.location.hash='#security';f.render();f.effects[0]();assert.equal(nodes(f.render()).some(n=>n.type==='SecurityCenter'),true);
 f.setAdmin(false);assert.equal(nodes(f.render()).some(n=>n.type==='SecurityCenter'),false);
});
test('administrator keeps the protected route',()=>{
 const admin=shellFixture(true);assert.equal(admin.menu().includes('Central de segurança'),true);admin.render();admin.effects[0]();assert.equal(nodes(admin.render()).some(n=>n.type==='SecurityCenter'),true);assert.equal(admin.replaced.length,0);
});
test('navigation callbacks also resolve a protected target to the regular dashboard',()=>{
 const f=shellFixture();const nav=nodes(f.render()).find(n=>n.type==='SystemTopbar').props.navigate;
 nav('security');assert.equal(f.location.hash,'hub');assert.equal(nodes(f.render()).some(n=>n.type==='Dashboard'),true);
});

function updatesFixture(admin=false){
 return compile('components/system/product-updates.tsx',{
  'react/jsx-runtime':require('react/jsx-runtime'),
  'lucide-react':require('lucide-react'),
  '@/lib/system/product-releases':releases,
  './cloud-sync':{useAccount:()=>admin===null?null:{admin}},
  './common':{PageHeading:({title})=>createElement('h1',null,title)},
 });
}
test('ordinary and anonymous release/about interfaces disclose no administrative references',()=>{
 for(const role of [false,null]){
  const view=updatesFixture(role);
  const html=renderToStaticMarkup(createElement(view.ProductUpdates))+renderToStaticMarkup(createElement(view.ProductAboutCard));
  assert.doesNotMatch(html,/Central de [Ss]egurança|administrativ|Administração|#security|senha exclusiva/);
  assert.match(html,/2\.3/);assert.match(html,/Salvar perfil e Redefinir senha/);
 }
});
test('current release notes use general security wording for administrators and the laboratory',()=>{
 const admin=updatesFixture(true),lab=updatesFixture(false);
 for(const html of [renderToStaticMarkup(createElement(admin.ProductAboutCard)),renderToStaticMarkup(createElement(admin.ProductUpdates)),renderToStaticMarkup(createElement(lab.ProductUpdates,{laboratory:true}))]){
  assert.match(html,/Mais proteção e estabilidade/);
  assert.doesNotMatch(html,/12 frentes|senha exclusiva|limite de tentativas|desbloqueio temporário|até dez minutos/);
 }
});
test('public projection preserves versions/history and cannot mutate the administrative records',()=>{
 const before=JSON.stringify(releases.productReleases);
 for(const release of releases.productReleases){const safe=releases.productReleaseForAudience(release);assert.equal(safe.version,release.version);assert.equal(safe.date,release.date);assert.equal('publicNotes' in safe,false);}
 assert.equal(JSON.stringify(releases.productReleases),before);
});

