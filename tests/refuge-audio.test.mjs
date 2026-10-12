import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as audioModel from '../lib/system/refuge-audio.ts';
const ts=createRequire(import.meta.url)('typescript');
const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='string'?n:n&&typeof n==='object'?text(n.props?.children):'';

test('three distinct stereo textures stay finite, quiet and click-free at loop boundaries',()=>{
 const correlations=[];
 for(const layer of audioModel.refugeSoundLayers){
  let seed=127;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  const channels=audioModel.refugeSoundSamples(layer,22050,16,random);assert.equal(channels.length,2);
  for(const samples of channels){
   assert.equal(samples.length,352800);assert.equal(Math.abs(samples[0]),0);assert.equal(Math.abs(samples.at(-1)),0);
   let sum=0,peak=0,lag=0;for(let i=0;i<samples.length;i++){const value=samples[i];assert.ok(Number.isFinite(value));sum+=value**2;peak=Math.max(peak,Math.abs(value));if(i)lag+=value*samples[i-1];}
   const rms=Math.sqrt(sum/samples.length);assert.ok(rms>.23&&rms<.3,`${layer}: ${rms}`);assert.ok(peak<.8);
   if(samples===channels[0])correlations.push(lag/sum);
  }
  assert.notDeepEqual(channels[0],channels[1]);
 }
 // Wind is much smoother than rushing water; lake is between the two.
 assert.ok(correlations[0]>correlations[2]&&correlations[2]>correlations[1]);assert.ok(correlations[0]-correlations[1]>.1);
});

test('device preferences migrate old volume, validate inputs and preserve only known sound settings',()=>{
 const defaults=audioModel.defaultRefugeSoundMix();assert.ok(Object.values(defaults.layers).every(layer=>!layer.enabled));
 assert.equal(audioModel.readRefugeSoundMix(null,'60').volume,60);assert.equal(audioModel.readRefugeSoundMix('{','0').volume,0);
 assert.deepEqual(audioModel.readRefugeSoundMix('[]','oops'),defaults);
 const restored=audioModel.readRefugeSoundMix(JSON.stringify({volume:180,layers:{wind:{enabled:true,volume:-3},waterfall:{enabled:'true',volume:'20'},lake:{enabled:true,volume:65},foreign:{enabled:true}},studies:['ignore']}));
 assert.equal(restored.volume,100);assert.deepEqual(restored.layers.wind,{enabled:true,volume:0});assert.deepEqual(restored.layers.waterfall,defaults.layers.waterfall);assert.deepEqual(Object.keys(restored),['volume','layers']);assert.equal(Object.keys(restored.layers).length,3);
 defaults.layers.wind.enabled=true;assert.equal(audioModel.defaultRefugeSoundMix().layers.wind.enabled,false);
});

test('independent audio gains isolate switches and volumes, start silent, attenuate focus and release every source',async()=>{
 const contexts=[];
 let time=0;
 const param=()=>({base:0,ramp:null,targets:[],holds:[],get value(){if(!this.ramp)return this.base;const t=Math.max(0,Math.min(1,(time-this.ramp.start)/(this.ramp.end-this.ramp.start)));return this.ramp.from+(this.ramp.to-this.ramp.from)*t;},set value(v){this.base=v;this.ramp=null;},setValueAtTime(v){this.base=v;this.ramp=null;},linearRampToValueAtTime(v,end){this.ramp={from:this.value,to:v,start:time,end};this.targets.push(v);},cancelAndHoldAtTime(at){this.holds.push(at);this.base=this.value;this.ramp=null;},cancelScheduledValues(){this.ramp=null;}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),edges:[],connect(target){this.edges.push(target);},disconnect(){},start(){this.started=true;},stop(){this.stopped=true;}});
 class Context{
  constructor(){this.state='suspended';this.sampleRate=8000;Object.defineProperty(this,'currentTime',{get:()=>time});this.destination={};this.sources=[];this.gains=[];this.closed=0;contexts.push(this);}
  createBuffer(_,length){const channels=[new Float32Array(length),new Float32Array(length)];return {getChannelData:i=>channels[i]};}
  createBufferSource(){const n=node();this.sources.push(n);return n;}createGain(){const n=node();this.gains.push(n);return n;}
  createBiquadFilter(){return node();}createConvolver(){return node();}
  async resume(){this.state='running';}async suspend(){this.state='suspended';}async close(){this.closed++;this.state='closed';}
 }
 const exports={};vm.runInNewContext(ts.transpileModule(readFileSync('lib/system/refuge-audio.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,window:{webkitAudioContext:Context}});
 assert.equal(contexts.length,0);const audio=exports.createRefugeAmbience(),context=contexts[0],output=context.gains.find(n=>n.edges.includes(context.destination));assert.equal(output.gain.value,0);assert.equal(context.sources.length,3);
 const gains=context.sources.map(source=>source.edges[0].edges[0].edges[0]),mix=audioModel.defaultRefugeSoundMix();
 for(const layer of audioModel.refugeSoundLayers)mix.layers[layer]={enabled:true,volume:50};mix.volume=40;
 audio.setMix(mix,false);assert.equal(output.gain.targets.at(-1),0,'No sound before resume');await audio.resume();assert.equal(output.gain.targets.at(-1),.24);assert.ok(gains.every(g=>Math.abs(g.gain.targets.at(-1)-.45*.5**1.5)<1e-9));time=.08;assert.equal(output.gain.value,.24);
 const unchanged=[gains[0].gain.targets.length,gains[2].gain.targets.length,output.gain.targets.length];mix.layers.waterfall.enabled=false;audio.setMix(mix,false);assert.equal(gains[1].gain.targets.at(-1),0);assert.deepEqual([gains[0].gain.targets.length,gains[2].gain.targets.length,output.gain.targets.length],unchanged);time=.16;assert.equal(gains[1].gain.value,0);
 mix.layers.wind.volume=80;audio.setMix(mix,false);time=.18;const held=gains[0].gain.value;mix.layers.wind.volume=20;audio.setMix(mix,false);assert.equal(gains[0].gain.value,held,'A drag preserves the current gain, cancelling the previous ramp');time=.26;assert.ok(Math.abs(gains[0].gain.value-.45*.2**1.5)<1e-9);assert.equal(gains[2].gain.targets.length,unchanged[1]);delete gains[0].gain.cancelAndHoldAtTime;mix.layers.wind.volume=25;audio.setMix(mix,false);time=.34;assert.ok(Math.abs(gains[0].gain.value-.45*.25**1.5)<1e-9,'Fallback automation also reaches the requested gain');
 audio.setMix(mix,true);assert.ok(Math.abs(output.gain.targets.at(-1)-.156)<1e-9);
 mix.volume=500;mix.layers.wind.volume=500;audio.setMix(mix,false);assert.ok(output.gain.targets.at(-1)<=.6);assert.ok(gains[0].gain.targets.at(-1)<=.45);
 for(const [index,layer]of audioModel.refugeSoundLayers.entries()){
  mix.layers[layer].enabled=true;
  for(const volume of [0,25,75,100]){
   mix.layers[layer].volume=volume;audio.setMix(mix,false);time+=.081;
   assert.ok(Math.abs(gains[index].gain.value-.45*(volume/100)**1.5)<1e-9,`${layer} reaches ${volume}% during continuous input`);
  }
 }
 mix.volume=-20;audio.setMix(mix,false);assert.equal(output.gain.targets.at(-1),0);mix.volume=40;
 await audio.suspend();assert.equal(context.state,'suspended');assert.equal(output.gain.targets.at(-1),0);await audio.resume();assert.equal(context.state,'running');
 audio.dispose();audio.dispose();await audio.resume();assert.equal(context.closed,1);assert.equal(output.gain.value,0);assert.ok(context.sources.every(s=>s.stopped));
});

function fixture({deferred=false,failed=false,saved=[]}={}){
 const slots=[],effects=[],events=new Map(),calls=[],storage=new Map(saved),timers=new Map(),resolves=[],engines=[];let cursor=0,dirty=false,output,timerId=0;
 let props={visible:true,focused:false};
 const hooks={useId:()=> 'sound',useRef(v){const i=cursor++;return slots[i]??={current:v};},useState(v){const i=cursor++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],value=>{const next=typeof value==='function'?value(slots[i]):value;if(next!==slots[i]){slots[i]=next;dirty=true;}}];},useEffect(fn,deps){const i=cursor++,old=slots[i];if(!old||deps.some((value,n)=>value!==old.deps[n])){slots[i]={deps};effects.push(()=>{old?.cleanup?.();slots[i].cleanup=fn();});}}};
 const document={visibilityState:'visible',addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:(k,fn)=>{if(events.get(k)===fn)events.delete(k);}};
 const createRefugeAmbience=()=>{calls.push('create');const engine={disposed:0,resume(){calls.push('resume');if(failed)return Promise.reject(Error('blocked'));if(deferred)return new Promise(r=>resolves.push(r));return Promise.resolve();},suspend(){calls.push('suspend');return Promise.resolve();},setMix(mix,focus){calls.push(['mix',structuredClone(mix),focus]);},dispose(){this.disposed++;calls.push('dispose');}};engines.push(engine);return engine;};
 const exports={};vm.runInNewContext(ts.transpileModule(readFileSync('components/system/refuge-sound.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,document,setTimeout:fn=>{timers.set(++timerId,fn);return timerId;},clearTimeout:id=>timers.delete(id),localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},require:id=>id==='react'?hooks:id==='react/jsx-runtime'?{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})}:id==='@/lib/system/refuge-audio'?{...audioModel,createRefugeAmbience}:id==='@/components/ui/popover'?{Popover:'popover',PopoverTrigger:'popover-trigger',PopoverContent:'popover-content'}:{}});
 function render(change={}){props={...props,...change};for(let i=0;i<15;i++){cursor=0;dirty=false;output=exports.RefugeSound(props);while(effects.length)effects.shift()();if(!dirty)return output;}throw Error('Unstable sound component');}
 return {render,calls,storage,events,engines,timers,get trigger(){return nodes(output).find(n=>n.props?.className==='refuge-glass-button');},get play(){return nodes(output).find(n=>n.props?.className==='refuge-sound-play');},switch(name){return nodes(output).find(n=>n.props?.role==='switch'&&n.props['aria-label']===name);},range(name){return nodes(output).find(n=>n.type==='input'&&n.props.id===`sound-${name}`);},get lastMix(){return calls.filter(c=>Array.isArray(c)).at(-1);},get output(){return output;},async flush(){for(let i=0;i<8;i++)await Promise.resolve();render();},resolve(index=0){resolves[index]?.();},timeout(){[...timers.values()].forEach(fn=>fn());},hide(hidden){document.visibilityState=hidden?'hidden':'visible';events.get('visibilitychange')?.();},cleanup(){slots.forEach(s=>s?.cleanup?.());}};
}

test('sound panel does not autoplay; its switches combine independently and remember levels through pause',async()=>{
 const h=fixture();h.render();assert.equal(h.calls.length,0);assert.equal(h.trigger.props.onClick,undefined,'Opening uses Popover, not audio activation');assert.equal(h.play.props.disabled,true);
 h.switch('Vento').props.onClick();await h.flush();assert.match(text(h.play),/Pausar/);assert.equal(h.calls.filter(c=>c==='create').length,1);assert.equal(h.lastMix[1].layers.wind.enabled,true);assert.equal(h.lastMix[1].layers.waterfall.enabled,false);
 h.switch('Cachoeira').props.onClick();h.render();h.switch('Lago').props.onClick();h.render();assert.equal(h.calls.filter(c=>c==='create').length,1);
 h.range('wind').props.onChange({currentTarget:{value:'35'}});h.render();const mix=h.lastMix[1];assert.equal(mix.layers.wind.volume,35);assert.equal(mix.layers.waterfall.volume,55);assert.equal(mix.layers.lake.volume,65);
 h.range('master').props.onChange({currentTarget:{value:'60'}});h.render();assert.equal(h.lastMix[1].volume,60);assert.equal(h.storage.size,1);
 h.play.props.onClick();h.render();assert.match(text(h.play),/Ouvir/);assert.equal(h.switch('Vento').props['aria-checked'],true);
 h.play.props.onClick();await h.flush();assert.equal(h.calls.filter(c=>c==='create').length,2);assert.equal(h.lastMix[1].layers.wind.volume,35);
 h.render({focused:true});assert.equal(h.lastMix[2],true);h.hide(true);assert.equal(h.calls.at(-1),'suspend');h.hide(false);assert.equal(h.calls.at(-1),'resume');
 h.render({visible:false});assert.equal(h.calls.at(-1),'suspend');h.render({visible:true});assert.equal(h.calls.at(-1),'resume');h.cleanup();assert.equal(h.events.size,0);assert.equal(h.calls.at(-1),'dispose');
 const next=fixture({saved:[...h.storage]});next.render();assert.equal(next.calls.length,0);assert.equal(next.switch('Vento').props['aria-checked'],true);assert.equal(next.range('wind').props.value,35);assert.match(text(next.play),/Ouvir/);next.cleanup();
});

test('turning the final layer off or all sounds off stops playback without resetting volumes',async()=>{
 const h=fixture();h.render();h.switch('Lago').props.onClick();await h.flush();h.range('lake').props.onChange({currentTarget:{value:'80'}});h.render();h.switch('Lago').props.onClick();h.render();assert.equal(h.calls.at(-1),'dispose');assert.equal(h.play.props.disabled,true);assert.equal(h.range('lake').props.value,80);
 h.switch('Lago').props.onClick();await h.flush();h.switch('Vento').props.onClick();h.render();nodes(h.output).find(n=>n.props?.['aria-label']==='Desligar todos os sons').props.onClick();h.render();assert.equal(h.calls.at(-1),'dispose');assert.equal(h.play.props.disabled,true);assert.equal(h.range('lake').props.value,80);h.cleanup();
});

test('every individual slider updates on input before release, including zero, without touching another layer',async()=>{
 const h=fixture();h.render();
 for(const name of ['Vento','Cachoeira','Lago']){h.switch(name).props.onClick();await h.flush();}
 for(const layer of ['wind','waterfall','lake'])for(const value of [0,25,75,100]){
  const previous=structuredClone(h.lastMix[1]);h.range(layer).props.onInput({currentTarget:{value:String(value)}});h.render();
  assert.equal(h.range(layer).props.value,value);assert.equal(h.lastMix[1].layers[layer].volume,value);
  for(const other of ['wind','waterfall','lake'].filter(key=>key!==layer))assert.deepEqual(h.lastMix[1].layers[other],previous.layers[other]);
  assert.equal(h.lastMix[1].volume,previous.volume);
  const calls=h.calls.length;h.range(layer).props.onChange({currentTarget:{value:String(value)}});h.render();assert.equal(h.calls.length,calls,'Release does not replay an already applied change');
 }
 assert.equal(h.calls.filter(c=>c==='create').length,1);assert.equal(h.calls.filter(c=>c==='dispose').length,0);h.cleanup();
});

test('cancelled, failed, timed-out and unmounted starts cannot re-enable audio later',async()=>{
 const h=fixture({deferred:true});h.render();h.switch('Vento').props.onClick();h.render();assert.match(text(h.play),/Cancelar/);h.play.props.onClick();h.render();assert.equal(h.timers.size,0);h.resolve();await h.flush();assert.match(text(h.play),/Ouvir/);h.cleanup();
 const broken=fixture({failed:true});broken.render();broken.switch('Lago').props.onClick();await broken.flush();assert.match(text(broken.play),/Ouvir/);assert.match(text(broken.output),/não iniciou/);assert.equal(broken.engines[0].disposed,1);assert.equal(broken.timers.size,0);broken.cleanup();
 const timeout=fixture({deferred:true});timeout.render();timeout.switch('Cachoeira').props.onClick();timeout.render();timeout.timeout();await timeout.flush();assert.match(text(timeout.output),/não iniciou/);assert.equal(timeout.engines[0].disposed,1);assert.equal(timeout.timers.size,0);timeout.resolve();await timeout.flush();assert.match(text(timeout.play),/Ouvir/);timeout.cleanup();
 const left=fixture({deferred:true});left.render();left.switch('Vento').props.onClick();left.render();left.cleanup();left.resolve();await left.flush();assert.equal(left.events.size,0);assert.equal(left.timers.size,0);assert.ok(left.engines[0].disposed>=1);
});
