import {cycleBinding,cycleTopics} from './cycle-planner.ts';
import {minimumStudyMinutes,studyGoalMinutes} from './study-time.ts';
import {currentObjective,reviewAvailable} from './content-organization.ts';
import {type State,type ContestSubject,type Microtopic,type ActiveFocus,type Review,uid,today,shiftDay,recordStudy,addFeed,stats,subjectStats,streak} from './model.ts';

export const recallIntervals=[1,3,7,14,30] as const;
export type Rating='hard'|'good'|'easy';
export type PortalRank='S'|'A'|'B'|'C'|'D';
export type Recommendation={goalMinutes?:number;objective?:string;activity?:'theory'|'questions'|'review'|'practice';courseId?:string|null;reviewIds?:string[];id:string;kind:'recall'|'portal'|'cycle'|'reinforcement';title:string;subtitle:string;score:number;priority:number;rank:PortalRank;reason:string;subjectId:string|null;microtopicId:string|null;reviewId:string|null;blockId:string|null;group:number};
export function portalRank(score:unknown):PortalRank {const n=typeof score==='number'&&Number.isFinite(score)?score:0;return n>=20?'S':n>=10?'A':n>=5?'B':n>=2?'C':'D';}
export function calculatePriority(weight:unknown,macro:unknown,micro:unknown){
  const read=(v:unknown,fallback:number,max:number)=>v===null||v===undefined||v===''?fallback:typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max?v:NaN;
  const w=read(weight,1,100),ma=read(macro,0,100)/100,mi=read(micro,0,100)/100;
  if(![w,ma,mi].every(Number.isFinite))return {score:0,calculated:0,floor:0,rank:'D' as PortalRank,valid:false};
  const rounded=(n:number)=>Math.round(n*1e12)/1e12;
  const calculated=rounded(w*ma*mi*1000),floor=rounded(w*ma*15),score=Math.max(calculated,floor);
  return {score,calculated,floor,rank:portalRank(score),valid:true};
}
export function coursePriority(course:ContestSubject,micro?:Microtopic){return calculatePriority(course.weight,course.macro,micro?.incidence??course.incidence);}
export function daysLate(due:string,date=today()){return Math.max(0,Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(due+'T12:00:00Z'))/86400000));}
export function recommendations(s:State,date=today()):Recommendation[]{
  const queue:Recommendation[]=[];
  for(const r of s.reviews.filter(x=>!x.done&&x.due&&x.due<=date&&(x.objectiveId??s.contestProfile.id)===currentObjective(s)&&reviewAvailable(s,x))){
    const micro=s.microtopics.find(x=>x.id===r.microtopicId),course=s.contestSubjects.find(x=>x.id===micro?.courseId);
    const base=course?coursePriority(course,micro).score:1,late=daysLate(r.due!,date),multiplier=2+Math.min(late,30)/10;
    queue.push({id:`review:${r.id}`,kind:'recall',title:r.title,subtitle:`R${(r.stage??0)+1} · ${course?.name??'Recuperação ativa'}`,score:base,priority:Math.max(1,base)*multiplier,rank:portalRank(base),reason:`${late?`${late} dia(s) de atraso`:'Recall previsto para hoje'}. Memória primeiro; multiplicador ${multiplier.toFixed(1)}×.`,subjectId:r.subjectId,microtopicId:r.microtopicId??null,reviewId:r.id,blockId:null,group:0});
  }
  for(const course of s.contestSubjects.filter(c=>(c.objectiveId??s.contestProfile.id)===currentObjective(s)&&!c.archived&&!s.subjects.find(x=>x.id===c.subjectId)?.archived&&!s.disciplines.find(d=>d.id===c.disciplineId)?.archived)){
    const all=s.microtopics.filter(m=>m.courseId===course.id),remaining=all.filter(m=>!m.done),factor=all.length?1+remaining.length/all.length:1;
    for(const micro of remaining){
      const base=coursePriority(course,micro),started=s.sessions.some(x=>x.microtopicId===micro.id&&(x.seconds??x.minutes*60)>0);
      const rankGroup={S:1,A:2,B:3,C:4,D:5}[base.rank];
      queue.push({id:`micro:${micro.id}`,kind:started?'reinforcement':'portal',title:micro.title,subtitle:course.name,score:base.score,priority:base.score*factor,rank:base.rank,reason:`${started?'Caçada anterior ainda incompleta. ':''}Score ${base.score.toFixed(2)} × incompletude ${factor.toFixed(2)}. ${remaining.length}/${all.length} microtemas pendentes. ${course.macro===null?'Defina a representatividade para refinar a prioridade.':''}`,subjectId:course.subjectId,microtopicId:micro.id,reviewId:null,blockId:null,group:started?7:rankGroup});
    }
  }
  const blocks=[...s.cycleBlocks.slice(0,s.cycleBlockCount??20)].filter(x=>!x.done&&x.subject.trim()&&cycleBinding(s,x).available).sort((a,b)=>a.number-b.number);
  for(const b of blocks){const link=cycleBinding(s,b);queue.push({id:`cycle:${b.id}`,kind:'cycle',title:link.title,subtitle:`Bloco ${b.number} · ciclo de estudos`,score:0,priority:21-b.number,rank:'D',reason:`Siga a ordem planejada do ciclo. Meta: ${studyGoalMinutes(b.durationMinutes,60)} minutos.`,subjectId:link.subjectId,courseId:link.courseId,goalMinutes:studyGoalMinutes(b.durationMinutes,60),microtopicId:null,reviewId:null,blockId:b.id,group:6});}
  return queue.sort((a,b)=>a.group-b.group||b.priority-a.priority);
}
export function elapsedMs(f:ActiveFocus,now=Date.now()){return Math.max(0,f.accumulatedMs+(f.startedAt===null?0:Math.max(0,now-f.startedAt)));}
export function startFocus(s:State,item?:Recommendation,now=Date.now(),goal=item?.goalMinutes??minimumStudyMinutes){
  goal=studyGoalMinutes(goal);
  if(s.activeDungeon)throw Error('Conclua ou abandone a Dungeon antes de iniciar um foco.');
  if(s.activeFocus)throw Error('Retome ou finalize a caçada em andamento antes de abrir outra.');
  if(item?.kind==='cycle'){const block=s.cycleBlocks.find(b=>b.id===item.blockId);if(!block||block.done||!cycleBinding(s,block).available)throw Error('Bloco indisponível. Confira seu ciclo.');if(item.courseId&&!cycleTopics(s,block.id).some(t=>t.courseId===item.courseId))throw Error('O tema não pertence mais a este bloco. Escolha novamente.');}
  const pending=s.microtopics.find(m=>m.courseId===item?.courseId&&!m.done);
  s.activeFocus={id:uid(),courseId:item?.courseId??(item?.microtopicId?s.microtopics.find(m=>m.id===item.microtopicId)?.courseId:null)??null,reviewIds:item?.reviewIds??(item?.reviewId?[item.reviewId]:[]),kind:item?.kind??'free',title:item?.title??'Foco livre',subtitle:item?.subtitle??'Caçada pessoal',objective:item?.objective??(item?.kind==='recall'?`Tente lembrar ${item.reviewIds?.length??1} revisão(ões) antes de consultar o material.`:item?.microtopicId?`Estude o microtema ${item.title}.`:item?.kind==='cycle'?`Avance no bloco ${item.title}.`:pending?`Estude ${pending.title} e registre o que aprendeu.`:'Escolha uma atividade concreta e registre o que fez.'),subjectId:item?.subjectId??null,microtopicId:item?.microtopicId??null,reviewId:item?.reviewId??null,blockId:item?.blockId??null,startedAt:now,accumulatedMs:0,lastSeenAt:now,goalMinutes:goal,notes:'',attempt:'',answerRevealed:false,createdAt:new Date(now).toISOString(),recovered:false};
  const f=s.activeFocus;f.summary={minutes:0,durationEdited:false,activity:item?.activity??(f.kind==='recall'?'review':'theory'),questions:0,hits:0,note:'',cycleComplete:false,selections:[],recalls:(f.reviewIds??[]).map(id=>{const r=s.reviews.find(x=>x.id===id),stage=(r?.stage??0)+1;return {reviewId:id,attempt:'',revealed:false,rating:'good',nextDue:stage>4?null:shiftDay(today(),recallIntervals[stage])};})};
}
export function pauseFocus(s:State,now=Date.now()){if(!s.activeFocus)return;const f=s.activeFocus;f.accumulatedMs=elapsedMs(f,now);f.startedAt=null;f.lastSeenAt=now;}
export function resumeFocus(s:State,now=Date.now()){if(!s.activeFocus)return;const f=s.activeFocus;if(f.startedAt!==null)return;f.startedAt=now;f.lastSeenAt=now;f.recovered=false;}
export function recoverFocus(s:State){if(s.activeFocus){pauseFocus(s,s.activeFocus.lastSeenAt);s.activeFocus.recovered=true;}return s;}
/** Account snapshots omit device clocks. Restore only an unsaved, still valid local draft. */
export function restoreDeviceFocus(seed:State,local:State|null){
  const focus=local?.activeFocus,objectiveId=currentObjective(seed);
  if(!focus||!local||seed.activeFocus||seed.activeDungeon||local.activeDungeon||
    currentObjective(local)!==objectiveId||local.profile.createdDay!==seed.profile.createdDay||
    !seed.objectives.some(o=>o.id===objectiveId&&!o.archived)||seed.sessions.some(x=>x.focusId===focus.id))return seed;
  const belongs=(row:{objectiveId?:string})=>(row.objectiveId??seed.contestProfile.id)===objectiveId;
  if(focus.subjectId&&!seed.subjects.some(x=>x.id===focus.subjectId&&!x.archived&&belongs(x)))return seed;
  if(focus.courseId&&!seed.contestSubjects.some(x=>x.id===focus.courseId&&!x.archived&&belongs(x)&&!seed.disciplines.find(d=>d.id===x.disciplineId)?.archived))return seed;
  if(focus.microtopicId&&!seed.microtopics.some(x=>x.id===focus.microtopicId&&seed.contestSubjects.some(c=>c.id===x.courseId&&!c.archived&&belongs(c))))return seed;
  if(focus.blockId&&!seed.cycleBlocks.some(x=>x.id===focus.blockId&&!x.done&&cycleBinding(seed,x).available))return seed;
  const reviewIds=new Set([...(focus.reviewIds??[]),...(focus.reviewId?[focus.reviewId]:[])]);
  if([...reviewIds].some(id=>!seed.reviews.some(r=>r.id===id&&!r.done&&belongs(r)&&reviewAvailable(seed,r))))return seed;
  if(focus.summary?.selections.some(x=>!seed.microtopics.some(m=>m.id===x.microtopicId&&m.courseId===focus.courseId)))return seed;
  seed.activeFocus=structuredClone(focus);
  return recoverFocus(seed);
}
function markQuest(s:State,index:number){let q=s.quests.find(x=>x.date===today());if(!q){q={date:today(),steps:[false,false,false,false,false,false],claimed:false};s.quests.push(q);}if(!q.claimed)q.steps[index]=true;}
export function scheduleFirstReview(s:State,micro:Microtopic){
  const current=s.reviews.find(r=>r.microtopicId===micro.id&&!r.done);if(current)return current.due;
  const course=s.contestSubjects.find(c=>c.id===micro.courseId),id=uid(),due=shiftDay(today(),1);
  s.reviews.push({id,seriesId:id,title:micro.title,kind:'recall',subjectId:course?.subjectId??null,objectiveId:course?.objectiveId??currentObjective(s),microtopicId:micro.id,due,done:false,answer:micro.notes,completedAt:null,stage:0});return due;
}
export function nextRecallStage(stage:number,rating:Rating){return rating==='hard'?Math.max(0,stage-1):rating==='easy'?stage+2:stage+1;}
export function rateRecall(s:State,reviewId:string,rating:Rating,attempt:string,record=true,dueOverride?:string|null){
  const r=s.reviews.find(x=>x.id===reviewId);if(!r||r.done)throw Error('Este recall já foi concluído ou removido.');
  if(!attempt.trim())throw Error('Registre sua tentativa de lembrar antes de classificar o recall.');
  const stage=r.stage??0,seriesId=r.seriesId??r.id;
  const nextStage=nextRecallStage(stage,rating);
  const suggestedDue=nextStage>4?null:shiftDay(today(),recallIntervals[nextStage]);
  if(suggestedDue&&dueOverride&&dueOverride<today())throw Error('A próxima revisão não pode ficar no passado.');
  if(!suggestedDue&&dueOverride)throw Error('Esta série foi concluída e não precisa de outra data.');
  const nextDue=suggestedDue?(dueOverride??suggestedDue):null;
  const prior=[...s.recallHistory].reverse().find(h=>h.seriesId===seriesId&&h.nextDue===r.due&&h.followUpRating===undefined);
  if(prior)prior.followUpRating=rating;
  r.done=true;r.completedAt=new Date().toISOString();
  s.recallHistory.push({id:uid(),reviewId:r.id,seriesId,title:r.title,stage,rating,attempt:attempt.trim(),date:today(),nextDue,suggestedDue});
  if(r.subjectId){const sub=s.subjects.find(x=>x.id===r.subjectId);if(sub){sub.revisions[stage]=true;sub.updatedAt=new Date().toISOString();}}
  if(nextDue)s.reviews.push({...r,id:uid(),seriesId,stage:nextStage,due:nextDue,done:false,completedAt:null});
  if(record)recordStudy(s,r.title,'recall',0,r.subjectId,{origin:'agent',microtopicId:r.microtopicId??null,note:attempt});
  markQuest(s,5);addFeed(s,`Recall ${rating==='hard'?'difícil':rating==='easy'?'fácil':'bom'}: ${r.title}. ${nextDue?`Próxima revisão: ${nextDue}.`:'Ciclo R1–R5 concluído.'}`);
  return nextDue;
}
// Discard only the active draft; no study, reward, recall or completion is created.
export function discardFocus(s:State){s.activeFocus=null;}
export function finishFocus(s:State,complete:boolean,now=Date.now(),rating:Rating='good'){
  const f=s.activeFocus;if(!f)throw Error('Nenhuma caçada em andamento.');
  const seconds=Math.floor(elapsedMs(f,now)/1000);
  if(complete&&seconds<60)throw Error('Estude por pelo menos 1 minuto antes de concluir o portal.');
  if(complete&&f.kind==='recall'&&(!f.attempt.trim()||!f.answerRevealed))throw Error('Tente lembrar e consulte a resposta antes de classificar.');
  if(s.sessions.some(x=>x.focusId===f.id))throw Error('Esta caçada já foi registrada.');
  if(complete&&f.microtopicId&&!s.microtopics.some(x=>x.id===f.microtopicId))throw Error('O microtema foi removido. Salve o tempo sem concluir.');
  if(complete&&f.reviewId&&!s.reviews.some(x=>x.id===f.reviewId&&!x.done))throw Error('O recall já foi concluído ou removido.');
  if(complete&&f.blockId&&!s.cycleBlocks.some(x=>x.id===f.blockId))throw Error('O bloco não pertence mais ao ciclo atual. Salve o tempo sem concluir.');
  let nextDue:string|null=null;
  if(seconds>0)recordStudy(s,f.title,f.kind==='free'?'free-focus':f.kind==='portal'?'portal':f.kind==='reinforcement'?'reinforcement':f.kind==='recall'?'recall':'cycle',seconds/60,f.subjectId,{seconds,courseId:f.courseId??null,note:f.notes,origin:f.kind==='free'?'focus':'agent',microtopicId:f.microtopicId,focusId:f.id,reviewIds:f.reviewIds??(f.reviewId?[f.reviewId]:[]),completed:complete,startedAt:f.createdAt,...(f.blockId?{blockId:f.blockId}:{})});
  if(complete&&f.microtopicId&&f.kind!=='recall'){
    const micro=s.microtopics.find(x=>x.id===f.microtopicId);if(!micro)throw Error('O microtema foi removido. Salve a caçada sem concluir o portal.');
    micro.done=true;micro.completedAt=new Date(now).toISOString();nextDue=scheduleFirstReview(s,micro);markQuest(s,1);
  }
  if(complete&&f.reviewId)nextDue=rateRecall(s,f.reviewId,rating,f.attempt,false);
  if(complete&&f.blockId){const b=s.cycleBlocks.find(x=>x.id===f.blockId);if(b){b.done=true;b.completedAt=new Date(now).toISOString();}}
  addFeed(s,`${complete?'Caçada concluída':'Caçada interrompida'}: ${f.title}. ${(seconds/60).toFixed(1)} min registrados.${nextDue?` Próximo recall: ${nextDue}.`:''}`);
  s.activeFocus=null;
  return {seconds,nextDue,completed:complete};
}
export function removeMicrotopic(s:State,id:string){
  if(s.activeFocus?.microtopicId===id||s.activeFocus?.courseId===s.microtopics.find(m=>m.id===id)?.courseId&&s.activeFocus?.courseId)throw Error('Finalize a caçada ativa antes de remover este microtema.');
  s.microtopics=s.microtopics.filter(x=>x.id!==id);s.reviews=s.reviews.filter(x=>x.microtopicId!==id||x.done).map(r=>r.microtopicId===id?{...r,microtopicId:null}:r);s.sessions=s.sessions.map(x=>x.microtopicId===id?{...x,microtopicId:null}:x);
}
export function removeCourse(s:State,id:string){if(s.activeFocus?.courseId===id)throw Error('Finalize a caçada ativa antes de remover este tema.');for(const m of s.microtopics.filter(x=>x.courseId===id))removeMicrotopic(s,m.id);s.contestSubjects=s.contestSubjects.filter(x=>x.id!==id);}
export function attributes(s:State){const t=stats(s);return [
  {name:'Inteligência',value:t.theories+t.conquered,unit:'teorias e microtemas',description:'Teorias marcadas + microtemas concluídos.',hasData:t.theories+t.conquered>0},
  {name:'Força',value:t.questions,unit:'batalhas realizadas',description:'Questões resolvidas nas baterias e nos simulados.',hasData:t.questions>0},
  {name:'Percepção',value:t.recalls,unit:'recalls concluídos',description:'Revisões concluídas no seu histórico.',hasData:t.recalls>0},
  {name:'Vitalidade',value:s.profile.hp,unit:`HP · ${streak(s)} dias de corrente`,description:'HP atual e consistência de estudo.',hasData:s.sessions.length>0}
];}
export const summons=[{level:1,name:'Sombra batedora',title:'O Desperto',color:'muted',icon:'scout'},{level:3,name:'Lobo de sombra',title:'Rastreador do conhecimento',color:'cyan',icon:'wolf'},{level:5,name:'Formiga de sombra',title:'Arquiteto da disciplina',color:'blue',icon:'ant'},{level:8,name:'Águia de sombra',title:'Olhar do caçador',color:'green',icon:'eagle'},{level:12,name:'Felino de sombra',title:'Predador de erros',color:'purple',icon:'cat'},{level:20,name:'Wyvern de sombra',title:'Monarca do estudo',color:'red',icon:'wyvern'}];
export function progression(s:State){const t=stats(s),current=[...summons].reverse().find(x=>x.level<=t.level)!,next=summons.find(x=>x.level>t.level);return {...t,current,next};}
export {achievements} from './achievements.ts';
export function longestStreak(s:State){const dates=[...new Set(s.sessions.map(x=>x.date))].sort();let count=0,best=0,prev='';for(const d of dates){count=prev&&shiftDay(prev,1)===d?count+1:1;best=Math.max(best,count);prev=d;}return best;}
