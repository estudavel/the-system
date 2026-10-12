import registration from './lumos-rig-registration.json' with {type:'json'};
import type {LumosActivity} from './lumos-activities.ts';

export const lumosRig={width:1254,height:1254,parts:registration};
export type LumosRigPart=keyof typeof registration;
export type LumosPoint={x:number;y:number};
export const lumosClamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n));
export const lumosEase=(n:number)=>{const t=lumosClamp(n);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const point=(a:LumosPoint,b:LumosPoint,t:number)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});

/** Two-bone IK keeps planted paws on their ground contacts. */
export function lumosLeg(root:LumosPoint,foot:LumosPoint,upper:number,lower:number,bend=1){
 const dx=foot.x-root.x,dy=foot.y-root.y,d=lumosClamp(Math.hypot(dx,dy),Math.abs(upper-lower)+.01,upper+lower-.01);
 const bearing=Math.atan2(dy,dx),offset=Math.acos(lumosClamp((upper*upper+d*d-lower*lower)/(2*upper*d),-1,1));
 const angle=bearing+bend*offset,knee={x:root.x+Math.cos(angle)*upper,y:root.y+Math.sin(angle)*upper};
 return {root,knee,foot:{x:root.x+dx/Math.max(.01,Math.hypot(dx,dy))*d,y:root.y+dy/Math.max(.01,Math.hypot(dx,dy))*d}};
}
/** 60% planted stance, 40% lifted swing. Phase advances by distance, not time. */
export function lumosPaw(gait:number,offset=0){
 const t=((gait+offset)%1+1)%1;
 if(t<.6)return {x:-12+24*t/.6,y:0,planted:true};
 const p=(t-.6)/.4;return {x:12-24*lumosEase(p),y:-11*Math.sin(Math.PI*p),planted:false};
}
export function lumosRigPose(activity:LumosActivity|undefined,amount:number,seconds=0,walking=false,gait=0,stretch=0,walkingAmount=1){
 const a=lumosEase(amount),sit=activity==='sit'?a:0,nap=activity==='nap'?a:0,sniff=activity==='sniff'?a:0,drink=activity==='drink'?a:0;
 let shoulder={x:105,y:149},hip={x:174,y:155},head={x:105,y:136},headAngle=0;
 shoulder=point(shoulder,{x:108,y:151},sit);hip=point(hip,{x:158,y:181},sit);head=point(head,{x:108,y:138},sit);
 shoulder=point(shoulder,{x:120,y:194},nap);hip=point(hip,{x:179,y:196},nap);head=point(head,{x:101,y:205},nap);headAngle=mix(headAngle,-5,nap);
 shoulder=point(shoulder,{x:93,y:154},sniff);head=point(head,{x:96,y:149},sniff);headAngle=mix(headAngle,-9,sniff);
 shoulder=point(shoulder,{x:97,y:183},drink);head=point(head,{x:118,y:201},drink);headAngle=mix(headAngle,-15,drink);
 shoulder=point(shoulder,{x:94,y:182},stretch);hip=point(hip,{x:181,y:154},stretch);head=point(head,{x:96,y:174},stretch);headAngle=mix(headAngle,-12,stretch);
 const step=walking?lumosEase(walkingAmount):0,bob=Math.sin(gait*Math.PI*4)*.65*step;
 shoulder.y+=bob;hip.y+=bob;head.y+=bob;
 const frontFoot=point({x:99,y:224},{x:86,y:224},nap),rearFoot=point({x:184,y:224},{x:164,y:224},Math.max(sit,nap));
 frontFoot.x=mix(frontFoot.x,65,stretch);rearFoot.x=mix(rearFoot.x,201,stretch);
 const frontStep=lumosPaw(gait),backStep=lumosPaw(gait,.5),farFront=lumosPaw(gait,.5),farBack=lumosPaw(gait);
 const add=(p:LumosPoint,s:{x:number;y:number},x=0,y=0)=>({x:p.x+s.x*step+x,y:p.y+s.y*step+y});
 const frontRoot=point(shoulder,{x:120,y:184},nap),rearRoot=point(hip,{x:176,y:196},nap);
 // Keep one bend direction throughout the action. Blending between opposite
 // IK knees collapsed both bones halfway through sleep and stretch.
 const front=lumosLeg(frontRoot,add(frontFoot,frontStep),39,43,-1),rear=lumosLeg(rearRoot,add(rearFoot,backStep),37,40,1);
 const frontFar=lumosLeg({x:frontRoot.x+8,y:frontRoot.y-3},add(frontFoot,farFront,14,-3),39,43,-1);
 const rearFar=lumosLeg({x:rearRoot.x+5,y:rearRoot.y-3},add(rearFoot,farBack,13,-3),37,40,1);
 const bodyAngle=Math.atan2(hip.y-shoulder.y,hip.x-shoulder.x)*180/Math.PI,bodyScale=Math.hypot(hip.x-shoulder.x,hip.y-shoulder.y)/69.26;
 const pulse=Math.sin(seconds*5)*sniff;
 head.x-=pulse*.8;head.y-=pulse*.25;
 head.y-=Math.sin(seconds*3)*.55*drink;
 return {shoulder,hip,head,headAngle,bodyAngle,bodyScale,bodyScaleY:1-.06*Math.max(sit,nap),front,rear,frontFar,rearFar,
  tailRoot:point(hip,{x:194,y:208},nap),tailAngle:mix(-4,-135,nap)+Math.sin(seconds*1.5)*2*(1-nap),
  eyeClose:nap>.75?lumosEase((nap-.75)/.25):sniff>.9&&Math.sin(seconds*3)>.7?1:0,
  tongue:drink>.95?Math.max(0,Math.sin(seconds*8)):0};
}
