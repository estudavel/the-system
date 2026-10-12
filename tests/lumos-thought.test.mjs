import test from 'node:test';
import assert from 'node:assert/strict';
import {refugeWorldLayout} from '../lib/system/refuge-scene.ts';
import {refugeActivityDestinations} from '../lib/system/lumos-activities.ts';
import {createLumosJourney,sampleLumosJourney} from '../lib/system/lumos-journey.ts';
import {lumosFrame} from '../lib/system/lumos-sequences.ts';
import {lumosThoughtPosition} from '../lib/system/lumos-thought.ts';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as activities from '../lib/system/lumos-activities.ts';
import * as sequences from '../lib/system/lumos-sequences.ts';
import * as journey from '../lib/system/lumos-journey.ts';
import * as sceneLayout from '../lib/system/refuge-scene.ts';

test('thoughts follow walking and lowered poses, stay inside the phone viewport and keep their text scale',()=>{
 for(const [width,height]of [[320,736],[390,844],[601,900],[1440,900],[1920,1080]]){
  const world=refugeWorldLayout(width,height),size=world.actorSize,origin={left:world.home.x-size/2,top:world.home.y-size*.875,width:size,height:size},scene={left:0,top:0,width:world.width,height:world.height,portrait:world.portrait,clip:world.clip},view={width,height,left:world.left,top:world.top,scale:world.scale},home={x:0,y:0,scale:1,facing:'left'};
  const target=refugeActivityDestinations(scene,origin,null,'bloom').drink,plan=createLumosJourney({...home,gait:0},home,target,'drink',18000,size,0,false,'drink',{terrain:{scene,origin}});
  const bubbleAt=t=>{const sample=sampleLumosJourney(plan,t),frame=lumosFrame({activity:sample.activity,amount:sample.amount,seconds:sample.seconds,walking:sample.walking,gait:sample.gait});return lumosThoughtPosition(view,origin,sample,frame,72);};
  const start=bubbleAt(0),mid=bubbleAt(plan.approach/2),arrival=bubbleAt(plan.approach),drinking=bubbleAt(plan.approach+plan.settle+500);
  assert.ok(Math.abs(mid.head.x-start.head.x)>12,'The thought anchor travels with Lumos instead of remaining at the viewport center');
  assert.ok(drinking.head.y>arrival.head.y+15,'The bubble follows the head when she lowers it to drink');
  for(let i=0;i<=100;i++){const p=bubbleAt(plan.duration*i/100);assert.ok(p.screen.center-p.width/2>=15.99&&p.screen.center+p.width/2<=width-15.99);assert.ok(p.screen.bottom-72>=15.99);assert.ok(p.screen.bottom<=p.head.y-23.99,'The tail stays above the ear tips');assert.ok(p.tail>=12&&p.tail<=p.width-24);assert.ok(Math.abs(p.scale*world.scale-1)<1e-10,'Moving into the scene does not shrink the text');}
  for(const activity of ['sit','nap']){const frame=lumosFrame({activity,amount:1,quiet:true}),p=lumosThoughtPosition(view,origin,home,frame);assert.ok(p.head.y>start.head.y+.5);assert.ok(p.screen.bottom<=p.head.y-23.99);}
  for(const h of [56,100,180]){const p=lumosThoughtPosition(view,origin,home,lumosFrame({quiet:true}),h);assert.ok(p.screen.bottom-h>=16);assert.ok(p.screen.bottom<height-16,'Long thoughts remain visible');}
 }
});

test('content-sized thoughts use their measured width for viewport margins and the head pointer',()=>{
 for(const [width,height]of [[320,736],[390,844],[1440,900]]){
  const world=refugeWorldLayout(width,height),size=world.actorSize,origin={left:world.home.x-size/2,top:world.home.y-size*.875,width:size,height:size},view={width,height,left:world.left,top:world.top,scale:world.scale};
  for(const facing of ['left','right'])for(const x of [-1000,0,1000]){
   const position={x,y:0,scale:1,facing};
   for(const [measuredWidth,bubbleHeight]of [[48,38],[112,38],[198,58],[260,130],[400,180]]){
    const p=lumosThoughtPosition(view,origin,position,lumosFrame({quiet:true}),bubbleHeight,measuredWidth);
    assert.equal(p.width,Math.min(measuredWidth,p.maxWidth));
    assert.equal(p.maxWidth,Math.min(260,width-32));
    assert.ok(p.screen.center-p.width/2>=15.99&&p.screen.center+p.width/2<=width-15.99,'Short and wrapped thoughts stay within the viewport');
    assert.ok(p.screen.bottom-bubbleHeight>=15.99);
    assert.ok(p.tail>=12&&p.tail<=p.width-24,'The thought dots stay attached to the actual box');
    assert.ok(Math.abs(p.scale*world.scale-1)<1e-10);
   }
  }
 }
});

test('the actual actor renders its thought outside the pet button, moves it every frame and removes its observer',()=>{
 const slots=[],effects=[],observers=[];let cursor=0,dirty=false,sample={x:0,y:0,scale:1,facing:'left',gait:0,amount:0,seconds:0,walking:false,done:false},cleaned=0,measured={width:112,height:38};
 const hooks={useRef:v=>{const i=cursor++;return slots[i]??={current:v};},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],x=>{const n=typeof x==='function'?x(slots[i]):x;if(n!==slots[i]){slots[i]=n;dirty=true;}}];}};
 const effect=(fn,deps)=>{const i=cursor++,old=slots[i];if(!old||deps.some((v,j)=>v!==old.deps[j])){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}};hooks.useEffect=effect;hooks.useLayoutEffect=effect;
 const exports={},ts=createRequire(import.meta.url)('typescript'),jsx=(type,props,key)=>({type,props,key}),landscape={getBoundingClientRect:()=>({width:390,height:844}),querySelector:()=>null,addEventListener(){},removeEventListener(){}};
 vm.runInNewContext(ts.transpileModule(readFileSync('components/system/lumos-refuge-actor.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,ResizeObserver:class{constructor(callback){this.callback=callback;this.active=true;observers.push(this);}observe(element){this.element=element;}disconnect(){this.active=false;cleaned++;}},window:{addEventListener(){},removeEventListener(){}},require:id=>id==='react'?hooks:id==='react/jsx-runtime'?{jsx,jsxs:jsx}:({'@/lib/system/lumos-activities':activities,'@/lib/system/lumos-sequences':sequences,'@/lib/system/lumos-journey':journey,'@/lib/system/lumos-thought':{lumosThoughtPosition},'@/lib/system/refuge-scene':sceneLayout,'./use-lumos-journey':{useLumosJourney:()=>sample},'./use-lumos-ritual-pose':{useLumosRitualPose:()=>({amount:0,stretch:0})},'./use-refuge-images':{useRefugeImages:()=>({ready:true})}}[id]??{})});
 const thought={type:'p',props:{role:'status',children:'Estou aqui!'}},props={Sprite:()=>null,root:{current:{querySelector:()=>landscape}},origin:{current:{}},stage:'bloom',spot:'home',place:'home',activity:'drink',scene:'water',serial:1,duration:14000,visible:true,quiet:false,focused:false,ritual:{kind:null,frame:0,phase:'rest'},onPet(){},onComplete(){},thought};
 function render(){for(let n=0;n<10;n++){cursor=0;dirty=false;const node=exports.LumosRefugeActor(props),children=node.props.children,bubble=children[1];if(bubble)bubble.props.ref.current={kind:'bubble',getBoundingClientRect:()=>measured};while(effects.length)effects.shift()();if(!dirty)return children;}throw Error('Unstable actor');}
 const first=render();assert.equal(first[0].type,'button');assert.equal(first[1].props.children,thought);assert.ok(![first[0].props.children].flat().includes(thought));const start=first[1].props.style;
 sample={...sample,x:130,y:-50,facing:'right',walking:true,gait:.4};const walkingActor=render(),walking=walkingActor[1].props.style;assert.notEqual(walking.left,start.left);assert.notEqual(walking.top,start.top);
 assert.equal(walking.width,undefined,'CSS remains free to fit the phrase');assert.equal(walking.maxWidth,260);
 const activeBubbleObserver=observers.find(o=>o.active&&o.element?.kind==='bubble');assert.ok(activeBubbleObserver);
 measured={width:260,height:130};props.thought={...thought,props:{...thought.props,children:'Vou descansar por aqui enquanto você estuda. Quando terminar, podemos explorar juntos.'}};activeBubbleObserver.callback();const longer=render();assert.notEqual(longer[1].props.style['--lumos-thought-tail'],walking['--lumos-thought-tail']);assert.equal(longer[0].props.style.transform,walkingActor[0].props.style.transform,'Resizing the thought does not move the creature');
 measured={width:112,height:38};props.thought=thought;activeBubbleObserver.callback();const shorter=render()[1].props.style;assert.equal(shorter['--lumos-thought-tail'],walking['--lumos-thought-tail']);assert.equal(shorter.left,walking.left);assert.equal(shorter.top,walking.top);
 props.focused=true;assert.equal(render()[1],null);props.focused=false;props.thought=null;assert.equal(render()[1],null);slots.forEach(s=>s?.cleanup?.());assert.ok(cleaned>=2);
});
