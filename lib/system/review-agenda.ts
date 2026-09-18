import {type Review,type State,shiftDay,today} from './model.ts';
export function reviewBucket(r:Review,date=today()){
 return r.done?'done':!r.due?'undated':r.due<date?'overdue':r.due===date?'today':'future';
}
export function reviewAgenda(reviews:Review[],filter='pending',date=today(),selected:string|null=null,query=''){
 const search=query.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 return reviews.filter(r=>{
  const bucket=reviewBucket(r,date);
  return (filter==='all'||(filter==='pending'?!r.done:bucket===filter))&&(!selected||r.due===selected)&&(!search||r.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(search));
 }).sort((a,b)=>Number(a.done)-Number(b.done)||(a.due??'9999-12-31').localeCompare(b.due??'9999-12-31')||a.title.localeCompare(b.title));
}
export function reviewWeek(reviews:Review[],start=today()){
 return Array.from({length:7},(_,i)=>{const date=shiftDay(start,i);return {date,count:reviews.filter(r=>!r.done&&r.due===date).length};});
}
export function reviewContentHistory(s:State,r:Review){
 const reviews=s.reviews.filter(x=>r.microtopicId?x.microtopicId===r.microtopicId:r.seriesId?x.seriesId===r.seriesId:x.id===r.id);
 const ids=new Set(reviews.map(x=>x.id));
 const sessions=s.sessions.filter(x=>x.kind!=='daily'&&(r.microtopicId?(x.microtopicId===r.microtopicId||x.studied?.some(m=>m.microtopicId===r.microtopicId)):!!r.subjectId&&x.subjectId===r.subjectId)).sort((a,b)=>b.date.localeCompare(a.date));
 const recalls=s.recallHistory.filter(x=>ids.has(x.reviewId)||(!!r.seriesId&&x.seriesId===r.seriesId)).sort((a,b)=>b.date.localeCompare(a.date));
 return {sessions,recalls,pending:reviews.filter(x=>!x.done).sort((a,b)=>(a.due??'9999').localeCompare(b.due??'9999'))};
}
