import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as sequences from '../../lib/system/lumos-sequences.ts';
import * as activities from '../../lib/system/lumos-activities.ts';
import {refugeAssets} from '../../lib/system/refuge-assets.ts';
import contacts from '../../lib/system/lumos-ground-registration.json' with {type:'json'};
const ts=createRequire(import.meta.url)('typescript');
export function sprite({imagesReady=true,idleSeconds=0,actionReady=true,actionFailed=false}={}){
 const slots=[],effects=[],events=new Map();let cursor=0,observer,props={},output;
 const hooks={useId(){const i=cursor++;return slots[i]??=`test-sprite-${i}`;},useState(value){const i=cursor++;if(!(i in slots))slots[i]=value;return [slots[i],v=>{slots[i]=v;}];},useRef(value){const i=cursor++;return slots[i]??={current:value};},useEffect(fn){const i=cursor++;if(!(i in slots)){slots[i]={};effects.push(()=>{slots[i].cleanup=fn();});}}};
 const document={visibilityState:'visible',addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:(k,fn)=>{if(events.get(k)===fn)events.delete(k);}};
 class IntersectionObserver{constructor(fn){this.callback=fn;observer=this;}observe(){}disconnect(){this.disconnected=true;}}
 function load(file,modules={}){
  const exports={},source=ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(source,{exports,require:id=>id==='react'?hooks:id==='react/jsx-runtime'?{jsx:(type,props,key)=>({type,props,key}),jsxs:(type,props,key)=>({type,props,key})}:modules[id]??{},document,IntersectionObserver});return exports;
 }
 const visibility=load('../../components/system/use-visible-motion.ts');
 const drawing=load('../../components/system/lumos-drawing.tsx',{'@/lib/system/lumos-sequences':sequences});
 const ground=load('../../components/system/lumos-ground-shadow.tsx',{'@/lib/system/lumos-ground-registration.json':{default:contacts}});
 const component=load('../../components/system/companion.tsx',{'./lumos-drawing':drawing,'./lumos-ground-shadow':ground,'@/lib/system/lumos-sequences':sequences,'@/lib/system/lumos-activities':activities,'./use-lumos-idle-clock':{useLumosIdleClock:()=>idleSeconds},'./use-refuge-images':{useRefugeImages:keys=>({ready:imagesReady&&(actionReady||keys.every(key=>key==='lumos-v2-idle')),failed:actionFailed&&keys.some(key=>key!=='lumos-v2-idle'),srcs:Object.fromEntries(keys.map(key=>[key,refugeAssets[key].src]))})},'./use-visible-motion':visibility,'./use-lumos-theme':{useLumosTheme:(key,quiet)=>({pulse:0,active:false,quiet})}});
 function render(next=props){props=next;cursor=0;output=component.CompanionSprite(props);output.props.ref.current={};while(effects.length)effects.shift()();return output;}
 return {render,hide(value){document.visibilityState=value?'hidden':'visible';events.get('visibilitychange')();return render();},intersect(value){observer.callback([{isIntersecting:value}]);return render();},cleanup(){slots.forEach(x=>x?.cleanup?.());return {observer,events};}};
}

export function expand(node){
 if(Array.isArray(node))return node.flatMap(x=>{const n=expand(x);return Array.isArray(n)?n:[n];}).filter(Boolean);
 if(!node||typeof node!=='object')return node;
 if(typeof node.type==='function')return expand(node.type(node.props));
 if(typeof node.type!=='string')return expand(node.props.children);
 return {...node,props:{...node.props,children:expand([node.props.children].flat())}};
}
export function nodes(node){return !node||typeof node!=='object'?[]:[node,...[node.props?.children].flat().flatMap(nodes)];}
