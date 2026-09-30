import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {insidePortal} from '../lib/system/dungeon.ts';
const require=createRequire(import.meta.url),ts=require('typescript');

// Run the actual pointer handlers and modal state, with controlled React hooks.
function harness(){
 const slots=[],effects=[],timers=new Map();let cursor=0,output,dirty=false,sequence=0,cancelled=0;
 const hooks={useRef(value){const i=cursor++;return slots[i]??={current:value};},useState(value){const i=cursor++;if(!(i in slots))slots[i]=value;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;dirty=true;}];},useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((v,n)=>v!==old.deps[n]))effects.push(()=>{old?.cleanup?.();slots[i]={deps,cleanup:fn()};});}};
 const exports={},source=ts.transpileModule(readFileSync(new URL('../components/system/dungeon-key-opening.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,require(id){if(id==='react')return hooks;if(id==='react/jsx-runtime')return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};if(id==='lucide-react')return {KeyRound:'KeyRound',LockKeyhole:'LockKeyhole',Orbit:'Orbit'};if(id.endsWith('/dialog'))return {Dialog:'Dialog',DialogContent:'DialogContent',DialogHeader:'DialogHeader',DialogTitle:'DialogTitle',DialogDescription:'DialogDescription'};if(id.endsWith('/dungeon'))return {insidePortal};throw Error(id);},setTimeout(fn){timers.set(++sequence,fn);return sequence;},clearTimeout(id){timers.delete(id);}});
 const props={dungeonKey:{id:'key-1',rank:'D',title:'Desafio'},onCancel:()=>cancelled++,children:{type:'challenge',props:{}},skipAnimation:false};
 function render(){let attempts=0;do{cursor=0;dirty=false;output=exports.DungeonKeyOpening(props);while(effects.length)effects.shift()();}while(dirty&&++attempts<10);}
 function nodes(value){if(!value)return [];if(Array.isArray(value))return value.flatMap(x=>nodes(x));if(typeof value!=='object')return [];return [value,...nodes(value.props?.children)];}
 function find(predicate){return nodes(output).find(predicate);}
 function attach(){find(n=>n.props?.className==='dungeon-opening-lock').props.ref.current={getBoundingClientRect:()=>({left:100,top:50,right:180,bottom:130})};}
 const pointer=(x,y,extra={})=>({pointerId:1,button:0,isPrimary:true,clientX:x,clientY:y,currentTarget:{setPointerCapture(){}},preventDefault(){},...extra});
 render();attach();
 return {props,render,find,attach,pointer,drag(x,y){const button=find(n=>n.props?.className?.includes('dungeon-draggable-key'));button.props.onPointerDown(pointer(140,210));render();button.props.onPointerMove(pointer(x,y));render();button.props.onPointerUp(pointer(x,y));render();},tick(){for(const [id,fn] of [...timers]){timers.delete(id);fn();}render();},cancel:()=>cancelled};
}

test('opening waits for insertion; an off-target drop resets and never opens the challenge',()=>{
 const h=harness();h.tick();assert.equal(h.find(n=>n.type==='challenge'),undefined);
 h.drag(20,20);h.tick();assert.equal(h.find(n=>n.type==='challenge'),undefined);
 assert.ok(h.find(n=>n.props?.className?.includes('dungeon-draggable-key')));
});
test('touch/mouse drop into portal opens only after animation; keyboard button opens the same preparation',()=>{
 const h=harness();h.drag(140,80);assert.equal(h.find(n=>n.type==='challenge'),undefined);h.tick();assert.ok(h.find(n=>n.type==='challenge'));
 const keyboard=harness();keyboard.find(n=>n.type==='button'&&n.props.children==='Inserir chave').props.onClick();keyboard.render();keyboard.tick();assert.ok(keyboard.find(n=>n.type==='challenge'));
});
test('cancelled pointer resets without insertion, while resumed challenges bypass dragging',()=>{
 const h=harness(),key=h.find(n=>n.props?.className?.includes('dungeon-draggable-key'));key.props.onPointerDown(h.pointer(140,210));h.render();key.props.onPointerCancel();h.render();h.tick();assert.equal(h.find(n=>n.type==='challenge'),undefined);
 h.props.resuming=true;h.render();assert.ok(h.find(n=>n.type==='challenge'));
 h.find(n=>n.type==='Dialog').props.onOpenChange(false);assert.equal(h.cancel(),1);
});
