import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as ritual from '../lib/system/refuge-study-ritual.ts';
import * as model from '../lib/system/model.ts';
import * as engine from '../lib/system/engine.ts';
import * as agent from '../lib/system/theme-agent.ts';
import * as companion from '../lib/system/companion.ts';
import * as refuge from '../lib/system/refuge.ts';
import {growTestGarden} from './helpers/companion-state.mjs';
const ts=createRequire(import.meta.url)('typescript'),jsx=(type,props,key)=>({type,props,key});
const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='string'||typeof n==='number'?String(n):n&&typeof n==='object'?text(n.props?.children):'';
function load(file,hooks,modules,environment={}){const exports={};vm.runInNewContext(ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>id==='react'?hooks:id==='react/jsx-runtime'?{jsx,jsxs:jsx}:modules[id]??{},...environment});return exports;}
function scene(initial={}){
 const slots=[],effects=[],callbacks=new Map(),mediaEvents=new Map();let cursor=0,dirty=false,nextId=0,time=0,output,ready=true,failed=false;
 let props={identity:'account:journey',focusId:null,studying:false,momentId:null,visible:true,reducedMotion:false,interrupted:false,...initial};
 const hooks={useRef(value){const i=cursor++;return slots[i]??={current:value};},useState(value){const i=cursor++;if(!(i in slots))slots[i]=value;return [slots[i],next=>{const value=typeof next==='function'?next(slots[i]):next;if(!Object.is(value,slots[i])){slots[i]=value;dirty=true;}}];},useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((v,n)=>!Object.is(v,old.deps[n]))){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}}};
 hooks.useLayoutEffect=hooks.useEffect;
 const media={matches:false,addEventListener:(type,fn)=>mediaEvents.set(type,fn),removeEventListener:(type,fn)=>{if(mediaEvents.get(type)===fn)mediaEvents.delete(type);}};
 const hook=load('components/system/use-refuge-study-ritual.ts',hooks,{'@/lib/system/refuge-study-ritual':ritual,'./use-refuge-images':{useRefugeImages:()=>({ready,failed})}},{window:{matchMedia:()=>media},requestAnimationFrame:fn=>{const id=++nextId;callbacks.set(id,fn);return id;},cancelAnimationFrame:id=>callbacks.delete(id)});
 function render(change={}){props={...props,...change};for(let i=0;i<20;i++){cursor=0;dirty=false;output=hook.useRefugeStudyRitual(props);while(effects.length)effects.shift()();if(!dirty)return output;}throw Error('Hook did not settle');}
 render();
 return {render,get value(){return output;},get pending(){return callbacks.size;},images(value,error=false){ready=value;failed=error;return render();},os(value){media.matches=value;mediaEvents.get('change')?.();return render();},advance(ms){for(let n=0;n<ms;n+=16){time+=Math.min(16,ms-n);const queue=[...callbacks.values()];callbacks.clear();queue.forEach(fn=>fn(time));render();}return output;},cleanup(){slots.forEach(slot=>slot?.cleanup?.());return {frames:callbacks.size,media:mediaEvents.size};}};
}

test('restored sessions and old saved moments do not replay a refuge ritual',()=>{
 const h=scene({focusId:'restored',studying:true,momentId:'session:old'});assert.equal(h.value.kind,null);assert.equal(h.pending,0);
 h.render({studying:false});h.render({studying:true});assert.equal(h.value.kind,null);
 h.render({focusId:null,studying:false});h.render({momentId:null});h.render({momentId:'session:old'});assert.equal(h.value.kind,null);
 assert.deepEqual(h.cleanup(),{frames:0,media:0});
});

test('new study settles the complete creature once, waits for decoding, and excludes hidden time',()=>{
 const h=scene();h.images(false);h.render({focusId:'new',studying:true});assert.equal(h.value.kind,null);assert.equal(h.pending,0);
 h.advance(10000);h.images(true);assert.equal(h.value.kind,'enter');assert.equal(h.value.frame,0);
 h.advance(900);const frame=h.value.frame;assert.ok(frame>0&&frame<7);
 h.render({visible:false});assert.equal(h.pending,0);h.advance(10000);assert.equal(h.value.frame,frame);
 h.render({visible:true});h.advance(32);assert.ok(h.value.frame<=frame+1);h.advance(900);assert.equal(h.value.kind,null);
 h.render({studying:false});h.render({studying:true});assert.equal(h.value.kind,null);assert.deepEqual(h.cleanup(),{frames:0,media:0});
});

test('only a new saved study wakes, stretches and looks; receipt edits and duplicate moments do not replay',()=>{
 const h=scene({focusId:'running',studying:true});h.render({focusId:null,studying:false,momentId:'session:saved'});
 assert.equal(h.value.kind,'saved');assert.equal(h.value.frame,7);h.advance(1250);assert.equal(h.value.phase,'stretch');assert.equal(h.value.frame,1);
 h.advance(1550);assert.equal(h.value.phase,'look');assert.equal(h.value.frame,0);h.advance(4000);assert.equal(h.value.kind,null);
 h.render({momentId:null});h.render({momentId:'session:saved'});assert.equal(h.value.kind,null);h.render({momentId:'session:second'});assert.equal(h.value.kind,'saved');
 h.render({identity:'account:new',momentId:'session:second'});assert.equal(h.value.kind,null);assert.deepEqual(h.cleanup(),{frames:0,media:0});
});

test('reduced motion, OS preference, interruption and failed images cancel safely without later replay',()=>{
 const h=scene();h.render({reducedMotion:true,focusId:'quiet',studying:true});assert.equal(h.value.kind,null);h.render({reducedMotion:false});assert.equal(h.value.kind,null);
 h.render({focusId:null,studying:false,momentId:'session:live'});assert.equal(h.value.kind,'saved');h.os(true);assert.equal(h.value.kind,null);assert.equal(h.pending,0);h.os(false);assert.equal(h.value.kind,null);
 h.render({momentId:'session:next'});assert.equal(h.value.kind,'saved');h.render({interrupted:true});assert.equal(h.value.kind,null);h.render({interrupted:false});assert.equal(h.value.kind,null);
 h.images(false);h.render({momentId:'session:failed'});h.images(false,true);assert.equal(h.value.kind,null);h.images(true);assert.equal(h.value.kind,null);assert.deepEqual(h.cleanup(),{frames:0,media:0});
});

test('light follows the plant in either position, or the actual runes, across illustrated phone and desktop scenes',()=>{
 for(const width of [320,360,390,1440])for(const height of [400,568,800,900]){
  const scene={left:40,top:30,width,height},actor={left:40+width/2-70,top:30+height*.65,width:140,height:140};
  for(const side of ['left','right']){
   const plant={left:40+(side==='left'?10:width-90),top:30+height*.72,width:80,height:65};
   const path=ritual.refugeStudyLightPath(scene,actor,plant,null,true);assert.equal(path.target,'plant');assert.equal(path.points[4].x,plant.left-scene.left+40);
   for(const p of path.points){assert.ok(p.x>=0&&p.x<=width);assert.ok(p.y>=0&&p.y<=height);}
  }
  const discovery={left:50,top:100,width:80,height:80},runes=ritual.refugeStudyLightPath(scene,actor,null,discovery,false);assert.equal(runes.target,'runes');assert.deepEqual(runes.points[4],{x:50,y:100.4});
  const fallback=ritual.refugeStudyLightPath(scene,actor,null,null,false);assert.ok(fallback.points[4].x>=24&&fallback.points[4].x<=width-24);
  const geometry=ritual.refugeSceneGeometry(width,height);assert.ok(geometry.lake.x>width*.75);assert.ok(geometry.lakeWidth<=width*.35);assert.ok(geometry.lake.y>0&&geometry.lake.y<height*.6);
 }
});

test('embedded receipt has all real results and destinations without Dialog or a second Lumos',()=>{
 const state=model.initialState();growTestGarden(state,'bloom');const at=Date.now();engine.startFocus(state,companion.companionStudy(state),at);agent.openSessionSummary(state,at+27*60000);const before=structuredClone(state),receipt=agent.saveSessionSummary(state,at+27*60000),moment=companion.companionSavedMoment(before,state,[]);assert.ok(moment);
 const named=name=>Object.assign(()=>null,{displayName:name}),dialog=Object.fromEntries(['Dialog','DialogContent','DialogHeader','DialogTitle','DialogDescription'].map(name=>[name,named(name)])),reaction=named('CompanionSessionReaction');
 const component=load('components/system/session-saved.tsx',{}, {'@/lib/system/store':{useSystem:()=>({state})},'@/lib/system/penalty':{penaltyProgress:()=>({percent:0})},'@/components/ui/dialog':dialog,'./companion':{CompanionSessionReaction:reaction}});
 let closed=0,reviews=0;const callbacks={onClose:()=>closed++,onReviews:()=>reviews++,onCycle(){},onPenalty(){}};
 const inline=component.SessionSavedDialog({receipt,embedded:true,...callbacks});assert.ok(!nodes(inline).some(n=>Object.values(dialog).includes(n.type)||n.type===reaction));assert.match(text(inline),/27 min/);assert.ok(nodes(inline).some(n=>n.type==='details'&&!n.props.open));assert.match(text(inline),/microtemas abordados/);
 nodes(inline).find(n=>n.type==='button'&&text(n)==='Continuar no refúgio').props.onClick();nodes(inline).find(n=>n.type==='button'&&text(n)==='Ver revisões').props.onClick();assert.equal(closed,1);assert.equal(reviews,1);
 const normal=component.SessionSavedDialog({receipt,...callbacks});assert.ok(nodes(normal).some(n=>n.type===dialog.Dialog));assert.ok(nodes(normal).some(n=>n.type===reaction));assert.equal(component.SessionSavedDialog({receipt:null,embedded:true,...callbacks}),null);
});

test('ambient cave follows saved vegetation, exposes a quieter focus state and never writes studies',()=>{
 const state=model.initialState();growTestGarden(state,'bloom');const before=structuredClone(state);
 const component=load('components/system/refuge-cave.tsx',{useId:()=> 'cave',useEffect(){}},{'@/lib/system/store':{useSystem:()=>({state,update(){throw Error('Decoration must not write studies');}})},'@/lib/system/model':model,'@/lib/system/refuge':refuge,'./use-visible-motion':{useVisibleMotion:()=>({ref:{current:null},visible:false})}});
 const tree=component.RefugeCaveLife({studying:true});assert.equal(tree.props['aria-hidden'],'true');assert.equal(tree.props['data-study-focus'],true);assert.equal(tree.props['data-motion-visible'],false);assert.equal(tree.props['data-ambient-motion'],true);assert.ok(nodes(tree).some(n=>n.props?.className==='refuge-fireflies'));assert.ok(nodes(tree).some(n=>n.props?.className==='refuge-waterfall'));assert.deepEqual(state,before);
 state.preferences.reducedMotion=true;assert.equal(component.RefugeCaveLife().props['data-ambient-motion'],false);
});
