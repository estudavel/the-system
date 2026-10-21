import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import sharp from 'sharp';
import {sprite,expand,nodes} from './helpers/companion-sprite.mjs';
import * as actions from '../lib/system/lumos-activities.ts';
import {refugeSceneLayout} from '../lib/system/refuge-scene.ts';
import * as model from '../lib/system/model.ts';
import * as companion from '../lib/system/companion.ts';
import * as personality from '../lib/system/companion-personality.ts';
import * as intentions from '../lib/system/refuge-companion-intentions.ts';
import * as refuge from '../lib/system/refuge.ts';
import * as engine from '../lib/system/engine.ts';
import {growTestGarden} from './helpers/companion-state.mjs';

function reactNode(n,key='root'){
 if(Array.isArray(n))return n.map((child,i)=>reactNode(child,String(i)));
 if(!n||typeof n!=='object')return n;
 const {children,ref,...props}=n.props;
 return React.createElement(n.type,{...props,key},reactNode(children));
}
async function actualSvg(h,props){
 const tree=expand(h.render(props)),root=nodes(tree).find(n=>n.type==='svg');
 let svg=renderToStaticMarkup(reactNode(root)).replace('<svg ','<svg width="512" height="512" ').replaceAll('var(--primary)','#32d9ec');
 for(const path of new Set([...svg.matchAll(/href="(\/companion\/[^"]+)"/g)].map(match=>match[1]))){
  // librsvg cannot embed WebP; decode the actual runtime bytes before SVG raster QA.
  const png=await sharp(readFileSync(new URL('../public'+path,import.meta.url))).png().toBuffer();svg=svg.replaceAll('href="'+path+'"','href="data:image/png;base64,'+png.toString('base64')+'"');
 }
 // Count artwork pixels under the real crop, independently of the tint filter.
 return svg.replace(/\sfilter="[^"]*"/g,'');
}
test('every action and walking pose renders a complete body without clipped ears, paws or tail',async()=>{
 const h=sprite();
 for(const activity of [undefined,...Object.keys(actions.lumosActivities)])for(const amount of [0,.5,1]){
  const tree=nodes(expand(h.render({activity,activityAmount:amount,label:'Lumos',walking:!activity,gait:amount,facing:'right'})));
  assert.equal(tree.filter(n=>n.props?.['data-model']==='lumos-whole-body').length,1);
  assert.equal(tree.filter(n=>n.props?.['data-part']==='complete').length,1);
  const images=tree.filter(n=>n.type==='image');assert.equal(new Set(images.map(n=>n.props.href)).size,1);
  assert.ok(images.every(n=>n.props.href.includes('lumos-v2-')));
  const drawing=await sharp(Buffer.from(await actualSvg(h,{activity,activityAmount:amount,walking:!activity,gait:amount}))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let visible=0,edge=0;for(let y=0;y<512;y++)for(let x=0;x<512;x++)if(drawing.data[(y*512+x)*4+3]>128){visible++;if(x===0||x===511||y===0||y===511)edge++;}
  assert.ok(visible>18000,`${activity}:${amount} has complete visible anatomy`);assert.equal(edge,0,`${activity}:${amount} must not clip ears, paws or tail`);
 }
 h.cleanup();
});

test('the complete native closed-eye frame covers both glowing irises without an eye mask',async()=>{
 const counts=[];
 for(const seconds of [0,5.04]){
  const h=sprite({idleSeconds:seconds}),tree=nodes(expand(h.render({})));assert.ok(!tree.some(n=>n.type==='mask'));
  const {data}=await sharp(Buffer.from(await actualSvg(h,{}))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  // The simplified original face sits lower beneath its tall curled ears.
  // Isolate the irises, excluding the ear interiors and forehead diamond.
  let cyan=0;for(let y=108*2;y<146*2;y++)for(let x=50*2;x<120*2;x++){const i=(y*512+x)*4;if(data[i+3]>128&&data[i+1]>data[i]+45&&data[i+2]>data[i]+50)cyan++;}
  counts.push(cyan);h.cleanup();
 }
 assert.ok(counts[0]>100,`Open irises visible: ${counts}`);assert.ok(counts[1]<counts[0]*.2,`Closed eyes do not leave pupils behind: ${counts}`);
});

test('flower and lake contact anchors follow the actual complete-body muzzle',async()=>{
 const h=sprite();
 for(const activity of ['sniff','drink']){
  const {data}=await sharp(Buffer.from(await actualSvg(h,{activity,activityAmount:1}))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const nose=actions.lumosActivities[activity].nose;let pink=0;
  for(let y=Math.round(nose.y*512)-10;y<=Math.round(nose.y*512)+10;y++)for(let x=Math.round(nose.x*512)-10;x<=Math.round(nose.x*512)+10;x++){
   const i=(y*512+x)*4;if(data[i+3]>128&&data[i]>data[i+1]+15&&data[i]>data[i+2]+10)pink++;
  }
  assert.ok(pink>25,`${activity} target touches the visible nose/mouth rather than the old head location`);
 }
 h.cleanup();
});

test('destination math uses the illustrated bank, faces either flower and keeps the actor inside narrow screens',()=>{
 for(const width of [320,360,390,1440]){
  const scene={left:0,top:0,width,height:800},size=width<600?150:260,origin={left:(width-size)/2,top:510,width:size,height:size};
  for(const side of ['left','right']){
   const plant={left:side==='left'?5:width-90,top:530,width:85,height:85},target=actions.refugeActivityDestinations(scene,origin,plant,'bloom');
   assert.equal(target.sniff.facing,side);
   for(const item of Object.values(target)){
    const left=origin.left+origin.width*(1-item.scale)/2+item.x;
    assert.ok(left>=0&&left+origin.width*item.scale<=width);
   }
   const lake=target.drink,nose=actions.lumosActivities.drink.nose;
   const x=origin.left+origin.width*.5+((lake.facing==='left'?nose.x:1-nose.x)-.5)*origin.width*lake.scale+lake.x;
   assert.ok(Math.abs(x-refugeSceneLayout(width,scene.height).drink.x)<1);
  }
 }
});

test('real refuge buttons select unified actions and journeys without changing studies, plant or bond',()=>{
 const state=model.initialState();growTestGarden(state,'bloom');const before=structuredClone(state),slots=[],effects=[];let cursor=0,dirty=false;
 const hooks={useState(value){const i=cursor++;if(!(i in slots))slots[i]=typeof value==='function'?value():value;return [slots[i],v=>{const next=typeof v==='function'?v(slots[i]):v;if(!Object.is(slots[i],next)){slots[i]=next;dirty=true;}}];},useRef(value){const i=cursor++;return slots[i]??={current:value};},useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((v,j)=>!Object.is(v,old.deps[j]))){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}},useCallback:fn=>fn,useId:()=>String(cursor++)};
 const destinations=actions.refugeActivityDestinations({left:0,top:0,width:1000,height:800},{left:370,top:500,width:260,height:260},{left:750,top:520,width:120,height:120},'bloom');
 const environment=Object.assign(()=>null,{displayName:'RefugeEnvironment'}),actor=Object.assign(()=>null,{displayName:'LumosRefugeActor'}),cavePanel=()=>null,gardenPanel=()=>null;
 let presence={ref:{current:null},visible:true,quiet:false,greeting:false,habit:null,habitSerial:0},presenceProps;
 const sheet=()=>null,menu=Object.fromEntries(['DropdownMenu','DropdownMenuTrigger','DropdownMenuContent','DropdownMenuLabel','DropdownMenuItem'].map(name=>[name,()=>null]));
 const modules={'@/lib/system/store':{useSystem:()=>({state,ready:true,storageKey:'test',visitor:false,companionEnabled:true,update(){throw Error('Free gestures must never write account records');}})},'@/lib/system/model':model,'@/lib/system/companion':companion,'@/lib/system/companion-personality':personality,'@/lib/system/refuge':refuge,'@/lib/system/lumos-activities':actions,
  './refuge-environment':{RefugeEnvironment:environment},'./lumos-refuge-actor':{LumosRefugeActor:actor},'@/components/ui/dropdown-menu':menu,'@/lib/system/refuge-companion-intentions':intentions,
  './refuge-cave':{RefugeCavePanel:cavePanel},'./refuge-garden':{RefugeGardenPanel:gardenPanel},'@/components/ui/sheet':{Sheet:sheet},
  './use-refuge-study-ritual':{useRefugeStudyRitual:()=>({kind:null,quiet:false})},
  './use-companion-thought':{useCompanionThought:()=>null},
  // The scene is visible even if the old home marker is outside the viewport.
  './use-visible-motion':{useVisibleMotion:()=>({ref:{current:null},visible:false})},'./use-companion-presence':{useCompanionPresence:props=>{presenceProps=props;return presence;}},'./use-refuge-lighting':{useRefugeLighting:()=> 'night'}};
 const ts=createRequire(import.meta.url)('typescript'),exports={},source=ts.transpileModule(readFileSync(new URL('../components/system/companion.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const jsx=(type,props,key)=>({type,props,key});
 vm.runInNewContext(source,{exports,require:id=>id==='react'?hooks:id==='react/jsx-runtime'?{jsx,jsxs:jsx}:modules[id]??{},setTimeout:()=>1,clearTimeout(){}});
 const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='string'?n:n&&typeof n==='object'?text(n.props?.children):'';
 const render=focusContent=>{for(let n=0;n<20;n++){cursor=0;dirty=false;const tree=exports.CompanionRefuge({start(){},navigate(){},focusContent});while(effects.length)effects.shift()();if(!dirty)return tree;}throw Error('Refuge did not settle');};
 const actorIn=tree=>nodes(tree).find(n=>n.type===actor),buttonIn=(tree,label)=>{
  const button=nodes(tree).find(n=>n.type==='button'&&text(n)===label);if(button)return button;
  const item=nodes(tree).find(n=>n.type===menu.DropdownMenuItem&&text(n).startsWith(label));
  return item?{props:{onClick(){nodes(render()).find(n=>n.type===menu.DropdownMenu).props.onOpenChange(true);const open=render();nodes(open).find(n=>n.type===menu.DropdownMenuItem&&text(n).startsWith(label)).props.onSelect();const closed=render();nodes(closed).find(n=>n.type===menu.DropdownMenuContent).props.onCloseAutoFocus({preventDefault(){}});}}}:undefined;
 };
 // Both the character and the discreet footer open the same keyboard menu.
 let restoredFocus=false;actorIn(render()).props.onInteract({isConnected:true,focus(){restoredFocus=true;}});
 let openedMenu=render();assert.equal(actorIn(openedMenu).props.visible,false);assert.equal(presenceProps.paused,true);
 nodes(openedMenu).find(n=>n.type===menu.DropdownMenu).props.onOpenChange(false);
 nodes(render()).find(n=>n.type===menu.DropdownMenuContent).props.onCloseAutoFocus({preventDefault(){}});assert.equal(restoredFocus,true);
 let actionFocus=false;nodes(render()).find(n=>n.type==='button'&&n.props.className?.includes('refuge-interaction-trigger')).props.ref.current={isConnected:true,focus(){actionFocus=true;}};
 buttonIn(render(),'Chamar').props.onClick();assert.equal(actionFocus,true,'Selecting an action restores focus to its trigger');let called=actorIn(render());assert.equal(called.props.scene,'call');assert.equal(called.props.activity,'sit');assert.equal(called.props.stayAfterVisit,true);
 called.props.onComplete();assert.equal(actorIn(render()).props.restingScene,'visitor');assert.deepEqual(state,before);
 // The idle observation must start a physical visit, not only a thought bubble.
 buttonIn(render(),'Observar').props.onClick();let observed=actorIn(render());assert.equal(observed.props.activity,'drink');assert.equal(observed.props.scene,'water');observed.props.onComplete();assert.equal(actorIn(render()).props.activity,null);
 // A drawer pauses a walk with its identity intact; closing can resume that walk.
 presence={...presence,habit:personality.companionRefugeHabits(state).find(h=>h.scene==='water'),habitSerial:12};
 const walking=actorIn(render());buttonIn(render(),'Observar').props.onClick();observed=actorIn(render());assert.equal(observed.props.serial,walking.props.serial);assert.equal(observed.props.activity,'drink');
 buttonIn(render(),'Examinar caverna').props.onClick({currentTarget:{isConnected:false}});let opened=render(),paused=actorIn(opened);assert.equal(paused.props.visible,false);assert.equal(paused.props.activity,'drink');assert.equal(paused.props.serial,walking.props.serial);assert.equal(presenceProps.interacting,false);assert.equal(presenceProps.paused,true);
 nodes(opened).find(n=>n.type===sheet).props.onOpenChange(false);assert.equal(actorIn(render()).props.visible,true);assert.equal(actorIn(render()).props.serial,walking.props.serial);
 presence={...presence,habit:null};
 // Explicit panel observations select a real gesture and close the drawer.
 for(const [element,activity]of [['lake','drink'],['waterfall','drink'],['stone','sit'],['moss','sit'],['crystal','sit']]){
  buttonIn(render(),'Examinar caverna').props.onClick({currentTarget:{isConnected:false}});opened=render();const prior=actorIn(opened).props.serial;
  nodes(opened).find(n=>n.type===cavePanel).props.onObserve('Vamos observar esse lugar.',element);observed=actorIn(render());assert.equal(observed.props.activity,activity);assert.equal(observed.props.visible,true);assert.notEqual(observed.props.serial,prior);observed.props.onComplete();
 }
 buttonIn(render(),'Examinar caverna').props.onClick({currentTarget:{isConnected:false}});nodes(render()).find(n=>n.type===gardenPanel).props.onObserve('Nossa flor.');observed=actorIn(render());assert.equal(observed.props.activity,'sniff');observed.props.onComplete();assert.deepEqual(state,before);
 for(const [label,activity]of [['Sentar um pouquinho','sit'],['Cheirar a flor','sniff'],['Beber no lago','drink'],['Deitar e cochilar','nap']]){
  const tree=render(),button=nodes(tree).find(n=>n.type==='button'&&text(n)===label);assert.ok(button,label);button.props.onClick();
  const next=render(),art=nodes(next).find(n=>n.type===actor);assert.equal(art.props.activity,activity);assert.equal(art.props.visible,true);assert.equal(art.props.quiet,false);
  if(activity==='sniff')assert.equal(art.props.scene,'plant');
  const firstSerial=art.props.serial;button.props.onClick();
  const repeated=nodes(render()).find(n=>n.type===actor);assert.notEqual(repeated.props.serial,firstSerial);
  assert.equal(repeated.key,art.key,'The keyboard target is not remounted');
  assert.deepEqual(state,before);
  const watch=buttonIn(render(),'Observar');watch.props.onClick();const observed=nodes(render()).find(n=>n.type===actor);assert.equal(observed.props.serial,repeated.props.serial);assert.equal(observed.props.activity,activity,'Observation never replaces a running action');
 }
 engine.startFocus(state,companion.companionStudy(state));const studying=structuredClone(state),focusContent={type:'div',props:{'data-inline-focus':true}};
 const focused=nodes(render(focusContent));assert.equal(focused.filter(n=>n.type===actor).length,1);assert.equal(focused.find(n=>n.type===actor).props.focused,true);assert.equal(focused.find(n=>n.type===environment).props.studying,true);
 assert.ok(focused.some(n=>n===focusContent));assert.equal(focused.find(n=>n.props?.className==='refuge-immersive-presence').props.inert,true);assert.ok(!focused.some(n=>['refuge-immersive-toolbar','refuge-immersive-dock'].includes(n.props?.className)));
 const returned=nodes(render());assert.equal(returned.find(n=>n.type===environment).props.studying,false);assert.equal(returned.find(n=>n.props?.className==='refuge-immersive-presence').props.inert,false);assert.ok(returned.some(n=>n.props?.className==='refuge-immersive-dock'));assert.deepEqual(state,studying);
});
