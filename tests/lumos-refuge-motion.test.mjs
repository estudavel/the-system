import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as activities from '../lib/system/lumos-activities.ts';
import * as sequences from '../lib/system/lumos-sequences.ts';
import * as journey from '../lib/system/lumos-journey.ts';
import * as layout from '../lib/system/refuge-scene.ts';
import * as thoughts from '../lib/system/lumos-thought.ts';
import * as ritual from '../lib/system/refuge-study-ritual.ts';
import * as intentions from '../lib/system/refuge-companion-intentions.ts';
import {sprite,expand,nodes} from './helpers/companion-sprite.mjs';
const ts=createRequire(import.meta.url)('typescript');

// Real actor + journey hook + ritual hook + native sprite, with virtual frame time.
// DOM visibility and image completion are inputs, not a browser/device test.
function actorClock(width=390,height=844){
 const slots=[],effects=[],frames=new Map(),skin=sprite();let cursor=0,dirty=false,next=0,time=0,output,ready=true;
 const hooks={useRef:v=>{const i=cursor++;return slots[i]??={current:v};},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],x=>{const n=typeof x==='function'?x(slots[i]):x;if(n!==slots[i]){slots[i]=n;dirty=true;}}];}};
 hooks.useEffect=hooks.useLayoutEffect=(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||deps.some((v,j)=>v!==old.deps[j])){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}};
 const landscape={getBoundingClientRect:()=>({width,height}),querySelector:()=>null,addEventListener(){},removeEventListener(){}};
 const env={ResizeObserver:class{observe(){}disconnect(){}},window:{addEventListener(){},removeEventListener(){}},requestAnimationFrame:fn=>{const id=++next;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id)};
 const modules={'@/lib/system/lumos-activities':activities,'@/lib/system/lumos-sequences':sequences,'@/lib/system/lumos-journey':journey,'@/lib/system/refuge-scene':layout,'@/lib/system/lumos-thought':thoughts,'@/lib/system/refuge-study-ritual':ritual,'@/lib/system/refuge-companion-intentions':intentions,'./use-refuge-images':{useRefugeImages:()=>({ready,failed:false})}};
 const load=file=>{const exports={};vm.runInNewContext(ts.transpileModule(readFileSync('components/system/'+file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>id==='react'?hooks:id==='react/jsx-runtime'?{jsx:(type,props,key)=>({type,props,key}),jsxs:(type,props,key)=>({type,props,key})}:modules[id]??{},...env});return exports;};
 modules['./use-lumos-journey']=load('use-lumos-journey.ts');modules['./use-lumos-ritual-pose']=load('use-lumos-ritual-pose.ts');const component=load('lumos-refuge-actor.tsx');
 let props={Sprite:()=>null,root:{current:{querySelector:()=>landscape}},origin:{current:{}},stage:'bloom',spot:'home',place:'home',activity:'drink',scene:'water',serial:'auto-1',duration:14000,visible:true,quiet:false,focused:false,pose:'idle',ritual:{kind:null,frame:0,phase:'rest'},onPet(){},onComplete(){}};
 function render(change={}){props={...props,...change};for(let i=0;i<20;i++){cursor=0;dirty=false;output=component.LumosRefugeActor(props);while(effects.length)effects.shift()();if(!dirty)return output;}throw Error('Actor did not settle');}
 const button=()=>output.props.children[0],drawing=()=>nodes(expand(skin.render(button().props.children.props))).find(n=>n.props?.['data-model']==='lumos-whole-body').props;
 return {render,get button(){return button();},get spriteProps(){return button().props.children.props;},drawing,get pending(){return frames.size;},images:value=>{ready=value;return render();},advance(ms){for(let n=0;n<ms;n+=16){time+=Math.min(16,ms-n);const queue=[...frames.values()];frames.clear();queue.forEach(fn=>fn(time));render();}return output;},cleanup(){slots.forEach(s=>s?.cleanup?.());skin.cleanup();}};
}

test('starting study during a walk keeps actual paw motion, walks home, lies down and holds the nap',()=>{
 for(const [width,height]of [[320,736],[390,844],[1440,900]]){
  const h=actorClock(width,height);h.render();h.advance(3000);assert.equal(h.spriteProps.walking,true);const away=h.button.props.style.transform;
  h.render({focused:true,pose:'sleeping',activity:null,scene:null,serial:'auto-0'});h.advance(900);
  assert.equal(h.spriteProps.walking,true);assert.notEqual(h.button.props.style.transform,away);assert.equal(h.drawing()['data-sequence'],'walk','Sleeping presentation must not suppress the return steps');assert.equal(h.spriteProps.quiet,false);
  h.advance(25000);assert.equal(h.spriteProps.walking,false);assert.equal(h.spriteProps.activity,'nap');assert.equal(h.spriteProps.activityAmount,1);assert.equal(h.drawing()['data-sequence'],'nap');assert.equal(h.drawing()['data-frame'],11);assert.equal(h.pending,0);
  const held=h.button.props.style.transform;h.advance(15000);assert.equal(h.button.props.style.transform,held);assert.equal(h.drawing()['data-frame'],11);h.cleanup();
 }
});

test('study from rest waits for decoding, visibly settles, and pauses only when the scene is hidden',()=>{
 const h=actorClock();h.render({activity:null,scene:null,serial:'auto-0'});h.advance(32);
 h.images(false);h.render({focused:true,pose:'sleeping'});assert.equal(h.pending,0);h.advance(6000);assert.equal(h.spriteProps.activityAmount,0);
 h.images(true);h.advance(800);assert.ok(h.spriteProps.activityAmount>0&&h.spriteProps.activityAmount<1);assert.equal(h.drawing()['data-sequence'],'nap');
 const amount=h.spriteProps.activityAmount;h.render({visible:false});assert.equal(h.pending,0);h.advance(5000);assert.equal(h.spriteProps.activityAmount,amount);
 h.render({visible:true});h.advance(2000);assert.equal(h.spriteProps.activityAmount,1);assert.equal(h.drawing()['data-frame'],11);
 h.render({focused:false,pose:'idle'});h.advance(3000);assert.equal(h.spriteProps.activityAmount,0);assert.equal(h.drawing()['data-sequence'],'idle');h.cleanup();
});

test('reduced motion still displays a fully lying companion during study without an animation loop',()=>{
 const h=actorClock();h.render({focused:true,pose:'sleeping',activity:null,scene:null,quiet:true});assert.equal(h.pending,0);assert.equal(h.spriteProps.activityAmount,1);assert.equal(h.drawing()['data-sequence'],'nap');assert.equal(h.drawing()['data-frame'],11);h.cleanup();
});

test('calling uses the native walk, settles near the visitor and holds the same seated pose until the next action',()=>{
 for(const [width,height]of [[320,736],[390,844],[1440,900]]){
  let completed=0;const h=actorClock(width,height);h.render({stayAfterVisit:true,activity:'sit',scene:'call',serial:'call',onComplete:()=>completed++});
  h.advance(1200);assert.equal(h.spriteProps.walking,true);assert.equal(h.drawing()['data-sequence'],'walk');
  h.advance(10000);assert.equal(completed,1);assert.equal(h.spriteProps.walking,false);assert.equal(h.drawing()['data-sequence'],'sit');assert.equal(h.drawing()['data-frame'],11);
  const held=h.button.props.style.transform;
  h.render({activity:null,scene:null,serial:'idle',restingScene:'visitor'});h.advance(3000);assert.equal(h.button.props.style.transform,held);assert.equal(h.drawing()['data-sequence'],'sit');assert.equal(h.spriteProps.activityAmount,1);assert.equal(h.pending,0);
  h.render({focused:true,pose:'sleeping'});h.advance(30000);assert.equal(h.drawing()['data-sequence'],'nap');assert.equal(h.spriteProps.activityAmount,1);assert.equal(h.pending,0);h.cleanup();
 }
});

test('after drinking she settles on nearby dry ground, pauses with menus, and keeps reduced motion static',()=>{
 const h=actorClock();h.render({stayAfterVisit:true});h.advance(35000);assert.equal(h.drawing()['data-sequence'],'drink');
 const atWater=h.button.props.style.transform;
 h.render({activity:null,scene:null,serial:'idle',restingScene:'water'});h.advance(1000);h.render({visible:false});const paused=h.button.props.style.transform;
 h.advance(5000);assert.equal(h.button.props.style.transform,paused);assert.equal(h.pending,0);
 h.render({visible:true});h.advance(20000);assert.equal(h.drawing()['data-sequence'],'sit');assert.notEqual(h.button.props.style.transform,atWater);assert.equal(h.spriteProps.activityAmount,1);assert.equal(h.pending,0);h.cleanup();
 const quiet=actorClock();quiet.render({stayAfterVisit:true,quiet:true,activity:'sit',scene:'call'});assert.equal(quiet.spriteProps.walking,false);assert.equal(quiet.drawing()['data-sequence'],'sit');assert.equal(quiet.pending,0);quiet.cleanup();
});


test('a details panel suspends actual paw motion and resumes the same journey without freezing later visits',()=>{
 for(const [width,height]of [[320,736],[390,844],[1440,900]]){
  let completed=0;const h=actorClock(width,height);h.render({onComplete:()=>completed++});h.advance(3000);assert.equal(h.spriteProps.walking,true);const paused=h.button.props.style.transform;
  h.render({visible:false});assert.equal(h.pending,0);h.advance(20000);assert.equal(h.button.props.style.transform,paused);assert.equal(completed,0);
  h.render({visible:true});h.advance(900);assert.equal(h.spriteProps.walking,true);assert.notEqual(h.button.props.style.transform,paused);assert.equal(h.drawing()['data-sequence'],'walk');
  h.advance(65000);assert.equal(completed,1);assert.equal(h.pending,0);h.render({activity:null,scene:null,serial:'auto-1'});h.advance(32);
  h.render({activity:'drink',scene:'water',serial:2});h.advance(3000);assert.equal(h.spriteProps.walking,true);assert.equal(h.drawing()['data-sequence'],'walk');h.advance(65000);assert.equal(completed,2);assert.equal(h.pending,0);h.cleanup();
 }
});
