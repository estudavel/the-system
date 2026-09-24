import {type State,today} from './model.ts';
import {type Recommendation} from './engine.ts';
import {themeRecommendations} from './theme-agent.ts';

/** Offer actual user content. A suggestion alone never starts or credits a session. */
export function missionFocusTargets(s:State,activity:'minutes'|'questions'|'reviews',date=today()):Recommendation[]{
 const targets:Recommendation[]=[];
 if(activity==='reviews'){
  const last=[...s.sessions].filter(x=>x.date<date&&x.kind!=='daily'&&x.minutes>0).sort((a,b)=>b.date.localeCompare(a.date))[0];
  const course=s.contestSubjects.find(c=>c.id===last?.courseId);
  if(last&&course)targets.push({id:`previous:${last.id}`,kind:'reinforcement',title:last.title,subtitle:course.name,reason:'Retome um conteúdo que você já estudou.',score:1,priority:1,rank:'D',subjectId:course.subjectId,microtopicId:s.microtopics.some(m=>m.id===last.microtopicId&&m.courseId===course.id)?last.microtopicId??null:null,courseId:course.id,reviewId:null,blockId:null,group:0});
 }
 for(const item of themeRecommendations(s,date,true)){
  if(item.kind==='cycle'||item.kind==='recall'||!item.courseId||!s.contestSubjects.some(c=>c.id===item.courseId))continue;
  const micros=s.microtopics.filter(m=>m.courseId===item.courseId&&!m.done);
  const picks=micros.length?micros.slice(0,3):s.microtopics.some(m=>m.courseId===item.courseId)?[]:[null];
  for(const micro of picks){
   if(targets.some(x=>x.courseId===item.courseId&&x.microtopicId===(micro?.id??null)))continue;
   targets.push({...item,id:`mission:${item.courseId}:${micro?.id??'theme'}`,title:micro?.title??item.title,subtitle:micro?item.title:item.subtitle,microtopicId:micro?.id??null});
   if(targets.length>=6)return targets;
  }
 }
 return targets;
}
