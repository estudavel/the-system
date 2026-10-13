'use client';
import {useId,useRef,useLayoutEffect,type ReactNode} from 'react';
import {refugeWorldLayout,refugeControlInsets} from '@/lib/system/refuge-scene';
import {Sunrise,Sun,Sunset,Moon,Clock3} from 'lucide-react';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {RadioGroup,RadioGroupItem} from '@/components/ui/radio-group';
import {refugeAtmospheres,refugeLightingOptions,type RefugeLightingMode,type RefugeTimeOfDay} from '@/lib/system/refuge';
import {refugeAssets} from '@/lib/system/refuge-assets';
import {RefugeNightSky} from './refuge-night-sky';
import {RefugeSolarSky} from './refuge-solar-sky';

const lightIcons={auto:Clock3,dawn:Sunrise,day:Sun,dusk:Sunset,night:Moon};
export function FocusPresentationControl({mode,onChange}:{mode:'system'|'refuge';onChange:(mode:'system'|'refuge')=>void}){
 const id=useId();
 return <RadioGroup className="focus-presentation-control" value={mode} aria-label="Apresentação do foco" onValueChange={value=>{if(value==='system'||value==='refuge')onChange(value);}}>{([{id:'system',label:'Sistema'},{id:'refuge',label:'Refúgio'}] as const).map(item=><label className="focus-presentation-choice" data-selected={mode===item.id} htmlFor={`${id}-${item.id}`} key={item.id}><RadioGroupItem id={`${id}-${item.id}`} value={item.id}/><span>{item.label}</span></label>)}</RadioGroup>;
}

export function RefugeLightingControl({mode,phase,onChange}:{mode:RefugeLightingMode;phase:RefugeTimeOfDay;onChange:(mode:RefugeLightingMode)=>void}){
 const Icon=lightIcons[mode];
 return <div className="refuge-lighting-control">
  <span className="refuge-lighting-current"><Icon size={18} aria-hidden="true"/><span>{refugeAtmospheres[phase].label}</span></span>
  <Select value={mode} onValueChange={value=>{if(refugeLightingOptions.some(option=>option.value===value))onChange(value as RefugeLightingMode);}}>
   <SelectTrigger className="refuge-lighting-select" aria-label="Iluminação do refúgio"><SelectValue/></SelectTrigger>
   <SelectContent className="refuge-lighting-menu">{refugeLightingOptions.map(option=><SelectItem value={option.value} key={option.value}>{option.label}</SelectItem>)}</SelectContent>
  </Select>
 </div>;
}

export function RefugeBackdrop({phase='day'}:{phase?:RefugeTimeOfDay}){
 const asset=refugeAssets['refuge-illustrated-wide'],portrait=refugeAssets['refuge-illustrated-tall'];
 return <>
  <div className="refuge-landscape-art" aria-hidden="true"><picture><source media="(max-aspect-ratio: 6/5)" type="image/webp" srcSet={portrait.src}/><img loading="eager" src={asset.src} width={asset.width} height={asset.height} alt="" draggable={false} decoding="async" fetchPriority="high" onLoad={event=>{event.currentTarget.style.visibility='';}} onError={event=>{const image=event.currentTarget;if(image.dataset.fallback){image.style.visibility='hidden';return;}image.dataset.fallback='true';image.parentElement?.querySelectorAll('source').forEach(source=>source.remove());image.src=image.closest('.refuge-landscape')?.getAttribute('data-scene-shape')==='portrait'?portrait.fallback:asset.fallback;}}/></picture>{(phase==='dawn'||phase==='dusk')?<RefugeSolarSky phase={phase}/>:null}<RefugeNightSky/></div>
  <span className="refuge-daylight" aria-hidden="true"/>
  <span className="refuge-theme-light" aria-hidden="true"/>
 </>;
}
export function RefugeEnvironment({phase,children,immersive=false,studying=false}:{phase:RefugeTimeOfDay;children:ReactNode;immersive?:boolean;studying?:boolean}){
 const root=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const element=root.current;if(!element)return;
  const measure=()=>{const {width,height}=element.getBoundingClientRect();if(!width||!height)return;const world=refugeWorldLayout(width,height,refugeControlInsets(element));
   const vars={'world-left':world.left,'world-top':world.top,'world-width':world.width,'world-height':world.height,'actor-size':world.actorSize,'keepsakes-top':world.keepsakesTop,'home-x':world.home.x,'home-y':world.home.y,'plant-entrance-x':world.plantEntrance,'plant-nook-x':world.plantNook,'plant-lake-x':world.plantLake,'discovery-left-x':world.discoveryLeft,'discovery-right-x':world.discoveryRight,'discovery-stone-y':world.discoveryStoneY,'discovery-crystal-y':world.discoveryCrystalY};
   for(const [key,value]of Object.entries(vars))element.style.setProperty(`--${key}`,`${value}px`);
   element.style.setProperty('--world-scale',String(world.scale));element.dataset.sceneReady='true';element.dataset.sceneShape=world.portrait?'portrait':'wide';const source=element.querySelector('picture source');if(source)source.setAttribute('media',world.portrait?'all':'not all');const image=element.querySelector<HTMLImageElement>('picture img');if(image?.dataset?.fallback){const asset=refugeAssets[world.portrait?'refuge-illustrated-tall':'refuge-illustrated-wide'];if(image.getAttribute('src')!==asset.fallback)image.src=asset.fallback;}element.dispatchEvent(new Event('refuge-layout'));
  };
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);observer?.observe(element);for(const selector of ['.refuge-immersive-toolbar','.refuge-immersive-dock','.companion-stage-keepsakes']){const control=element.querySelector(selector);if(control&&typeof control.getBoundingClientRect==='function')observer?.observe(control);}window.addEventListener('resize',measure);measure();return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};
 },[studying]);
 return <div ref={root} className={`refuge-landscape refuge-illustrated ${immersive?'refuge-landscape-immersive':''}`} data-lighting={phase} data-study-focus={studying} role="group" aria-label={`Caverna ilustrada do refúgio — ${refugeAtmospheres[phase].label.toLowerCase()}, margem de terra, lago e cachoeira`}>
  <RefugeBackdrop phase={phase}/>
  {children}
 </div>;
}
