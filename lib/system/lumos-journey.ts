import {lumosClamp,lumosEase} from './lumos-motion.ts';
import {refugeWalkingPosition,lumosPawOffset,lumosGroundPivot,type LumosActivity,type LumosDestination,type LumosTerrain} from './lumos-activities.ts';
import {lumosFrame} from './lumos-sequences.ts';

export type LumosJourneyPosition=LumosDestination&{gait:number};
type Route={points:LumosDestination[];length:number;lengths:number[];cycles:number};
export type LumosJourneyPlan={from:LumosJourneyPosition;home:LumosDestination;target:LumosDestination;arrival:LumosDestination;recoverTo:LumosDestination;outward:Route;inward:Route;terrain?:LumosTerrain;hold:boolean;activity:LumosActivity|null;initialActivity:LumosActivity|null;delivery:boolean;duration:number;approach:number;recover:number;settle:number;rise:number;returnDuration:number;size:number;initialAmount:number};
const distance=(a:LumosDestination,b:LumosDestination)=>Math.hypot(a.x-b.x,a.y-b.y);
const walkBodyWidthsPerSecond=.22,minWalkDuration=2400;
function route(from:LumosDestination,to:LumosDestination,size:number,terrain?:LumosTerrain):Route{
 const facing=to.x===from.x?to.facing:to.x>from.x?'right':'left',points:LumosDestination[]=[],lengths=[0];let length=0;
 for(let i=0;i<=24;i++){const t=i/24,p={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,scale:from.scale+(to.scale-from.scale)*t,facing} as LumosDestination;points.push(terrain?refugeWalkingPosition(p,terrain):p);if(i){length+=distance(points[i-1],points[i]);lengths.push(length);}}
 const stride=size*(from.scale+to.scale)/2*72/256;
 return {points,length,lengths,cycles:length<.5?0:Math.max(1,Math.round(length/stride))};
}
/** Brief acceleration and braking, with a steady pace between them. */
export function lumosWalkProgress(value:number){
 const t=lumosClamp(value),ramp=.18;
 const start=(u:number)=>(u*u*u/(ramp*ramp)-u*u*u*u/(2*ramp*ramp*ramp))/(1-ramp);
 return t<ramp?start(t):t>1-ramp?1-start(1-t):(t-ramp/2)/(1-ramp);
}
export function createLumosJourney(from:LumosJourneyPosition,home:LumosDestination,target:LumosDestination,activity:LumosActivity|null,duration:number,size:number,initialAmount=0,delivery=false,initialActivity=activity,options:{terrain?:LumosTerrain;hold?:boolean}={}):LumosJourneyPlan{
 const active=!!activity||delivery,to=active?target:home,arrival=to.stand??to;
 // Longer routes take longer; a time cap would make her run across the refuge.
 // Keeping gait tied to distance also slows the paws with the whole actor.
 const recover=initialAmount>.02?400:0,currentFrame=lumosFrame({activity:initialActivity??undefined,amount:initialAmount,quiet:true}),initialOffset=lumosPawOffset(initialActivity??undefined,currentFrame.index,from.facing,from.scale,size),standingOffset=lumosPawOffset(undefined,0,from.facing,from.scale,size);
 const rawRecover=from.stand??{...from,x:from.x+initialOffset.x-standingOffset.x,y:from.y+initialOffset.y-standingOffset.y},recoverTo=recover?(options.terrain?refugeWalkingPosition(rawRecover,options.terrain):rawRecover):from;
 const outward=route(recoverTo,arrival,size,options.terrain),inward=route(arrival,home,size,options.terrain),travel=(path:Route)=>path.length<.5?0:Math.max(minWalkDuration,path.length/(Math.max(80,size)*walkBodyWidthsPerSecond)*1000);
 const approach=travel(outward),back=active&&!options.hold?travel(inward):0,settle=activity==='nap'?1800:activity?1300:0,rise=options.hold?0:settle;
 return {from,home,target:to,arrival,recoverTo,outward,inward,terrain:options.terrain,hold:!!options.hold,activity,initialActivity,delivery,duration:options.hold?recover+approach+settle:active?Math.max(duration,recover+approach+settle+rise+back+1800):recover+approach,approach,recover,settle,rise,returnDuration:back,size,initialAmount};
}
function leg(path:Route,t:number,size:number,gait:number){
 const progress=lumosWalkProgress(t),travelled=path.length*progress;let i=1;while(i<path.points.length-1&&path.lengths[i]<travelled)i++;
 const from=path.points[i-1],to=path.points[i],e=path.lengths[i]>path.lengths[i-1]?(travelled-path.lengths[i-1])/(path.lengths[i]-path.lengths[i-1]):1,scale=from.scale+(to.scale-from.scale)*e;
 // Couple the complete illustrated walk cycle to distance, not wall-clock time.
 return {x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e,scale,facing:to.facing,gait:Math.ceil(gait)+path.cycles*progress};
}
function pose(target:LumosDestination,activity:LumosActivity|null,amount:number,seconds:number){
 if(!target.poses||!activity)return target;
 if(amount<=0)return {...target,...target.stand};
 const frame=lumosFrame({activity,amount,seconds});return {...target,...target.poses[frame.index]};
}
export function sampleLumosJourney(plan:LumosJourneyPlan,elapsed:number){
 const t=lumosClamp(elapsed,0,plan.duration),active=!!plan.activity||plan.delivery;
 const arrive=plan.recover+plan.approach,settled=arrive+plan.settle,riseAt=plan.duration-plan.rise-plan.returnDuration,returnAt=plan.duration-plan.returnDuration;
 let position:LumosJourneyPosition={...plan.from},phase='rest',amount=0,walking=false,stride=0;
 const strideAt=(a:LumosDestination,b:LumosDestination,p:LumosDestination)=>lumosClamp(Math.min(distance(a,p),distance(b,p))*256/Math.max(1,plan.size*p.scale*12));
 if(t<plan.recover){phase='rise';amount=plan.initialAmount*(1-lumosEase(t/plan.recover));const p=pose(plan.from,plan.initialActivity,amount,t/1000);position={...p,gait:plan.from.gait};if(!plan.from.poses){const f=lumosFrame({activity:plan.initialActivity??undefined,amount,quiet:true}),start=lumosFrame({activity:plan.initialActivity??undefined,amount:plan.initialAmount,quiet:true}),a=lumosPawOffset(plan.initialActivity??undefined,start.index,plan.from.facing,plan.from.scale,plan.size),b=lumosPawOffset(plan.initialActivity??undefined,f.index,plan.from.facing,plan.from.scale,plan.size);position.x+=a.x-b.x;position.y+=a.y-b.y;}}
 else if(t<arrive){phase='approach';position=leg(plan.outward,(t-plan.recover)/plan.approach,plan.size,plan.from.gait);walking=true;stride=strideAt(plan.recoverTo,plan.arrival,position);}
 else if(!active){position={...plan.home,gait:Math.ceil(plan.from.gait)+plan.outward.cycles};}
 else {
  const gait=Math.ceil(plan.from.gait)+plan.outward.cycles;
  position={...plan.target,gait};
  if(t<settled){phase='settle';amount=(t-arrive)/plan.settle;}
  else if(plan.hold||t<riseAt){phase='enjoy';amount=1;}
  else if(t<returnAt){phase='rise';amount=1-(t-riseAt)/plan.rise;}
  else if(t<plan.duration&&plan.returnDuration){phase='return';position=leg(plan.inward,(t-returnAt)/plan.returnDuration,plan.size,gait);walking=true;stride=strideAt(plan.arrival,plan.home,position);}
  else {phase='rest';position={...plan.home,gait:gait+plan.inward.cycles};}
  if(!walking&&phase!=='rest')position={...pose(plan.target,plan.activity,amount,t/1000),gait};
 }
 if(walking&&plan.terrain)position=refugeWalkingPosition(position,plan.terrain);
 return {...position,activity:(t<plan.recover?plan.initialActivity:plan.activity)??undefined,amount:lumosClamp(amount),phase,walking,stride,seconds:t/1000,done:t>=plan.duration};
}

/** Keep the entire actor footprint inside the scene, including very narrow phones. */
export function lumosRestDestination(scene:LumosTerrain['scene'],origin:LumosTerrain['origin'],spot:string,place:string,targets:Record<LumosActivity,LumosDestination>):LumosDestination{
 let x=0,y=0,scale=1;
 if(spot==='water'){x=origin.width*.18;y=-origin.height*.08;scale=.94;}
 if(spot==='plant'){x=targets.sniff.x*.7;y=0;scale=.94;}
 if(spot==='stone'){x=-origin.width*.18;y=origin.height*.02;scale=.96;}
 if(spot==='gift'){x=origin.width*.25;y=origin.height*.02;scale=.98;}
 if(place!=='home'){x=origin.width*(place==='nook'?-.32:place==='passage'?.3:-.22);y=origin.height*(place==='passage'?-.14:-.05);scale=.92;}
 const left=origin.left+origin.width*(1-scale)/2,top=origin.top+origin.height*lumosGroundPivot*(1-scale),clip=scene.clip??{left:scene.left,top:scene.top,right:scene.left+scene.width,bottom:scene.top+scene.height};
 return refugeWalkingPosition({x:lumosClamp(x,clip.left+8-left,clip.right-8-left-origin.width*scale),y:lumosClamp(y,clip.top+75-top,clip.bottom-55-top-origin.height*scale),scale,facing:'left'},{scene,origin});
}
