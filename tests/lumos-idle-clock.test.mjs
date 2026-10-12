import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';

function clock(){
 const slots=[],effects=[],frames=new Map();let cursor=0,dirty=false,next=0,time=0,value,updates=0,props={enabled:true,identity:0};
 const hooks={useRef:v=>{const i=cursor++;return slots[i]??={current:v};},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],x=>{if(x!==slots[i]){slots[i]=x;dirty=true;updates++;}}];},useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((d,j)=>d!==old.deps[j])){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}}};
 const ts=createRequire(import.meta.url)('typescript'),exports={};vm.runInNewContext(ts.transpileModule(readFileSync('components/system/use-lumos-idle-clock.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:()=>hooks,requestAnimationFrame:fn=>{const id=++next;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id)});
 function render(change={}){props={...props,...change};for(let n=0;n<10;n++){cursor=0;dirty=false;value=exports.useLumosIdleClock(props.enabled,props.identity);while(effects.length)effects.shift()();if(!dirty)return value;}throw Error('Unstable clock');}
 return {render,get value(){return value;},get pending(){return frames.size;},get updates(){return updates;},advance(ms){for(let n=0;n<ms;n+=16){time+=Math.min(16,ms-n);const queue=[...frames.values()];frames.clear();queue.forEach(fn=>fn(time));render();}return value;},cleanup(){slots.forEach(s=>s?.cleanup?.());}};
}

test('idle clock throttles rendering, pauses elapsed hidden/reduced time and cleans up',()=>{
 const h=clock();h.render();h.advance(1000);assert.ok(h.value>.8&&h.value<=1);assert.ok(h.updates<=12);
 const at=h.value;h.render({enabled:false});assert.equal(h.pending,0);h.advance(10000);assert.equal(h.value,at);
 h.render({enabled:true});h.advance(32);assert.ok(h.value-at<.15,'No hidden-time catch-up');
 h.cleanup();assert.equal(h.pending,0);
});

test('repeat interactions restart the expression clock and replace the old RAF',()=>{
 const h=clock();h.render();h.advance(2500);assert.ok(h.value>2);
 h.render({identity:1});assert.equal(h.value,0);assert.equal(h.pending,1);h.advance(120);assert.ok(h.value<=.15);
 h.render({enabled:false,identity:2});assert.equal(h.value,0);assert.equal(h.pending,0);h.cleanup();
});
