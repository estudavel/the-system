import {cycleBinding} from './cycle-planner.ts';
import {minimumStudyMinutes,studyGoalMinutes,type StudyTimeChoice} from './study-time.ts';
import {type State,type SessionSummary,sessionSummarySchema,recordStudy,daily,isMaintenanceDay,today,shiftDay,uid,addFeed,stats} from './model.ts';
import {recommendations,coursePriority,portalRank,startFocus,pauseFocus,elapsedMs,scheduleFirstReview,rateRecall,nextRecallStage,recallIntervals,type Recommendation,type Rating} from './engine.ts';
import {currentObjective,reviewAvailable} from './content-organization.ts';

export function themeRecommendations(s:State,date=today(),includeDeferred=false):Recommendation[]{
 const legacy=recommendations(s,date),queue:Recommendation[]=[],groups=new Map<string,Recommendation>();
 const maintenance=isMaintenanceDay(s,date),mission=maintenance?daily(s,date):null;
 const remaining=mission&&!mission.claimed?Math.max(0,(mission.items?.[0]?.target??0)-(mission.items?.[0]?.progress??0)):0;
 const reviewItems:Recommendation[]=maintenance?s.reviews.filter(r=>!r.done&&(r.objectiveId??s.contestProfile.id)===currentObjective(s)&&reviewAvailable(s,r)&&(!r.due||r.due<=date)).sort((a,b)=>(a.due??date).localeCompare(b.due??date)||a.id.localeCompare(b.id)).slice(0,Math.ceil(remaining)).map((r,i)=>({id:`review:${r.id}`,kind:'recall',title:r.title,subtitle:'Manutenção · Revisões',score:1,priority:1000-i,rank:'D',reason:'Consolide o que estudou. Atrasos primeiro, depois as revisões de hoje.',subjectId:r.subjectId,microtopicId:r.microtopicId??null,reviewId:r.id,blockId:null,group:-1})):legacy.filter(x=>x.kind==='recall');
 for(const item of reviewItems){
  const courseId=s.microtopics.find(m=>m.id===item.microtopicId)?.courseId,course=s.contestSubjects.find(c=>c.id===courseId),key=courseId??item.id;
  const prior=groups.get(key);
  if(prior){prior.reviewIds!.push(item.reviewId!);prior.priority=Math.max(prior.priority,item.priority);prior.reason=`${prior.reviewIds!.length} recalls devidos neste tema. Memória primeiro.`;}
  else groups.set(key,{...item,id:`recall-theme:${key}`,courseId:courseId??null,title:course?.name??item.title,subtitle:course?.discipline??item.subtitle,microtopicId:null,reviewIds:[item.reviewId!],reason:'Recall devido. Revise os conteúdos deste tema antes de avançar.'});
 }
 queue.push(...groups.values());
 if(maintenance&&remaining>0&&mission?.items?.[0]?.unit==='min'){
  const prior=s.sessions.filter(x=>(x.objectiveId??s.contestProfile.id)===currentObjective(s)&&x.kind!=='daily'&&x.minutes>0&&x.date<date).sort((a,b)=>b.date.localeCompare(a.date))[0];
  queue.push({id:'maintenance:fallback',goalMinutes:minimumStudyMinutes,kind:'reinforcement',title:prior?.title??'Primeiro passo de hoje',subtitle:`Manutenção · ${minimumStudyMinutes} minutos`,score:1,priority:1000,rank:'D',reason:prior?`Retome este conteúdo e salve ${minimumStudyMinutes} minutos como Revisão.`:`Comece com ${minimumStudyMinutes} minutos de Teoria ou Revisão e salve sua caçada.`,subjectId:prior?.subjectId??null,courseId:prior?.courseId&&s.contestSubjects.some(c=>c.id===prior.courseId)?prior.courseId:null,microtopicId:null,reviewId:null,blockId:null,group:-1});
 }

 for(const c of s.contestSubjects.filter(c=>(c.objectiveId??s.contestProfile.id)===currentObjective(s)&&!c.archived&&!s.subjects.find(x=>x.id===c.subjectId)?.archived&&!s.disciplines.find(d=>d.id===c.disciplineId)?.archived)){
  if(groups.has(c.id))continue;
  const all=s.microtopics.filter(m=>m.courseId===c.id),pending=all.filter(m=>!m.done);if(all.length&&!pending.length)continue;
  const p=coursePriority(c),base=p.score,factor=all.length?1+pending.length/all.length:1;
  const sessions=s.sessions.filter(x=>x.courseId===c.id||all.some(m=>m.id===x.microtopicId)),last=sessions.map(x=>x.date).sort().at(-1);
  const resume=sessions.length>0,rank=portalRank(base),group={S:1,A:2,B:3,C:4,D:5}[rank];
  queue.push({id:`theme:${c.id}`,courseId:c.id,kind:resume?'reinforcement':'portal',title:c.name,subtitle:c.discipline,score:base,priority:base*factor*(resume?1.15:1),rank,reason:`Score ${base.toFixed(2)} × incompletude ${factor.toFixed(2)}${resume?' × retomada 1,15':''}. ${pending.length}/${all.length} microtemas pendentes.${last?` Última caçada: ${last}.`:''}`,subjectId:c.subjectId,microtopicId:null,reviewId:null,blockId:null,group});
 }
 queue.push(...legacy.filter(x=>x.kind==='cycle'));
 const deferred=new Set((s.agentDeferrals??[]).filter(x=>x.until>date).map(x=>x.id));
 const ordered=queue.filter(x=>includeDeferred||!deferred.has(x.id)).sort((a,b)=>a.group-b.group||b.priority-a.priority);
 const choice=s.agentChoice?.date===date?ordered.find(x=>x.id===s.agentChoice?.id):undefined;
 return choice?[{...choice,reason:`Escolhido por você para hoje. ${choice.reason}`},...ordered.filter(x=>x.id!==choice.id)]:ordered;
}
/** A short, actionable session from the existing queue; no progress is granted until saved. */
export function recommendationForTime(s:State,available:StudyTimeChoice,date=today()):Recommendation|null {
 const minutes=studyGoalMinutes(available);
 const queue=themeRecommendations(s,date);
 const chosen=s.agentChoice?.date===date?queue.find(x=>x.id===s.agentChoice?.id):undefined;
 const urgent=chosen?(chosen.kind==='recall'?chosen:undefined):queue.find(x=>x.kind==='recall');
 if(urgent){
  const ids=(urgent.reviewIds??(urgent.reviewId?[urgent.reviewId]:[])).slice(0,Math.max(1,Math.floor(minutes/5)));
  const titles=ids.map(id=>s.reviews.find(r=>r.id===id)?.title).filter(Boolean);
  return {...urgent,reviewIds:ids,reviewId:ids[0]??null,goalMinutes:Math.min(minutes,Math.max(minimumStudyMinutes,ids.length*5)),activity:'review',objective:`Tente lembrar ${titles.slice(0,2).join(' e ')}${titles.length>2?` e mais ${titles.length-2} revisão(ões)`:''} antes de conferir. Use o tempo restante para reforçar o conteúdo.`};
 }
 const mission=daily(s,date);
 const questionsDue=!mission.claimed&&mission.items?.some(x=>x.kind==='questions'&&x.progress<x.target);
 const item=chosen??queue.find(x=>x.kind!=='cycle'||(!questionsDue&&studyGoalMinutes(s.cycleBlocks.find(b=>b.id===x.blockId)?.durationMinutes,60)<=minutes))??queue.find(x=>x.kind==='cycle');
 if(!item)return null;
 const courseId=item.courseId??s.microtopics.find(m=>m.id===item.microtopicId)?.courseId;
 const micro=s.microtopics.find(m=>m.id===item.microtopicId)??s.microtopics.find(m=>m.courseId===courseId&&!m.done);
 const count=minutes===25?10:20;
 const activity=questionsDue&&!isMaintenanceDay(s,date)?'questions' as const:'theory' as const;
 const goalMinutes=item.id==='maintenance:fallback'?minimumStudyMinutes:item.kind==='cycle'?Math.min(minutes,studyGoalMinutes(s.cycleBlocks.find(b=>b.id===item.blockId)?.durationMinutes,minutes)):minutes;
 const target=micro?.title??item.title;
 return {...item,goalMinutes,activity,objective:activity==='questions'?`Resolva ${count} questões de ${target} e registre os acertos.`:item.kind==='cycle'?`Avance no bloco ${item.title} por ${goalMinutes} minutos.`:`Estude ${target} por ${goalMinutes} minutos e anote o que conseguiu explicar.`};
}
export function deferRecommendation(s:State,id:string,date=today()) {
 if(s.activeFocus)throw Error('Finalize ou descarte a sessão antes de ajustar a fila.');
 const row=themeRecommendations(s,date,true).find(x=>x.id===id);if(!row)throw Error('Esta sugestão não está mais disponível.');
 s.agentDeferrals=[...(s.agentDeferrals??[]).filter(x=>x.id!==id&&x.until>date),{id,title:row.title,until:shiftDay(date,1)}];
 if(s.agentChoice?.id===id)s.agentChoice=null;
}
export function restoreRecommendation(s:State,id:string) {s.agentDeferrals=(s.agentDeferrals??[]).filter(x=>x.id!==id);}
export function chooseRecommendation(s:State,id:string,date=today()) {
 if(s.activeFocus)throw Error('Finalize ou descarte a sessão antes de ajustar a fila.');
 if(!themeRecommendations(s,date,true).some(x=>x.id===id))throw Error('Esta sugestão não está mais disponível.');
 restoreRecommendation(s,id);s.agentChoice={id,date};
}
export function openStudiedSummary(s:State,item:Recommendation,now=Date.now()) {
 startFocus(s,item,now);openSessionSummary(s,now);
 s.activeFocus!.summary!.durationEdited=true;
}
export function nextRecallDate(stage:number,rating:Rating,date=today()){
 const next=nextRecallStage(stage,rating);
 return next>4?null:shiftDay(date,recallIntervals[next]);
}
export function openSessionSummary(s:State,now=Date.now()){
 const f=s.activeFocus;if(!f)throw Error('Nenhuma caçada em andamento.');f.courseId??=s.microtopics.find(m=>m.id===f.microtopicId)?.courseId??null;pauseFocus(s,now);
 const minutes=Math.floor(elapsedMs(f,now)/1000)/60;
 if(!f.summary)f.summary={minutes,durationEdited:false,activity:f.kind==='recall'||(isMaintenanceDay(s)&&s.sessions.some(x=>x.kind!=='daily'&&x.minutes>0&&x.date<today()))?'review':'theory',questions:0,hits:0,note:f.notes,cycleComplete:false,selections:[],recalls:(f.reviewIds??(f.reviewId?[f.reviewId]:[])).map(id=>{const r=s.reviews.find(x=>x.id===id);return {reviewId:id,attempt:id===f.reviewId?f.attempt:'',revealed:id===f.reviewId?f.answerRevealed:false,rating:'good',nextDue:nextRecallDate(r?.stage??0,'good')};})};
 else {if(!f.summary.durationEdited)f.summary.minutes=minutes;f.summary.note=f.notes;}
 f.phase='summary';
}
/** Atomic even outside the React store: validate and apply to a draft, then commit once. */
export function saveSessionSummary(s:State){
 const before=stats(s);
 const firstStudy=!s.sessions.some(x=>x.kind!=='daily'&&x.minutes>0);
 const draft=structuredClone(s),f=draft.activeFocus;
 if(!f?.summary||f.phase!=='summary')throw Error('Abra o resumo antes de salvar.');
 const data=sessionSummarySchema.parse(f.summary),seconds=Math.round(data.minutes*60);
 if(seconds<=0)throw Error('Informe uma duração maior que zero.');
 if(draft.sessions.some(x=>x.focusId===f.id))throw Error('Esta caçada já foi salva.');
 if(f.courseId&&!draft.contestSubjects.some(c=>c.id===f.courseId))throw Error('O tema foi removido.');
 if(data.activity!=='questions'&&(data.questions||data.hits))throw Error('Selecione Questões para registrar os resultados.');
 if(new Set(data.selections.map(x=>x.microtopicId)).size!==data.selections.length)throw Error('Microtema duplicado.');
 const studied=data.selections.map(x=>{
  const m=draft.microtopics.find(m=>m.id===x.microtopicId);
  if(!m||m.courseId!==f.courseId)throw Error('Microtema não pertence ao tema da caçada.');
  if(x.status==='done'&&x.due<today())throw Error('A próxima revisão não pode ficar no passado.');
  return {...x,title:m.title};
 });
 const allowed=f.reviewIds??(f.reviewId?[f.reviewId]:[]),performed=data.recalls.filter(x=>x.revealed);
 if(new Set(data.recalls.map(x=>x.reviewId)).size!==data.recalls.length)throw Error('Recall duplicado.');
 for(const r of performed){
  if(!allowed.includes(r.reviewId)||!draft.reviews.some(x=>x.id===r.reviewId&&!x.done))throw Error('Recall indisponível.');
  if(!r.attempt.trim())throw Error('Escreva sua tentativa antes de concluir o recall.');
  if(r.nextDue&&r.nextDue<today())throw Error('A próxima revisão não pode ficar no passado.');
 }
 const scheduled:{title:string;due:string|null}[]=[];
 for(const item of studied){
  const m=draft.microtopics.find(m=>m.id===item.microtopicId)!;
  if(item.status==='done'&&!m.done){m.done=true;m.completedAt=new Date().toISOString();scheduleFirstReview(draft,m);const r=draft.reviews.find(r=>r.microtopicId===m.id&&!r.done)!;r.due=item.due;scheduled.push({title:m.title,due:r.due});}
 }
 for(const entry of performed){
  const old=draft.reviews.find(r=>r.id===entry.reviewId)!,seriesId=old.seriesId??old.id;
  const next=rateRecall(draft,old.id,entry.rating,entry.attempt,false,entry.nextDue);
  if(next){const pending=draft.reviews.find(r=>r.seriesId===seriesId&&!r.done)!;scheduled.push({title:old.title,due:pending.due});}
  else scheduled.push({title:old.title,due:null});
 }
 if(data.cycleComplete&&f.blockId){const b=draft.cycleBlocks.find(x=>x.id===f.blockId);if(!b)throw Error('Bloco removido.');b.done=true;b.completedAt=new Date().toISOString();}
 recordStudy(draft,f.title,f.kind==='free'?'free-focus':f.kind==='recall'?'recall':f.kind==='cycle'?'cycle':f.kind==='reinforcement'?'reinforcement':'portal',seconds/60,f.subjectId,{seconds,focusId:f.id,courseId:f.courseId??null,microtopicId:f.microtopicId??null,reviewIds:performed.map(r=>r.reviewId),activity:data.activity,objective:f.objective,objectiveResult:data.objectiveResult,questions:data.questions,hits:data.hits,studied:studied.map(({microtopicId,title,status})=>({microtopicId,title,status})),note:data.note,origin:f.kind==='free'?'focus':'agent',completed:f.kind==='cycle'?data.cycleComplete:true,blockId:f.blockId??undefined});
 if(studied.some(x=>x.status==='done')&&data.activity==='theory'){
  let q=draft.quests.find(x=>x.date===today());if(!q){q={date:today(),steps:[false,false,false,false,false,false],claimed:false};draft.quests.push(q);}if(!q.claimed)q.steps[1]=true;
 }
 draft.activeFocus=null;draft.agentChoice=null;addFeed(draft,`Caçada salva: ${f.title}. ${(seconds/60).toFixed(1)} min · ${studied.length} microtemas abordados.`);
 const nextBlock=f.blockId?draft.cycleBlocks.slice(0,draft.cycleBlockCount??20).sort((a,b)=>a.number-b.number).find(b=>!b.done&&b.subject.trim()&&cycleBinding(draft,b).available):undefined;
 const after=stats(draft);
 Object.assign(s,draft);return {activity:data.activity,questions:data.questions,hits:data.hits,recalls:performed.length,xpGained:Math.max(0,after.xp-before.xp),goldGained:Math.max(0,after.gold-before.gold),levelBefore:before.level,levelAfter:after.level,cycle:f.blockId?{completed:data.cycleComplete,next:nextBlock?{title:cycleBinding(draft,nextBlock).title,number:nextBlock.number,minutes:studyGoalMinutes(nextBlock.durationMinutes,60)}:null}:null,firstStudy,title:f.title,seconds,scheduled,studied:studied.length,pendingRecalls:draft.reviews.filter(r=>allowed.includes(r.id)&&!r.done).length,nextTitle:themeRecommendations(draft)[0]?.title??null};
}
