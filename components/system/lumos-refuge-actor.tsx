'use client';
import {useEffect,useLayoutEffect,useRef,useState,type RefObject,type ComponentProps,type ComponentType,type ReactNode,type CSSProperties} from 'react';
import type {CompanionSprite} from './companion';
import {refugeActivityDestinations,type LumosActivity,type LumosDestination,type LumosTerrain} from '@/lib/system/lumos-activities';
import {lumosRestDestination} from '@/lib/system/lumos-journey';
import {useLumosJourney} from './use-lumos-journey';
import {useLumosRitualPose} from './use-lumos-ritual-pose';
import {useRefugeImages} from './use-refuge-images';
import {lumosAsset,lumosFrame} from '@/lib/system/lumos-sequences';
import {refugeWorldLayout,refugeControlInsets} from '@/lib/system/refuge-scene';
import {lumosThoughtPosition,type LumosThoughtView} from '@/lib/system/lumos-thought';
import {companionPerch,type RefugeRestScene} from '@/lib/system/refuge-companion-intentions';

type SpriteProps=ComponentProps<typeof CompanionSprite>;
export function LumosRefugeActor({Sprite,root,origin,stage,location,spot,place,activity,scene,serial,duration,visible,quiet,focused,ritual,onPet,onComplete,thought,restingScene=null,stayAfterVisit=false,onInteract,interactionOpen=false,...spriteProps}:{Sprite:ComponentType<SpriteProps>;root:RefObject<HTMLDivElement|null>;origin:RefObject<HTMLDivElement|null>;stage:string;location:string|undefined;spot:string;place:string;activity:LumosActivity|null;scene:string|null;serial:number|string;duration:number;visible:boolean;quiet:boolean;focused:boolean;ritual:{kind:string|null;id?:string;frame:number;phase:string};onPet:(side:'left'|'right')=>void;onComplete:()=>void;thought?:ReactNode;restingScene?:RefugeRestScene|null;stayAfterVisit?:boolean;onInteract?:(button:HTMLButtonElement)=>void;interactionOpen?:boolean}&Omit<SpriteProps,'activity'|'quiet'>){
 const initial:LumosDestination={x:0,y:0,scale:1,facing:'left'};
 const restingActivity=stayAfterVisit&&!activity&&!focused&&restingScene&&restingScene!=='plant'?'sit':null;
 const plannedActivity=activity??restingActivity;
 const holdVisit=stayAfterVisit&&!focused&&(!!restingActivity||['call','water','plant','stone','sit'].includes(scene??''));
 const [geometry,setGeometry]=useState<{home:LumosDestination;target:LumosDestination;size:number;terrain?:LumosTerrain;view?:LumosThoughtView}>({home:initial,target:initial,size:256});
 const bubble=useRef<HTMLDivElement>(null),[bubbleSize,setBubbleSize]=useState({width:260,height:56});
 useLayoutEffect(()=>{
  if(!thought||focused||!visible)return;
  const element=bubble.current;if(!element)return;
  // Measure the content-sized box in viewport pixels; never feed its width back into CSS sizing.
  const measure=()=>{const {width,height}=element.getBoundingClientRect();if(width>0&&height>0)setBubbleSize(old=>Math.abs(old.width-width)>.5||Math.abs(old.height-height)>.5?{width,height}:old);};
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);observer?.observe(element);measure();return()=>observer?.disconnect();
 },[!!thought,focused,visible,geometry.view?.width,geometry.view?.scale]);
 const art=useRefugeImages([lumosAsset('idle'),...(!quiet?[lumosAsset('walk')]:[]),...(plannedActivity?[lumosAsset(plannedActivity)]:[]),...(focused?[lumosAsset('nap')]:[])]),finished=useRef('');
 useEffect(()=>{
  const landscape=root.current?.querySelector<HTMLElement>('.refuge-landscape'),anchor=origin.current;if(!landscape||!anchor)return;
  const plant=landscape.querySelector<HTMLElement>('.refuge-plant-spot');
  const refresh=()=>{
   const bounds=landscape.getBoundingClientRect();if(!bounds.width||!bounds.height)return;const world=refugeWorldLayout(bounds.width,bounds.height,refugeControlInsets(landscape)),s={left:0,top:0,width:world.width,height:world.height,portrait:world.portrait,clip:world.clip},o={left:world.home.x-world.actorSize/2,top:world.home.y-world.actorSize*.875,width:world.actorSize,height:world.actorSize};
   const rect=plant?.getBoundingClientRect(),p=rect?{left:(rect.left-bounds.left-world.left)/world.scale,top:(rect.top-bounds.top-world.top)/world.scale,width:rect.width/world.scale,height:rect.height/world.scale}:null;
   const targets=refugeActivityDestinations(s,o,p,stage);
   const baseHome=lumosRestDestination(s,o,spot,place,targets),terrain={scene:s,origin:o};
   const home=restingScene&&!focused?companionPerch(restingScene,terrain,targets,baseHome):baseHome;
   let target=plannedActivity?targets[plannedActivity]:home;
   if(plannedActivity==='sit'||plannedActivity==='nap')target=scene==='stone'?lumosRestDestination(s,o,'stone','home',targets):home;
   if(scene==='call')target=companionPerch('visitor',terrain,targets,baseHome);
   if(scene==='present')target=lumosRestDestination(s,o,'gift','home',targets);
   const next={home,target,size:o.width,terrain:{scene:s,origin:o},view:{width:bounds.width,height:bounds.height,left:world.left,top:world.top,scale:world.scale}};setGeometry(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
  };
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(refresh);resize?.observe(landscape);resize?.observe(anchor);if(plant)resize?.observe(plant);
  window.addEventListener('resize',refresh);landscape.addEventListener('refuge-layout',refresh);refresh();return()=>{resize?.disconnect();window.removeEventListener('resize',refresh);landscape.removeEventListener('refuge-layout',refresh);};
 },[root,origin,stage,location,spot,place,plannedActivity,scene,focused,restingScene]);
 const identity=`${serial}:${scene??'rest'}:${place}`;
 const lastResting=useRef(false),saved=useRef({id:'',eligible:false});
 if(ritual.kind==='saved'&&saved.current.id!==ritual.id)saved.current={id:ritual.id??'',eligible:lastResting.current};
 const restHold=ritual.kind==='saved'&&saved.current.eligible;
 const sample=useLumosJourney({identity,...geometry,activity:plannedActivity,duration,visible:visible&&art.ready,quiet,blocked:focused,delivery:scene==='present',restHold,holdAtDestination:holdVisit});
 lastResting.current=sample.done&&!sample.walking&&Math.hypot(sample.x-geometry.home.x,sample.y-geometry.home.y)<1;
 useEffect(()=>{if((sample.done||art.failed)&&(activity||scene==='present')&&finished.current!==identity){finished.current=identity;onComplete();}},[sample.done,art.failed,identity,activity,scene,onComplete]);
 const savedPose=restHold;
 const physicalActivity=savedPose?'nap':sample.activity;
 const ritualPose=useLumosRitualPose(ritual.kind,ritual.id,visible,quiet);
 const amount=savedPose?ritualPose.amount:sample.amount;
 // Focus requests sleep; it does not make the travelling or settling body still.
 // Sleeping becomes the display pose only after the physical nap has settled.
 const displayPose=focused?(sample.done&&physicalActivity==='nap'&&amount>=1?'sleeping':'idle'):spriteProps.pose;
 const headFrame=thought?lumosFrame({activity:physicalActivity,amount,seconds:sample.seconds,walking:sample.walking,gait:sample.gait,stretch:savedPose?ritualPose.stretch:0,quiet:quiet||focused&&sample.done}):null;
 const placement=headFrame&&geometry.view&&geometry.terrain?lumosThoughtPosition(geometry.view,geometry.terrain.origin,sample,headFrame,bubbleSize.height,bubbleSize.width):null;
 return <><button type="button" className="companion-stage-creature refuge-creature-travel lumos-journey" data-habit={scene??'rest'} data-resting-spot={spot} data-resting-scene={restingScene??undefined} data-activity={plannedActivity??undefined} data-activity-phase={sample.phase} data-activity-ready={art.ready} data-activity-visible={visible} data-walking={sample.walking&&!quiet}
  style={{transform:`translate(${sample.x}px,${sample.y}px) scale(${sample.scale})`}} onClick={event=>{if(onInteract){onInteract(event.currentTarget);return;}const rect=event.currentTarget.getBoundingClientRect();onPet(event.detail>0&&event.clientX>rect.left+rect.width/2?'right':'left');}} disabled={focused||!!ritual.kind} aria-haspopup={onInteract?'menu':undefined} aria-expanded={onInteract?interactionOpen:undefined} aria-label={`${onInteract?'Interagir com':'Fazer carinho em'} ${spriteProps.label}`}>
  <Sprite {...spriteProps} pose={displayPose} grounded quiet={quiet||focused&&sample.done} activity={physicalActivity} activityAmount={amount} activityFrame={savedPose?ritual.frame:Math.round(amount*7)} activityPhase={savedPose?ritual.phase:sample.phase} stretchAmount={savedPose?ritualPose.stretch:0} activitySeconds={sample.seconds} walking={sample.walking} walkingAmount={sample.stride} gait={sample.gait} facing={sample.facing}/>
 </button>{placement&&!focused&&visible?<div ref={bubble} className="refuge-travelling-thought" style={{left:placement.left,top:placement.top,maxWidth:placement.maxWidth,transform:`translate(-50%,-100%) scale(${placement.scale})`,'--lumos-thought-tail':`${placement.tail}px`} as CSSProperties}>{thought}</div>:null}</>;
}
