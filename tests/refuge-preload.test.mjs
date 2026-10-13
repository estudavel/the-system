import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {refugeAssets} from '../lib/system/refuge-assets.ts';
import {refugeWorldLayout} from '../lib/system/refuge-scene.ts';
const ts=createRequire(import.meta.url)('typescript');

function fixture({idle=true}={}){
 const calls=[],cleanups=[],jobs=new Map(),cancelled=[];
 let sequence=0;
 const window={innerWidth:390,innerHeight:844,setTimeout:fn=>{const id=++sequence;jobs.set(id,fn);return id;},clearTimeout:id=>{cancelled.push(id);jobs.delete(id);}};
 if(idle){window.requestIdleCallback=(fn,options)=>{assert.equal(options.timeout,1500);return window.setTimeout(fn);};window.cancelIdleCallback=window.clearTimeout;}
 const document={visibilityState:'visible'},navigator={connection:{}},exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync('components/system/use-refuge-preload.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,window,document,navigator,require:id=>({'react':{useEffect:fn=>cleanups.push(fn())},'react-dom':{preload:(href,options)=>calls.push({href,...options})},'@/lib/system/refuge-assets':{refugeAssets},'@/lib/system/refuge-scene':{refugeWorldLayout}}[id])});
 return {calls,window,document,navigator,jobs,cancelled,warm:exports.useRefugePreload,enter:exports.preloadRefugeBackdrop,run(){for(const [id,fn]of [...jobs]){jobs.delete(id);fn();}},stop(){cleanups.splice(0).forEach(fn=>fn?.());}};
}

test('idle preparation requests only the optimized background selected for the latest viewport, before the refuge mounts',()=>{
 const h=fixture();h.warm(true);assert.equal(h.calls.length,0);assert.equal(h.jobs.size,1);
 h.run();assert.equal(h.calls.length,1);assert.equal(h.calls[0].href,refugeAssets['refuge-illustrated-tall'].src);assert.equal(h.calls[0].as,'image');assert.equal(h.calls[0].type,'image/webp');assert.equal(h.calls[0].fetchPriority,'low');
 const wide=fixture();wide.warm(true);wide.window.innerWidth=1440;wide.window.innerHeight=900;wide.run();assert.equal(wide.calls[0].href,refugeAssets['refuge-illustrated-wide'].src);
 for(const call of [...h.calls,...wide.calls])assert.ok(!call.href.endsWith('.png')&&!call.href.includes('atlas'));
});

test('disabled, hidden and constrained-device paths skip speculative work; explicit entry retains high-priority responsive loading',()=>{
 const h=fixture();h.warm(false);assert.equal(h.jobs.size,0);
 h.document.visibilityState='hidden';h.warm(true);assert.equal(h.jobs.size,0);h.document.visibilityState='visible';
 h.navigator.connection.saveData=true;h.warm(true);assert.equal(h.jobs.size,0);h.navigator.connection.saveData=false;
 for(const type of ['slow-2g','2g']){h.navigator.connection.effectiveType=type;h.warm(true);assert.equal(h.jobs.size,0);}
 h.enter();assert.equal(h.calls[0].href,refugeAssets['refuge-illustrated-tall'].src);assert.equal(h.calls[0].fetchPriority,'high');
 h.window.innerWidth=1440;h.window.innerHeight=900;h.enter();assert.equal(h.calls[1].href,refugeAssets['refuge-illustrated-wide'].src);
});

test('idle and timeout preparation cancel on exit and recheck visibility/data saver when the callback runs',()=>{
 for(const idle of [true,false]){
  const h=fixture({idle});h.warm(true);h.stop();h.run();assert.equal(h.calls.length,0);assert.equal(h.jobs.size,0);assert.equal(h.cancelled.length,1);
  h.warm(true);h.document.visibilityState='hidden';h.run();assert.equal(h.calls.length,0);h.document.visibilityState='visible';
  h.warm(true);h.navigator.connection.saveData=true;h.run();assert.equal(h.calls.length,0);h.navigator.connection.saveData=false;
  h.warm(true);h.run();assert.equal(h.calls.length,1);assert.equal(h.calls[0].fetchPriority,'low');
 }
});
