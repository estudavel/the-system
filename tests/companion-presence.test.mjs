import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as personality from '../lib/system/companion-personality.ts';
import * as autonomy from '../lib/system/companion-autonomy.ts';
const ts=createRequire(import.meta.url)('typescript');
let instance=0;

// Run the actual hook with virtual time, visibility and OS preference events.
// This tests lifecycle behavior; it is not a browser animation test.
function scene(){
 const slots=[],effects=[],timers=new Map(),events=new Map(),mediaEvents=new Map(),storage=new Map();
 let cursor=0,dirty=false,output,observer,now=0,nextTimer=0;
 let props={identity:`presence-test:${++instance}`,surface:'refuge',enabled:true,focused:false,reducedMotion:false,habits:personality.companionHabits(undefined),interacting:false};
 const same=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
 const hooks={useRef(value){const i=cursor++;return slots[i]??={current:value};},useState(value){const i=cursor++;if(!(i in slots))slots[i]=value;return [slots[i],v=>{if(!Object.is(slots[i],v)){slots[i]=v;dirty=true;}}];},useEffect(fn,deps){const i=cursor++;if(!slots[i]||!same(slots[i].deps,deps)){const previous=slots[i];slots[i]={deps};effects.push(()=>{previous?.cleanup?.();slots[i].cleanup=fn();});}}};
 const document={visibilityState:'visible',addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:(k,fn)=>{if(events.get(k)===fn)events.delete(k);}};
 const media={matches:false,addEventListener:(k,fn)=>mediaEvents.set(k,fn),removeEventListener:(k,fn)=>{if(mediaEvents.get(k)===fn)mediaEvents.delete(k);}};
 class IntersectionObserver{constructor(fn){this.callback=fn;observer=this;}observe(){}disconnect(){this.disconnected=true;}}
 const env={Date:{now:()=>now},Math:Object.assign(Object.create(Math),{random:()=>0}),document,window:{matchMedia:()=>media,sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}},IntersectionObserver,setTimeout:(fn,ms)=>{const id=++nextTimer;timers.set(id,{fn,at:now+ms});return id;},clearTimeout:id=>timers.delete(id)};
 function load(file,modules){const exports={};const source=ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(source,{exports,require:id=>id==='react'?hooks:modules[id],...env});return exports;}
 const visibility=load('../components/system/use-visible-motion.ts',{});
 const presence=load('../components/system/use-companion-presence.ts',{'./use-visible-motion':visibility,'@/lib/system/companion-personality':personality,'@/lib/system/companion-autonomy':autonomy});
 function render(change={}){props={...props,...change};for(let n=0;n<20;n++){cursor=0;dirty=false;output=presence.useCompanionPresence(props);output.ref.current={};while(effects.length)effects.shift()();if(!dirty)return output;}throw Error('Hook failed to settle');}
 render();
 return {get value(){return output;},get timers(){return timers.size;},get storage(){return storage;},render,
  intersect(value){observer.callback([{isIntersecting:value}]);return render();},
  hide(value){document.visibilityState=value?'hidden':'visible';events.get('visibilitychange')();return render();},
  os(value){media.matches=value;mediaEvents.get('change')();return render();},
  advance(ms){const end=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();render();}now=end;return output;},
  cleanup(){slots.forEach(s=>s?.cleanup?.());return {timers:timers.size,events:events.size,media:mediaEvents.size,disconnected:observer.disconnected};}
 };
}

test('reception waits for actual visibility, happens once, and an unrelated render never restarts it',()=>{
 const h=scene();assert.equal(h.value.visible,false);assert.equal(h.storage.size,0);
 h.intersect(true);assert.equal(h.value.greeting,true);assert.equal(h.storage.size,1);
 h.advance(4000);h.render();h.advance(200);assert.equal(h.value.greeting,false);
 h.hide(true);h.hide(false);assert.equal(h.value.greeting,false);assert.equal(h.storage.size,1);
 h.render({identity:'presence-new-journey'});assert.equal(h.value.greeting,true);
 assert.deepEqual(h.cleanup(),{timers:0,events:0,media:0,disconnected:true});
});

test('habits are spaced and stop during petting, focus, hidden views and either reduced-motion preference',()=>{
 const h=scene();h.intersect(true);h.advance(4200);h.advance(34999);assert.equal(h.value.habit,null);
 h.advance(1);assert.equal(h.value.habit.motion,'spark');
 h.render({interacting:true});assert.equal(h.value.habit,null);assert.equal(h.timers,0);
 h.render({interacting:false});h.advance(35000);assert.equal(h.value.habit,null,'The same action is still on cooldown');h.advance(175000);assert.equal(h.value.habit.motion,'spark');
 h.render({focused:true});assert.equal(h.value.quiet,true);assert.equal(h.value.habit,null);assert.equal(h.timers,0);
 h.render({focused:false,reducedMotion:true});assert.equal(h.timers,0);
 h.render({reducedMotion:false});h.os(true);assert.equal(h.value.quiet,true);assert.equal(h.timers,0);
 h.os(false);h.intersect(false);assert.equal(h.timers,0);h.advance(100000);assert.equal(h.value.habit,null);
 assert.deepEqual(h.cleanup(),{timers:0,events:0,media:0,disconnected:true});
});

test('physical cave habits finish their longer gestures and cancel when a manual reaction, focus or visibility interrupts',()=>{
 const h=scene();h.render({habits:[{motion:'listen',scene:'water',durationMs:10000,text:'Vou olhar a água.',object:null}]});h.intersect(true);h.advance(4200+35800);assert.equal(h.value.habit.scene,'water');
 h.advance(30000);assert.equal(h.value.habit.scene,'water','A physical action is not cut by its nominal timer');const id=h.value.habitSerial;h.value.finishHabit(id-1);assert.equal(h.value.habit.scene,'water');h.value.finishHabit(id);h.render();assert.equal(h.value.habit,null);
 h.advance(35000);assert.equal(h.value.habit,null);h.advance(210000);assert.equal(h.value.habit.scene,'water');h.render({interacting:true});assert.equal(h.value.habit,null);assert.equal(h.timers,0);
 h.render({interacting:false});h.advance(35000);assert.equal(h.value.habit,null);h.hide(true);assert.equal(h.value.habit,null);assert.equal(h.timers,0);h.hide(false);h.render({focused:true});assert.equal(h.timers,0);
 assert.deepEqual(h.cleanup(),{timers:0,events:0,media:0,disconnected:true});
});

test('autonomous gestures stay silent after a greeting or a reply and speech has a cooldown',()=>{
 const h=scene();h.render({habits:[{motion:'rest',scene:'sit',durationMs:10000,text:'Vou ficar aqui.',object:null},{motion:'listen',scene:'water',durationMs:10000,text:'Vou tomar água.',object:null},{motion:'spark',durationMs:10000,text:'Uma faísca.',object:null}]});h.intersect(true);h.advance(4200+35000);
 assert.equal(h.value.habitSpeaks,false);h.value.finishHabit();h.render();h.advance(35000);assert.equal(h.value.habitSpeaks,false);
 for(let i=0;i<20&&!h.value.habitSpeaks;i++){h.value.finishHabit();h.render();h.advance(35800);}assert.equal(h.value.habitSpeaks,true);
 h.render({interacting:true});assert.equal(h.value.habitSpeaks,false);h.render({interacting:false});h.advance(35000);assert.equal(h.value.habitSpeaks,false);h.cleanup();
});


test('examining pauses new habits while retaining a running physical gesture until it resumes',()=>{
 const h=scene(),habit={motion:'listen',scene:'water',durationMs:14000,text:'Água.',object:null};
 h.render({habits:[habit],paused:true});h.intersect(true);h.advance(4200+70000);assert.equal(h.value.habit,null,'Opening a panel cannot start a hidden journey');
 h.render({paused:false});h.advance(35800);assert.equal(h.value.habit.scene,'water');const serial=h.value.habitSerial;
 h.render({paused:true});h.advance(60000);assert.equal(h.value.habit.scene,'water');assert.equal(h.value.habitSerial,serial);
 h.render({paused:false,replySerial:1});assert.equal(h.value.habitSerial,serial);h.value.finishHabit(serial);h.render();assert.equal(h.value.habit,null);
 h.render({paused:true});h.advance(280000);assert.equal(h.value.habit,null);h.render({paused:false});h.advance(35800);assert.equal(h.value.habit.scene,'water','Autonomy is still available after an examination');
 h.render({focused:true});assert.equal(h.value.habit,null);assert.equal(h.timers,0);assert.deepEqual(h.cleanup(),{timers:0,events:0,media:0,disconnected:true});
});

test('an autonomous visit has a short preparation, waits behind a panel and cancels safely for focus',()=>{
 const h=scene();h.render({habits:[{motion:'listen',scene:'water',durationMs:14000,text:'Água.',object:null}]});h.intersect(true);
 h.advance(4200+35000);assert.equal(h.value.habit,null);assert.equal(h.value.intent.scene,'water');
 h.render({paused:true});h.advance(5000);assert.equal(h.value.habit,null);assert.equal(h.value.intent.scene,'water');
 h.render({paused:false});h.advance(400);assert.equal(h.value.intent,null);assert.equal(h.value.habit.scene,'water');const serial=h.value.habitSerial;
 h.render({restingPlace:'water'});assert.equal(h.value.habitSerial,serial,'Changing temporary position does not restart the scheduler');
 h.render({focused:true});assert.equal(h.value.habit,null);assert.equal(h.value.intent,null);assert.equal(h.timers,0);h.cleanup();
});
