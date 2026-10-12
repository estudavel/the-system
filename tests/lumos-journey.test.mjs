import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as journey from '../lib/system/lumos-journey.ts';
import {lumosFrame} from '../lib/system/lumos-sequences.ts';
import {refugeStudyRitualPose} from '../lib/system/refuge-study-ritual.ts';
import {refugeActivityDestinations} from '../lib/system/lumos-activities.ts';
import * as activities from '../lib/system/lumos-activities.ts';
import * as sequences from '../lib/system/lumos-sequences.ts';
const home={x:0,y:0,scale:1,facing:'left'},from={...home,gait:0},target={x:135,y:-20,scale:.82,facing:'right'};

test('phone and desktop walks keep a calm pace on both short and long routes',()=>{
 for(const size of [140,270]){
  let previousDuration=0;
  for(const length of [20,size*.75,size*3]){
   const destination={...home,x:length},plan=journey.createLumosJourney(from,home,destination,'sniff',0,size);
   assert.ok(plan.approach>previousDuration,'Longer routes must take longer instead of speeding up');
   assert.ok(plan.approach>=1400);previousDuration=plan.approach;
   for(const [start,duration] of [[0,plan.approach],[plan.duration-plan.returnDuration,plan.returnDuration]]){
    let before=journey.sampleLumosJourney(plan,start);
    for(let elapsed=16;elapsed<duration;elapsed+=16){
     const after=journey.sampleLumosJourney(plan,start+elapsed);
     assert.ok(Math.abs(after.x-before.x)/size/.016<.37,'Even the middle of the route stays at a walking pace');
     assert.ok((after.gait-before.gait)/.016<2.4,'Paw cycles slow together with travel');
     before=after;
    }
   }
   const end=journey.sampleLumosJourney(plan,plan.duration);
   assert.equal(end.x,home.x);assert.equal(end.walking,false);assert.equal(end.done,true);
  }
 }
});

test('walking returns to its neutral complete frame at arrival and route end',()=>{
 const plan=journey.createLumosJourney(from,home,target,'sniff',14000,256);
 for(const t of [plan.approach,plan.duration]){
  const before=journey.sampleLumosJourney(plan,t-.1),after=journey.sampleLumosJourney(plan,t);
  assert.ok(before.stride<.001);assert.equal(after.stride,0);
  const frame=lumosFrame({walking:before.walking,walkingAmount:before.stride,gait:before.gait});
  assert.equal(frame.index,0,'Paws stop in a neutral complete pose instead of snapping a split joint');
 }
});

test('each walk advances its paw cycle forward, finishes whole steps and cruises steadily',()=>{
 const plan=journey.createLumosJourney(from,home,{...target,x:500},'drink',0,256);
 for(const [start,duration] of [[0,plan.approach],[plan.duration-plan.returnDuration,plan.returnDuration]]){
  let before=journey.sampleLumosJourney(plan,start),lastFrame=0;
  for(let t=16;t<duration;t+=16){const s=journey.sampleLumosJourney(plan,start+t),f=lumosFrame({walking:s.walking,gait:s.gait,walkingAmount:s.stride});assert.ok(s.gait>=before.gait);const advance=(f.index-lastFrame+12)%12;assert.ok(advance<=1,'Never replay an earlier paw pose or skip a step');before=s;lastFrame=f.index;}
  assert.ok(Math.abs(journey.sampleLumosJourney(plan,start+duration).gait%1)<1e-8);
 }
 const velocity=t=>(journey.lumosWalkProgress(t+.001)-journey.lumosWalkProgress(t))/.001;
 assert.ok(velocity(.01)<velocity(.2));assert.ok(Math.abs(velocity(.3)-velocity(.7))<1e-8);assert.ok(velocity(.99)<velocity(.8));
 const idle=sequences.lumosSequences.idle.frames[0],walk=sequences.lumosSequences.walk.frames[0];assert.ok(Math.abs(idle.drawHeight-walk.drawHeight)<3,'The walk keeps the standing model scale');
});

test('all actions arrive standing, settle continuously, rise and walk home',()=>{
 for(const activity of ['sit','sniff','drink','nap']){
  const plan=journey.createLumosJourney(from,home,target,activity,18000,256);
  const samples=Array.from({length:1801},(_,i)=>journey.sampleLumosJourney(plan,i*10));
  assert.ok(samples.some(s=>s.walking&&s.phase==='approach'));assert.ok(samples.some(s=>s.walking&&s.phase==='return'));
  for(const s of samples){assert.ok(s.amount>=0&&s.amount<=1);if(s.walking)assert.equal(s.amount,0);if(['settle','enjoy','rise'].includes(s.phase))assert.ok(Math.abs(s.x-target.x)<1e-8);}
  for(let i=1;i<samples.length;i++)assert.ok(Math.abs(samples[i].amount-samples[i-1].amount)<.015,'No pose frame jumps');
  const end=samples.at(-1);assert.equal(end.done,true);assert.equal(end.walking,false);assert.equal(end.x,home.x);assert.equal(end.y,home.y);assert.equal(end.amount,0);assert.ok(end.gait>0);
 }
});

test('an interrupted seated action first stands and then walks from its actual location',()=>{
 const position={...target,gait:2},plan=journey.createLumosJourney(position,home,home,null,0,256,1,false,'sit');
 assert.equal(journey.sampleLumosJourney(plan,0).activity,'sit');assert.equal(journey.sampleLumosJourney(plan,450).activity,undefined);assert.equal(journey.sampleLumosJourney(plan,0).amount,1);assert.equal(journey.sampleLumosJourney(plan,0).walking,false);
 const standing=journey.sampleLumosJourney(plan,399),paw=activities.lumosPawOffset('sit',0,standing.facing,standing.scale,256),seated=activities.lumosPawOffset('sit',11,position.facing,position.scale,256);assert.ok(Math.abs(standing.x+paw.x-position.x-seated.x)<3,'Recovery preserves the support point');assert.equal(journey.sampleLumosJourney(plan,450).walking,true);
 assert.equal(journey.sampleLumosJourney(plan,plan.duration).x,home.x);
});

test('resting spots, gifts and discovered places keep the whole actor on phone and desktop scenes',()=>{
 for(const width of [320,360,390,1440])for(const spot of ['home','water','plant','stone','gift'])for(const place of ['home','nook','passage','archive']){
  const size=width<600?140:270,scene={left:0,top:0,width,height:800},origin={left:(width-size)/2,top:470,width:size,height:size};
  const targets=refugeActivityDestinations(scene,origin,{left:width-85,top:530,width:80,height:80},'bloom'),p=journey.lumosRestDestination(scene,origin,spot,place,targets);
  const left=origin.left+size*(1-p.scale)/2+p.x,bottom=origin.top+size*.875*(1-p.scale)+size*p.scale+p.y;
  assert.ok(left>=0&&left+size*p.scale<=width);assert.ok(bottom<=800-55);
 }
});

test('the sleep and wake rituals use continuous targets from the same model',()=>{
 assert.deepEqual(refugeStudyRitualPose('enter',0),{amount:0,stretch:0});assert.equal(refugeStudyRitualPose('enter',1600).amount,1);
 assert.equal(refugeStudyRitualPose('saved',0).amount,1);assert.equal(refugeStudyRitualPose('saved',1900).stretch,1);
 assert.deepEqual(refugeStudyRitualPose('saved',2800),{amount:0,stretch:0});
 let old=refugeStudyRitualPose('saved',0);for(let t=10;t<=6400;t+=10){const s=refugeStudyRitualPose('saved',t);assert.ok(Math.abs(s.amount-old.amount)<.02&&Math.abs(s.stretch-old.stretch)<.04);old=s;}
});

function clock(){
 const slots=[],effects=[],frames=new Map();let cursor=0,dirty=false,next=0,time=0,output,planned=0;
 let props={identity:'manual:1',home,target,activity:'sniff',duration:14000,size:256,visible:true,quiet:false};
 const hooks={useRef:v=>{const i=cursor++;return slots[i]??={current:v};},useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],x=>{const n=typeof x==='function'?x(slots[i]):x;if(n!==slots[i]){slots[i]=n;dirty=true;}}];},useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((d,j)=>d!==old.deps[j])){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}}};
 const measured={...journey,createLumosJourney:(...args)=>{planned++;return journey.createLumosJourney(...args);}};
 const ts=createRequire(import.meta.url)('typescript'),exports={};vm.runInNewContext(ts.transpileModule(readFileSync('components/system/use-lumos-journey.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:id=>id==='react'?hooks:id==='@/lib/system/lumos-activities'?activities:id==='@/lib/system/lumos-sequences'?sequences:measured,requestAnimationFrame:fn=>{const id=++next;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id)});
 function render(change={}){props={...props,...change};for(let n=0;n<15;n++){cursor=0;dirty=false;output=exports.useLumosJourney(props);while(effects.length)effects.shift()();if(!dirty)return output;}throw Error('Unstable hook');}
 return {render,get value(){return output;},get pending(){return frames.size;},get planned(){return planned;},advance(ms){for(let n=0;n<ms;n+=16){time+=Math.min(16,ms-n);const queue=[...frames.values()];frames.clear();queue.forEach(fn=>fn(time));render();}return output;},cleanup(){slots.forEach(s=>s?.cleanup?.());}};
}

test('the real journey clock pauses hidden time, restarts from the current position and cleans up',()=>{
 const h=clock();h.render();const planned=h.planned;h.advance(600);assert.equal(h.planned,planned,'Animation frames never rebuild the path');assert.ok(h.value.x>0&&h.value.walking);
 const before=h.value;h.render({visible:false});assert.equal(h.pending,0);h.advance(5000);assert.equal(h.value.x,before.x);assert.equal(h.value.gait,before.gait);
 h.render({visible:true});h.advance(32);assert.ok(h.value.x-before.x<5);
 const actual=h.value.x;h.render({identity:'manual:2',activity:'drink',target:{...target,x:-80}});assert.equal(h.value.x,actual);h.advance(300);assert.ok(h.value.x<actual);
 h.render({quiet:true});assert.equal(h.pending,0);assert.equal(h.value.walking,false);assert.equal(h.value.amount,1);assert.equal(h.value.x,-80);
 h.render({quiet:false,blocked:true});assert.ok(h.pending>0);h.advance(20000);assert.equal(h.value.x,home.x);assert.equal(h.value.y,home.y);assert.equal(h.value.activity,'nap');assert.equal(h.value.amount,1);assert.equal(h.pending,0);
 h.render({blocked:false,activity:null,restHold:true});assert.equal(h.pending,0);assert.equal(h.value.x,home.x);h.render({restHold:false});h.advance(32);assert.equal(h.value.amount,0,'A finished wake ritual never replays the old nap');h.cleanup();assert.equal(h.pending,0);
});

test('re-enabling motion keeps the quiet pose in place, and focus prevents replay of old gestures',()=>{
 const h=clock();h.render();h.advance(3000);h.render({quiet:true});const at=h.value;
 h.render({quiet:false});h.advance(32);assert.equal(h.value.x,at.x);assert.equal(h.value.amount,1);assert.equal(h.value.walking,false);
 h.render({blocked:true,activity:null});h.advance(20000);assert.equal(h.pending,0);assert.equal(h.value.walking,false);assert.equal(h.value.activity,'nap');assert.equal(h.value.x,home.x);h.render({blocked:false});h.advance(3000);assert.equal(h.value.amount,0);assert.equal(h.value.x,home.x);
 h.cleanup();assert.equal(h.pending,0);
});

test('a target direction change alone is observed by the journey hook',()=>{
 const h=clock();h.render({quiet:true});assert.equal(h.value.facing,'right');
 h.render({target:{...target,facing:'left'}});assert.equal(h.value.facing,'left');h.cleanup();
});
