import {shiftDay,today,type State} from './model.ts';
import {goalProgress} from './weekly.ts';
import {themeRecommendations} from './theme-agent.ts';
import type {Recommendation} from './engine.ts';
import {syncRefugeGrowth} from './refuge.ts';
import {minimumStudyMinutes} from './study-time.ts';

export const companionMemories={
 encounter:{title:'Uma presença respondeu',description:'Uma centelha ganhou corpo perto do portal. Lumos encontrou você e passou a iluminar a jornada ao seu lado.'},
 light:{title:'Primeira luz',description:'O primeiro estudo juntos iluminou o cristal. Ela se aproximou para conhecer você.'},
 seed:{title:'Uma descoberta',description:'Ela trouxe uma semente luminosa do portal. Há uma pequena luz pulsando dentro dela.'},
 trust:{title:'Ao seu lado',description:'Pela primeira vez, ela adormeceu enquanto você estudava. O refúgio parece mais seguro.'},
 sprout:{title:'O primeiro broto',description:'A semente abriu. Uma luz suave começou a transformar o refúgio.'},
 gift:{title:'Primeiro presente',description:'Ela deixou uma pequena runa perto de você. É a primeira lembrança da jornada que estão construindo.'},
 lantern:{title:'Guardião do refúgio',description:'Sete dias de estudo juntos acenderam a lanterna. Não precisaram ser consecutivos.'},
 memory:{title:'Uma runa reconhecida',description:'Uma revisão registrada fez o cristal responder. Ela reconheceu a luz de algo que vocês voltaram a estudar.'},
 dungeon:{title:'Fragmento da expedição',description:'Vocês voltaram de uma Dungeon. Ela encontrou um lugar especial para guardar o fragmento.'},
 weekly:{title:'Uma semana construída',description:'Uma meta semanal foi alcançada com estudos registrados durante a jornada.'},
 harmony:{title:'Sintonia',description:'Vinte dias de estudo compartilhados revelaram um novo brilho no cristal.'},
 nook:{title:'O recanto das faíscas',description:'Ela seguiu uma faísca até uma pedra coberta de musgo. Atrás dela, vocês encontraram um cantinho onde a luz se reúne para descansar.'},
 leaf:{title:'Uma folha que guarda luz',description:'No nono dia de estudo juntos, ela trouxe uma folha do broto. Mesmo longe do galho, a folha conserva uma luz suave. Ela a deixou junto das lembranças de vocês.'},
 passage:{title:'A passagem do musgo',description:'Ela vinha observando a parede atrás da lanterna. No décimo encontro de estudo, o musgo revelou uma passagem. Do outro lado há um caminho de pequenas luzes.'},
 stone:{title:'A pedra do caminho',description:'No décimo segundo dia de estudo juntos, ela voltou da passagem carregando uma pedra azul. Ela rolou a pedra até você e ficou esperando sua reação.'},
 archive:{title:'A biblioteca esquecida',description:'Depois de quatorze dias de estudo, o caminho chegou a uma biblioteca silenciosa. Ela escolheu um lugar ao seu lado entre livros que ainda esperam suas histórias.'},
 rune:{title:'A runa do reencontro',description:'No décimo sexto dia de estudo juntos, ela encontrou uma runa na biblioteca. Seu desenho lembra duas luzes que sempre sabem encontrar o caminho de volta.'},
} as const;
export type CompanionMemoryId=keyof typeof companionMemories;
export type Companion=NonNullable<State['companion']>;
export type CompanionPose='idle'|'curious'|'sleeping'|'celebrating';
const storyIds=['light','seed','trust','sprout','gift'] as const;
export const companionDailyMinutes=minimumStudyMinutes;
// The original five chapters stay intact. These dates need not be consecutive.
export const companionMilestones=[{id:'nook',days:6},{id:'leaf',days:9},{id:'passage',days:10},{id:'stone',days:12},{id:'archive',days:14},{id:'rune',days:16}] as const;
export const companionKeepsakes=[
 {id:'sprout',name:'Broto de luz',icon:'sprout',rule:'Quarto dia de estudo juntos'},
 {id:'gift',name:'Primeira runa',icon:'gem',rule:'Quinto dia de estudo juntos'},
 {id:'lantern',name:'Lanterna do refúgio',icon:'lamp',rule:'Sete dias de estudo juntos'},
 {id:'dungeon',name:'Fragmento de Dungeon',icon:'sparkles',rule:'Concluir uma Dungeon durante a jornada'},
 {id:'leaf',name:'Folha luminosa',icon:'leaf',rule:'Nove dias de estudo juntos'},
 {id:'stone',name:'Pedra do caminho',icon:'gem',rule:'Doze dias de estudo juntos'},
 {id:'rune',name:'Runa do reencontro',icon:'rune',rule:'Dezesseis dias de estudo juntos'},
] as const;
export const companionDiscoveries=[
 {id:'nook',days:6,title:'Recanto das faíscas',hint:'Ela acompanha as faíscas que desaparecem atrás de uma pedra.',hidden:'Um brilho entre as pedras'},
 {id:'passage',days:10,title:'Passagem do musgo',hint:'Ela olha para a parede atrás da lanterna. O musgo parece se mover.',hidden:'Algo atrás do musgo'},
 {id:'archive',days:14,title:'Biblioteca esquecida',hint:'Ela escuta um ruído no fim da passagem, como páginas virando.',hidden:'Um som no fim do caminho'},
] as const;
export function companionDiscoveriesView(c:Companion|undefined){
 return companionDiscoveries.map(d=>({...d,unlocked:!!c?.memories.some(m=>m.id===d.id),hinted:(c?.studyDays.length??0)>=d.days-2}));
}

/** Start a new relationship without consuming or rewarding existing study history. */
export function initializeCompanion(s:State,date=today()):Companion{
 if(s.companion)return s.companion;
 s.companion={name:null,metOn:date,lastVisitOn:date,returnedOn:null,visibleInHub:true,visibleInFocus:true,
  baselineIds:[...s.sessions.filter(x=>x.date>=date).map(x=>'session:'+x.id),...s.simulations.filter(x=>x.date>=date).map(x=>'simulation:'+x.id),...s.weeklyGoals.filter(g=>g.weekStart<=date&&goalProgress({...s,activeObjectiveId:g.objectiveId},g,date).every(x=>x.percent>=100)).map(g=>'weekly:'+g.objectiveId+':'+g.weekStart)],
  studyDays:[],memories:[{id:'encounter',date}]};
 return s.companion;
}
export function visitCompanion(s:State,date=today()){
 const c=initializeCompanion(s,date);
 if(c.lastVisitOn<date){if(c.lastVisitOn<=shiftDay(date,-3))c.returnedOn=date;c.lastVisitOn=date;}
 return s;
}
function evidence(s:State,date:string){
 const c=s.companion;if(!c)return [];
 const baseline=new Set(c.baselineIds),simulations=new Set(s.simulations.map(x=>x.id));
 const courses=new Map(s.contestSubjects.map(x=>[x.id,x])),subjects=new Map(s.subjects.map(x=>[x.id,x]));
 const links=new Map(s.sessions.flatMap(x=>x.simulationId?[[x.simulationId,x] as const]:[]));
 const scope=(x:Pick<State['sessions'][number],'objectiveId'|'subjectId'|'courseId'>)=>x.objectiveId??courses.get(x.courseId??'')?.objectiveId??subjects.get(x.subjectId??'')?.objectiveId??s.contestProfile.id;
 const allowed=(key:string,day:string)=>day>=c.metOn&&day<=date&&!baseline.has(key);
 return [
  ...s.sessions.filter(x=>x.kind!=='daily'&&allowed('session:'+x.id,x.date)&&!(x.simulationId&&simulations.has(x.simulationId))).map(x=>({key:'session:'+x.id,date:x.date,objectiveId:scope(x),minutes:(x.seconds??x.minutes*60)/60,review:x.activity==='review'||x.kind==='review'||x.kind==='recall',dungeon:false})),
  ...s.simulations.filter(x=>allowed('simulation:'+x.id,x.date)).map(x=>({key:'simulation:'+x.id,date:x.date,objectiveId:x.objectiveId??scope(links.get(x.id)??{subjectId:null}),minutes:x.minutes,review:false,dungeon:x.questions>0&&!!x.dungeonKeyId&&s.dungeonKeys.some(k=>k.id===x.dungeonKeyId&&k.status==='used'&&k.simulationId===x.id)})),
 ];
}
export type CompanionMoment={id:string;seconds:number;memoryId:CompanionMemoryId|null};
/** Visual reaction to a newly saved study only; edits, claims and restore are not new sessions. */
export function companionSavedMoment(previous:State,next:State,earned:CompanionMemoryId[],date=today()):CompanionMoment|null{
 const before=new Set(evidence(previous,date).map(row=>row.key));
 const saved=evidence(next,date).filter(row=>!before.has(row.key)&&row.minutes>0).at(-1);
 if(!saved)return null;
 const gift=earned.find(id=>['gift','leaf','stone','rune'].includes(id));
 return {id:saved.key,seconds:saved.minutes*60,memoryId:gift??earned.at(-1)??null};
}
/** One chapter per qualifying date; no XP, gold, streak, or penalty is changed. */
export function syncCompanion(s:State,date=today()){
 const c=s.companion;if(!c)return [] as CompanionMemoryId[];
 const rows=evidence(s,date),byDay=new Map<string,number>();
 for(const row of rows)byDay.set(row.date,(byDay.get(row.date)??0)+row.minutes);
 const earned:CompanionMemoryId[]=[];
 const remember=(id:CompanionMemoryId,on:string)=>{if(!c.memories.some(x=>x.id===id)){c.memories.push({id,date:on});earned.push(id);}};
 const newDays=[...byDay].filter(([day,minutes])=>minutes>=companionDailyMinutes&&!c.studyDays.includes(day)).map(([day])=>day).sort();
 for(const day of newDays){
  c.studyDays.push(day);c.studyDays.sort();
  const next=storyIds[c.studyDays.length-1];if(next)remember(next,day);
  if(c.studyDays.length>=7)remember('lantern',day);
  if(c.studyDays.length>=20)remember('harmony',day);
 }
 // Enrich existing relationships from their own ledger, without counting older
 // account sessions again or creating new study dates during this upgrade.
 const qualified=c.studyDays.filter(day=>day<=date).sort();
 for(const milestone of companionMilestones){const on=qualified[milestone.days-1];if(on)remember(milestone.id,on);}
 const review=rows.find(x=>x.review&&x.minutes>=companionDailyMinutes);if(review)remember('memory',review.date);
 const dungeon=rows.find(x=>x.dungeon&&x.minutes>=companionDailyMinutes);if(dungeon)remember('dungeon',dungeon.date);
 for(const goal of s.weeklyGoals){
  if(c.baselineIds.includes('weekly:'+goal.objectiveId+':'+goal.weekStart)||goal.weekStart>date||shiftDay(goal.weekStart,6)<c.metOn||!rows.some(x=>x.objectiveId===goal.objectiveId&&x.minutes>0&&x.date>=goal.weekStart&&x.date<=shiftDay(goal.weekStart,6)))continue;
  if(goalProgress({...s,activeObjectiveId:goal.objectiveId},goal,date).every(x=>x.percent>=100))remember('weekly',date);
 }
 c.memories.sort((a,b)=>a.date.localeCompare(b.date));
 syncRefugeGrowth(s,date);
 return earned;
}
export function companionView(s:State,date=today()){
 const c=s.companion,days=c?.studyDays.length??0,chapter=Math.min(5,days);
 const bond=days>=20?'Sintonia':days>=7?'Companheirismo':days>=3?'Confiança':'Aproximação';
 const target=days<3?3:days<7?7:days<20?20:null;
 const todayMinutes=evidence(s,date).filter(x=>x.date===date).reduce((n,x)=>n+x.minutes,0);
 const focused=!!s.activeFocus||!!s.activeDungeon,returning=c?.returnedOn===date;
 const pose:CompanionPose=focused?'sleeping':returning?'curious':c?.studyDays.includes(date)?'celebrating':'idle';
 const message=focused?'Vou descansar aqui pertinho. Um passo de cada vez.':returning?'Guardei um lugar perto da luz para nós. Vamos retomar no seu ritmo?':chapter===0?'Oi... posso ficar aqui com você? Quero conhecer você melhor.':c?.studyDays.includes(date)?'Meu cristal brilhou com o estudo de hoje! Agora quero explorar nosso refúgio.':chapter<5?'Estou aqui com você. O que vamos descobrir no próximo estudo?':'Guardo nossas lembranças com carinho. Vamos continuar no seu ritmo.';
 return {name:c?.name??'Lumos',days,chapter,bond,target,todayMinutes,pose,message,returning,focused,
  latest:c?.memories.at(-1)??null,next:storyIds[chapter]??null};
}
export function nameCompanion(s:State,name:string){
 const value=name.trim();if(!value||value.length>32)throw Error('Escolha um nome com até 32 caracteres.');
 initializeCompanion(s).name=value;
}
/** Keep the actual recommendation and its bindings; offer the common minimum goal. */
export function companionStudy(s:State):Recommendation{
 const item=themeRecommendations(s).find(x=>x.kind!=='cycle');
 if(item)return {...item,goalMinutes:minimumStudyMinutes};
 return {id:'companion:study',kind:'portal',title:'Um passo de estudo juntos',subtitle:'Jornada com sua companheira',objective:`Escolha um conteúdo do seu material, estude por ${minimumStudyMinutes} minutos e registre o que fez.`,activity:'theory',goalMinutes:minimumStudyMinutes,score:0,priority:0,rank:'D',reason:'Comece com a meta mínima de estudo. Sessões mais curtas também podem ser registradas.',subjectId:null,microtopicId:null,reviewId:null,blockId:null,group:0};
}
