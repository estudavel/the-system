import {localDay,shiftDay,stats,subjectStats,today,type State,type StudySession} from './model.ts';

export const achievementCategories={journey:'Jornada',combat:'Questões',memory:'Memória',content:'Conteúdo',consistency:'Constância',dungeon:'Dungeons'} as const;
type Category=keyof typeof achievementCategories;
type Icon='zap'|'book'|'swords'|'target'|'brain'|'portal'|'shield'|'check'|'crown'|'cycle';
type Definition={id:string;name:string;description:string;current:number;goal:number;icon:Icon;category:Category;unit:string;previousId?:string;title?:string;rarity?:'common'|'rare'|'legendary'};

/** Account-wide milestones. Linked simulation/session pairs are one event. */
function evidence(s:State,asOf:string){
 const simulations=new Map(s.simulations.map(x=>[x.id,x]));
 const sessions=s.sessions.filter(x=>x.kind!=='daily'&&x.date<=asOf&&!(x.simulationId&&simulations.has(x.simulationId)));
 const results=s.simulations.filter(x=>x.date<=asOf);
 const rows=[...sessions.map(x=>({date:x.date,minutes:(x.seconds??x.minutes*60)/60,questions:x.questions??0})),...results.map(x=>({date:x.date,minutes:x.minutes,questions:x.questions}))];
 return {sessions,results,days:[...new Set(rows.filter(x=>x.minutes>0||x.questions>0).map(x=>x.date))].sort(),minutes:rows.reduce((n,x)=>n+x.minutes,0),questions:rows.reduce((n,x)=>n+x.questions,0)+s.batteries.reduce((n,x)=>n+x.questions,0)};
}
function disciplineScope(s:State,row:Pick<StudySession,'objectiveId'|'disciplineId'|'subjectId'|'courseId'|'microtopicId'>){
 const micro=s.microtopics.find(x=>x.id===row.microtopicId);
 const course=s.contestSubjects.find(x=>x.id===(row.courseId??micro?.courseId));
 const subject=s.subjects.find(x=>x.id===row.subjectId);
 const objective=row.objectiveId??course?.objectiveId??subject?.objectiveId??s.contestProfile.id;
 const discipline=row.disciplineId??course?.disciplineId??subject?.disciplineId;
 const name=(course?.discipline??subject?.discipline)?.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
 return discipline||name?JSON.stringify([objective,discipline??name]):null;
}
function completedMemory(s:State,asOf:string){
 const reviews=new Map(s.reviews.map(x=>[x.id,x]));
 const history=[...new Map(s.recallHistory.filter(x=>x.date<=asOf).map(x=>[x.id,x])).values()].sort((a,b)=>a.date.localeCompare(b.date));
 const microSeries=new Set(s.reviews.filter(x=>x.microtopicId).map(x=>x.seriesId??x.id));
 const completed=new Set(history.filter(x=>x.nextDue===null&&x.rating!=='hard'&&x.stage+(x.rating==='easy'?2:1)>4&&microSeries.has(x.seriesId)).map(x=>x.seriesId));
 const hard=new Set<string>(),recovered=new Set<string>();
 for(const h of history){if(h.rating==='hard')hard.add(h.seriesId);else if(hard.has(h.seriesId))recovered.add(h.seriesId);}
 const recalls=new Set(history.map(x=>x.reviewId));
 for(const r of reviews.values())if(r.done&&(!r.completedAt||localDay(new Date(r.completedAt))<=asOf))recalls.add(r.id);
 return {completed:completed.size,recovered:recovered.size,recalls:recalls.size};
}
function expedition(s:State,sessions:StudySession[]){
 const groups=new Map<string,Map<string,Set<string>>>();
 for(const row of sessions){
  if((row.seconds??row.minutes*60)<=0&&(row.questions??0)<=0)continue;
  const scope=disciplineScope(s,row);if(!scope)continue;
  const activity=row.activity??(row.kind==='questions'?'questions':['review','recall'].includes(row.kind)?'review':null);
  if(!activity||!['theory','questions','review'].includes(activity))continue;
  const days=groups.get(scope)??new Map<string,Set<string>>();
  const types=days.get(row.date)??new Set<string>();types.add(activity);days.set(row.date,types);groups.set(scope,days);
 }
 for(const days of groups.values())for(const start of days.keys()){
  const types=new Set([...days].filter(([date])=>date>=start&&date<=shiftDay(start,6)).flatMap(([,values])=>[...values]));
  if(types.size===3)return 1;
 }
 return 0;
}
function sediment(s:State,sessions:StudySession[]){
 const groups=new Map<string,Map<string,Set<string>>>();
 for(const row of sessions){
  if((row.seconds??row.minutes*60)<=0&&(row.questions??0)<=0)continue;
  const review=row.activity==='review'||['review','recall'].includes(row.kind);
  const microIds=new Set([...(row.microtopicId?[row.microtopicId]:[]),...(row.studied??[]).map(x=>x.microtopicId),...(row.reviewIds??[]).flatMap(id=>{const r=s.reviews.find(x=>x.id===id);return r?.microtopicId?[r.microtopicId]:[];})]);
  // A course, subject, or microtopic is evidence of the same content; a title is not.
  const keys=[...microIds].map(id=>`micro:${id}`);
  if(!keys.length){if(row.courseId)keys.push(`course:${row.courseId}`);else if(row.subjectId)keys.push(`subject:${row.subjectId}`);}
  for(const key of keys){const dates=groups.get(key)??new Map<string,Set<string>>(),types=dates.get(row.date)??new Set<string>();types.add(review?'review':'study');dates.set(row.date,types);groups.set(key,dates);}
 }
 return Number([...groups.values()].some(dates=>dates.size>=3&&[...dates.values()].some(x=>x.has('review'))&&[...dates.values()].some(x=>x.has('study'))));
}
function steadyWeeks(days:string[],asOf:string){
 const weeks=new Map<string,number>();
 for(const date of days){const start=shiftDay(date,-((new Date(date+'T12:00:00').getDay()+6)%7));weeks.set(start,(weeks.get(start)??0)+1);}
 let count=0,best=0,previous='';
 for(const [week,total] of [...weeks].sort(([a],[b])=>a.localeCompare(b))){
  if(total<4||shiftDay(week,6)>asOf){count=0;previous=week;continue;}
  count=previous&&shiftDay(previous,7)===week?count+1:1;best=Math.max(best,count);previous=week;
 }
 return best;
}
export function achievements(s:State,asOf=today()){
 const t=stats(s),e=evidence(s,asOf),memory=completedMemory(s,asOf);
 const completedCycle=s.cycleBlocks.slice(0,s.cycleBlockCount??20).filter(x=>x.done).length;
 const legacyDates=[...new Set(s.sessions.map(x=>x.date))].sort();let streak=0,longest=0,previous='';
 for(const date of legacyDates){streak=previous&&shiftDay(previous,1)===date?streak+1:1;longest=Math.max(longest,streak);previous=date;}
 const dungeons=e.results.filter(x=>x.dungeonKeyId&&s.dungeonKeys.some(k=>k.id===x.dungeonKeyId&&k.status==='used'&&k.simulationId===x.id));
 const results=[...e.results].filter(x=>x.questions>=20).sort((a,b)=>a.date.localeCompare(b.date));
 const prior=new Map<string,number>();let improved=0;
 for(const result of results){const linked=s.sessions.find(x=>x.simulationId===result.id);const scope=disciplineScope(s,{...linked,objectiveId:result.objectiveId??linked?.objectiveId,disciplineId:result.disciplineId??linked?.disciplineId,subjectId:linked?.subjectId??null});if(!scope)continue;const accuracy=result.hits/result.questions*100,baseline=prior.get(scope);if(baseline!==undefined&&accuracy-baseline>=10-1e-9)improved=1;prior.set(scope,accuracy);}
 const rows:Definition[]=[
  {id:'despertar',name:'Primeiro despertar',description:'Registre uma caçada real.',current:s.sessions.filter(x=>x.kind!=='daily').length,goal:1,icon:'zap',category:'journey',unit:'caçada'},
  {id:'teoria',name:'Absorvedor de mana',description:'Conclua a teoria de três matérias.',current:t.theories,goal:3,icon:'book',category:'content',unit:'matérias'},
  {id:'batalhas',name:'Cem batalhas',description:'Resolva cem questões.',current:t.questions,goal:100,icon:'swords',category:'combat',unit:'questões'},
  {id:'precisao',name:'Olhar infalível',description:'Acerte noventa questões.',current:t.hits,goal:90,icon:'target',category:'combat',unit:'acertos'},
  {id:'recalls',name:'Guardião da memória',description:'Conclua dez recalls.',current:t.recalls,goal:10,icon:'brain',category:'memory',unit:'revisões'},
  {id:'microtemas',name:'Conquistador de portais',description:'Conclua cinco microtemas.',current:t.conquered,goal:5,icon:'portal',category:'content',unit:'microtemas'},
  {id:'corrente',name:'Disciplina de aço',description:'Estude por sete dias seguidos.',current:longest,goal:7,icon:'shield',category:'consistency',unit:'dias'},
  {id:'quests',name:'Sete juramentos',description:'Resgate sete quests diárias.',current:t.claimed,goal:7,icon:'check',category:'consistency',unit:'missões'},
  {id:'maestria',name:'Ergam-se!',description:'Domine uma matéria: 90% e quatro revisões.',current:s.subjects.filter(x=>subjectStats(s,x).mastered).length,goal:1,icon:'crown',category:'content',unit:'matéria',rarity:'rare',title:'Mestre do conhecimento'},
  {id:'ciclo',name:'Caminhante dos vinte',description:'Conclua vinte blocos do ciclo.',current:Math.max(completedCycle,new Set(s.sessions.filter(x=>x.kind==='cycle'&&x.completed!==false).map(x=>x.blockId??x.id)).size),goal:20,icon:'cycle',category:'journey',unit:'blocos'},
  {id:'batalhas-500',name:'Veterano de combate',description:'Resolva 500 questões.',current:e.questions,goal:500,icon:'swords',category:'combat',unit:'questões',previousId:'batalhas',rarity:'rare'},
  {id:'batalhas-1000',name:'Mil batalhas',description:'Resolva 1.000 questões.',current:e.questions,goal:1000,icon:'swords',category:'combat',unit:'questões',previousId:'batalhas-500',rarity:'legendary',title:'Veterano de mil batalhas'},
  {id:'recalls-50',name:'Guardião da memória II',description:'Conclua 50 revisões ou recalls.',current:memory.recalls,goal:50,icon:'brain',category:'memory',unit:'revisões',previousId:'recalls',rarity:'rare'},
  {id:'recalls-150',name:'Guardião da memória III',description:'Conclua 150 revisões ou recalls.',current:memory.recalls,goal:150,icon:'brain',category:'memory',unit:'revisões',previousId:'recalls-50',rarity:'legendary',title:'Guardião da memória ancestral'},
  {id:'quests-30',name:'Pacto duradouro',description:'Resgate 30 missões diárias.',current:t.claimed,goal:30,icon:'check',category:'consistency',unit:'missões',previousId:'quests',rarity:'rare'},
  {id:'quests-100',name:'Vontade do monarca',description:'Resgate 100 missões diárias.',current:t.claimed,goal:100,icon:'crown',category:'consistency',unit:'missões',previousId:'quests-30',rarity:'legendary',title:'Vontade do monarca'},
  {id:'dungeon-first',name:'Primeira incursão',description:'Conclua e salve sua primeira Dungeon.',current:dungeons.length,goal:1,icon:'portal',category:'dungeon',unit:'Dungeon'},
  {id:'dungeon-five',name:'Explorador do abismo',description:'Conclua e salve cinco Dungeons.',current:dungeons.length,goal:5,icon:'portal',category:'dungeon',unit:'Dungeons',previousId:'dungeon-first',rarity:'rare',title:'Explorador do abismo'},
  {id:'dungeon-twenty',name:'Soberano dos portais',description:'Conclua e salve vinte Dungeons.',current:dungeons.length,goal:20,icon:'crown',category:'dungeon',unit:'Dungeons',previousId:'dungeon-five',rarity:'legendary',title:'Soberano dos portais'},
  {id:'dungeon-precision',name:'Precisão sob pressão',description:'Alcance 80% em uma Dungeon com pelo menos 20 questões.',current:Number(dungeons.some(x=>x.questions>=20&&x.hits/x.questions>=.8)),goal:1,icon:'target',category:'dungeon',unit:'desafio',rarity:'rare'},
  {id:'simulation-growth',name:'Ascensão do caçador',description:'Melhore 10 pontos percentuais entre simulados consecutivos do mesmo objetivo e disciplina, com 20 ou mais questões em cada.',current:improved,goal:1,icon:'zap',category:'dungeon',unit:'desafio',rarity:'rare'},
  {id:'memory-first',name:'Memória consolidada',description:'Encerre a sequência de revisão de um microtema.',current:memory.completed,goal:1,icon:'brain',category:'memory',unit:'sequência'},
  {id:'memory-ten',name:'Arquivo ancestral',description:'Encerre dez sequências de revisão de microtemas.',current:memory.completed,goal:10,icon:'book',category:'memory',unit:'sequências',previousId:'memory-first',rarity:'legendary',title:'Guardião do arquivo ancestral'},
  {id:'memory-recovery',name:'Alvo recuperado',description:'Obtenha Bom ou Fácil numa sequência de revisão depois de uma tentativa Difícil.',current:memory.recovered,goal:1,icon:'shield',category:'memory',unit:'sequência'},
  {id:'expedition',name:'Expedição completa',description:'Registre teoria, questões e revisão da mesma disciplina em até sete dias.',current:expedition(s,e.sessions),goal:1,icon:'cycle',category:'journey',unit:'desafio',rarity:'rare'},
  {id:'presence-30',name:'Presença constante',description:'Acumule 30 dias com tempo de estudo ou questões, mesmo sem serem consecutivos.',current:e.days.length,goal:30,icon:'shield',category:'consistency',unit:'dias'},
  {id:'pace-weeks',name:'Ritmo de caçada',description:'Estude em quatro dias por semana durante quatro semanas consecutivas encerradas.',current:steadyWeeks(e.days,asOf),goal:4,icon:'check',category:'consistency',unit:'semanas',rarity:'rare'},
  {id:'hours-10',name:'Dez horas de jornada',description:'Acumule dez horas reais de estudo.',current:Math.floor(e.minutes),goal:600,icon:'zap',category:'journey',unit:'minutos'},
  {id:'hours-50',name:'Tempo de monarca',description:'Acumule cinquenta horas reais de estudo.',current:Math.floor(e.minutes),goal:3000,icon:'crown',category:'journey',unit:'minutos',previousId:'hours-10',rarity:'legendary',title:'Monarca da jornada'},
  {id:'sediment',name:'Conhecimento sedimentado',description:'Estude e revise o mesmo conteúdo em três datas diferentes.',current:sediment(s,e.sessions),goal:1,icon:'book',category:'content',unit:'desafio',rarity:'rare'},
 ];
 const unlockedIds=new Set<string>();
 return rows.map(row=>{const available=!row.previousId||unlockedIds.has(row.previousId),unlocked=available&&row.current>=row.goal;if(unlocked)unlockedIds.add(row.id);return {...row,rarity:row.rarity??'common',available,unlocked,progress:Math.min(100,row.current/row.goal*100),unlockedOn:s.achievementHistory?.find(x=>x.id===row.id)?.unlockedOn??null};});
}
export type Achievement=ReturnType<typeof achievements>[number];
export function achievementHighlights(rows:Achievement[],trackedId?:string|null){
 const candidates=rows.filter(x=>!x.unlocked&&x.available&&x.id!==trackedId).sort((a,b)=>b.progress-a.progress);
 const selected:Achievement[]=[];
 for(const row of candidates)if(!selected.some(x=>x.category===row.category)&&selected.length<3)selected.push(row);
 for(const row of candidates)if(selected.length<3&&!selected.includes(row))selected.push(row);
 return selected;
}
/** Import/load establishes a quiet baseline; unknown historical dates stay unknown. */
export function initializeAchievementHistory(s:State){
 s.achievementHistory??=[];
 for(const row of achievements(s))if(row.unlocked&&!s.achievementHistory.some(x=>x.id===row.id))s.achievementHistory.push({id:row.id,unlockedOn:null});
 return s;
}
export function recordAchievementUnlocks(s:State,date=today()){
 s.achievementHistory??=[];const added:Achievement[]=[];
 for(const row of achievements(s,date))if(row.unlocked&&!s.achievementHistory.some(x=>x.id===row.id)){s.achievementHistory.push({id:row.id,unlockedOn:date});added.push({...row,unlockedOn:date});}
 return added;
}
export function trackAchievement(s:State,id:string|null){
 if(id!==null&&!achievements(s).some(x=>x.id===id))throw Error('Conquista indisponível.');
 s.profile.trackedAchievement=id;
}
export function achievementRemaining(row:Achievement){
 if(row.unlocked)return 'Conquistada';
 if(!row.available)return 'Conclua a etapa anterior';
 if(row.unit==='desafio')return 'Desafio em andamento';
 const remaining=Math.max(0,row.goal-row.current);
 const singular:Record<string,string>={'matérias':'matéria','questões':'questão','acertos':'acerto','revisões':'revisão','microtemas':'microtema','dias':'dia','missões':'missão','blocos':'bloco','Dungeons':'Dungeon','sequências':'sequência','semanas':'semana','minutos':'minuto'};
 return `${remaining===1?'Falta':'Faltam'} ${remaining.toLocaleString('pt-BR')} ${remaining===1?(singular[row.unit]??row.unit):row.unit}`;
}
