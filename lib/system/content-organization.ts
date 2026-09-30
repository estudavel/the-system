import {type State,uid,availableReview} from './model.ts';

export const disciplineName=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
export const currentObjective=(s:State)=>s.activeObjectiveId??s.contestProfile.id;
export const belongsToObjective=(s:State,row:{objectiveId?:string})=>(row.objectiveId??s.contestProfile.id)===currentObjective(s);
export const reviewAvailable=availableReview;
export function disciplineFor(s:State,objectiveId:string,name:string){return s.disciplines.find(d=>d.objectiveId===objectiveId&&!d.archived&&disciplineName(d.name)===disciplineName(name));}
export function ensureDiscipline(s:State,name:string,objectiveId=currentObjective(s)){
 const label=name.trim().replace(/\s+/g,' ');
 if(!label)return null;
 let d=disciplineFor(s,objectiveId,label);
 if(!d){d=s.disciplines.find(x=>x.objectiveId===objectiveId&&disciplineName(x.name)===disciplineName(label));if(d)d.archived=false;}
 if(!d){d={id:uid(),name:label,objectiveId,archived:false};s.disciplines.push(d);}
 return d.id;
}
export function attachDiscipline(s:State,row:{discipline:string;disciplineId?:string|null;objectiveId?:string},name:string,objectiveId=currentObjective(s)){
 const disciplineId=ensureDiscipline(s,name,objectiveId);
 row.objectiveId=objectiveId;row.disciplineId=disciplineId;row.discipline=disciplineId?s.disciplines.find(d=>d.id===disciplineId)!.name:'';
}
export function renameDiscipline(s:State,id:string,name:string){
 const d=s.disciplines.find(x=>x.id===id);if(!d)throw Error('Disciplina não encontrada.');
 if(!name.trim())throw Error('Informe o nome da disciplina.');
 if(s.disciplines.some(x=>x.id!==id&&x.objectiveId===d.objectiveId&&disciplineName(x.name)===disciplineName(name)))throw Error('Esta disciplina já existe neste objetivo.');
 d.name=name.trim().replace(/\s+/g,' ');
 for(const row of [...s.subjects,...s.contestSubjects])if(row.disciplineId===id)row.discipline=d.name;
 for(const block of [...s.cycleBlocks,...s.objectiveCycles.flatMap(x=>x.blocks)])if(!block.done&&block.disciplineId===id)block.subject=d.name;
}
export function switchObjective(s:State,id:string){
 if(s.activeFocus||s.activeDungeon)throw Error('Finalize ou descarte a sessão antes de mudar o objetivo.');
 const target=s.objectives.find(x=>x.id===id&&!x.archived);if(!target)throw Error('Objetivo indisponível.');
 const current=currentObjective(s);if(current===id)return;
 const snapshot=structuredClone(s.cycleBlocks),blockCount=s.cycleBlockCount??20;
 const existing=s.objectiveCycles.find(x=>x.objectiveId===current);
 if(existing){existing.blocks=snapshot;existing.blockCount=blockCount;}else s.objectiveCycles.push({objectiveId:current,blocks:snapshot,blockCount});
 const saved=s.objectiveCycles.find(x=>(x.objectiveId??s.contestProfile.id)===id);
 s.cycleBlocks=saved?structuredClone(saved.blocks):Array.from({length:20},(_,i)=>({id:uid(),number:i+1,subject:'',weight:1,relevance:0,done:false,completedAt:null,objectiveId:id}));s.cycleBlockCount=saved?.blockCount??0;
 s.activeObjectiveId=id;s.contestProfile={id,name:target.name};s.agentChoice=null;
 s.cycleCatalogFingerprint=undefined;
}
export function createObjective(s:State,name:string){
 const clean=name.trim();if(!clean||clean.length>120)throw Error('Informe um nome de até 120 caracteres.');
 if(s.objectives.some(o=>disciplineName(o.name)===disciplineName(clean)))throw Error('Já existe um objetivo com este nome.');
 if(s.activeFocus||s.activeDungeon)throw Error('Finalize a sessão antes de mudar de objetivo.');
 const id=uid();s.objectives.push({id,name:clean,archived:false});switchObjective(s,id);return id;
}
export function renameObjective(s:State,id:string,name:string){
 const objective=s.objectives.find(o=>o.id===id),clean=name.trim();
 if(!objective||!clean||clean.length>120)throw Error('Informe o nome do objetivo, com até 120 caracteres.');
 if(s.objectives.some(o=>o.id!==id&&disciplineName(o.name)===disciplineName(clean)))throw Error('Já existe um objetivo com este nome.');
 objective.name=clean;if(id===currentObjective(s))s.contestProfile.name=clean;
}
export function objectiveImpact(s:State,id:string){
 const courseIds=new Set(s.contestSubjects.filter(c=>(c.objectiveId??s.contestProfile.id)===id).map(c=>c.id));
 const microIds=new Set(s.microtopics.filter(m=>courseIds.has(m.courseId)).map(m=>m.id));
 const subjectIds=new Set(s.subjects.filter(x=>(x.objectiveId??s.contestProfile.id)===id).map(x=>x.id));
 const reviews=s.reviews.filter(r=>!r.done&&((r.objectiveId??s.contestProfile.id)===id||r.microtopicId&&microIds.has(r.microtopicId)||r.subjectId&&subjectIds.has(r.subjectId))).length;
 const blocks=(id===currentObjective(s)?s.cycleBlocks.slice(0,s.cycleBlockCount??20):(()=>{const c=s.objectiveCycles.find(x=>(x.objectiveId??s.contestProfile.id)===id);return c?.blocks.slice(0,c.blockCount??20)??[];})()).filter(b=>!b.done&&b.subject.trim()).length;
 return {courses:courseIds.size,microtopics:microIds.size,subjects:subjectIds.size,reviews,blocks};
}
export function archiveObjective(s:State,id:string){
 const objective=s.objectives.find(x=>x.id===id);if(!objective)throw Error('Objetivo não encontrado.');
 if(s.activeFocus||s.activeDungeon)throw Error('Finalize ou descarte a sessão antes de arquivar.');
 if(!objective.archived&&id===currentObjective(s)){
  const alternative=s.objectives.find(x=>x.id!==id&&!x.archived);
  if(!alternative)throw Error('Crie outro objetivo antes de arquivar o objetivo em uso.');
  switchObjective(s,alternative.id);
 }
 objective.archived=!objective.archived;
}
export function disciplineImpact(s:State,id:string){
 const courses=new Set(s.contestSubjects.filter(c=>c.disciplineId===id).map(c=>c.id));
 const subjects=new Set(s.subjects.filter(c=>c.disciplineId===id).map(c=>c.id));
 const micros=new Set(s.microtopics.filter(m=>courses.has(m.courseId)).map(m=>m.id));
 const reviews=s.reviews.filter(r=>!r.done&&(r.subjectId&&subjects.has(r.subjectId)||r.microtopicId&&micros.has(r.microtopicId))).length;
 const d=s.disciplines.find(d=>d.id===id);
 const cycle=d?.objectiveId===currentObjective(s)?s.cycleBlocks.slice(0,s.cycleBlockCount??20):(()=>{const saved=s.objectiveCycles.find(x=>x.objectiveId===d?.objectiveId);return saved?.blocks.slice(0,saved.blockCount??20)??[];})();
 const blocks=cycle.filter(b=>!b.done&&b.subject.trim()&&b.disciplineId===id).length;
 return {courses:courses.size,subjects:subjects.size,reviews,blocks};
}
export function courseImpact(s:State,id:string){
 const micros=new Set(s.microtopics.filter(m=>m.courseId===id).map(m=>m.id));
 return {microtopics:micros.size,reviews:s.reviews.filter(r=>!r.done&&!!r.microtopicId&&micros.has(r.microtopicId)).length,blocks:s.cycleBlocks.slice(0,s.cycleBlockCount??20).filter(b=>!b.done&&b.subject.trim()&&(b.courseId===id||!!b.disciplineId&&b.disciplineId===s.contestSubjects.find(c=>c.id===id)?.disciplineId)).length};
}
export function archiveCourse(s:State,id:string){
 const course=s.contestSubjects.find(c=>c.id===id);if(!course)throw Error('Tema não encontrado.');
 if(s.activeFocus?.courseId===id)throw Error('Finalize a caçada ativa antes de arquivar o tema.');
 course.archived=!course.archived;
}
export function archiveDiscipline(s:State,id:string){
 const d=s.disciplines.find(x=>x.id===id);if(!d)throw Error('Disciplina não encontrada.');
 if(s.activeFocus&&(s.activeFocus.courseId&&s.contestSubjects.some(c=>c.id===s.activeFocus!.courseId&&c.disciplineId===id)||s.activeFocus.subjectId&&s.subjects.some(x=>x.id===s.activeFocus!.subjectId&&x.disciplineId===id)))throw Error('Finalize a sessão ativa antes de arquivar a disciplina.');
 d.archived=!d.archived;
}
export function objectiveResults(s:State,id:string){
 const courses=new Set(s.contestSubjects.filter(x=>(x.objectiveId??s.contestProfile.id)===id).map(x=>x.id));
 const subjects=new Set(s.subjects.filter(x=>(x.objectiveId??s.contestProfile.id)===id).map(x=>x.id));
 const sessions=s.sessions.filter(x=>(x.objectiveId??s.contestProfile.id)===id||!x.objectiveId&&(x.courseId&&courses.has(x.courseId)||x.subjectId&&subjects.has(x.subjectId)));
 const simulations=s.simulations.filter(x=>(x.objectiveId??s.contestProfile.id)===id);
 const seconds=sessions.reduce((sum,x)=>sum+(x.seconds??x.minutes*60),0);
 return {sessions:sessions.length,minutes:Math.round(seconds/60),questions:sessions.reduce((sum,x)=>sum+(x.questions??0),0)+simulations.reduce((sum,x)=>sum+x.questions,0)+s.batteries.filter(b=>subjects.has(b.subjectId)).reduce((sum,b)=>sum+b.questions,0)};
}

export type BatchInput={themes:string;disciplineId:string;moveIds:string[];destinationId:string|null;repairIds:string[];repairSubjectIds:string[]};
function batchRows(text:string){
 const delimiter=text.includes('\t')?'\t':text.includes(';')?';':text.includes('|')?'|':/^tema,\s*microtema/i.test(text)?',':null;
 if(!delimiter)return text.split(/\r?\n/).map(line=>[line.trim()]);
 const rows:string[][]=[];let line:string[]=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(ch==='"'&&quoted&&text[i+1]==='"'){field+='"';i++;continue;}
  if(ch==='"'){quoted=!quoted;continue;}
  if(!quoted&&ch===delimiter){line.push(field.trim());field='';continue;}
  if(!quoted&&(ch==='\r'||ch==='\n')){if(ch==='\r'&&text[i+1]==='\n')i++;line.push(field.trim());rows.push(line);line=[];field='';continue;}
  field+=ch;
 }
 if(quoted)throw Error('Confira as aspas na lista importada.');
 line.push(field.trim());rows.push(line);return rows;
}
export function parseBatchThemes(text:string){
 if(text.length>50000)throw Error('A lista é muito longa. Divida em partes menores.');
 const map=new Map<string,{title:string;topics:string[]}>();
 for(const fields of batchRows(text)){
  const [title,...topics]=fields.map(x=>x.trim());
  if(!title&&!topics.some(Boolean))continue;
  if(disciplineName(title)==='tema'&&topics.length&&['microtema','microtemas','conteudo','conteúdo'].includes(disciplineName(topics[0])))continue;
  if(!title||title.length>120||topics.some(t=>!t||t.length>200))throw Error('Use Tema | microtema | microtema, ou colunas tema e microtema em CSV/TSV.');
  const key=disciplineName(title),entry=map.get(key)??{title,topics:[]};entry.topics.push(...topics);map.set(key,entry);
 }
 const parsed=[...map.values()];
 if(parsed.length>100||parsed.reduce((n,x)=>n+x.topics.length,0)>500)throw Error('Faça lotes de até 100 temas e 500 microtemas.');
 for(const p of parsed)if(new Set(p.topics.map(disciplineName)).size!==p.topics.length)throw Error(`Microtema repetido em ${p.title}.`);
 return parsed;
}
export function previewBatch(s:State,input:BatchInput){
 if(s.activeFocus||s.activeDungeon)throw Error('Finalize ou descarte a sessão antes de editar conteúdos em lote.');
 const discipline=s.disciplines.find(x=>x.id===input.disciplineId&&(x.objectiveId??s.contestProfile.id)===currentObjective(s)&&!x.archived);
 if(!discipline)throw Error('Selecione uma disciplina deste objetivo.');
 const parsed=parseBatchThemes(input.themes);
 const nameSet=new Set<string>();for(const p of parsed){const key=disciplineName(p.title);if(nameSet.has(key)||s.contestSubjects.some(c=>(c.objectiveId??s.contestProfile.id)===currentObjective(s)&&c.disciplineId===discipline.id&&disciplineName(c.name)===key))throw Error(`Tema repetido: ${p.title}.`);nameSet.add(key);if(new Set(p.topics.map(disciplineName)).size!==p.topics.length)throw Error(`Microtema repetido em ${p.title}.`);}
 const moving=new Set(input.moveIds);if(moving.size!==input.moveIds.length||moving.size&&(!input.destinationId||!s.contestSubjects.some(c=>c.id===input.destinationId&&(c.objectiveId??s.contestProfile.id)===currentObjective(s))))throw Error('Escolha um tema de destino válido.');
 if(s.microtopics.filter(m=>moving.has(m.id)&&s.contestSubjects.some(c=>c.id===m.courseId&&(c.objectiveId??s.contestProfile.id)===currentObjective(s))).length!==moving.size)throw Error('Um microtema deixou de estar disponível.');
 if(input.moveIds.some(id=>s.microtopics.some(m=>m.id===id&&m.courseId===input.destinationId)))throw Error('O microtema já está no tema escolhido.');
 const destination=s.microtopics.filter(m=>m.courseId===input.destinationId).map(m=>disciplineName(m.title));
 const incoming=s.microtopics.filter(m=>moving.has(m.id)).map(m=>disciplineName(m.title));
 if(new Set([...destination,...incoming]).size!==destination.length+incoming.length)throw Error('O destino já contém um microtema com o mesmo nome.');
 if(s.contestSubjects.filter(c=>input.repairIds.includes(c.id)&&(c.objectiveId??s.contestProfile.id)===currentObjective(s)).length!==new Set(input.repairIds).size)throw Error('Uma correção deixou de estar disponível.');
 if(s.subjects.filter(x=>input.repairSubjectIds.includes(x.id)&&(x.objectiveId??s.contestProfile.id)===currentObjective(s)).length!==new Set(input.repairSubjectIds).size)throw Error('Uma matéria deixou de estar disponível.');
 return {parsed,disciplineId:discipline.id,disciplineName:discipline.name,moveIds:[...moving],destinationId:input.destinationId,repairIds:[...new Set(input.repairIds)],repairSubjectIds:[...new Set(input.repairSubjectIds)],fingerprint:JSON.stringify({courses:s.contestSubjects,micros:s.microtopics,subjects:s.subjects,disciplines:s.disciplines,objective:currentObjective(s)})};
}
export function applyBatch(s:State,proposal:ReturnType<typeof previewBatch>){
 if(s.activeFocus||s.activeDungeon)throw Error('Finalize ou descarte a sessão antes de editar conteúdos em lote.');
 if(JSON.stringify({courses:s.contestSubjects,micros:s.microtopics,subjects:s.subjects,disciplines:s.disciplines,objective:currentObjective(s)})!==proposal.fingerprint)throw Error('Os conteúdos mudaram. Confira novamente a prévia.');
 for(const {title,topics} of proposal.parsed){const courseId=uid();s.contestSubjects.push({id:courseId,name:title,discipline:proposal.disciplineName,disciplineId:proposal.disciplineId,objectiveId:currentObjective(s),macrogroup:'',weight:null,macro:null,incidence:null,subjectId:null});for(const topic of topics)s.microtopics.push({id:uid(),courseId,title:topic,incidence:null,done:false,completedAt:null,notes:''});}
 for(const m of s.microtopics)if(proposal.moveIds.includes(m.id))m.courseId=proposal.destinationId!;
 for(const c of s.contestSubjects)if(proposal.repairIds.includes(c.id)){c.disciplineId=proposal.disciplineId;c.discipline=proposal.disciplineName;}
 for(const subject of s.subjects)if(proposal.repairSubjectIds.includes(subject.id)){subject.disciplineId=proposal.disciplineId;subject.discipline=proposal.disciplineName;subject.updatedAt=new Date().toISOString();}
}
