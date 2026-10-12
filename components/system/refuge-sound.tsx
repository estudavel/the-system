'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {Volume2,VolumeX,Wind,Waves,Droplets,Play,Pause,X} from 'lucide-react';
import {Popover,PopoverTrigger,PopoverContent} from '@/components/ui/popover';
import {createRefugeAmbience,defaultRefugeSoundMix,readRefugeSoundMix,refugeSoundLayers,refugeSoundStorageKey,refugeLegacyVolumeKey,type RefugeAmbience,type RefugeSoundLayer,type RefugeSoundMix} from '@/lib/system/refuge-audio';

const layers=[{id:'wind',name:'Vento',detail:'Ar suave na entrada',icon:Wind},{id:'waterfall',name:'Cachoeira',detail:'Água caindo entre as pedras',icon:Droplets},{id:'lake',name:'Lago',detail:'Ondas suaves e pequenas gotas',icon:Waves}] as const;
export function RefugeSound({visible,focused=false}:{visible:boolean;focused?:boolean}){
 const [playing,setPlaying]=useState(false),[starting,setStarting]=useState(false),[mix,setMix]=useState(defaultRefugeSoundMix),[error,setError]=useState('');
 const engine=useRef<RefugeAmbience|null>(null),intent=useRef(0),mounted=useRef(false),startTimer=useRef<ReturnType<typeof setTimeout>|null>(null),mixRef=useRef(mix),focusRef=useRef(focused),visibleRef=useRef(visible),id=useId();
 focusRef.current=focused;visibleRef.current=visible;
 useEffect(()=>{
  mounted.current=true;
  try{const restored=readRefugeSoundMix(localStorage.getItem(refugeSoundStorageKey),localStorage.getItem(refugeLegacyVolumeKey));mixRef.current=restored;setMix(restored);}catch{}
  return()=>{mounted.current=false;intent.current++;if(startTimer.current)clearTimeout(startTimer.current);engine.current?.dispose();engine.current=null;};
 },[]);
 useEffect(()=>{engine.current?.setMix(mix,focused);},[mix,focused]);
 useEffect(()=>{
  const audio=engine.current;if(!audio||!playing)return;
  const token=++intent.current;
  const update=()=>{
   if(!visible||document.visibilityState==='hidden'){void audio.suspend().catch(()=>{});return;}
   void audio.resume().catch(()=>{if(mounted.current&&intent.current===token){audio.dispose();engine.current=null;setPlaying(false);setError('Toque em ouvir para tentar novamente.');}});
  };
  update();document.addEventListener('visibilitychange',update);
  return()=>{document.removeEventListener('visibilitychange',update);};
 },[playing,visible]);
 function save(next:RefugeSoundMix){mixRef.current=next;setMix(next);engine.current?.setMix(next,focused);try{localStorage.setItem(refugeSoundStorageKey,JSON.stringify(next));}catch{}}
 function stop(){intent.current++;if(startTimer.current)clearTimeout(startTimer.current);startTimer.current=null;engine.current?.dispose();engine.current=null;setPlaying(false);setStarting(false);setError('');}
 function turnOffAll(){
  const previous=mixRef.current,next={...previous,layers:{...previous.layers}};
  for(const layer of refugeSoundLayers)next.layers[layer]={...previous.layers[layer],enabled:false};
  save(next);stop();
 }
 async function start(next=mixRef.current){
  if(engine.current){engine.current.setMix(next,focused);return;}
  if(!refugeSoundLayers.some(layer=>next.layers[layer].enabled))return;
  const token=++intent.current;setError('');setStarting(true);
  try{
   const audio=createRefugeAmbience();engine.current=audio;audio.setMix(next,focused);
   // Resume is called synchronously in the gesture, before awaiting anything.
   const resume=audio.resume();let timer:ReturnType<typeof setTimeout>|undefined;
   try{await Promise.race([resume,new Promise<void>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Audio start timed out')),8000);startTimer.current=timer;})]);}
   finally{if(timer)clearTimeout(timer);if(startTimer.current===timer)startTimer.current=null;}
   if(!mounted.current||intent.current!==token){audio.dispose();return;}
   audio.setMix(mixRef.current,focusRef.current);
   if(!visibleRef.current||document.visibilityState==='hidden')await audio.suspend();
   if(mounted.current&&intent.current===token){setPlaying(true);setStarting(false);}
  }catch{
   if(mounted.current&&intent.current===token){engine.current?.dispose();engine.current=null;setStarting(false);setPlaying(false);setError('O som não iniciou. Toque em ouvir para tentar novamente.');}
  }
 }
 function toggleLayer(layer:RefugeSoundLayer){
  const previous=mixRef.current,next={...previous,layers:{...previous.layers,[layer]:{...previous.layers[layer],enabled:!previous.layers[layer].enabled}}};save(next);
  if(!refugeSoundLayers.some(key=>next.layers[key].enabled))stop();
  else if(next.layers[layer].enabled&&!playing&&!starting)void start(next);
 }
 function changeVolume(value:string,layer?:RefugeSoundLayer){
  const volume=Number(value);if(!Number.isFinite(volume))return;
  const previous=mixRef.current,bounded=Math.max(0,Math.min(100,volume));
  if((layer?previous.layers[layer].volume:previous.volume)===bounded)return;
  save(layer?{...previous,layers:{...previous.layers,[layer]:{...previous.layers[layer],volume:bounded}}}:{...previous,volume:bounded});
 }
 const selected=refugeSoundLayers.filter(layer=>mix.layers[layer].enabled).length;
 return <div className="refuge-sound-control">
  <Popover>
   <PopoverTrigger asChild><button type="button" className="refuge-glass-button" aria-label={`Escolher sons da caverna${playing?`, ${selected} ${selected===1?'som ativo':'sons ativos'}`:''}`}>{playing?<Volume2 size={17} aria-hidden="true"/>:<VolumeX size={17} aria-hidden="true"/>}<span>Sons da caverna</span>{playing&&<i className="refuge-sound-active" aria-hidden="true"/>}</button></PopoverTrigger>
   <PopoverContent className="refuge-sound-panel" align="end" sideOffset={8} collisionPadding={12} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}>
    <header><div><h2 id={`${id}-title`}>Sons da caverna</h2><p id={`${id}-description`}>Escolha os sons para sua companhia.</p></div><button className="refuge-sound-stop" type="button" onClick={turnOffAll} aria-label="Desligar todos os sons"><VolumeX size={17} aria-hidden="true"/></button></header>
    <div className="refuge-sound-layers">{layers.map(layer=><div className="refuge-sound-layer" key={layer.id} data-selected={mix.layers[layer.id].enabled}>
     <button type="button" role="switch" aria-checked={mix.layers[layer.id].enabled} aria-label={layer.name} className="refuge-sound-switch" onClick={()=>toggleLayer(layer.id)}><layer.icon size={20} aria-hidden="true"/><span><strong>{layer.name}</strong><small>{layer.detail}</small></span><i aria-hidden="true"/></button>
     <label className="refuge-sound-level" htmlFor={`${id}-${layer.id}`}><span className="sr-only">Volume de {layer.name.toLowerCase()}</span><input id={`${id}-${layer.id}`} type="range" min="0" max="100" step="5" value={mix.layers[layer.id].volume} aria-valuetext={`${mix.layers[layer.id].volume}%`} disabled={!mix.layers[layer.id].enabled} onInput={event=>changeVolume(event.currentTarget.value,layer.id)} onChange={event=>changeVolume(event.currentTarget.value,layer.id)}/><output htmlFor={`${id}-${layer.id}`}>{mix.layers[layer.id].volume}%</output></label>
    </div>)}</div>
    <label className="refuge-sound-master" htmlFor={`${id}-master`}><span>Volume geral</span><input id={`${id}-master`} type="range" min="0" max="100" step="5" value={mix.volume} aria-valuetext={`${mix.volume}%`} onInput={event=>changeVolume(event.currentTarget.value)} onChange={event=>changeVolume(event.currentTarget.value)}/><output htmlFor={`${id}-master`}>{mix.volume}%</output></label>
    <button type="button" className="refuge-sound-play" disabled={!selected} onClick={()=>playing||starting?stop():void start()}>{starting?<X size={17} aria-hidden="true"/>:playing?<Pause size={17} aria-hidden="true"/>:<Play size={17} aria-hidden="true"/>}{starting?'Cancelar início':playing?'Pausar sons':'Ouvir sons selecionados'}</button>
    <p className="refuge-sound-status" role="status">{error||(!selected?'Toque em um som para começar.':starting?'Preparando seus sons…':playing?(focused?'Sons mais suaves durante o foco.':`${selected} ${selected===1?'som tocando':'sons tocando'}.`):'Sons pausados. Sua combinação está salva.')}</p>
   </PopoverContent>
  </Popover>
 </div>;
}
