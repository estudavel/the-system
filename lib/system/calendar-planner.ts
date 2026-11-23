import {currentObjective,reviewAvailable} from './content-organization.ts';
import {weeklyGoalFor,periodStats} from './weekly.ts';
import {minimumStudyMinutes,studyGoalMinutes} from './study-time.ts';
import {isMaintenanceDay,isMissionRestDay,missionPlanFor,shiftDay,type State} from './model.ts';

export function calendarReviews(s:State){
 return s.reviews.filter(r=>(r.objectiveId??s.contestProfile.id)===currentObjective(s)&&reviewAvailable(s,r));
}

export function weeklyForecast(s:State,anchor:string,reviewMinutes=5){
 const weeklyGoal=weeklyGoalFor(s,anchor),availableReviews=calendarReviews(s);
 const weekday=new Date(anchor+'T12:00:00').getDay(),monday=shiftDay(anchor,-((weekday+6)%7));
 return Array.from({length:7},(_,i)=>{
  const date=shiftDay(monday,i),plan=missionPlanFor(s,date),maintenance=isMaintenanceDay(s,date),rest=isMissionRestDay(s,date);
  const goals=plan&&!rest?plan.goals:[];
  const missionBase=goals.reduce((total,g)=>total+({minutes:g.kind==='minutes'?g.target:0,questions:g.kind==='questions'?g.target*2:0,reviews:0,recalls:g.kind==='recalls'?g.target*5:0,dungeons:g.kind==='dungeons'?g.target*30:0,errors:g.kind==='errors'?g.target*5:0,cycle:0}[g.kind]),0);
  const reviews=availableReviews.filter(r=>!r.done&&r.due===date).length;
  const reviewGoal=maintenance?(plan?.maintenance?.reviews??0):goals.filter(g=>g.kind==='reviews').reduce((n,g)=>n+g.target,0);
  const reviewLoad=maintenance?(reviews?Math.min(reviewGoal,reviews)*reviewMinutes:minimumStudyMinutes):Math.max(reviews,reviewGoal)*reviewMinutes;
  const blocks=s.cycleBlocks.slice(0,s.cycleBlockCount??20).filter(b=>b.plannedDate===date&&b.subject.trim()&&!b.done);
  const cycleMinutes=Math.max(blocks.reduce((n,b)=>n+studyGoalMinutes(b.durationMinutes,60),0),goals.filter(g=>g.kind==='cycle').reduce((n,g)=>n+g.target*60,0));
  const entries=s.entries.filter(e=>e.date===date);
  const capacityMinutes=weeklyGoal?(weeklyGoal.availableDays.includes(new Date(date+'T12:00:00').getDay())?weeklyGoal.dailyMinutes:0):null;
  const studiedMinutes=periodStats(s,date,date).minutes;
  const estimatedMinutes=missionBase+reviewLoad+cycleMinutes;
  return {capacityMinutes,studiedMinutes,overCapacity:capacityMinutes!==null&&estimatedMinutes>capacityMinutes,date,missionMinutes:missionBase,reviewCount:reviews,reviewMinutes:reviewLoad,cycleBlocks:blocks,cycleMinutes,entries,estimatedMinutes:missionBase+reviewLoad+cycleMinutes,maintenance,rest};
 });
}
