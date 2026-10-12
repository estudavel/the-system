import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as model from '../lib/system/model.ts';
import * as refuge from '../lib/system/refuge.ts';
import {refugeSceneGeometry} from '../lib/system/refuge-study-ritual.ts';
const require=createRequire(import.meta.url),ts=require('typescript'),css=require('postcss').parse(readFileSync('app/globals.css','utf8'));
const declarations=selector=>{const values={};css.walkRules(rule=>{if(rule.selector===selector)rule.walkDecls(d=>values[d.prop]=d.value);});return values;};

test('the actual cave effect layer remeasures both mobile and desktop landmarks without changing studies',()=>{
 const state=model.initialState(),before=structuredClone(state),variables=new Map(),events=new Map(),cleanups=[];
 let width=320,height=736,resize,disconnected=false;
 const element={getBoundingClientRect:()=>({width,height}),style:{setProperty:(key,value)=>variables.set(key,value)}};
 const exports={};vm.runInNewContext(ts.transpileModule(readFileSync('components/system/refuge-cave.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,window:{addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)},ResizeObserver:class{constructor(fn){resize=fn;}observe(){}disconnect(){disconnected=true;}},require:id=>id==='react'?{useId:()=> 'water',useEffect:fn=>cleanups.push(fn())}:id==='react/jsx-runtime'?{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})}:id==='@/lib/system/store'?{useSystem:()=>({state})}:id==='@/lib/system/refuge'?refuge:id==='@/lib/system/refuge-study-ritual'?{refugeSceneGeometry}:id==='./use-visible-motion'?{useVisibleMotion:()=>({ref:{current:element},visible:true})}:{}});
 const tree=exports.RefugeCaveLife();assert.equal(tree.props['data-ambient-motion'],true);
 for(const size of [[320,736],[390,844],[1440,900]]){
  [width,height]=size;resize();const geometry=refugeSceneGeometry(width,height);
  assert.equal(variables.get('--fall-x'),`${geometry.waterfall.x}px`);assert.equal(variables.get('--fall-height'),`${geometry.waterfall.height}px`);assert.equal(variables.get('--lake-width'),`${geometry.lakeWidth}px`);
  assert.ok(geometry.waterfall.x+geometry.waterfall.width<=width);assert.ok(geometry.waterfall.y+geometry.waterfall.height<geometry.lake.y);
 }
 cleanups.forEach(fn=>fn?.());assert.equal(events.size,0);assert.equal(disconnected,true);assert.deepEqual(state,before);
});

test('water motion remains perceptible in pixels on narrow phones and retains clipping and reduced-motion controls',()=>{
 const stream=declarations('.refuge-waterfall-current>span'),rings=declarations('.refuge-water-ripples>span'),clip=declarations('.refuge-waterfall-current');
 let travel=0,ringPeak=0;css.walkAtRules('keyframes',rule=>{if(rule.params==='refuge-waterfall-flow')rule.walkDecls('transform',d=>{const match=d.value.match(/translateY\(([\d.]+)%\)/);if(match)travel=Math.max(travel,Number(match[1])/100);});if(rule.params==='refuge-water-ring')rule.walkDecls('opacity',d=>ringPeak=Math.max(ringPeak,Number(d.value)));});
 const seconds=Number(stream.animation.match(/([\d.]+)s/)[1]);
 for(const width of [320,360,390,1440]){
  const scene=refugeSceneGeometry(width,736),streamWidth=Math.max(scene.waterfall.width*parseFloat(stream.width)/100,parseFloat(stream['min-width'])),travelPerSecond=scene.waterfall.height*parseFloat(stream.height)/100*travel/seconds;
  assert.ok(streamWidth>=1.5,'Filets do not become subpixel lines');assert.ok(travelPerSecond>35,'Falling water travels visibly in a second');
  const ringWidth=Math.max(parseFloat(rings['min-width']),scene.lakeWidth*parseFloat(rings.width)/100),ringHeight=Math.max(parseFloat(rings['min-height']),ringWidth/parseFloat(rings['aspect-ratio']));
  assert.ok(ringWidth/ringHeight>=3,'Mobile ripples remain flat on the lake, not upright bubbles');
 }
 assert.ok(parseFloat(rings.border)>=1.25);assert.ok(ringPeak>=.35,'Ripples do not vanish at 13% opacity');assert.equal(clip.overflow,'hidden');assert.equal(clip['-webkit-mask-image'],clip['mask-image']);
 assert.ok(Number.parseFloat(rings['animation-delay'])<0,'Water is already moving when the refuge opens');
 const reduced=declarations('.refuge-cave-life[data-ambient-motion="false"] *');assert.equal(reduced.animation,'none');assert.ok(declarations('.refuge-cave-life[data-motion-visible="false"] *, .refuge-study-light-route[data-motion-visible="false"] *')['animation-play-state']==='paused');
});
