import {type State,today,completedCycleDays,uid} from './model.ts';
import {minimumStudyMinutes,studyGoalMinutes} from './study-time.ts';
import {currentObjective} from './content-organization.ts';
const disciplineKey=(name:string)=>name.trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
type Block=State['cycleBlocks'][number];
export function cycleBinding(s:State,b:Block){
 if(b.disciplineId||b.discipline){const c=cycleCandidates(s).find(c=>c.key===(b.disciplineId?`discipline:${b.disciplineId}`:b.discipline));return {title:b.done?b.subject:c?.title??b.subject,courseId:null,subjectId:null,available:!!c};}
 const course=b.courseId?s.contestSubjects.find(c=>c.id===b.courseId):undefined;
 const subjectId=course?.subjectId??b.subjectId??null;
 const subject=subjectId?s.subjects.find(x=>x.id===subjectId):undefined;
 const missing=!!b.courseId&&!course||!b.courseId&&!!b.subjectId&&!subject;
 return {title:b.done?b.subject:course?.name??subject?.name??b.subject,courseId:course?.id??null,subjectId:subject?.id??null,available:!missing&&!course?.archived&&!subject?.archived};
}
export function cycleCandidates(s:State){
 const objective=currentObjective(s),courses=s.contestSubjects.filter(c=>(c.objectiveId??s.contestProfile.id)===objective&&!c.archived);
 const linked=new Set(courses.map(c=>c.subjectId).filter(Boolean));
 const items=[...courses.filter(c=>(!c.subjectId||!s.subjects.find(x=>x.id===c.subjectId)?.archived)&&!s.disciplines.find(d=>d.id===c.disciplineId)?.archived).map(c=>({key:`course:${c.id}`,title:c.name,discipline:c.discipline,disciplineId:c.disciplineId??null,courseId:c.id,subjectId:c.subjectId,weight:c.weight,incidence:c.incidence,macro:c.macro})),...s.subjects.filter(x=>(x.objectiveId??s.contestProfile.id)===objective&&!x.archived&&!linked.has(x.id)&&!s.disciplines.find(d=>d.id===x.disciplineId)?.archived).map(x=>({key:`subject:${x.id}`,title:x.name,discipline:x.discipline,disciplineId:x.disciplineId??null,courseId:null,subjectId:x.id,weight:null,incidence:null,macro:null}))];
 const groups=new Map<string,typeof items>();
 for(const item of items){const key=item.disciplineId?`discipline:${item.disciplineId}`:item.discipline?.trim()?`discipline:${disciplineKey(item.discipline)}`:item.key;groups.set(key,[...(groups.get(key)??[]),item]);}
 const mean=(values:(number|null)[])=>{const known=values.filter((x):x is number=>x!==null);return known.length?known.reduce((a,b)=>a+b,0)/known.length:null;};
 return [...groups].map(([key,rows])=>({key,title:key.startsWith('discipline:')?rows[0].discipline:rows[0].title,discipline:key.startsWith('discipline:')?key:null,disciplineId:key.startsWith('discipline:')?rows[0].disciplineId:null,courseId:key.startsWith('discipline:')?null:rows[0].courseId,subjectId:key.startsWith('discipline:')?null:rows[0].subjectId,courseIds:rows.flatMap(x=>x.courseId?[x.courseId]:[]),subjectIds:[...new Set(rows.flatMap(x=>x.subjectId?[x.subjectId]:[]))],count:rows.length,weight:mean(rows.map(x=>x.weight)),incidence:mean(rows.map(x=>x.incidence)),macro:mean(rows.map(x=>x.macro))}));
}
export function scoreCycle(s:State,key:string,priority=1,date=today()){
 const candidate=cycleCandidates(s).find(c=>c.key===key);if(!candidate)throw Error('O conteúdo selecionado não está mais disponível.');
 if(![.5,1,2].includes(priority))throw Error('Prioridade inválida.');
 const sessions=s.sessions.filter(x=>x.kind!=='daily'&&(!!x.courseId&&candidate.courseIds.includes(x.courseId)||!!x.subjectId&&candidate.subjectIds.includes(x.subjectId)||!!candidate.disciplineId&&x.disciplineId===candidate.disciplineId));
 const batteries=s.batteries.filter(x=>candidate.subjectIds.includes(x.subjectId));
 const questions=sessions.reduce((n,x)=>n+(x.questions??0),0)+batteries.reduce((n,x)=>n+x.questions,0);
 const hits=sessions.reduce((n,x)=>n+(x.hits??0),0)+batteries.reduce((n,x)=>n+x.hits,0);
 const micros=s.microtopics.filter(x=>candidate.courseIds.includes(x.courseId)),pending=micros.filter(x=>!x.done).length;
 const last=sessions.filter(x=>x.minutes>0&&x.date<=date).map(x=>x.date).sort().at(-1);
 const gap=last?Math.min(30,Math.max(0,Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(last+'T12:00:00Z'))/86400000))):0;
 const score=priority*(candidate.weight===null?1:1+Math.log1p(candidate.weight))*(candidate.incidence===null?1:1+candidate.incidence/100)*(candidate.macro===null?1:1+candidate.macro/100)*(questions?1+.75*(1-hits/questions)*Math.min(1,questions/30):1)*(micros.length?1+.5*pending/micros.length:1)*(1+gap/100);
 return {...candidate,score,priority,questions,accuracy:questions?hits/questions*100:null,pending,total:micros.length,last};
}
export function cycleEditable(s:State){const completed=completedCycleDays(s),count=s.cycleBlockCount??20;return s.cycleBlocks.slice(0,count).filter(b=>!b.done&&!completed.has(b.id)).sort((a,b)=>a.number-b.number);}
const cycleFingerprint=(s:State)=>JSON.stringify({blocks:s.cycleBlocks,count:s.cycleBlockCount??20});
export type CycleProposal={fingerprint:string;minutes:number;totalMinutes:number;fixedMinutes:number;rows:{blockId:string;key:string;priority:number;minutes:number}[]};
export function proposeCycle(s:State,choices:{key:string;priority:number}[],totalMinutes:number,minutes:number):CycleProposal{
 if(s.activeFocus?.blockId)throw Error('Finalize o bloco em andamento antes de reorganizar o ciclo.');
 if(!Number.isInteger(minutes)||minutes<minimumStudyMinutes||minutes>180||!Number.isInteger(totalMinutes)||totalMinutes<0||totalMinutes>3600)throw Error(`Confira o tempo total. Novos blocos precisam de pelo menos ${minimumStudyMinutes} minutos.`);
 if(!choices.length||new Set(choices.map(c=>c.key)).size!==choices.length)throw Error('Escolha ao menos um conteúdo, sem repetições.');
 const slots=cycleEditable(s).filter(b=>!b.fixed),fixedMinutes=s.cycleBlocks.slice(0,s.cycleBlockCount??20).filter(b=>b.fixed&&b.subject.trim()).reduce((n,b)=>n+(b.done?b.durationMinutes??60:studyGoalMinutes(b.durationMinutes,60)),0),availableMinutes=totalMinutes-fixedMinutes;
 if(!slots.length)throw Error('Todos os blocos disponíveis estão fixados. Desfixe um bloco para distribuir o restante.');
 if(availableMinutes<minutes)throw Error(`Os blocos fixados usam ${fixedMinutes} min. Aumente o tempo total para sobrar ao menos ${minutes} min.`);
 const count=Math.min(slots.length,Math.floor(availableMinutes/minutes));
 const scores=choices.map(c=>scoreCycle(s,c.key,c.priority)).sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key));
 const allocated=new Map(scores.map(c=>[c.key,count>=scores.length?1:0]));
 let left=count-[...allocated.values()].reduce((n,x)=>n+x,0);
 while(left-->0){const chosen=[...scores].sort((a,b)=>b.score/((allocated.get(b.key)??0)+1)-a.score/((allocated.get(a.key)??0)+1)||a.key.localeCompare(b.key))[0];allocated.set(chosen.key,allocated.get(chosen.key)!+1);}
 const rows:CycleProposal['rows']=[];
 for(let i=0;i<count;i++){
  const pending=scores.filter(c=>allocated.get(c.key)!>0),alternatives=pending.filter(c=>c.key!==rows.at(-1)?.key);
  const chosen=(alternatives.length?alternatives:pending).sort((a,b)=>allocated.get(b.key)!-allocated.get(a.key)!||b.score-a.score||a.key.localeCompare(b.key))[0];
  rows.push({blockId:slots[i].id,key:chosen.key,priority:chosen.priority,minutes});allocated.set(chosen.key,allocated.get(chosen.key)!-1);
 }
 return {fingerprint:cycleFingerprint(s),minutes,totalMinutes,fixedMinutes,rows};
}
export function applyCycle(s:State,proposal:CycleProposal){
 if(s.activeFocus?.blockId)throw Error('Finalize o bloco em andamento antes de aplicar.');
 if(cycleFingerprint(s)!==proposal.fingerprint)throw Error('O ciclo mudou. Gere uma nova prévia.');
 if(!Number.isInteger(proposal.minutes)||proposal.minutes<minimumStudyMinutes||proposal.minutes>180)throw Error(`A duração mínima de novos blocos é ${minimumStudyMinutes} minutos.`);
 const slots=cycleEditable(s),editable=slots.filter(b=>!b.fixed),ids=new Set(editable.map(b=>b.id));
 if(!proposal.rows.length||new Set(proposal.rows.map(r=>r.blockId)).size!==proposal.rows.length||proposal.rows.some(r=>!ids.has(r.blockId)||!Number.isInteger(r.minutes)||r.minutes<minimumStudyMinutes||r.minutes>180))throw Error(`Confira os blocos e a duração mínima de ${minimumStudyMinutes} minutos. Gere outra prévia.`);
 const planMinutes=proposal.fixedMinutes+proposal.rows.reduce((n,r)=>n+r.minutes,0);if(planMinutes>proposal.totalMinutes)throw Error('As durações da prévia superam o tempo total do ciclo. Ajuste os blocos.');
 const rows=proposal.rows.map(r=>({...r,candidate:scoreCycle(s,r.key,r.priority)}));
 s.cycleCatalogFingerprint=cycleCatalogFingerprint(s);
 for(const block of editable){const row=rows.find(r=>r.blockId===block.id);Object.assign(block,{subject:row?.candidate.title??'',discipline:row?.candidate.discipline??null,disciplineId:row?.candidate.disciplineId??null,objectiveId:currentObjective(s),courseId:row?.candidate.courseId??null,subjectId:row?.candidate.subjectId??null,weight:row?.candidate.score??1,relevance:row?.candidate.incidence??0,durationMinutes:row?.minutes??proposal.minutes,plannedDate:row?block.plannedDate??null:null,generated:!!row});}
}

export function addCycleBlock(s:State){
 if(s.activeFocus?.blockId)throw Error('Finalize o bloco em andamento antes de expandir o ciclo.');
 const count=s.cycleBlockCount??20;if(count>=20)throw Error('O ciclo já tem o limite de 20 blocos.');
 s.cycleBlocks[count]={id:uid(),number:count+1,subject:'',weight:1,relevance:0,done:false,completedAt:null,objectiveId:currentObjective(s),durationMinutes:60,plannedDate:null,fixed:false};s.cycleBlockCount=count+1;
}
export function removeLastCycleBlock(s:State){
 const count=s.cycleBlockCount??20;if(!count)throw Error('Não há blocos para remover.');
 const block=s.cycleBlocks[count-1];if(block.done||block.subject.trim()||s.activeFocus?.blockId===block.id||s.sessions.some(row=>row.blockId===block.id))throw Error('Só é possível remover o último bloco vazio e sem histórico.');
 s.cycleBlockCount=count-1;
}
export function closeCycle(s:State,closedAt=new Date().toISOString()){
 if(s.activeFocus?.blockId)throw Error('Finalize o bloco em andamento antes de encerrar o ciclo.');
 const count=s.cycleBlockCount??20,configured=s.cycleBlocks.slice(0,count).filter(b=>b.subject.trim());
 if(!configured.length||configured.some(b=>!b.done))throw Error('Conclua os blocos definidos antes de encerrar o ciclo.');
 const blocks=configured.map(b=>{const actualMinutes=s.sessions.filter(x=>x.kind==='cycle'&&x.blockId===b.id).reduce((n,x)=>n+(x.seconds??x.minutes*60)/60,0);const discipline=b.disciplineId?s.disciplines.find(d=>d.id===b.disciplineId)?.name??b.discipline??null:b.discipline??null;return {id:b.id,number:b.number,title:cycleBinding(s,b).title,discipline,plannedMinutes:b.durationMinutes??60,actualMinutes,completed:b.done};});
 const plannedMinutes=blocks.reduce((n,b)=>n+b.plannedMinutes,0),actualMinutes=blocks.reduce((n,b)=>n+b.actualMinutes,0);
 s.cycleHistory??=[];s.cycleHistory.unshift({id:uid(),objectiveId:currentObjective(s),closedAt,plannedMinutes,actualMinutes,blocks});
 s.cycleBlocks=s.cycleBlocks.map(b=>({...b,id:uid(),done:false,completedAt:null,plannedDate:null}));
}

/** Catalog inputs only: studying does not repeatedly invalidate a plan. */
export function cycleCatalogFingerprint(s:State){return JSON.stringify({objective:currentObjective(s),courses:s.contestSubjects.filter(c=>(c.objectiveId??s.contestProfile.id)===currentObjective(s)).map(c=>[c.id,c.name,c.disciplineId,c.weight,c.incidence,c.macro,c.subjectId]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))),subjects:s.subjects.filter(c=>(c.objectiveId??s.contestProfile.id)===currentObjective(s)).map(c=>[c.id,c.name,c.disciplineId,c.archived]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])))});}
export function cycleNeedsReview(s:State){return !!s.cycleCatalogFingerprint&&s.cycleBlocks.slice(0,s.cycleBlockCount??20).some(b=>b.generated&&!b.done)&&s.cycleCatalogFingerprint!==cycleCatalogFingerprint(s);}
export function cycleTopics(s:State,blockId:string){
 const b=s.cycleBlocks.find(b=>b.id===blockId);if(!b||b.done||!cycleBinding(s,b).available)return [];
 const ids=b.disciplineId||b.discipline?cycleCandidates(s).find(c=>c.key===(b.disciplineId?`discipline:${b.disciplineId}`:b.discipline))?.courseIds??[]:b.courseId?[b.courseId]:[];
 const isolated={...s,contestSubjects:s.contestSubjects.map(c=>({...c,discipline:'',disciplineId:null}))};
 return ids.map(id=>{const c=scoreCycle(isolated,`course:${id}`);const reasons=[c.incidence!==null?`Incidência: ${Number(c.incidence.toFixed(1))}%`:null,c.weight!==null?`Peso: ${c.weight}`:null,c.accuracy!==null?`${c.accuracy.toFixed(0)}% de acertos em ${c.questions} questões`:null,c.total?`${c.pending} de ${c.total} microtemas pendentes`:null,c.last?`Último estudo: ${c.last}`:'Sem estudo registrado'];return {...c,reason:reasons.filter(Boolean).join(' · ')};}).sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key));
}
