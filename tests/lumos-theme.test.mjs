import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const ts=createRequire(import.meta.url)('typescript');

// Exercise lifecycle and preference behavior with virtual time, not a browser.
function glow(){
 const slots=[],effects=[],timers=new Map(),listeners=new Map();
 let cursor=0,dirty=false,now=0,nextTimer=0,output;
 let props={key:'#38d8ec',quiet:false,visible:true};
 const media={matches:false,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);}};
 const document={visibilityState:'visible'};
 const hooks={
  useRef(value){const i=cursor++;return slots[i]??={current:value};},
  useState(value){const i=cursor++;if(!(i in slots))slots[i]=value;return [slots[i],value=>{const next=typeof value==='function'?value(slots[i]):value;if(!Object.is(next,slots[i])){slots[i]=next;dirty=true;}}];},
  useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((x,n)=>!Object.is(x,old.deps[n]))){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}},
 };
 const exports={},source=ts.transpileModule(readFileSync(new URL('../components/system/use-lumos-theme.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(source,{exports,require:()=>hooks,document,window:{matchMedia:()=>media},setTimeout:(fn,ms)=>{const id=++nextTimer;timers.set(id,{fn,at:now+ms});return id;},clearTimeout:id=>timers.delete(id)});
 function render(change={}){props={...props,...change};for(let n=0;n<20;n++){cursor=0;dirty=false;output=exports.useLumosTheme(props.key,props.quiet,props.visible);while(effects.length)effects.shift()();if(!dirty)return output;}throw Error('Unstable theme hook');}
 render();
 return {render,get value(){return output;},get timers(){return timers.size;},
  advance(ms){const end=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();render();}now=end;return output;},
  os(value){media.matches=value;listeners.get('change')();return render();},
  hide(value){document.visibilityState=value?'hidden':'visible';return render({visible:!value});},
  cleanup(){slots.forEach(s=>s?.cleanup?.());return {timers:timers.size,listeners:listeners.size};},
 };
}

test('Lumos reacts once to an actual color change and clears superseded theme timers',()=>{
 const h=glow();assert.equal(h.value.active,false);assert.equal(h.timers,0);
 h.render({key:'#ff8a9b'});assert.equal(h.value.active,true);assert.equal(h.value.pulse,1);
 h.advance(2000);h.render();h.advance(1599);assert.equal(h.value.active,true);
 h.advance(1);assert.equal(h.value.active,false);
 h.render({key:'#65e4bd'});h.advance(1000);h.render({key:'#b49aff'});assert.equal(h.timers,1);assert.equal(h.value.pulse,3);
 h.advance(2600);assert.equal(h.value.active,true);h.advance(1000);assert.equal(h.value.active,false);
 assert.deepEqual(h.cleanup(),{timers:0,listeners:0});
});

test('focus, hidden scenes and both reduced-motion preferences suppress theme reactions without replay',()=>{
 const h=glow();h.render({quiet:true,key:'#ff8a9b'});assert.equal(h.value.active,false);assert.equal(h.timers,0);
 h.render({quiet:false});assert.equal(h.value.active,false);
 h.render({key:'#65e4bd'});h.os(true);assert.equal(h.value.active,false);assert.equal(h.value.quiet,true);assert.equal(h.timers,0);
 h.render({key:'#b49aff'});h.os(false);assert.equal(h.value.active,false);
 h.hide(true);h.render({key:'#f3ca7d'});h.hide(false);assert.equal(h.value.active,false);assert.equal(h.timers,0);
 assert.deepEqual(h.cleanup(),{timers:0,listeners:0});
});
