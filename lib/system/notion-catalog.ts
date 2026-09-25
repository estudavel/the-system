import data from './data/notion-bb.json' with {type:'json'};
import {contestSubjectSchema,microtopicSchema,type State,uid} from './model.ts';
import {currentObjective,ensureDiscipline} from './content-organization.ts';

export const notionCatalog={...data,courses:data.courses.map(c=>contestSubjectSchema.parse(c)),microtopics:data.microtopics.map(m=>microtopicSchema.parse(m))};
const normalized=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const themeKey=(s:string)=>normalized(s).replace(/^\d+(?: e \d+)?\s*[—–-]\s*/, '');

/** Merge the requested catalog once, without manufacturing or replacing study history. */
export function applyNotionCatalog(s:State):State{
  const importKey=`${notionCatalog.importId}:${currentObjective(s)}`;
  if(s.catalogImports.includes(importKey)||currentObjective(s)==='personal'&&s.catalogImports.includes(notionCatalog.importId))return s;
  const courseIds=new Map<string,string>();
  for(const source of notionCatalog.courses){
    const existing=s.contestSubjects.find(c=>(c.objectiveId??s.contestProfile.id)===currentObjective(s)&&(c.id===source.id||themeKey(c.name)===themeKey(source.name)&&normalized(c.discipline)===normalized(source.discipline)));
    if(existing){
      courseIds.set(source.id,existing.id);
      existing.weight??=source.weight;existing.macro??=source.macro;existing.incidence??=source.incidence;
    }else{
      const id=s.contestSubjects.some(c=>c.id===source.id)?uid():source.id;
      s.contestSubjects.push({...source,id,objectiveId:currentObjective(s),disciplineId:ensureDiscipline(s,source.discipline)});courseIds.set(source.id,id);
    }
  }
  for(const source of notionCatalog.microtopics){
    const courseId=courseIds.get(source.courseId)!;
    const existing=s.microtopics.find(m=>m.courseId===courseId&&(m.id===source.id||normalized(m.title)===normalized(source.title)));
    if(existing){existing.incidence??=source.incidence;}
    else s.microtopics.push({...source,id:s.microtopics.some(m=>m.id===source.id)?uid():source.id,courseId});
  }
  s.catalogImports.push(importKey);
  return s;
}
