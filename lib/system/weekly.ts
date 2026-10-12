import {localDay,shiftDay,today,weeklyGoalSchema,type State,type WeeklyGoal} from './model.ts';
import {currentObjective,disciplineName} from './content-organization.ts';
import {cycleCandidates} from './cycle-planner.ts';
import {minimumStudyMinutes} from './study-time.ts';

export function weekStart(date:string){return shiftDay(date,-((new Date(date+'T12:00:00').getDay()+6)%7));}
function effectiveWeeklyGoal(goal:WeeklyGoal,asOf=today()):WeeklyGoal{
 return asOf>=today()&&shiftDay(goal.weekStart,6)>=asOf?{...goal,minutes:goal.minutes===null?null:Math.max(minimumStudyMinutes,goal.minutes),dailyMinutes:Math.max(minimumStudyMinutes,goal.dailyMinutes)}:goal;
}
export const weeklyGoalFor=(s:State,date:string)=>{
 const goal=(s.weeklyGoals??[]).find(g=>g.objectiveId===currentObjective(s)&&g.weekStart===weekStart(date));
 return goal?effectiveWeeklyGoal(goal):undefined;
};
export function saveWeeklyGoal(s:State,input:WeeklyGoal){
 const goal=weeklyGoalSchema.parse(input);
 if((goal.minutes!==null&&goal.minutes<minimumStudyMinutes)||goal.dailyMinutes<minimumStudyMinutes)throw Error(`As metas de tempo e a disponibilidade diária devem ter pelo menos ${minimumStudyMinutes} minutos.`);
 if(!s.objectives.some(o=>o.id===goal.objectiveId&&!o.archived))throw Error('Objetivo indisponível.');
 s.weeklyGoals??=[];
 const i=s.weeklyGoals.findIndex(g=>g.objectiveId===goal.objectiveId&&g.weekStart===goal.weekStart);
 if(i<0)s.weeklyGoals.push(goal);else s.weeklyGoals[i]=goal;
}

type Evidence={date:string;minutes:number;questions:number;hits:number;disciplineId:string|null;discipline:string|null};
/** Only dated evidence. Simulations and their linked study records represent one event. */
function evidence(s:State):Evidence[]{
 const objective=currentObjective(s),subjects=new Map(s.subjects.map(x=>[x.id,x])),courses=new Map(s.contestSubjects.map(x=>[x.id,x]));
 const simulations=new Map(s.simulations.map(x=>[x.id,x])),linkedSessions=new Map(s.sessions.flatMap(x=>x.simulationId?[[x.simulationId,x] as const]:[]));
 const rows:Evidence[]=[];
 for(const session of s.sessions){
  if(session.kind==='daily'||session.simulationId&&simulations.has(session.simulationId))continue;
  const course=session.courseId?courses.get(session.courseId):undefined,subject=session.subjectId?subjects.get(session.subjectId):undefined;
  if((session.objectiveId??course?.objectiveId??subject?.objectiveId??s.contestProfile.id)!==objective)continue;
  rows.push({date:session.date,minutes:(session.seconds??session.minutes*60)/60,questions:session.questions??0,hits:session.hits??0,disciplineId:session.disciplineId??course?.disciplineId??subject?.disciplineId??null,discipline:course?.discipline??subject?.discipline??null});
 }
 for(const simulation of s.simulations){
  const linked=linkedSessions.get(simulation.id),course=linked?.courseId?courses.get(linked.courseId):undefined,subject=linked?.subjectId?subjects.get(linked.subjectId):undefined;
  if((simulation.objectiveId??linked?.objectiveId??course?.objectiveId??subject?.objectiveId??s.contestProfile.id)!==objective)continue;
  rows.push({date:simulation.date,minutes:simulation.minutes,questions:simulation.questions,hits:simulation.hits,disciplineId:simulation.disciplineId??linked?.disciplineId??course?.disciplineId??subject?.disciplineId??null,discipline:course?.discipline??subject?.discipline??null});
 }
 return rows;
}
function completedReviews(s:State,from:string,to:string){
 const objective=currentObjective(s),reviews=new Map(s.reviews.map(r=>[r.id,r])),seen=new Set<string>();
 const belongs=(r:State['reviews'][number])=>{
  const subject=s.subjects.find(x=>x.id===r.subjectId),micro=s.microtopics.find(x=>x.id===r.microtopicId),course=s.contestSubjects.find(x=>x.id===micro?.courseId);
  return (r.objectiveId??course?.objectiveId??subject?.objectiveId??s.contestProfile.id)===objective;
 };
 for(const h of s.recallHistory){
  const r=reviews.get(h.reviewId);
  // A deleted review may still have a dated, explicitly scoped session.
  const session=!r?s.sessions.find(x=>x.reviewIds?.includes(h.reviewId)&&x.objectiveId===objective):undefined;
  if((r?belongs(r):!!session)&&h.date>=from&&h.date<=to)seen.add(h.reviewId);
 }
 for(const r of s.reviews){
  if(!r.done||!r.completedAt||!belongs(r))continue;
  const date=localDay(new Date(r.completedAt));if(date>=from&&date<=to)seen.add(r.id);
 }
 return seen.size;
}
export function periodStats(s:State,from:string,to:string){
 const rows=evidence(s).filter(x=>x.date>=from&&x.date<=to),minutes=rows.reduce((n,x)=>n+x.minutes,0),questions=rows.reduce((n,x)=>n+x.questions,0),hits=rows.reduce((n,x)=>n+x.hits,0);
 return {minutes,questions,hits,accuracy:questions?hits/questions*100:null,days:new Set(rows.filter(x=>x.minutes>0||x.questions>0).map(x=>x.date)).size,reviews:completedReviews(s,from,to)};
}
export function weekComparison(s:State,anchor:string,asOf=today()){
 const start=weekStart(anchor),end=shiftDay(start,6),future=start>asOf,partial=!future&&end>asOf,through=future?shiftDay(start,-1):partial?asOf:end;
 const previousStart=shiftDay(start,-7),previousThrough=shiftDay(through,-7);
 const current=periodStats(s,start,through),previous=periodStats(s,previousStart,previousThrough);
 return {start,end,through,previousStart,previousThrough,current,previous,partial,future,accuracyDelta:current.accuracy!==null&&previous.accuracy!==null?current.accuracy-previous.accuracy:null};
}
export function goalProgress(s:State,goal:WeeklyGoal,asOf=today()){
 goal=effectiveWeeklyGoal(goal,asOf);
 const done=periodStats(s,goal.weekStart,asOf<shiftDay(goal.weekStart,6)?asOf:shiftDay(goal.weekStart,6));
 return (['minutes','questions','reviews'] as const).flatMap(kind=>goal[kind]===null?[]:[{kind,target:goal[kind]!,value:done[kind],remaining:Math.max(0,goal[kind]!-done[kind]),percent:Math.min(100,done[kind]/goal[kind]!*100)}]);
}
export function goalDistribution(s:State,goal:WeeklyGoal,asOf=today()){
 goal=effectiveWeeklyGoal(goal,asOf);
 const progress=goalProgress(s,goal,asOf),todayMinutes=periodStats(s,asOf,asOf).minutes;
 const dates=Array.from({length:7},(_,i)=>shiftDay(goal.weekStart,i)).filter(date=>date>=asOf&&goal.availableDays.includes(new Date(date+'T12:00:00').getDay())).map(date=>({date,capacity:date===asOf?Math.floor(Math.max(0,goal.dailyMinutes-todayMinutes)):goal.dailyMinutes})).filter(d=>d.capacity>0);
 const remaining=Object.fromEntries(progress.map(p=>[p.kind,p.remaining])) as Partial<Record<'minutes'|'questions'|'reviews',number>>;
 const minutes=Math.ceil(remaining.minutes??0),capacity=dates.reduce((n,d)=>n+d.capacity,0);
 // Use each day's remaining capacity; largest remainders preserve exact integer totals.
 const allocate=(total:number)=>{
  if(!dates.length)return [];
  const raw=dates.map(d=>total*d.capacity/capacity),counts=raw.map(Math.floor),left=total-counts.reduce((a,b)=>a+b,0);
  const order=raw.map((v,i)=>({i,fraction:v-counts[i]})).sort((a,b)=>b.fraction-a.fraction||a.i-b.i);
  for(let i=0;i<left;i++)counts[order[i].i]++;
  return counts;
 };
 const allocatedMinutes=allocate(minutes),allocatedQuestions=allocate(remaining.questions??0),allocatedReviews=allocate(remaining.reviews??0);
 const rows=dates.map((d,i)=>({date:d.date,minutes:goal.minutes===null?null:allocatedMinutes[i],questions:goal.questions===null?null:allocatedQuestions[i],reviews:goal.reviews===null?null:allocatedReviews[i]}));
 return {rows,capacity,overCapacity:minutes>capacity,finished:progress.every(p=>p.remaining===0),dailyMinutes:goal.dailyMinutes};
}
export function timeByDiscipline(s:State,from:string,to:string){
 const objective=currentObjective(s),candidates=cycleCandidates(s),hasPriorities=candidates.some(c=>c.weight!==null||c.incidence!==null||c.macro!==null);
 const weights=candidates.map(c=>({id:c.disciplineId?`id:${c.disciplineId}`:c.discipline?`name:${disciplineName(c.title)}`:null,title:c.title,score:(c.weight===null?1:1+Math.log1p(c.weight))*(1+(c.incidence??0)/100)*(1+(c.macro??0)/100)}));
 const sum=weights.reduce((n,x)=>n+x.score,0);
 type Row={id:string;title:string;minutes:number;questions:number;hits:number;targetShare:number|null;share:number;gap:number|null;archived:boolean};
 const groups=new Map<string,Row>();
 for(const d of s.disciplines.filter(d=>d.objectiveId===objective&&!d.archived))groups.set(`id:${d.id}`,{id:`id:${d.id}`,title:d.name,minutes:0,questions:0,hits:0,targetShare:null,share:0,gap:null,archived:false});
 for(const w of weights){if(!w.id)continue;const row=groups.get(w.id)??{id:w.id,title:w.title,minutes:0,questions:0,hits:0,targetShare:null,share:0,gap:null,archived:false};row.targetShare=hasPriorities&&sum?w.score/sum*100:null;groups.set(w.id,row);}
 for(const item of evidence(s).filter(x=>x.date>=from&&x.date<=to&&(x.minutes>0||x.questions>0))){
  const d=s.disciplines.find(d=>d.id===item.disciplineId&&d.objectiveId===objective),name=item.discipline?.trim();
  const id=d?`id:${d.id}`:name?`name:${disciplineName(name)}`:'unassigned';
  const matched=name?[...groups.values()].find(g=>disciplineName(g.title)===disciplineName(name)):undefined;
  const key=d?id:matched?.id??id;
  const row=groups.get(key)??{id:key,title:d?.name??name??'Sem disciplina / simulado geral',minutes:0,questions:0,hits:0,targetShare:null,share:0,gap:null,archived:d?.archived??false};row.minutes+=item.minutes;row.questions+=item.questions;row.hits+=item.hits;groups.set(key,row);
 }
 const total=[...groups.values()].reduce((n,x)=>n+x.minutes,0),rows=[...groups.values()].map(row=>({...row,accuracy:row.questions?row.hits/row.questions*100:null,share:total?row.minutes/total*100:0,gap:total&&row.targetShare!==null?row.minutes/total*100-row.targetShare:null})).sort((a,b)=>b.minutes-a.minutes||a.title.localeCompare(b.title,'pt-BR'));
 const neglected=rows.filter(r=>r.gap!==null&&r.gap<=-10&&!r.archived).sort((a,b)=>a.gap!-b.gap!).slice(0,3);
 return {rows,total,hasPriorities,neglected,unassigned:rows.find(r=>r.id==='unassigned')?.minutes??0};
}
export function formatStudyTime(minutes:number){
 const rounded=Math.round(minutes);if(!rounded&&minutes>0)return '< 1 min';
 const hours=Math.floor(rounded/60),rest=rounded%60;return hours?`${hours} h${rest?` ${rest} min`:''}`:`${rounded} min`;
}
