'use client';
import {useId,useEffect} from 'react';
import {Compass,Eye,Check,Gem,Waves,Leaf} from 'lucide-react';
import {RadioGroup,RadioGroupItem} from '@/components/ui/radio-group';
import {useSystem} from '@/lib/system/store';
import {formatDate} from '@/lib/system/model';
import {examineRefugeDiscovery,refugeCaveView,refugeElementView,type RefugeCaveElement} from '@/lib/system/refuge';
import {refugeAssets,type RefugeAsset} from '@/lib/system/refuge-assets';
import {useRefugeImages} from './use-refuge-images';
import {useVisibleMotion} from './use-visible-motion';
import {refugeSceneGeometry} from '@/lib/system/refuge-study-ritual';

type CaveArt='moss'|'blossoms'|'stone'|'inscription'|'crystal';
const caveCrops:Record<CaveArt,[string,number,number,number]>={moss:['bloom',0,620,404],blossoms:['bloom',768,620,404],stone:['discoveries',0,0,545],inscription:['discoveries',768,0,545],crystal:['discoveries',0,550,474]};
export function RefugeCaveArt({kind}:{kind:CaveArt}){
 const [atlas,x,y,height]=caveCrops[kind],crop=useId();
 const key=`refuge-${atlas}-atlas` as RefugeAsset,art=useRefugeImages([key]);
 return <svg className="refuge-cave-art" style={{aspectRatio:`768 / ${height}`}} viewBox={`${x} ${y} 768 ${height}`} overflow="hidden" aria-hidden="true" focusable="false"><defs><clipPath id={crop}><rect x={x} y={y} width={768} height={height}/></clipPath></defs>{art.ready&&<image clipPath={`url(#${crop})`} href={art.srcs[key]} width={1536} height={1024}/>}</svg>;
}
/** Decorative life uses the earned ledger; visibility never advances a story. */
export function RefugeCaveLife({studying=false}:{studying?:boolean}={}){
 const {state}=useSystem(),cave=refugeCaveView(state);
 const {ref,visible}=useVisibleMotion<HTMLDivElement>();
 useEffect(()=>{
  const element=ref.current;if(!element)return;
  const measure=()=>{
   const bounds=element.getBoundingClientRect(),width=element.clientWidth||bounds.width,height=element.clientHeight||bounds.height,geometry=refugeSceneGeometry(width,height,element.closest?.('.refuge-landscape')?.getAttribute('data-scene-shape')==='portrait'||width<height);
   for(const [name,value]of Object.entries({'lake-x':geometry.lake.x,'lake-y':geometry.lake.y,'lake-width':geometry.lakeWidth,'lake-height':geometry.lakeHeight,'fall-x':geometry.waterfall.x,'fall-y':geometry.waterfall.y,'fall-width':geometry.waterfall.width,'fall-height':geometry.waterfall.height,'rune-left-x':geometry.leftRune.x,'rune-left-y':geometry.leftRune.y,'rune-right-x':geometry.rightRune.x,'rune-right-y':geometry.rightRune.y}))element.style.setProperty(`--${name}`,`${value}px`);
  };
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);observer?.observe(element);measure();
  window.addEventListener('resize',measure);return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
 },[ref]);
 return <div ref={ref} className="refuge-cave-life" data-vegetation={cave.vegetation} data-reflection={cave.reflection} data-study-focus={studying} data-motion-visible={visible} data-ambient-motion={!state.preferences.reducedMotion} aria-hidden="true">
  <div className="refuge-waterfall"><div className="refuge-waterfall-current">{[0,1,2,3,4,5].map(i=><span key={i}/>)}</div><span className="refuge-waterfall-foam"/><span className="refuge-waterfall-mist"/></div>
  <span className="refuge-water-reflection"/>
  <div className="refuge-water-ripples">{[0,1,2,3].map(i=><span key={i}/>)}</div>
  <div className="refuge-light-dust">{[0,1,2,3,4].map(i=><span key={i}/>)}</div>
  <div className="refuge-fireflies">{[0,1,2,3].map(i=><span key={i}/>)}</div>
  {cave.revealed&&<><span className="refuge-rune-glimmer refuge-rune-left"/><span className="refuge-rune-glimmer refuge-rune-right"/></>}
  {cave.vegetation!=='resting'&&<><div className="refuge-flora refuge-flora-left"><RefugeCaveArt kind={cave.vegetation==='blossoms'?'blossoms':'moss'}/></div><div className="refuge-flora refuge-flora-right"><RefugeCaveArt kind="moss"/></div></>}
 </div>;
}
export function RefugeDiscoverySpot({onOpen}:{onOpen:(element:RefugeCaveElement,trigger:HTMLButtonElement)=>void}){
 const {state}=useSystem(),cave=refugeCaveView(state);
 if(!cave.revealed)return null;
 return <>{(['stone',...(cave.crystalAvailable?['crystal']:[])] as const).map(element=><button key={element} type="button" className="refuge-discovery-spot" data-discovery={element} data-side={element==='stone'?'left':'right'} onClick={event=>onOpen(element as RefugeCaveElement,event.currentTarget)} aria-label={element==='stone'?'Examinar inscrição na pedra da margem':'Examinar cristal da nascente na margem'}>
  <RefugeCaveArt kind={element==='crystal'?'crystal':'inscription'}/>{element==='crystal'&&<span className="refuge-crystal-glimmer" aria-hidden="true"/>}<span className="refuge-plant-label">{element==='stone'?'Inscrição':'Cristal'}</span>
 </button>)}</>;
}
const caveElements=[{id:'lake',label:'Lago',icon:Waves},{id:'waterfall',label:'Cachoeira',icon:Waves},{id:'moss',label:'Musgo',icon:Leaf},{id:'stone',label:'Pedra',icon:Compass},{id:'crystal',label:'Cristal',icon:Gem}] as const;
const landscapeDetails={lake:'990 440 460 250',waterfall:'1110 130 340 380',moss:'80 320 460 280'} as const;
function RefugeLandscapeDetail({element}:{element:keyof typeof landscapeDetails}){
 const art=useRefugeImages(['refuge-illustrated-wide']);
 return <svg className="refuge-landscape-detail" viewBox={landscapeDetails[element]} aria-hidden="true" focusable="false">{art.ready&&<image href={art.srcs['refuge-illustrated-wide']} width={1536} height={1024}/>}</svg>;
}
export function RefugeCavePanel({element:selectedElement,onSelect,onObserve}:{element:RefugeCaveElement;onSelect:(element:RefugeCaveElement)=>void;onObserve:(text:string,element:RefugeCaveElement)=>void}){
 const {state,update,visitor,requestAccess}=useSystem(),ids=useId(),cave=refugeCaveView(state);
 const element=selectedElement==='crystal'&&!cave.crystalAvailable?'lake':selectedElement,view=refugeElementView(state,element),focused=!!state.activeFocus||!!state.activeDungeon;
 function discover(){
  if(focused||!view.canDiscover)return;
  if(visitor){requestAccess();return;}
  if(element==='stone'||element==='crystal')update(s=>{examineRefugeDiscovery(s,element);},element==='stone'?'A inscrição revelou um novo sinal na nascente.':'O cristal da nascente entrou na história de vocês.');
 }
 return <section className="panel refuge-cave-panel" aria-labelledby={`${ids}-title`}>
  <span className="eyebrow">A CAVERNA VIVA</span><h2 id={`${ids}-title`}>Pequenos lugares para descobrir</h2>
  <RadioGroup className="refuge-cave-choices" value={element} onValueChange={value=>{if(caveElements.some(item=>item.id===value))onSelect(value as RefugeCaveElement);}} aria-label="Elemento da caverna">
   {caveElements.map(item=><label key={item.id} htmlFor={`${ids}-${item.id}`} data-selected={element===item.id} className="refuge-cave-choice"><RadioGroupItem value={item.id} id={`${ids}-${item.id}`} disabled={item.id==='crystal'&&!cave.crystalAvailable}/><item.icon size={17} aria-hidden="true"/><span>{item.label}</span></label>)}
  </RadioGroup>
  <h3>{view.title}</h3>
  {element==='lake'||element==='waterfall'||element==='moss'&&cave.vegetation==='resting'?<div className="refuge-lake-preview"><RefugeLandscapeDetail element={element}/></div>:<div className="refuge-cave-preview"><RefugeCaveArt kind={element==='moss'?(cave.vegetation==='blossoms'?'blossoms':'moss'):element==='stone'?(cave.revealed?'inscription':'stone'):'crystal'}/></div>}
  {element==='stone'&&cave.revealed?<blockquote className="refuge-inscription">“{view.description}”</blockquote>:<p>{view.description}</p>}
  {view.canDiscover&&<button className="btn primary" type="button" disabled={focused} onClick={discover}><Compass size={17} aria-hidden="true"/>{element==='stone'?'Decifrar com Lumos':'Encontrar cristal'}</button>}
  {element==='stone'&&cave.readOn&&<div className="refuge-next-discovery"><p><Check size={16} aria-hidden="true"/>Inscrição examinada em {formatDate(cave.readOn)}.</p><p>Um brilho na margem, perto da água da nascente, aponta para a próxima descoberta.</p><button className="btn secondary" type="button" onClick={()=>onSelect('crystal')}><Gem size={17} aria-hidden="true"/>Procurar na margem</button></div>}
  {element==='crystal'&&cave.crystalOn&&<p className="refuge-discovery-memory"><Check size={16} aria-hidden="true"/>Descoberto em <time dateTime={cave.crystalOn}>{formatDate(cave.crystalOn)}</time>. O cristal permanece no refúgio.</p>}
  <button className="btn secondary" type="button" disabled={focused||!view.available} onClick={()=>onObserve(view.thought,element)}><Eye size={17} aria-hidden="true"/>Observar com Lumos</button>
  {element==='moss'&&cave.weeklyOn&&<p className="refuge-discovery-memory">Uma semana construída · <time dateTime={cave.weeklyOn}>{formatDate(cave.weeklyOn)}</time></p>}
  <p className="muted">Examinar e fazer companhia é gratuito. Pausas preservam a flor, a vegetação e as descobertas.</p>
 </section>;
}
