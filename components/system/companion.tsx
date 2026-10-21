'use client';
import {useEffect,useId,useRef,useState,useCallback,type FormEvent,type CSSProperties,type ReactNode} from 'react';
import {Heart,Eye,Volume2,Play,Sparkles,Check,Gem,Sprout,Lamp,LockKeyhole,BookOpen,Leaf,Gift,Compass,ArrowLeft,ArrowRight,PawPrint,X} from 'lucide-react';
import {Sheet,SheetTrigger,SheetContent,SheetHeader,SheetTitle,SheetDescription,SheetClose} from '@/components/ui/sheet';
import {Switch} from '@/components/ui/switch';
import {RadioGroup,RadioGroupItem} from '@/components/ui/radio-group';
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuLabel,DropdownMenuItem} from '@/components/ui/dropdown-menu';
import {useSystem} from '@/lib/system/store';
import {formatDate,today} from '@/lib/system/model';
import {companionView,companionMemories,companionStudy,nameCompanion,companionDailyMinutes,companionKeepsakes,companionDiscoveriesView,type CompanionPose,type CompanionMemoryId} from '@/lib/system/companion';
import {companionHabits,companionRefugeHabits,companionPet,companionMemoryThoughts,companionRitualThought,companionFocusThought,companionGreeting,type CompanionMotion,type CompanionHabit} from '@/lib/system/companion-personality';
import type {Recommendation} from '@/lib/system/engine';
import {Bar,CardTitle} from './common';
import {useVisibleMotion} from './use-visible-motion';
import {useCompanionPresence} from './use-companion-presence';
import {useCompanionThought} from './use-companion-thought';
import {useLumosTheme} from './use-lumos-theme';
import {useRefugeLighting} from './use-refuge-lighting';
import {LumosRefugeActor} from './lumos-refuge-actor';
import {useRefugeStudyRitual} from './use-refuge-study-ritual';
import {RefugeStudyLight} from './refuge-study-light';
import {type LumosActivity,type LumosFacing} from '@/lib/system/lumos-activities';
import {useRefugeImages} from './use-refuge-images';
import {LumosDrawing} from './lumos-drawing';
import {LumosGroundShadow} from './lumos-ground-shadow';
import {lumosFrame,lumosAsset} from '@/lib/system/lumos-sequences';
import {useLumosIdleClock} from './use-lumos-idle-clock';
import {RefugeEnvironment,RefugeLightingControl} from './refuge-environment';
import {RefugeGardenPanel,RefugePlantSpot} from './refuge-garden';
import {RefugeCaveLife,RefugeCavePanel,RefugeDiscoverySpot} from './refuge-cave';
import {RefugeSound} from './refuge-sound';
import {CompanionBetaBadge} from './companion-beta';
import {companionRestAfter,type RefugeRestScene,type RefugeVisitScene} from '@/lib/system/refuge-companion-intentions';
import {refugeGrowthView,refugeRestingSpots,setRefugeRestingSpot,type RefugeCaveElement,type RefugeRestingSpot,type RefugeTimeOfDay} from '@/lib/system/refuge';

// Environmental light is independent from the optional decorative glow.
const lumosAmbientLight={day:[1,1,1],dawn:[.9,.88,.86],dusk:[.78,.7,.68],night:[.36,.42,.54]} satisfies Record<RefugeTimeOfDay,number[]>;
const keepsakeIcons={sprout:Sprout,gem:Gem,lamp:Lamp,sparkles:Sparkles,leaf:Leaf,rune:Compass};
type RefugeReaction={motion:CompanionMotion;text:string;object?:CompanionMemoryId|null;scene?:RefugeVisitScene;durationMs?:number};
function KeepsakeIcon({icon,size=23}:{icon:keyof typeof keepsakeIcons;size?:number}){const Icon=keepsakeIcons[icon];return <Icon size={size} aria-hidden="true"/>;}
function CompanionThought({text,announce=false}:{text:string;announce?:boolean}){
 return <p className="companion-thought" role="status" aria-live={announce?'polite':'off'} aria-atomic="true"><span>{text}</span><span className="companion-thought-trail" aria-hidden="true"><i/><i/></span></p>;
}

export function CompanionSprite({pose='idle',quiet=false,className='',label='Lumos, criatura de luz',motion='rest',motionId=0,giftIcon='gem',themeKey='',activity,activityFrame=0,facing='left',activityPhase='enjoy',activityAmount,activitySeconds=0,walking=false,walkingAmount=1,gait=0,stretchAmount,grounded=false,lighting='day'}:{pose?:CompanionPose;quiet?:boolean;className?:string;label?:string;motion?:CompanionMotion;motionId?:number|string;giftIcon?:keyof typeof keepsakeIcons;themeKey?:string;activity?:LumosActivity;activityFrame?:number;facing?:LumosFacing;activityPhase?:string;activityAmount?:number;activitySeconds?:number;walking?:boolean;walkingAmount?:number;gait?:number;stretchAmount?:number;grounded?:boolean;lighting?:RefugeTimeOfDay}){
 const {ref,visible}=useVisibleMotion<HTMLSpanElement>();
 const art=useRefugeImages([lumosAsset('idle')]);
 const theme=useLumosTheme(themeKey,quiet||pose==='sleeping',visible);
 const tint=`lumos-tint-${useId()}`;
 const ambient=`lumos-ambient-${tint}`,[red,green,blue]=lumosAmbientLight[lighting];
 const moment=theme.quiet?'rest':theme.active&&motion==='rest'?'sprout':motion;
 const motionKey=theme.active&&motion==='rest'?`theme-${theme.pulse}`:motionId;
 const physicalActivity=activity??(pose==='sleeping'?'nap':undefined);
 const clock=useLumosIdleClock(visible&&art.ready&&!theme.quiet&&!physicalActivity&&!walking,motionKey);
 const selected=lumosFrame({activity:physicalActivity,amount:activityAmount??(pose==='sleeping'?1:activity?activityFrame/7:0),seconds:physicalActivity?activitySeconds:clock,walking,walkingAmount,gait,stretch:stretchAmount??(activityPhase==='stretch'?1:0),quiet:theme.quiet,motion:moment});
 const actionArt=useRefugeImages([selected.asset]);
 const drawing=actionArt.ready?selected:lumosFrame({quiet:true});
 const src=actionArt.ready?actionArt.srcs[selected.asset]:art.srcs[lumosAsset('idle')];
 const loading=(!art.ready&&!art.failed)||(!actionArt.ready&&!actionArt.failed);
 return <span ref={ref} role="img" aria-label={label} aria-busy={loading} data-art-state={art.ready?'ready':art.failed?'unavailable':'loading'} data-action-ready={actionArt.ready} className={`companion-sprite ${theme.quiet?'is-quiet':''} ${className}`} data-pose={pose} data-moment={moment} data-theme-pulse={theme.active} data-motion-visible={visible} data-activity={activity} data-activity-phase={activityPhase} data-activity-frame={activity?activityFrame:undefined} data-facing={facing} data-walking={walking&&!theme.quiet} data-model="whole" data-lighting={lighting}>
  {art.ready?<svg aria-hidden="true" focusable="false" className="companion-puppet" viewBox="0 0 256 256">
   <defs>
    <filter id={tint} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
     <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -2 1 1 0 0" result="cyanDetails"/>
     <feComposite in="cyanDetails" in2="SourceAlpha" operator="in" result="detailMask"/>
     <feFlood floodColor="var(--primary)" className="lumos-theme-color" result="themeColor"/>
     <feColorMatrix in="SourceGraphic" type="saturate" values="0" result="shading"/>
     <feBlend in="shading" in2="themeColor" mode="multiply" result="tintedShading"/>
     <feComposite in="tintedShading" in2="detailMask" operator="in" result="themedDetails"/>
     <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="themedDetails"/></feMerge>
    </filter>
    <filter id={ambient} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
     <feComponentTransfer><feFuncR type="linear" slope={red}/><feFuncG type="linear" slope={green}/><feFuncB type="linear" slope={blue}/><feFuncA type="identity"/></feComponentTransfer>
    </filter>
   </defs>
   {grounded&&<LumosGroundShadow sequence={drawing.sequence} index={drawing.index} facing={facing}/>}
   <g className="lumos-ambient" filter={lighting==='day'?undefined:`url(#${ambient})`} style={{'--lumos-ambient':lighting==='day'?'none':`url(#${ambient})`} as CSSProperties}>
   <g className="lumos-colorized" filter={`url(#${tint})`} style={{'--lumos-tint':`url(#${tint})`} as CSSProperties}>
   <LumosDrawing src={src!} {...drawing} facing={facing} motionKey={motionKey}/>
   </g>
   </g>
  </svg>:<span className="lumos-art-placeholder" aria-hidden="true"><Sparkles size={24}/></span>}
  {art.ready&&pose!=='sleeping'&&!activity&&<span key={motionKey} className="lumos-crystal-light" aria-hidden="true"/>}
  {motion==='gift'&&pose!=='sleeping'&&!activity&&<span key={`light-${motionId}`} className="lumos-gift-light" aria-hidden="true"/>}
  {motion==='gift'&&pose!=='sleeping'&&!activity&&<span key={motionId} className="companion-carried-keepsake" aria-hidden="true"><KeepsakeIcon icon={giftIcon} size={20}/></span>}
 </span>;
}
export function CompanionRefugeCard({navigate}:{navigate:(id:string)=>void}){
 const {state,ready,companionEnabled}=useSystem();
 const heading=useId();
 if(!ready||!companionEnabled)return null;
 const v=companionView(state);
 return <aside className="panel refuge-card" aria-labelledby={heading}>
  <CardTitle icon={PawPrint} title="Seu refúgio" titleId={heading} aside={<CompanionBetaBadge/>}/>
  <div className="refuge-card-summary">
   <div className="refuge-card-portrait" aria-hidden="true"><CompanionSprite quiet pose={v.focused?'sleeping':'idle'} label={v.name} themeKey={`${state.preferences.primary}:${state.preferences.secondary}`}/></div>
   <div className="refuge-card-copy"><p className="refuge-card-name">{v.name}</p><span className="refuge-card-bond"><Heart size={13} aria-hidden="true"/>{v.bond}</span></div>
  </div>
  <button type="button" className="btn secondary refuge-card-enter" onClick={()=>navigate('companion')}>Visitar refúgio<ArrowRight size={15} aria-hidden="true"/></button>
 </aside>;
}
export function CompanionThemePreview(){
 const {state,companionEnabled}=useSystem();
 if(!companionEnabled)return null;
 const v=companionView(state);
 return <aside className="companion-theme-preview companion-scene" data-quiet={state.preferences.reducedMotion||v.focused}>
  <CompanionThought text="Minha luz acompanha as suas cores. Qual vamos experimentar?"/>
  <CompanionSprite themeKey={`${state.preferences.primary}:${state.preferences.secondary}`} quiet={state.preferences.reducedMotion||v.focused} pose={v.focused?'sleeping':'idle'} label={v.name}/>
  <strong>{v.name}</strong>
 </aside>;
}
export function CompanionFocus({refuge=false,lighting='day'}:{refuge?:boolean;lighting?:RefugeTimeOfDay}){
 const {state,companionEnabled}=useSystem();if(!companionEnabled||state.companion?.visibleInFocus===false)return null;
 return <div className={`companion-focus ${refuge?'refuge-focus-companion':''}`} style={refuge?{'--primary':state.preferences.primary} as CSSProperties:undefined}>{refuge?<span className="sr-only">{companionFocusThought}</span>:<CompanionThought text={companionFocusThought}/>}<CompanionSprite lighting={lighting} themeKey={`${state.preferences.primary}:${state.preferences.secondary}`} pose="sleeping" activity={refuge?'nap':undefined} activityAmount={1} quiet label="Sua companheira está dormindo"/></div>;
}
export function CompanionSessionReaction({seconds=0}:{seconds?:number}){
 const {state,companionEnabled,companionMoment}=useSystem();const v=companionView(state),c=state.companion;
 const {ref,visible}=useVisibleMotion<HTMLElement>();
 const savedMemory=useRef(companionMoment?.memoryId??null);
 if(!companionEnabled||!c)return null;
 const fresh=savedMemory.current?c.memories.find(m=>m.id===savedMemory.current):null;
 const present=fresh&&['gift','leaf','stone','rune'].includes(fresh.id);
 const text=fresh?companionMemoryThoughts[fresh.id]:companionRitualThought;
 return <aside ref={ref} className={`companion-session companion-scene ${seconds>0?'has-ritual':''}`} data-motion-visible={visible} data-quiet={state.preferences.reducedMotion||v.focused}><CompanionThought text={text}/><div className="companion-session-creature"><CompanionSprite themeKey={`${state.preferences.primary}:${state.preferences.secondary}`} pose="celebrating" quiet={state.preferences.reducedMotion||v.focused} motion={present?'gift':'ritual'} giftIcon={fresh?.id==='leaf'?'leaf':fresh?.id==='rune'?'rune':'gem'} label={v.name}/>{seconds>0&&<span className="refuge-study-light" aria-hidden="true"><Sparkles size={16}/></span>}</div><div><strong>{present?'Ela trouxe uma lembrança':fresh?companionMemories[fresh.id].title:'Uma luz para o refúgio'}</strong></div></aside>;
}
export function CompanionRefuge({start,navigate,focusContent,savedContent}:{start:(r:Recommendation)=>void;navigate:(id:string)=>void;focusContent?:ReactNode;savedContent?:ReactNode}){
 const {state,update,visitor,requestAccess,ready,storageKey,companionMoment}=useSystem(),v=companionView(state),c=state.companion;
 const studying=!!focusContent,hasSavedResult=!!savedContent;
 const [interaction,setInteraction]=useState<(RefugeReaction&{serial:number})|null>(null),[naming,setNaming]=useState(false),[error,setError]=useState('');
 const [observation,setObservation]=useState<{serial:number;text:string}|null>(null);
 const [placedKeepsake,setPlacedKeepsake]=useState<CompanionMemoryId|null>(null);
 const [place,setPlace]=useState<'home'|'nook'|'passage'|'archive'>('home');
 const [restingScene,setRestingScene]=useState<RefugeRestScene|null>(null);
 const [interactionsOpen,setInteractionsOpen]=useState(false);
 const interactionTrigger=useRef<HTMLButtonElement|null>(null),interactionOrigin=useRef<HTMLButtonElement|null>(null),afterInteractionClose=useRef<(()=>void)|null>(null);
 function openInteractions(button:HTMLButtonElement){if(v.focused)return;interactionOrigin.current=button;setInteractionsOpen(true);}
 function selectInteraction(kind:'pet'|'call'|'watch'){afterInteractionClose.current=()=>react(kind);setInteractionsOpen(false);}
 // The refuge owns visibility. The stationary home marker must not pause an
 // actor that has walked elsewhere in the visible landscape.
 const actor=useRef<HTMLDivElement|null>(null);
 const restingChoiceId=useId();
 const [detailsOpen,setDetailsOpen]=useState(false);
 const [caveElement,setCaveElement]=useState<RefugeCaveElement>('lake');
 const garden=refugeGrowthView(state),gardenHeading=useRef<HTMLDivElement|null>(null),caveHeading=useRef<HTMLDivElement|null>(null),gardenTrigger=useRef<HTMLButtonElement|null>(null),openPanel=useRef<'garden'|'cave'|null>(null),lastGardenStage=useRef(garden.stage);
 function showGarden(trigger:HTMLButtonElement){gardenTrigger.current=trigger;openPanel.current='garden';setDetailsOpen(true);}
 function showCave(element:RefugeCaveElement,trigger?:HTMLButtonElement){
  setCaveElement(element);if(trigger)gardenTrigger.current=trigger;
  if(detailsOpen){openPanel.current=null;caveHeading.current?.focus();}
  else {openPanel.current='cave';setDetailsOpen(true);}
 }
 const afterDetailsClose=useRef<(()=>void)|null>(null);
 const studyButton=useRef<HTMLButtonElement|null>(null),savedResult=useRef<HTMLElement|null>(null),wasInFocus=useRef(false),wasSaved=useRef(hasSavedResult);
 useEffect(()=>{if(wasInFocus.current&&!studying)(hasSavedResult?savedResult.current:studyButton.current)?.focus({preventScroll:true});else if(wasSaved.current&&!hasSavedResult)studyButton.current?.focus({preventScroll:true});wasInFocus.current=studying;wasSaved.current=hasSavedResult;},[studying,hasSavedResult]);
 function studyTogether(){
  const recommendation=companionStudy(state);
  if(detailsOpen){afterDetailsClose.current=()=>start(recommendation);setDetailsOpen(false);}
  else start(recommendation);
 }
 const lightingMode=state.preferences.refugeLighting??'auto',lighting=useRefugeLighting(lightingMode);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null),turn=useRef(0),petTurn=useRef(0),observations=useRef(0);
 const refugeHabits=companionRefugeHabits(state);
 const presence=useCompanionPresence({identity:`${storageKey}:${c?.metOn}:${today()}`,surface:'refuge',enabled:ready,focused:v.focused,reducedMotion:state.preferences.reducedMotion,habits:refugeHabits,phase:lighting,replySerial:observation?.serial??interaction?.serial,interacting:!!interaction||!!companionMoment||place!=='home',paused:detailsOpen||interactionsOpen,restingPlace:restingScene});
 const ritual=useRefugeStudyRitual({identity:`${storageKey}:${c?.metOn}`,focusId:state.activeFocus?.id??null,studying,momentId:companionMoment?.id??null,visible:presence.visible,reducedMotion:state.preferences.reducedMotion,interrupted:detailsOpen||!!state.activeDungeon});
 useEffect(()=>{if(place!=='home'||!presence.visible){setInteraction(null);if(timer.current)clearTimeout(timer.current);}},[place,presence.visible]);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 useEffect(()=>{if(!observation)return;const finish=setTimeout(()=>setObservation(null),5500);return()=>clearTimeout(finish);},[observation?.serial]);
 useEffect(()=>{if(detailsOpen||interactionsOpen||v.focused||!presence.visible)setObservation(null);},[detailsOpen,interactionsOpen,v.focused,presence.visible]);
 useEffect(()=>{setInteraction(null);setPlace('home');if(timer.current)clearTimeout(timer.current);petTurn.current=0;observations.current=0;},[c?.metOn,v.focused]);
 useEffect(()=>{setRestingScene(null);},[c?.metOn,v.focused,c?.refuge?.restingSpot,place]);
 useEffect(()=>{if(v.focused||!presence.visible){setInteractionsOpen(false);afterInteractionClose.current=null;}},[v.focused,presence.visible]);
 useEffect(()=>setPlacedKeepsake(null),[c?.metOn]);
 const respond=useCallback((value:RefugeReaction)=>{
  setObservation(null);
  setInteraction({...value,serial:++turn.current});
  if(timer.current)clearTimeout(timer.current);if(!value.scene)timer.current=setTimeout(()=>setInteraction(null),value.durationMs??6500);
 },[]);
 useEffect(()=>{const previous=lastGardenStage.current;lastGardenStage.current=garden.stage;if(previous!==garden.stage&&!v.focused&&['sprout','leaves','bud','bloom'].includes(garden.stage))respond({motion:'sprout',text:garden.thought});},[garden.stage,garden.thought,v.focused,respond]);
 function react(kind:'pet'|'call'|'watch',side:'left'|'right'='left'){
  if(v.focused)return;
  if(kind==='pet')respond(companionPet(petTurn.current++,side));
  else if(kind==='call'){setPlace('home');respond({motion:'greeting',text:'Vou ficar pertinho de você.',scene:'call',durationMs:12000});}
  else {
   // Watching must not restart an existing physical gesture or its walking path.
   if(!interaction?.scene&&!presence.habit?.scene&&!companionMoment&&!ritual.kind){
    const visits=refugeHabits.filter(h=>h.scene==='water'||h.scene==='plant'||h.scene==='stone');
    const visit=visits[observations.current++%visits.length];
    if(visit){setPlace('home');respond(visit);return;}
   }
   const text=interaction?.text??presence.habit?.text??['Gosto desse silêncio.','Vou ficar por aqui.','Estou ouvindo a água.'][observations.current++%3];setObservation({serial:++turn.current,text});
  }
 }
 function observeWithLumos(scene:CompanionHabit['scene'],text:string){
  if(v.focused)return;
  const habit=refugeHabits.find(h=>h.scene===scene)??refugeHabits.find(h=>h.scene==='water');
  if(!habit)return;
  setDetailsOpen(false);setPlace('home');respond({...habit,text});
 }
 function submitName(event:FormEvent<HTMLFormElement>){event.preventDefault();setError('');const name=String(new FormData(event.currentTarget).get('name')??'');if(update(s=>nameCompanion(s,name),'Nome da companheira salvo.'))setNaming(false);else setError('Escolha um nome com até 32 caracteres.');}
 const memories=c?.memories??[],has=(id:string)=>memories.some(x=>x.id===id);
 const artifacts=companionKeepsakes,discoveries=companionDiscoveriesView(c);
 const momentGift=companionMoment?.memoryId&&['gift','leaf','stone','rune'].includes(companionMoment.memoryId);
 const motion=v.focused?'rest':interaction?.motion??(companionMoment?(momentGift?'gift':'ritual'):presence.greeting?'greeting':presence.intent?'listen':presence.habit?.motion??'rest');
 const activeObject=interaction?.object??companionMoment?.memoryId??presence.habit?.object;
 const activeKeepsake=artifacts.find(a=>a.id===activeObject);
 const physicalScene=v.focused||companionMoment||ritual.kind||place!=='home'?null:interaction?.scene??(!presence.greeting?presence.habit?.scene:null)??null;
 const activity:LumosActivity|null=physicalScene==='plant'?'sniff':physicalScene==='water'?'drink':physicalScene==='sleep'?'nap':physicalScene==='sit'||physicalScene==='stone'||physicalScene==='call'?'sit':null;
 const activityDuration=interaction?.durationMs??presence.habit?.durationMs??14000;
 useEffect(()=>{if(!interaction?.scene||!presence.quiet)return;const finish=setTimeout(()=>setInteraction(null),interaction.durationMs??14000);return()=>clearTimeout(finish);},[interaction?.serial,presence.quiet]);
 const landedKeepsake=artifacts.find(a=>a.id===placedKeepsake&&has(a.id));
 useEffect(()=>{
  if(physicalScene!=='present'||!activeKeepsake||!presence.visible||v.focused)return;
  if(presence.quiet){setPlacedKeepsake(activeKeepsake.id);return;}
  const delivery=setTimeout(()=>setPlacedKeepsake(activeKeepsake.id),4000);
  return()=>clearTimeout(delivery);
 },[physicalScene,activeKeepsake?.id,presence.visible,presence.quiet,v.focused,interaction?.serial]);
 const restingSpot=place==='home'?c?.refuge?.restingSpot??'home':'home';
 const sceneLabels={plant:garden.stage==='bloom'?'Cheirar a flor':'Examinar a planta',water:'Beber no lago',present:'Levar uma lembrança',sleep:'Deitar e cochilar',stone:'Sentar perto da pedra',sit:'Sentar um pouquinho'};
 const travelPose=v.focused?'sleeping':v.pose;
 const placeTitle=discoveries.find(d=>d.id===place)?.title??'Refúgio';
 const bondPercent=v.target?Math.min(100,v.days/v.target*100):100;
 const thoughtEvent=v.focused||detailsOpen||interactionsOpen?null:observation?{id:`observation-${observation.serial}`,text:observation.text}:interaction?{id:`reply-${interaction.serial}`,text:interaction.text}:companionMoment?{id:`moment-${companionMoment.id}`,text:companionMoment.memoryId?companionMemoryThoughts[companionMoment.memoryId]:companionRitualThought}:presence.greeting?{id:`greeting-${c?.metOn}`,text:companionGreeting(v.returning)}:presence.habitSpeaks&&presence.habit?{id:`habit-${presence.habitSerial}`,text:presence.habit.text}:null;
 const thoughtText=useCompanionThought(thoughtEvent?.id??null,thoughtEvent?.text??null,presence.visible);
 const thought=thoughtText?<CompanionThought announce={!!interaction||!!observation||!!companionMoment} text={thoughtText}/>:null;
 const creature=<div ref={actor} className="refuge-actor-origin" data-study-ritual={ritual.kind??undefined} data-ritual-phase={ritual.phase}>
  <LumosRefugeActor Sprite={CompanionSprite} lighting={lighting} thought={thought} root={presence.ref} origin={actor} stage={garden.stage} location={garden.location?.id} spot={restingSpot} place={place} activity={activity} scene={physicalScene} restingScene={restingScene} stayAfterVisit serial={interaction?.serial??`auto-${presence.habitSerial??0}`} duration={activityDuration} visible={presence.visible&&!detailsOpen&&!interactionsOpen} quiet={presence.reduced??state.preferences.reducedMotion} focused={v.focused} ritual={ritual} onPet={side=>react('pet',side)} onInteract={openInteractions} interactionOpen={interactionsOpen} onComplete={()=>{if(!physicalScene)return;setRestingScene(previous=>companionRestAfter(physicalScene,previous));if(interaction?.scene)setInteraction(null);else presence.finishHabit?.(presence.habitSerial);}} themeKey={`${state.preferences.primary}:${state.preferences.secondary}`} pose={travelPose} motion={motion} motionId={interaction?.serial??companionMoment?.id??(presence.intent?`intent-${presence.habitSerial+1}`:undefined)} giftIcon={activeKeepsake?.icon} label={v.name}/>
  {(physicalScene==='present'?activeKeepsake:landedKeepsake)&&<span className="refuge-placed-keepsake" data-delivering={physicalScene==='present'} aria-hidden="true"><KeepsakeIcon icon={(physicalScene==='present'?activeKeepsake:landedKeepsake)!.icon} size={24}/></span>}
  <span className="refuge-wandering-spark" aria-hidden="true"><Sparkles size={17}/></span>
 </div>;
 return <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
  <div ref={presence.ref} className={`refuge-immersive companion-scene ${has('sprout')?'has-sprout':''} ${has('lantern')?'has-lantern':''} ${has('harmony')?'has-harmony':''} ${motion==='spark'?'has-spark':''} ${companionMoment?'has-ritual':''}`} data-place={place} data-motion-visible={presence.visible} data-quiet={ritual.quiet} data-study-focus={studying} data-study-ritual={ritual.kind??undefined}>
   <RefugeEnvironment phase={lighting} immersive studying={studying}>
    <RefugeCaveLife studying={studying}/>
    {!studying&&<header className="refuge-immersive-toolbar">
     <button type="button" className="refuge-glass-button refuge-exit" onClick={()=>navigate('hub')}><ArrowLeft size={18} aria-hidden="true"/><span>Voltar ao Sistema</span></button>
     <div className="refuge-immersive-title"><span>SEU REFÚGIO</span><h1>{v.name}</h1><CompanionBetaBadge/></div>
     <SheetTrigger asChild><button type="button" className="refuge-glass-button refuge-details-trigger"><BookOpen size={18} aria-hidden="true"/><span>História e refúgio</span></button></SheetTrigger>
    </header>}
    <div className="refuge-immersive-presence" inert={studying} aria-hidden={studying?true:undefined} data-focus-companion={c?.visibleInFocus!==false}>
     {place!=='home'&&<div className="refuge-recanto"><span><Compass size={16} aria-hidden="true"/>{placeTitle}</span><button type="button" className="refuge-glass-button" onClick={()=>{setPlace('home');setInteraction(null);}}>Voltar à caverna</button></div>}
     <div className="refuge-living-ground">{creature}{place==='home'&&<><RefugePlantSpot onOpen={showGarden}/><RefugeDiscoverySpot onOpen={showCave}/></>}</div>
     <div className="companion-stage-keepsakes" aria-label="Objetos do refúgio">{artifacts.filter(x=>has(x.id)).map(x=><span key={x.id} className={activeObject===x.id?'is-observed':''} title={x.name}><KeepsakeIcon icon={x.icon}/><span className="sr-only">{x.name}</span></span>)}</div>
    </div>
    {!studying&&<footer ref={savedResult} tabIndex={hasSavedResult?-1:undefined} className="refuge-immersive-dock" data-saved-result={hasSavedResult}>
     {savedContent??<>
     <button ref={studyButton} type="button" className="refuge-glass-button refuge-study-button" onClick={studyTogether}><Play size={17} aria-hidden="true"/>{v.focused?'Retomar estudo':'Estudar juntos'}</button>
     <DropdownMenu open={interactionsOpen} onOpenChange={setInteractionsOpen}>
      <DropdownMenuTrigger asChild><button ref={interactionTrigger} type="button" className="refuge-glass-button refuge-interaction-trigger" disabled={v.focused} aria-label={`Interações de ${v.name}`} onPointerDown={()=>{interactionOrigin.current=null;}}><PawPrint size={17} aria-hidden="true"/>Interagir</button></DropdownMenuTrigger>
      <DropdownMenuContent className="refuge-interaction-menu" side="top" align="center" sideOffset={10} collisionPadding={12} aria-label={`Interações de ${v.name}`} onCloseAutoFocus={event=>{const action=afterInteractionClose.current,origin=interactionOrigin.current;afterInteractionClose.current=null;interactionOrigin.current=null;if(action){event.preventDefault();(origin?.isConnected?origin:interactionTrigger.current)?.focus({preventScroll:true});action();}else if(origin?.isConnected){event.preventDefault();origin.focus({preventScroll:true});}}}>
       <DropdownMenuLabel>{v.name}</DropdownMenuLabel>
       <DropdownMenuItem onSelect={()=>selectInteraction('pet')}><Heart aria-hidden="true"/><span>Carinho</span></DropdownMenuItem>
       <DropdownMenuItem onSelect={()=>selectInteraction('call')}><Volume2 aria-hidden="true"/><span>Chamar<small>Venha ficar perto de mim</small></span></DropdownMenuItem>
       <DropdownMenuItem onSelect={()=>selectInteraction('watch')}><Eye aria-hidden="true"/><span>Observar</span></DropdownMenuItem>
      </DropdownMenuContent>
     </DropdownMenu>
     <button type="button" className="refuge-glass-button refuge-examine-button" onClick={event=>showCave('lake',event.currentTarget)}><Compass size={17} aria-hidden="true"/>Examinar caverna</button>
     <RefugeLightingControl mode={lightingMode} phase={lighting} onChange={value=>update(s=>{s.preferences.refugeLighting=value;})}/>
     </>}
    </footer>}
    <div className="refuge-sound-position"><RefugeSound visible={presence.visible} focused={studying}/></div>
    {focusContent}
    {ritual.kind==='saved'&&<RefugeStudyLight key={ritual.id} scene={presence.ref} actor={actor} planted={!['waiting','seed'].includes(garden.stage)} visible={presence.visible}/>}
   </RefugeEnvironment>
  </div>
  <SheetContent className="refuge-details-sheet" data-lighting={lighting} showCloseButton={false} onOpenAutoFocus={event=>{const panel=openPanel.current;openPanel.current=null;if(panel){event.preventDefault();(panel==='garden'?gardenHeading:caveHeading).current?.focus();}}} onCloseAutoFocus={event=>{const action=afterDetailsClose.current,trigger=gardenTrigger.current;gardenTrigger.current=null;openPanel.current=null;if(action){event.preventDefault();afterDetailsClose.current=null;action();}else if(trigger?.isConnected){event.preventDefault();trigger.focus({preventScroll:true});}}}>
   <SheetHeader><SheetTitle>História de {v.name}</SheetTitle><SheetDescription>Vínculo, caminhos, presentes e memórias do refúgio.</SheetDescription></SheetHeader>
   <SheetClose asChild><button type="button" className="refuge-glass-button refuge-details-close"><X size={18} aria-hidden="true"/>Fechar painel</button></SheetClose>
   <div className="refuge-details-body">
    <div ref={gardenHeading} tabIndex={-1} className="refuge-garden-focus"><RefugeGardenPanel onExamine={()=>showCave('stone')} onPlanted={()=>{setDetailsOpen(false);respond({motion:'sprout',text:'Prontinho! Nossa sementinha já tem um lugar. Vou cuidar desse cantinho com você.'});}} onObserve={text=>observeWithLumos('plant',text)}/></div>
    <div ref={caveHeading} tabIndex={-1} className="refuge-garden-focus"><RefugeCavePanel element={caveElement} onSelect={setCaveElement} onObserve={(text,element)=>observeWithLumos(element==='lake'||element==='waterfall'?'water':'stone',text)}/></div>
    <section className="panel refuge-habits-panel"><h2>Pequenos hábitos</h2><div className="button-row">{refugeHabits.filter(h=>h.scene).map(habit=><button key={habit.scene} type="button" className="btn secondary" disabled={v.focused} onClick={()=>{setDetailsOpen(false);respond(habit);}}>{sceneLabels[habit.scene!]}</button>)}</div>{c?.refuge&&<><h3>Um cantinho para se acomodar</h3><RadioGroup value={restingSpot} aria-label="Cantinho de descanso de Lumos" disabled={v.focused} className="refuge-resting-choices" onValueChange={value=>{if(visitor){requestAccess();return;}if(update(s=>setRefugeRestingSpot(s,value as RefugeRestingSpot),'Cantinho de Lumos salvo.')){setDetailsOpen(false);respond({motion:'nuzzle',text:'Gostei desse cantinho. Vou me acomodar aqui perto de você.'});}}}>{refugeRestingSpots.map(spot=><label key={spot.id} className="refuge-cave-choice" htmlFor={`${restingChoiceId}-${spot.id}`}><RadioGroupItem id={`${restingChoiceId}-${spot.id}`} value={spot.id} disabled={spot.id==='plant'&&!garden.plantedOn}/><span>{spot.label}</span></label>)}</RadioGroup></>}</section>
    <section className="panel companion-refuge-main" aria-label="Seu vínculo com a companheira">
     <div className="companion-refuge-heading"><div><span className="eyebrow">CRIATURA DE LUZ</span><h2>{v.name}</h2></div><span className="tag">{v.bond}</span></div>
    <div className="companion-bond"><div><strong>{v.days} {v.days===1?'dia de estudo juntos':'dias de estudo juntos'}</strong><span>{v.target?`${v.days} / ${v.target} para o próximo vínculo`:'Sintonia alcançada'}</span></div><Bar value={bondPercent} label="Progresso do vínculo"/><p>Os dias podem ser alternados. Suas lembranças permanecem quando você faz uma pausa.</p></div>
    <div className="companion-name">
     {naming?<form className="form-stack" onSubmit={submitName}><label className="field">Nome da companheira<input name="name" maxLength={32} required defaultValue={c?.name??''} placeholder="Como você quer chamá-la?" autoComplete="off"/></label>{error&&<p role="alert">{error}</p>}<div className="button-row"><button className="btn secondary" type="submit">Salvar nome</button><button className="btn ghost" type="button" onClick={()=>setNaming(false)}>Agora não</button></div></form>:<button className="text-link" type="button" onClick={()=>visitor?requestAccess():setNaming(true)}>{c?.name?'Mudar nome':'Dar um nome'}</button>}
    </div>
   </section>
   <div className="companion-refuge-side">
    <section className="panel companion-story"><span className="eyebrow">PRIMEIRA HISTÓRIA</span><h2>A semente do refúgio</h2><p>{v.chapter===0?companionMemories.encounter.description:companionMemories[(['light','seed','trust','sprout','gift'] as const)[v.chapter-1]].description}</p><div className="companion-chapters" aria-label={`${v.chapter} de 5 capítulos descobertos`}>{Array.from({length:5},(_,i)=><span key={i} className={i<v.chapter?'is-discovered':''}>{i<v.chapter?<Check size={14} aria-hidden="true"/>:i+1}</span>)}</div><strong>{v.chapter} / 5 descobertas</strong>{v.next&&<p className="companion-next">Próxima descoberta: <span>{companionMemories[v.next].title}</span></p>}<p className="muted">Ao somar {companionDailyMinutes} minutos de estudo salvo no dia, vocês avançam um encontro. Várias sessões no mesmo dia contam juntas e abrem um capítulo.</p>
     {c?.studyDays.includes(today())?<p className="companion-today"><Check size={16}/>O encontro de hoje já faz parte da história.</p>:<p className="companion-today">{Math.min(companionDailyMinutes,v.todayMinutes).toLocaleString('pt-BR',{maximumFractionDigits:1})} / {companionDailyMinutes} min juntos hoje</p>}
     <button type="button" className="btn primary" onClick={studyTogether}><Play size={16}/>{v.focused?'Retomar estudo':v.returning?'Retomar com um pequeno passo':'Estudar juntos'}</button><button type="button" className="text-link" onClick={()=>navigate('agent')}>Escolher outra atividade</button>
    </section>
    <section className="panel companion-options"><h2>Do seu jeito</h2><label className="switch-row"><span>Companhia silenciosa no foco</span><Switch checked={c?.visibleInFocus??true} onCheckedChange={value=>update(s=>{s.companion!.visibleInFocus=value;})}/></label><p className="muted">Durante o foco, ela descansa. As animações acompanham sua preferência em Configurações.</p></section>
   </div>
  <section className="panel companion-discoveries"><div className="companion-section-heading"><h2><Compass size={18}/>Caminhos do refúgio</h2><span className="muted">{discoveries.filter(d=>d.unlocked).length} / 3 recantos</span></div><p className="muted">Observe os pequenos sinais. Os caminhos se revelam com os dias de estudo, que podem ser alternados.</p><div className="companion-discovery-list">{discoveries.map(d=><article key={d.id} className={d.unlocked?'is-discovered':''}><div><span className="eyebrow">{d.unlocked?'CAMINHO DESCOBERTO':d.hinted?'ELA PERCEBEU ALGO':'AINDA EM SILÊNCIO'}</span><h3>{d.unlocked?d.title:d.hidden}</h3><p>{d.unlocked?companionMemories[d.id].description:d.hinted?d.hint:'Novos sinais surgirão ao longo da jornada de vocês.'}</p></div>{d.unlocked?<button type="button" className="btn secondary" disabled={v.focused} onClick={()=>{setDetailsOpen(false);setPlace(d.id);respond({motion:'listen',object:d.id,text:companionMemoryThoughts[d.id]});}}><Eye size={16}/>Explorar</button>:<span className="tag"><LockKeyhole size={14}/>{d.days} dias juntos</span>}</article>)}</div></section>
  <section className="panel companion-collection"><div className="companion-section-heading"><h2><Gift size={18}/>Objetos e presentes</h2><span className="muted">{artifacts.filter(x=>has(x.id)).length} / {artifacts.length} descobertos</span></div><div className="companion-artifacts">{artifacts.map(x=><article key={x.id} className={has(x.id)?'is-discovered':''}><KeepsakeIcon icon={x.icon} size={24}/><h3>{x.name}</h3><p>{has(x.id)?companionMemories[x.id].description:x.rule}</p>{has(x.id)?<button type="button" className="text-link" disabled={v.focused} onClick={()=>{setDetailsOpen(false);respond({motion:'gift',text:companionMemoryThoughts[x.id],object:x.id});}}><BookOpen size={14}/>Lembrar a história</button>:<span><LockKeyhole size={14}/>Por descobrir</span>}</article>)}</div></section>
  <section className="panel companion-memories"><div className="companion-section-heading"><h2><BookOpen size={18}/>Memórias de vocês</h2><span className="muted">Desde {formatDate(c?.metOn??today())}</span></div><ol>{[...memories].reverse().map(m=><li key={m.id}><span className="companion-memory-marker"><Sparkles size={15}/></span><div><strong>{companionMemories[m.id].title}</strong><p>{companionMemories[m.id].description}</p></div><time dateTime={m.date}>{formatDate(m.date)}</time></li>)}</ol></section>
   </div>
  </SheetContent>
 </Sheet>;
}
