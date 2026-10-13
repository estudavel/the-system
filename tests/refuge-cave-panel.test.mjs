import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as model from '../lib/system/model.ts';
import * as refuge from '../lib/system/refuge.ts';
import {growTestGarden} from './helpers/companion-state.mjs';
import {refugeAssets} from '../lib/system/refuge-assets.ts';
import {refugeWorldLayout} from '../lib/system/refuge-scene.ts';
const ts=createRequire(import.meta.url)('typescript'),jsx=(type,props,key)=>({type,props,key});
const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='string'?n:n&&typeof n==='object'?text(n.props?.children):'';
function cave(){
 let state=model.initialState(),selected='lake',visitor=false;const observations=[],opened=[];let writes=0,requests=0;
 growTestGarden(state,'bloom');
 const store={useSystem:()=>({state,visitor,requestAccess:()=>requests++,update:fn=>{writes++;fn(state);}})},group=()=>null,item=()=>null,exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync('components/system/refuge-cave.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>id==='react'?{useId:()=> 'cave-panel',useEffect(){}}:id==='react/jsx-runtime'?{jsx,jsxs:jsx}:({'@/lib/system/store':store,'@/lib/system/refuge':refuge,'@/lib/system/model':model,'@/lib/system/refuge-assets':{refugeAssets},'@/components/ui/radio-group':{RadioGroup:group,RadioGroupItem:item}}[id]??{})});
 return {get state(){return state;},get writes(){return writes;},get requests(){return requests;},observations,opened,group,item,
  panel(element=selected){selected=element;return exports.RefugeCavePanel({element,onSelect:value=>selected=value,onObserve:(text,element)=>observations.push({text,element})});},
  spots(){return exports.RefugeDiscoverySpot({onOpen:(element,trigger)=>opened.push({element,trigger})});},visitor:v=>visitor=v};
}
const button=(tree,label)=>{const found=nodes(tree).find(n=>n.type==='button'&&text(n)===label);assert.ok(found,label);return found;};
test('the actual cave panel shows the current landscape and preserves inscription and crystal discovery flow',()=>{
 const h=cave(),before=structuredClone(h.state);
 let tree=h.panel();assert.ok(nodes(tree).some(n=>n.type===h.item&&n.props.value==='waterfall'));assert.equal(nodes(tree).find(n=>n.type===h.item&&n.props.value==='crystal').props.disabled,true);
 const trigger={};let spots=nodes(h.spots()).filter(n=>n.type==='button');assert.equal(spots.length,1);assert.match(spots[0].props['aria-label'],/margem/);spots[0].props.onClick({currentTarget:trigger});assert.equal(h.opened[0].element,'stone');assert.equal(h.opened[0].trigger,trigger);
 tree=h.panel('waterfall');assert.match(text(tree),/água desce pelas rochas/);button(tree,'Observar com Lumos').props.onClick();assert.equal(h.observations.length,1);assert.equal(h.observations[0].element,'waterfall');assert.equal(h.writes,0);assert.deepEqual(h.state,before);
 button(h.panel('stone'),'Decifrar com Lumos').props.onClick();assert.ok(h.state.companion.refuge.inscriptionReadOn);assert.equal(h.writes,1);
 spots=nodes(h.spots()).filter(n=>n.type==='button');assert.equal(spots.length,2,'The inscription remains after the crystal appears');spots[1].props.onClick({currentTarget:trigger});assert.equal(h.opened.at(-1).element,'crystal');
 button(h.panel('crystal'),'Encontrar cristal').props.onClick();assert.ok(h.state.companion.refuge.crystalFoundOn);assert.ok(!nodes(h.panel('crystal')).some(n=>n.type==='button'&&text(n)==='Encontrar cristal'));
 assert.deepEqual(h.state.sessions,before.sessions);assert.deepEqual(h.state.profile,before.profile);assert.deepEqual(h.state.companion.studyDays,before.companion.studyDays);assert.deepEqual(h.state.companion.memories,before.companion.memories);
});
test('locked crystals fall back safely; active focus and visitor requests cannot write discoveries',()=>{
 const h=cave();const locked=h.panel('crystal');assert.equal(nodes(locked).find(n=>n.type===h.group).props.value,'lake');button(locked,'Observar com Lumos').props.onClick();assert.equal(h.observations.at(-1).element,'lake','The actual visible fallback is sent to the gesture');h.visitor(true);button(h.panel('stone'),'Decifrar com Lumos').props.onClick();assert.equal(h.requests,1);assert.equal(h.writes,0);
 h.visitor(false);h.state.activeFocus={id:'in-progress'};const before=structuredClone(h.state),action=button(h.panel('stone'),'Decifrar com Lumos');assert.equal(action.props.disabled,true);action.props.onClick();assert.deepEqual(h.state,before);assert.equal(h.writes,0);
});
test('discovery points stay inside the visible scenery on phones and short desktop windows',()=>{
 for(const [w,h]of [[320,736],[390,844],[601,350],[1440,350],[1440,900],[1920,1080]]){
  const scene=refugeWorldLayout(w,h);for(const [x,y,height]of [[scene.discoveryLeft,scene.discoveryStoneY,100],[scene.discoveryRight,scene.discoveryCrystalY,80]]){assert.ok(x-70>=scene.clip.left&&x+70<=scene.clip.right);assert.ok(y-height>=scene.clip.top);assert.ok(y+40<=scene.clip.bottom);}
 }
});
