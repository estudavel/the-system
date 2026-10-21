'use client';
import {useEffect,useRef,useState} from 'react';
import {createLumosJourney,sampleLumosJourney,type LumosJourneyPosition} from '@/lib/system/lumos-journey';
import {lumosGroundPivot,lumosPawOffset,refugeWalkingPosition,type LumosActivity,type LumosDestination,type LumosTerrain} from '@/lib/system/lumos-activities';
import {lumosFrame} from '@/lib/system/lumos-sequences';

export function useLumosJourney({identity,home,target,activity,duration,size,visible,quiet,blocked=false,delivery=false,terrain,restHold=false,holdAtDestination=false}:{identity:string;home:LumosDestination;target:LumosDestination;activity:LumosActivity|null;duration:number;size:number;visible:boolean;quiet:boolean;blocked?:boolean;delivery?:boolean;terrain?:LumosTerrain;restHold?:boolean;holdAtDestination?:boolean}){
 const position=useRef<LumosJourneyPosition>({...home,gait:0}),previousAmount=useRef(0),previousActivity=useRef<LumosActivity|null>(activity),elapsed=useRef(0);
 const oldGeometry=useRef({terrain,size}),physical=blocked?'nap':activity,destination=blocked?home:target;
 const terrainKey=terrain?{origin:terrain.origin,scene:{...terrain.scene,clip:undefined}}:undefined;
 const key=JSON.stringify({identity,home,target:destination,activity:physical,delivery:blocked?false:delivery,size,duration,blocked,terrain:terrainKey,restHold,holdAtDestination});
 const makePlan=()=>createLumosJourney(position.current,home,destination,physical,duration,size,previousAmount.current,blocked?false:delivery,previousActivity.current,{terrain,hold:blocked||holdAtDestination});
 const [initialPlan]=useState(()=>createLumosJourney(position.current,home,destination,physical,duration,size,0,blocked?false:delivery,physical,{terrain,hold:blocked||holdAtDestination}));
 const plan=useRef(initialPlan);
 const [snapshot,setSnapshot]=useState(()=>({key,...sampleLumosJourney(plan.current,0)}));
 useEffect(()=>{
  const old=oldGeometry.current;
  if(old.terrain&&terrain&&(old.terrain.origin.left!==terrain.origin.left||old.terrain.origin.top!==terrain.origin.top||old.size!==size||old.terrain.scene.width!==terrain.scene.width)){
   const f=lumosFrame({activity:previousActivity.current??undefined,amount:previousAmount.current,quiet:true}),p=position.current,a=lumosPawOffset(previousActivity.current??undefined,f.index,p.facing,p.scale,old.size),b=lumosPawOffset(previousActivity.current??undefined,f.index,p.facing,p.scale,size);
   const ox=old.terrain.origin.left+old.size/2,oy=old.terrain.origin.top+old.size*lumosGroundPivot,nx=terrain.origin.left+size/2,ny=terrain.origin.top+size*lumosGroundPivot;
   const groundX=(ox+p.x+a.x)/old.terrain.scene.width*terrain.scene.width,groundY=(oy+p.y+a.y)/old.terrain.scene.height*terrain.scene.height;
   position.current=refugeWalkingPosition({x:groundX-nx-b.x,y:groundY-ny-b.y,scale:p.scale,facing:p.facing,gait:p.gait},terrain);
  }
  oldGeometry.current={terrain,size};
  if(restHold){previousAmount.current=0;previousActivity.current=null;const next={key,...position.current,activity:undefined,amount:0,phase:'rest',walking:false,stride:0,seconds:0,done:true};position.current=next;setSnapshot(next);return;}
  const settled=!blocked&&holdAtDestination&&physical===previousActivity.current&&previousAmount.current>=1&&Math.hypot(position.current.x-destination.x,position.current.y-destination.y)<.5;
  plan.current=makePlan();elapsed.current=settled?plan.current.duration:0;
  setSnapshot({key,...sampleLumosJourney(plan.current,elapsed.current)});
 },[key]);
 useEffect(()=>{
  if(restHold)return;
  if(quiet){
   const next={key,...sampleLumosJourney(plan.current,0),...(physical||delivery?destination:home),activity:physical??undefined,amount:physical?1:0,phase:'enjoy',walking:false,done:blocked||holdAtDestination};position.current=next;previousAmount.current=next.amount;previousActivity.current=physical;
   plan.current=makePlan();elapsed.current=plan.current.recover+plan.current.approach+plan.current.settle;setSnapshot(next);return;
  }
  if(!visible)return;
  let id:number,previous:number|undefined;
  const tick=(time:number)=>{
   if(previous!==undefined)elapsed.current+=Math.max(0,time-previous);previous=time;
   const next=sampleLumosJourney(plan.current,elapsed.current);position.current=next;previousAmount.current=next.amount;previousActivity.current=next.activity??null;
   setSnapshot({key,...next});if(!next.done)id=requestAnimationFrame(tick);
  };
  id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id);
 },[key,visible,quiet,blocked,restHold]);
 return snapshot.key===key?snapshot:{key,...sampleLumosJourney(makePlan(),0)};
}
