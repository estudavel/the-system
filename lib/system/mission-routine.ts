import {type State,type MissionPlan,missionPlanFor,isMissionRestDay,isMaintenanceDay,shiftDay,today} from './model.ts';

/** Future schedule only; never reconstruct completion from today's mutable queues. */
export function missionWeek(s:State,start=today()){
 return Array.from({length:7},(_,i)=>{
  const date=shiftDay(start,i),plan=missionPlanFor(s,date);
  const rest=isMissionRestDay(s,date),maintenance=isMaintenanceDay(s,date);
  return {date,rest,maintenance,maintenanceTarget:plan?.maintenance?.reviews??1,personalized:!!plan,goals:plan?.goals??null};
 });
}
export function cancelPendingMissionPlan(s:State,date=today()){
 const tomorrow=shiftDay(date,1);
 if(!s.missionPlans?.some(p=>p.effectiveFrom===tomorrow))throw Error('Não há configuração de amanhã para desfazer.');
 s.missionPlans=s.missionPlans.filter(p=>p.effectiveFrom!==tomorrow);
}
export function missionClaims(s:State){
 return s.quests.filter(q=>q.claimed).sort((a,b)=>b.date.localeCompare(a.date)).map(q=>({date:q.date,items:q.items??null}));
}
export const missionRhythms:Record<string,{label:string;goals:MissionPlan['goals']}>= {
 recovery:{label:'Retomada · 25 min de teoria',goals:[{kind:'minutes',target:25}]},
 light:{label:'Leve · 50 min de teoria',goals:[{kind:'minutes',target:50}]},
 standard:{label:'Padrão · teoria, questões e revisão',goals:[{kind:'minutes',target:25},{kind:'questions',target:10},{kind:'reviews',target:1}]},
};
