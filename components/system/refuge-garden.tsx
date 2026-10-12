'use client';
import {useId,useState} from 'react';
import {Sprout,Check,MapPin,Compass} from 'lucide-react';
import {RadioGroup,RadioGroupItem} from '@/components/ui/radio-group';
import {useSystem} from '@/lib/system/store';
import {formatDate} from '@/lib/system/model';
import {plantRefugeSeed,refugeGrowthView,refugePlantLocations,type RefugePlantStage,type RefugePlantLocation} from '@/lib/system/refuge';
import {Bar} from './common';
import {useRefugeImages} from './use-refuge-images';

const plantCrops={seed:[0,0],planted:[768,0],sprout:[0,512],leaves:[768,512],bud:[0,0],bloom:[768,0]} as const;
export function RefugePlantArt({stage}:{stage:Exclude<RefugePlantStage,'waiting'>}){
 const [x,y]=plantCrops[stage],height=stage==='bud'||stage==='bloom'?610:512,crop=useId();
 const key=stage==='bud'||stage==='bloom'?'refuge-bloom-atlas':'refuge-growth-atlas',art=useRefugeImages([key]);
 // Crop only the original transparent atlas; no plant geometry is drawn in code.
 return <svg className="refuge-plant-art" style={{aspectRatio:`768 / ${height}`}} viewBox={`${x} ${y} 768 ${height}`} overflow="hidden" aria-hidden="true" focusable="false"><defs><clipPath id={crop}><rect x={x} y={y} width={768} height={height}/></clipPath></defs>{art.ready&&<image clipPath={`url(#${crop})`} href={art.srcs[key]} width={1536} height={1024}/>}</svg>;
}
export function RefugePlantSpot({onOpen}:{onOpen:(trigger:HTMLButtonElement)=>void}){
 const {state}=useSystem(),garden=refugeGrowthView(state);
 if(garden.stage==='waiting')return null;
 return <button type="button" className="refuge-plant-spot" data-location={garden.location?.id??'nook'} data-stage={garden.stage} onClick={event=>onOpen(event.currentTarget)} aria-label={garden.stage==='seed'?'Escolher onde plantar a semente do lago':`Observar ${garden.title.toLowerCase()}, ${garden.location?.label.toLowerCase()}`}>
  <RefugePlantArt stage={garden.stage}/>
  {garden.stage==='seed'&&<span className="refuge-seed-marker" aria-hidden="true"><Sprout size={18}/></span>}
 </button>;
}
export function RefugeGardenPanel({onPlanted,onObserve,onExamine}:{onPlanted:()=>void;onObserve:(text:string)=>void;onExamine:()=>void}){
 const {state,update,visitor,requestAccess}=useSystem(),garden=refugeGrowthView(state),ids=useId();
 const [selected,setSelected]=useState<RefugePlantLocation>('lake');
 const focused=!!state.activeFocus||!!state.activeDungeon;
 function plant(){
  if(visitor){requestAccess();return;}
  if(update(s=>plantRefugeSeed(s,selected),'A semente encontrou seu lugar.'))onPlanted();
 }
 return <section className="panel refuge-garden-panel" aria-labelledby={`${ids}-title`}>
  <span className="eyebrow">A PRIMEIRA FLOR</span>
  <h2 id={`${ids}-title`}><Sprout size={19} aria-hidden="true"/>{garden.title}</h2>
  {garden.stage!=='waiting'&&<div className="refuge-garden-preview"><RefugePlantArt stage={garden.stage}/></div>}
  <p>{garden.description}</p>
  {garden.stage==='waiting'?<p className="muted">Continuem a primeira história. O vínculo e as lembranças de vocês seguem guardados.</p>:garden.stage==='seed'?<>
   <RadioGroup className="refuge-plant-choices" value={selected} onValueChange={value=>{if(refugePlantLocations.some(place=>place.id===value))setSelected(value as RefugePlantLocation);}} aria-label="Lugar para plantar a semente" disabled={focused}>
    {refugePlantLocations.map(place=><label className="refuge-plant-choice" htmlFor={`${ids}-${place.id}`} key={place.id} data-selected={selected===place.id}><RadioGroupItem value={place.id} id={`${ids}-${place.id}`}/><span><strong>{place.label}</strong><span>{place.description}</span></span></label>)}
   </RadioGroup>
   <button type="button" className="btn primary" disabled={focused} onClick={plant}><Sprout size={17} aria-hidden="true"/>Plantar aqui</button>
   <p className="muted">Os três lugares permitem o mesmo crescimento. Escolha o que combina com o refúgio de vocês.</p>
  </>:<>
   <p className="refuge-garden-location"><MapPin size={16} aria-hidden="true"/>{garden.location?.label} · plantada em {formatDate(garden.plantedOn!)}</p>
   {garden.target!==null&&<div className="refuge-garden-progress"><div><strong>{garden.days} / {garden.target} dias após o plantio</strong><span>{{planted:'Até o primeiro broto',sprout:'Até as novas folhas',leaves:'Até o botão floral',bud:'Até a primeira flor'}[garden.stage as 'planted'|'sprout'|'leaves'|'bud']}</span></div><Bar value={garden.progress} label="Crescimento da planta"/></div>}
   {garden.stage==='bloom'&&<><p className="refuge-garden-complete"><Check size={17} aria-hidden="true"/>A primeira flor permanece no refúgio de vocês.</p><button type="button" className="btn primary" disabled={focused} onClick={onExamine}><Compass size={17} aria-hidden="true"/>Investigar inscrição</button></>}
   <button type="button" className="btn secondary" disabled={focused} onClick={()=>onObserve(garden.thought)}>Observar com Lumos</button>
   <ol className="refuge-garden-memories" aria-label="Lembranças da planta">
    <li><span>Semente encontrada</span><time dateTime={garden.seedFoundOn!}>{formatDate(garden.seedFoundOn!)}</time></li>
    <li><span>Um lugar para criar raízes</span><time dateTime={garden.plantedOn!}>{formatDate(garden.plantedOn!)}</time></li>
    {garden.sproutedOn&&<li><span>O primeiro broto</span><time dateTime={garden.sproutedOn}>{formatDate(garden.sproutedOn)}</time></li>}
    {garden.leavesOn&&<li><span>Folhas que guardam luz</span><time dateTime={garden.leavesOn}>{formatDate(garden.leavesOn)}</time></li>}
    {garden.buddedOn&&<li><span>Uma promessa entre as folhas</span><time dateTime={garden.buddedOn}>{formatDate(garden.buddedOn)}</time></li>}
    {garden.bloomedOn&&<li><span>A primeira flor de luz</span><time dateTime={garden.bloomedOn}>{formatDate(garden.bloomedOn)}</time></li>}
   </ol>
  </>}
  {garden.stage!=='waiting'&&<p className="refuge-garden-rule">Cada dia com pelo menos 25 minutos de estudo salvo conta uma vez, a partir do dia seguinte ao plantio. Os dias podem ser alternados; pausas preservam a planta e suas lembranças.</p>}
 </section>;
}
