import {type Review,type State,today,shiftDay,uid} from './model.ts';

export type RecallRating='hard'|'good'|'easy';
export const defaultMinutesPerReview=5;

/** Estimate minutes from days with recorded recall sessions; fall back transparently until there is a sample. */
export function estimateMinutesPerReview(s:State){
 const linkedByDate=new Map<string,{minutes:number;reviews:Set<string>}>();
 for(const row of s.sessions){
  if(row.kind==='daily')continue;
  const minutes=(row.seconds??row.minutes*60)/60;
  if(minutes<=0)continue;
  const ids=[...new Set(row.reviewIds??[])];
  if(!ids.length)continue;
  const bucket=linkedByDate.get(row.date)??{minutes:0,reviews:new Set<string>()};
  bucket.minutes+=minutes;ids.forEach(id=>bucket.reviews.add(id));linkedByDate.set(row.date,bucket);
 }
 const samples=[...linkedByDate.values()].flatMap(x=>x.reviews.size?[x.minutes/x.reviews.size]:[]);
 // Older saved sessions predate reviewIds. Use only recall/review sessions and
 // pair them with the recall history from the same day; ignore unrelated work.
 const legacyMinutes=new Map<string,number>();
 for(const row of s.sessions){if(row.kind==='daily'||row.reviewIds?.length||!(row.kind==='recall'||row.kind==='review'))continue;legacyMinutes.set(row.date,(legacyMinutes.get(row.date)??0)+(row.seconds??row.minutes*60)/60);}
 for(const [date,minutes] of legacyMinutes){
  const linkedCount=linkedByDate.get(date)?.reviews.size??0;
  const count=Math.max(0,s.recallHistory.filter(h=>h.date===date).length-linkedCount);
  if(count&&minutes>0)samples.push(minutes/count);
 }
 samples.sort((a,b)=>a-b);
 if(!samples.length)return {minutes:defaultMinutesPerReview,samples:0,estimated:false};
 const mid=Math.floor(samples.length/2),median=samples.length%2?samples[mid]:(samples[mid-1]+samples[mid])/2;
 return {minutes:Math.round(Math.max(1,Math.min(20,median))*10)/10,samples:samples.length,estimated:true};
}

export function reviewLoad(reviews:Review[],date=today()){
 const pending=reviews.filter(r=>!r.done),overdue=pending.filter(r=>!!r.due&&r.due<date),dueToday=pending.filter(r=>r.due===date),future=pending.filter(r=>!!r.due&&r.due>date),undated=pending.filter(r=>!r.due);
 return {pending,overdue,dueToday,urgent:[...overdue,...dueToday],future,undated};
}

export function recurringDifficulty(s:State,r:Review){
 const seriesId=r.seriesId??r.id;
 const recent=s.recallHistory.filter(h=>h.seriesId===seriesId||(!r.seriesId&&h.reviewId===r.id)).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).slice(0,3);
 const hard=recent.filter(h=>h.rating==='hard').length;
 return {recent:recent.length,hard,recurring:recent.length>=2&&hard>=2,lastRating:recent[0]?.rating??null};
}

export function intervalFeedback(s:State){
 const suggestions=s.recallHistory.filter(h=>h.suggestedDue!==undefined&&h.suggestedDue!==null);
 const changed=suggestions.filter(h=>h.nextDue!==h.suggestedDue).length;
 const evaluated=suggestions.filter(h=>h.followUpRating!==undefined);
 const helpful=evaluated.filter(h=>h.followUpRating==='good'||h.followUpRating==='easy').length;
 return {suggestions:suggestions.length,changed,changeRate:suggestions.length?Math.round(changed/suggestions.length*100):null,evaluated:evaluated.length,helpful,helpfulRate:evaluated.length?Math.round(helpful/evaluated.length*100):null};
}

export type ReviewMove={reviewId:string;fromDate:string;toDate:string};
export type ReviewRecoveryPlan={fromDate:string;days:number;dailyCapacity:number;moves:ReviewMove[];remaining:string[];loadByDate:{date:string;existing:number;moved:number;total:number}[]};

/** Make a balanced preview while respecting each chosen day's total capacity, including work already scheduled there. */
export function planOverdueRecovery(reviews:Review[],fromDate=today(),days=7,dailyCapacity=5):ReviewRecoveryPlan{
 const span=Math.max(1,Math.min(14,Math.trunc(days))),capacity=Math.max(1,Math.min(20,Math.trunc(dailyCapacity)));
 const dates=Array.from({length:span},(_,i)=>shiftDay(fromDate,i));
 const pending=reviews.filter(r=>!r.done),overdue=pending.filter(r=>!!r.due&&r.due<fromDate).sort((a,b)=>a.due!.localeCompare(b.due!)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
 const existing=new Map(dates.map(date=>[date,pending.filter(r=>r.due===date).length]));
 const moved=new Map(dates.map(date=>[date,0]));
 const moves:ReviewMove[]=[],remaining:string[]=[];
 for(const r of overdue){
  const target=dates.filter(date=>(existing.get(date)??0)+(moved.get(date)??0)<capacity).sort((a,b)=>((existing.get(a)??0)+(moved.get(a)??0))-((existing.get(b)??0)+(moved.get(b)??0))||a.localeCompare(b))[0];
  if(!target){remaining.push(r.id);continue;}
  moved.set(target,(moved.get(target)??0)+1);moves.push({reviewId:r.id,fromDate:r.due!,toDate:target});
 }
 return {fromDate,days:span,dailyCapacity:capacity,moves,remaining,loadByDate:dates.map(date=>({date,existing:existing.get(date)??0,moved:moved.get(date)??0,total:(existing.get(date)??0)+(moved.get(date)??0)}))};
}

export function recordReviewDateChange(s:State,reviewId:string,fromDate:string|null,toDate:string|null,source:'manual'|'recovery',createdAt=new Date().toISOString()){
 if(fromDate===toDate)return false;
 s.reviewReschedules??=[];
 s.reviewReschedules.push({id:uid(),reviewId,fromDate,toDate,createdAt,source});
 return true;
}

export function applyOverdueRecovery(s:State,plan:ReviewRecoveryPlan,createdAt=new Date().toISOString()){
 const valid:ReviewMove[]=[];
 for(const move of plan.moves){const r=s.reviews.find(x=>x.id===move.reviewId&&!x.done&&x.due===move.fromDate);if(!r)continue;r.due=move.toDate;recordReviewDateChange(s,r.id,move.fromDate,move.toDate,'recovery',createdAt);valid.push(move);}
 return valid.length;
}
