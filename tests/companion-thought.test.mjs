import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const ts=createRequire(import.meta.url)('typescript');
test('a thought expires independently of an action, replacements cancel old timers, and old events never replay',()=>{
 const slots=[],effects=[],timers=new Map();let cursor=0,dirty=false,now=0,next=0,output,id=null,text=null,visible=true;
 const hooks={useRef:v=>{const i=cursor++;return slots[i]??={current:v};},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],x=>{if(slots[i]!==x){slots[i]=x;dirty=true;}}];},useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((v,j)=>v!==old.deps[j])){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}}};
 const exports={};vm.runInNewContext(ts.transpileModule(readFileSync('components/system/use-companion-thought.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:()=>hooks,setTimeout:(fn,ms)=>{const n=++next;timers.set(n,{fn,at:now+ms});return n;},clearTimeout:n=>timers.delete(n)});
 function render(change={}){({id,text,visible}={id,text,visible,...change});for(let n=0;n<10;n++){cursor=0;dirty=false;output=exports.useCompanionThought(id,text,visible);while(effects.length)effects.shift()();if(!dirty)return output;}throw Error('Unstable thought');}
 function advance(ms){now+=ms;for(const [n,t]of [...timers])if(t.at<=now){timers.delete(n);t.fn();}return render();}
 assert.equal(render(),null);assert.equal(render({id:'water',text:'Vou tomar água.'}),'Vou tomar água.');advance(4000);
 assert.equal(render({id:'pet',text:'Gostei desse carinho.'}),'Gostei desse carinho.');assert.equal(timers.size,1);advance(1000);assert.equal(output,'Gostei desse carinho.');advance(4000);assert.equal(output,null);
 assert.equal(render({id:'water',text:'Vou tomar água.'}),null,'Finishing a reply never replays an older thought');
 assert.equal(render({id:'flower',text:'Ela abriu!',visible:false}),null);assert.equal(render({visible:true}),'Ela abriu!');assert.equal(render({visible:false}),null);assert.equal(timers.size,0);assert.equal(render({visible:true}),null);
 slots.forEach(s=>s?.cleanup?.());assert.equal(timers.size,0);
});
