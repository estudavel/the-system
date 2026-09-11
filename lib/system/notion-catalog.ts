import data from './data/notion-bb.json' with {type:'json'};
import {contestSubjectSchema,microtopicSchema,type State} from './model.ts';

export const notionCatalog={...data,courses:data.courses.map(c=>contestSubjectSchema.parse(c)),microtopics:data.microtopics.map(m=>microtopicSchema.parse(m))};
const normalized=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const themeKey=(s:string)=>normalized(s).replace(/^\d+(?: e \d+)?\s*[—–-]\s*/, '');

/** Merge the requested catalog once, without manufacturing or replacing study history. */
export function applyNotionCatalog(s:State):State{
  if(s.catalogImports.includes(notionCatalog.importId))return s;
  const courseIds=new Map<string,string>();
  for(const source of notionCatalog.courses){
    const existing=s.contestSubjects.find(c=>c.id===source.id)||s.contestSubjects.find(c=>themeKey(c.name)===themeKey(source.name)&&normalized(c.discipline)===normalized(source.discipline));
    if(existing){
      courseIds.set(source.id,existing.id);
      existing.weight??=source.weight;existing.macro??=source.macro;existing.incidence??=source.incidence;
    }else{
      s.contestSubjects.push({...source});courseIds.set(source.id,source.id);
    }
  }
  for(const source of notionCatalog.microtopics){
    const courseId=courseIds.get(source.courseId)!;
    const existing=s.microtopics.find(m=>m.id===source.id)||s.microtopics.find(m=>m.courseId===courseId&&normalized(m.title)===normalized(source.title));
    if(existing){existing.incidence??=source.incidence;}
    else s.microtopics.push({...source,courseId});
  }
  s.catalogImports.push(notionCatalog.importId);
  return s;
}
