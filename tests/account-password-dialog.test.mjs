import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const ts=createRequire(import.meta.url)('typescript');
const jsx=(type,props)=>({type,props});
const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='string'?n:n&&typeof n==='object'?text(n.props?.children):'';
const find=(tree,type)=>nodes(tree).find(n=>n.type===type);
const button=(tree,label)=>nodes(tree).find(n=>n.type==='button'&&text(n)===label);
const input=(tree,label)=>nodes(nodes(tree).find(n=>n.type==='label'&&text(n)===label)).find(n=>n.type==='input');
function fixture(){
 let cursor=0,fail=false,hold=null;const slots=[],calls=[];
 const react={
  useState(value){const i=cursor++;if(!(i in slots))slots[i]=value;return [slots[i],next=>{slots[i]=typeof next==='function'?next(slots[i]):next;}];},
  useRef(value){const i=cursor++;return slots[i]??={current:value};}
 };
 const auth={
  async updateUser(body){calls.push(['update',body]);if(hold)await hold;return {error:fail?Error('offline'):null};},
  async resetPasswordForEmail(email,options){calls.push(['recovery',email,options]);if(hold)await hold;return {error:fail?Error('offline'):null};}
 };
 const components=new Proxy({},{get:(_,name)=>String(name)}),exports={};
 const source=ts.transpileModule(readFileSync(new URL('../components/system/account-password-dialog.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,window:{location:{origin:'https://example.test'}},require(id){
  if(id==='react')return react;
  if(id==='react/jsx-runtime')return {jsx,jsxs:jsx};
  if(id==='@/lib/cloud/client')return {cloudClient:()=>({auth})};
  if(id==='lucide-react'||id.startsWith('@/components/ui/'))return components;
  throw Error(id);
 }});
 const render=()=>{cursor=0;return exports.AccountPasswordDialog({email:'fixture@example.test'});};
 return {render,calls,fail(value){fail=value;},hold(value){hold=value;}};
}

test('opening or choosing recovery sends nothing; only the explicit action targets the account email once',async()=>{
 const f=fixture();find(f.render(),'Dialog').props.onOpenChange(true);
 find(f.render(),'Tabs').props.onValueChange('recover');assert.equal(f.calls.length,0);
 let release;f.hold(new Promise(resolve=>{release=resolve;}));
 const action=button(f.render(),'Enviar link de recuperação').props.onClick;
 const first=action();await action();assert.equal(f.calls.length,1);
 find(f.render(),'Dialog').props.onOpenChange(false);assert.equal(find(f.render(),'Dialog').props.open,true);
 release();await first;
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls)),[['recovery','fixture@example.test',{redirectTo:'https://example.test/?account=1'}]]);
 const done=button(f.render(),'Link solicitado');assert.equal(done.props.disabled,true);
 await done.props.onClick();assert.equal(f.calls.length,1);
 assert.match(text(f.render()),/Solicitação enviada/);
});

test('a failed recovery keeps retry available without claiming success',async()=>{
 const f=fixture();find(f.render(),'Dialog').props.onOpenChange(true);find(f.render(),'Tabs').props.onValueChange('recover');
 f.fail(true);await button(f.render(),'Enviar link de recuperação').props.onClick();
 assert.ok(nodes(f.render()).some(n=>n.props?.role==='alert'));assert.doesNotMatch(text(f.render()),/Solicitação enviada/);
 assert.equal(button(f.render(),'Enviar link de recuperação').props.disabled,false);
 f.fail(false);await button(f.render(),'Enviar link de recuperação').props.onClick();assert.equal(f.calls.length,2);assert.match(text(f.render()),/Solicitação enviada/);
});

test('invalid passwords never call Auth; a valid authenticated change is sent once and clears both fields',async()=>{
 const f=fixture();find(f.render(),'Dialog').props.onOpenChange(true);
 const fill=(name,value)=>input(f.render(),name).props.onChange({target:{value}});
 const submit=()=>find(f.render(),'form').props.onSubmit({preventDefault(){}});
 fill('Nova senha','curta');fill('Confirme a senha','curta');await submit();assert.equal(f.calls.length,0);
 fill('Nova senha','fixture-password-one');fill('Confirme a senha','fixture-password-two');await submit();assert.equal(f.calls.length,0);assert.match(text(f.render()),/precisam ser iguais/);
 fill('Confirme a senha','fixture-password-one');let release;f.hold(new Promise(resolve=>{release=resolve;}));
 const first=submit();await submit();assert.equal(f.calls.length,1);release();await first;
 assert.deepEqual(JSON.parse(JSON.stringify(f.calls)),[['update',{password:'fixture-password-one'}]]);
 assert.equal(input(f.render(),'Nova senha').props.value,'');assert.equal(input(f.render(),'Confirme a senha').props.value,'');assert.match(text(f.render()),/Senha atualizada/);
});

test('closing or switching options clears password drafts without sending requests',()=>{
 const f=fixture();find(f.render(),'Dialog').props.onOpenChange(true);
 input(f.render(),'Nova senha').props.onChange({target:{value:'draft-password'}});
 find(f.render(),'Tabs').props.onValueChange('recover');assert.equal(input(f.render(),'Nova senha').props.value,'');
 find(f.render(),'Tabs').props.onValueChange('change');input(f.render(),'Nova senha').props.onChange({target:{value:'another-draft'}});
 button(f.render(),'Fechar').props.onClick();find(f.render(),'Dialog').props.onOpenChange(true);
 assert.equal(input(f.render(),'Nova senha').props.value,'');assert.equal(input(f.render(),'Confirme a senha').props.value,'');assert.equal(f.calls.length,0);
});
