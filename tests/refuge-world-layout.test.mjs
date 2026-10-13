import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as scene from '../lib/system/refuge-scene.ts';
import * as refuge from '../lib/system/refuge.ts';
const require=createRequire(import.meta.url),ts=require('typescript');
test('the actual environment reprojects source art and actors together on focus and resize and removes observers',()=>{
 let width=390,height=844,resize,disconnected=false;const vars=new Map(),events=new Map(),cleanups=[],media=[];
 const element={getBoundingClientRect:()=>({width,height}),style:{setProperty:(key,value)=>vars.set(key,value)},dataset:{},querySelector:()=>({setAttribute:(name,value)=>media.push(value)}),dispatchEvent:event=>events.set('dispatched',event.type)};
 const exports={};vm.runInNewContext(ts.transpileModule(readFileSync('components/system/refuge-environment.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,Event:class{constructor(type){this.type=type;}},ResizeObserver:class{constructor(fn){resize=fn;}observe(){}disconnect(){disconnected=true;}},window:{addEventListener:(key,fn)=>events.set(key,fn),removeEventListener:key=>events.delete(key)},require:id=>id==='react'?{useRef:()=>({current:element}),useLayoutEffect:fn=>cleanups.push(fn())}:id==='react/jsx-runtime'?{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})}:id==='@/lib/system/refuge-scene'?scene:id==='@/lib/system/refuge'?refuge:{}});
 exports.RefugeEnvironment({phase:'day',immersive:true,children:null});const initialY=vars.get('--home-y');height=568;resize();assert.equal(vars.get('--home-y'),initialY,'Focus never adds an independent 4% offset to the actor');
 for(const size of [[320,736],[601,900],[1440,900],[1920,1080]]){[width,height]=size;resize();const world=scene.refugeWorldLayout(width,height);assert.equal(vars.get('--world-width'),`${world.width}px`);assert.equal(vars.get('--world-height'),`${world.height}px`);assert.equal(vars.get('--world-scale'),String(world.scale));assert.equal(vars.get('--actor-size'),`${world.actorSize}px`);assert.equal(media.at(-1),world.portrait?'all':'not all');assert.equal(element.dataset.sceneShape,world.portrait?'portrait':'wide');}
 assert.equal(events.get('dispatched'),'refuge-layout');cleanups.forEach(fn=>fn?.());assert.ok(disconnected);assert.ok(!events.has('resize'));
});

test('the actual environment observes wrapped toolbar, dock and keepsakes and recomputes a shared clear area',()=>{
 let width=390,height=736,header=144,dock=172,resize;const vars=new Map(),observed=new Set(),cleanups=[];
 const toolbar={getBoundingClientRect:()=>({top:80,bottom:80+header,height:header})},footer={getBoundingClientRect:()=>({top:80+height-dock,bottom:80+height,height:dock})},keepsakes={getBoundingClientRect:()=>({top:0,bottom:32,height:32})};
 const controls={'.refuge-immersive-toolbar':toolbar,'.refuge-immersive-dock':footer,'.companion-stage-keepsakes':keepsakes};
 const element={getBoundingClientRect:()=>({top:80,bottom:80+height,width,height}),style:{setProperty:(key,value)=>vars.set(key,value)},dataset:{},querySelector:selector=>controls[selector]??null,dispatchEvent(){}},exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync('components/system/refuge-environment.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,Event:class{},ResizeObserver:class{constructor(fn){resize=fn;}observe(node){observed.add(node);}disconnect(){observed.clear();}},window:{addEventListener(){},removeEventListener(){}},require:id=>id==='react'?{useRef:()=>({current:element}),useLayoutEffect:fn=>cleanups.push(fn())}:id==='react/jsx-runtime'?{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})}:id==='@/lib/system/refuge-scene'?scene:id==='@/lib/system/refuge'?refuge:{}});
 exports.RefugeEnvironment({phase:'night',immersive:true,children:null});
 for(const node of [element,toolbar,footer,keepsakes])assert.ok(observed.has(node),'Control size changes are observed');
 for(const next of [[390,736,144,172],[320,568,156,190],[390,736,188,212],[1440,900,100,92]]){
  [width,height,header,dock]=next;resize();const w=scene.refugeWorldLayout(width,height,scene.refugeControlInsets(element));
  assert.equal(vars.get('--home-x'),`${w.home.x}px`);assert.equal(vars.get('--home-y'),`${w.home.y}px`);assert.equal(vars.get('--actor-size'),`${w.actorSize}px`);assert.equal(vars.get('--keepsakes-top'),`${w.keepsakesTop}px`);
  assert.ok(w.top+(w.home.y-w.actorSize*.875)*w.scale>=header+8-1);assert.ok(w.keepsakesTop+32<height-dock);
 }
 cleanups.forEach(fn=>fn?.());assert.equal(observed.size,0);
});
