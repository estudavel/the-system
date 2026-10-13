import { z } from 'zod';
import {minimumStudyMinutes} from './study-time.ts';
export const today = () => localDay(new Date());
export function localDay(d: Date) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export function shiftDay(day: string, n: number) { const d = new Date(day+'T12:00:00'); d.setDate(d.getDate()+n); return localDay(d); }
export const uid = () => crypto.randomUUID();
const text = z.string().max(20000);
const id = z.string().min(1).max(200);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s => localDay(new Date(s+'T12:00:00')) === s);
const number = z.number().int().min(0).max(10000000);
const stamp = z.string().datetime();
export const preferencesSchema = z.object({lumosBetaSeen:z.boolean().optional(),focusPresentation:z.enum(['system','refuge']).optional(),refugeLighting:z.enum(['auto','dawn','day','dusk','night']).optional(),theme:z.string(),backgroundStyle:z.enum(['aurora','grid','eclipse','solid']).optional(),fontFamily:z.enum(['system','modern','humanist','editorial','mono']),fontScale:z.enum(['small','normal','large']),density:z.enum(['comfortable','compact']),highContrast:z.boolean(),reducedMotion:z.boolean(),showGlow:z.boolean(),primary:z.string().regex(/^#[0-9a-fA-F]{6}$/),secondary:z.string().regex(/^#[0-9a-fA-F]{6}$/),background:z.string().regex(/^#[0-9a-fA-F]{6}$/),languageMode:z.enum(['thematic','plain']).optional(),onboardingDismissed:z.boolean().optional(),onboardingSeen:z.boolean().optional(),sidebarVisible:z.boolean().optional()});
const subjectSchema=z.object({id,name:text,discipline:text,disciplineId:id.nullable().optional(),objectiveId:id.optional(),pillar:id.nullable().default(null),theory:z.boolean(),revisions:z.array(z.boolean()).length(5),notes:text,updatedAt:stamp,archived:z.boolean()});
const batterySchema=z.object({id,subjectId:id,index:z.number().int().min(0).max(3),questions:number,hits:number}).refine(b=>b.hits<=b.questions);
const entrySchema=z.object({id,kind:z.enum(['task','routine','knowledge','philosophy','plan','weekly','checklist']),title:text,body:text,date:day.nullable(),done:z.boolean(),createdAt:stamp});
const reviewSchema=z.object({id,title:text,kind:z.enum(['subject','portal','flashcard','recall']),subjectId:id.nullable(),objectiveId:id.optional(),due:day.nullable(),done:z.boolean(),answer:text,completedAt:stamp.nullable(),microtopicId:id.nullable().optional(),stage:z.number().int().min(0).max(4).optional(),seriesId:id.optional()});
const percent=z.number().finite().min(0).max(100).nullable();
export const contestSubjectSchema=z.object({id,name:text,archived:z.boolean().optional(),discipline:text,disciplineId:id.nullable().optional(),objectiveId:id.optional(),macrogroup:text,weight:z.number().finite().min(0).max(100).nullable(),macro:percent,incidence:percent,subjectId:id.nullable()});
export const microtopicSchema=z.object({id,courseId:id,title:text,incidence:percent,done:z.boolean(),completedAt:stamp.nullable(),notes:text});
export const sessionSummarySchema=z.object({minutes:z.number().finite().min(0).max(1440),durationEdited:z.boolean().default(false),activity:z.enum(['theory','questions','review','practice']),questions:number,hits:number,note:text,objectiveResult:z.enum(['done','partial','pending']).optional(),cycleComplete:z.boolean(),selections:z.array(z.object({microtopicId:id,status:z.enum(['ongoing','done']),due:day})),recalls:z.array(z.object({reviewId:id,attempt:text,revealed:z.boolean(),rating:z.enum(['hard','good','easy']),nextDue:day.nullable()}))}).refine(v=>v.hits<=v.questions,{message:'Acertos não podem superar as questões.'});
export type SessionSummary=z.infer<typeof sessionSummarySchema>;
export const focusSchema=z.object({id,courseId:id.nullable().optional(),reviewIds:z.array(id).optional(),phase:z.enum(['focus','summary']).optional(),summary:sessionSummarySchema.optional(),kind:z.enum(['free','portal','recall','cycle','reinforcement']),title:text,subtitle:text,objective:text.optional(),subjectId:id.nullable(),microtopicId:id.nullable(),reviewId:id.nullable(),blockId:id.nullable(),startedAt:z.number().finite().min(0).nullable(),accumulatedMs:z.number().finite().min(0),lastSeenAt:z.number().finite().min(0),goalMinutes:z.number().min(1).max(180),notes:text,attempt:text,answerRevealed:z.boolean(),createdAt:stamp,recovered:z.boolean()});
export const dungeonRunSchema=z.object({id,keyId:id,objectiveId:id,phase:z.enum(['combat','result']),startedAt:z.number().finite().min(0).nullable(),accumulatedMs:z.number().finite().min(0).max(86400000),lastSeenAt:z.number().finite().min(0),recovered:z.boolean(),draft:z.object({questions:z.number().int().min(0).max(10000),hits:z.number().int().min(0).max(10000),minutes:z.number().finite().min(0).max(1440),date:day.or(z.literal(''))})});
export const manualStudySchema=z.object({title:z.string().trim().min(1).max(150),minutes:z.number().finite().min(1).max(1440),activity:z.enum(['theory','questions','review','practice']),questions:z.number().int().min(0).max(10000),hits:z.number().int().min(0).max(10000)}).refine(v=>v.hits<=v.questions&&(v.activity!=='questions'||v.questions>0)&&(v.activity==='questions'||(v.questions===0&&v.hits===0)),{message:'Confira o tipo de atividade, as questões e os acertos.'});
export const missionGoalSchema=z.object({kind:z.enum(['minutes','questions','reviews','recalls','dungeons','errors','cycle']),target:z.number().int().min(1).max(1440)});
export const missionPlanSchema=z.object({effectiveFrom:day,maintenance:z.object({reviews:z.number().int().min(1).max(20)}).optional(),activeDays:z.array(z.number().int().min(0).max(6)).min(1).max(7),goals:z.array(missionGoalSchema).min(1).max(7)}).refine(p=>new Set(p.activeDays).size===p.activeDays.length&&new Set(p.goals.map(g=>g.kind)).size===p.goals.length,{message:'Não repita dias ou atividades.'});
export type MissionPlan=z.infer<typeof missionPlanSchema>;
export const weeklyGoalSchema=z.object({objectiveId:id,weekStart:day.refine(s=>new Date(s+'T12:00:00').getDay()===1,{message:'A semana deve começar na segunda-feira.'}),minutes:z.number().int().min(1).max(10080).nullable(),questions:z.number().int().min(1).max(100000).nullable(),reviews:z.number().int().min(1).max(10000).nullable(),availableDays:z.array(z.number().int().min(0).max(6)).min(1).max(7),dailyMinutes:z.number().int().min(5).max(1440)}).refine(g=>g.minutes!==null||g.questions!==null||g.reviews!==null,{message:'Defina ao menos uma meta.'}).refine(g=>new Set(g.availableDays).size===g.availableDays.length,{message:'Não repita dias disponíveis.'});
export type WeeklyGoal=z.infer<typeof weeklyGoalSchema>;
const missionItemSchema=z.object({kind:missionGoalSchema.shape.kind,title:text,progress:z.number().finite().min(0),target:z.number().positive(),unit:text,note:text,waived:z.boolean().optional()});
export type MissionItem=z.infer<typeof missionItemSchema>;
const cycleBlockSchema=z.object({id,discipline:text.nullable().optional(),disciplineId:id.nullable().optional(),objectiveId:id.optional(),courseId:id.nullable().optional(),subjectId:id.nullable().optional(),durationMinutes:z.number().int().min(5).max(180).optional(),plannedDate:day.nullable().optional(),fixed:z.boolean().optional(),generated:z.boolean().optional(),number:z.number().int().min(1).max(20),subject:text,weight:z.number().positive(),relevance:z.number().min(0).max(100),done:z.boolean(),completedAt:stamp.nullable()});
const cycleHistorySchema=z.object({id,objectiveId:id,closedAt:stamp,plannedMinutes:z.number().finite().min(0),actualMinutes:z.number().finite().min(0),blocks:z.array(z.object({id,number:z.number().int().min(1).max(20),title:text,discipline:text.nullable(),plannedMinutes:z.number().finite().min(0),actualMinutes:z.number().finite().min(0),completed:z.boolean()}))});
export const dungeonKeySchema=z.object({id,objectiveId:id,grantedOn:day,grantedAt:stamp,status:z.enum(['available','used']),rank:z.enum(['D','C','B']),targetQuestions:z.number().int().min(1).max(100),targetMinutes:z.number().int().min(5).max(180),disciplineId:id.nullable(),title:text,reason:text,usedAt:stamp.nullable(),simulationId:id.nullable()});
export type DungeonKey=z.infer<typeof dungeonKeySchema>;
const objectiveSchema=z.object({id,name:z.string().trim().min(1).max(120),archived:z.boolean().default(false)});
// Compatibility only: retain the retired v90 organization in exports without
// keeping its UI or applying its front/objective links to the current product.
const retiredPersonalFrontsSchema=z.object({
 pillars:z.array(z.object({id,name:text,description:text,archived:z.boolean().default(false),legacy:z.boolean().default(false)})),
 objectives:z.array(z.object({id,pillarId:id.nullable()})),
 subjects:z.array(z.object({id,pillar:id.nullable()}))
});
const disciplineSchema=z.object({id,objectiveId:id,name:z.string().trim().min(1).max(120),archived:z.boolean().default(false)});
// Optional, additive state for the next refuge story; old version: 2 backups stay valid.
const refugePlantingSchema=z.object({location:z.enum(['entrance','lake','nook']),plantedOn:day,growthDays:z.array(day).max(100000),sproutedOn:day.nullable(),leavesOn:day.nullable(),buddedOn:day.nullable().optional(),bloomedOn:day.nullable().optional()}).superRefine((p,ctx)=>{
 const sproutValid=p.growthDays.length<2?p.sproutedOn===null:p.sproutedOn!==null&&p.sproutedOn>=p.growthDays[1];
 const leavesValid=p.growthDays.length<4?p.leavesOn===null:p.leavesOn!==null&&p.leavesOn>=p.growthDays[3]&&p.leavesOn>=(p.sproutedOn??p.plantedOn);
 // Missing new fields are accepted in older snapshots, then filled by sync.
 const budValid=p.buddedOn===undefined||(p.growthDays.length<6?p.buddedOn===null:p.buddedOn!==null&&p.buddedOn>=p.growthDays[5]&&p.buddedOn>=(p.leavesOn??p.plantedOn));
 const bloomValid=p.bloomedOn===undefined||(p.growthDays.length<8?p.bloomedOn===null:p.bloomedOn!==null&&p.bloomedOn>=p.growthDays[7]&&p.bloomedOn>=(p.buddedOn??p.leavesOn??p.plantedOn));
 if(new Set(p.growthDays).size!==p.growthDays.length||p.growthDays.some((d,i)=>d<=p.plantedOn||(i>0&&d<=p.growthDays[i-1]))||!sproutValid||!leavesValid||!budValid||!bloomValid)ctx.addIssue({code:'custom',message:'Crescimento do refúgio inválido.'});
});
const companionRefugeSchema=z.object({restingSpot:z.enum(['home','water','plant','stone']).optional(),seedFoundOn:day,planting:refugePlantingSchema.nullable(),inscriptionReadOn:day.optional(),crystalFoundOn:day.optional()}).superRefine((r,ctx)=>{
 if(r.planting&&r.planting.plantedOn<r.seedFoundOn)ctx.addIssue({code:'custom',message:'Plantio anterior à descoberta da semente.'});
 if(r.restingSpot==='plant'&&!r.planting)ctx.addIssue({code:'custom',message:'Cantinho da planta indisponível.'});
 if(r.inscriptionReadOn&&(!r.planting?.bloomedOn||r.inscriptionReadOn<r.planting.bloomedOn))ctx.addIssue({code:'custom',message:'Inscrição anterior à floração.'});
 if(r.crystalFoundOn&&(!r.inscriptionReadOn||r.crystalFoundOn<r.inscriptionReadOn))ctx.addIssue({code:'custom',message:'Cristal anterior à inscrição.'});
});
export const companionSchema=z.object({refuge:companionRefugeSchema.optional(),name:z.string().trim().min(1).max(32).nullable(),metOn:day,lastVisitOn:day,returnedOn:day.nullable(),visibleInHub:z.boolean(),visibleInFocus:z.boolean(),baselineIds:z.array(z.string().min(1).max(220)).max(100000),studyDays:z.array(day).max(100000),memories:z.array(z.object({id:z.enum(['encounter','light','seed','trust','sprout','gift','lantern','memory','dungeon','weekly','harmony','nook','leaf','passage','stone','archive','rune']),date:day})).max(17)}).superRefine((c,ctx)=>{const studyDays=new Set(c.studyDays);if(studyDays.size!==c.studyDays.length||new Set(c.memories.map(x=>x.id)).size!==c.memories.length||new Set(c.baselineIds).size!==c.baselineIds.length||c.studyDays.some(d=>d<c.metOn)||c.memories.some(m=>m.date<c.metOn)||(c.refuge&&(c.refuge.seedFoundOn<c.metOn||c.refuge.planting?.growthDays.some(d=>!studyDays.has(d)))))ctx.addIssue({code:'custom',message:'Vínculo da companheira inválido.'});});
export const stateSchema=z.object({companion:companionSchema.optional(),achievementHistory:z.array(z.object({id,unlockedOn:day.nullable()})).max(1000).optional(),retiredPersonalFronts:retiredPersonalFrontsSchema.optional(),version:z.literal(2),objectives:z.array(objectiveSchema).default([]),activeObjectiveId:id.optional(),disciplines:z.array(disciplineSchema).default([]),objectiveCycles:z.array(z.object({objectiveId:id,blocks:z.array(cycleBlockSchema).length(20),blockCount:z.number().int().min(0).max(20).default(20)})).default([]),penaltyRun:z.object({id,route:z.enum(['memory','combat','rebuild']),started:day,title:text,reason:text,entryReason:text.optional(),courseId:id.nullable(),subjectId:id.nullable(),status:z.enum(['active','completed','daily']),finished:day.nullable(),minutes:z.number().min(0),actions:z.number().min(0),baselineReviews:z.array(id),reflection:text}).optional(),penaltyHistory:z.array(z.object({id,route:text,finished:day,minutes:z.number().min(0),actions:z.number().min(0),title:text})).optional(),cycleCatalogFingerprint:z.string().optional(),cycleBlockCount:z.number().int().min(0).max(20).default(20),cycleHistory:z.array(cycleHistorySchema).default([]),onboarding:z.object({step:z.number().int().min(0).max(2),name:z.string().max(80),objective:z.string().max(120),subject:z.string().max(120),topic:z.string().max(200)}).optional(),missionPlans:z.array(missionPlanSchema).optional(),weeklyGoals:z.array(weeklyGoalSchema).default([]),catalogImports:z.array(z.string()).default([]),agentDeferrals:z.array(z.object({id:text,title:text,until:day})).default([]),agentChoice:z.object({id:text,date:day}).nullable().default(null),profile:z.object({trackedAchievement:z.string().min(1).max(80).nullable().optional(),emblem:z.string().max(80).optional(),name:z.string().min(1).max(80),hp:z.number().min(0).max(100),gold:z.number(),level:number,lastStudyDate:day.nullable(),lastDailyClaim:day.nullable(),createdDay:day,lastCheck:day,hpReason:text,lastRecoveryDate:day.nullable().optional(),levelFloor:number.optional()}),subjects:z.array(subjectSchema),batteries:z.array(batterySchema),reviews:z.array(reviewSchema),quests:z.array(z.object({date:day,steps:z.array(z.boolean()).length(6),claimed:z.boolean(),items:z.array(missionItemSchema).min(1).max(7).optional()})),cycleBlocks:z.array(cycleBlockSchema).length(20),sessions:z.array(z.object({id,objectiveId:id.optional(),disciplineId:id.nullable().optional(),courseId:id.nullable().optional(),activity:z.enum(['theory','questions','review','practice']).optional(),objective:text.optional(),objectiveResult:z.enum(['done','partial','pending']).optional(),questions:number.optional(),hits:number.optional(),studied:z.array(z.object({microtopicId:id,title:text,status:z.enum(['ongoing','done'])})).optional(),subjectId:id.nullable(),title:text,date:day,minutes:z.number().finite().min(0).max(10000000),kind:z.enum(['study','questions','review','cycle','simulation','daily','portal','free-focus','recall','reinforcement']),seconds:z.number().finite().min(0).optional(),note:text.optional(),origin:z.enum(['manual','agent','focus','cycle','system']).optional(),microtopicId:id.nullable().optional(),reviewIds:z.array(id).optional(),focusId:id.optional(),completed:z.boolean().optional(),simulationId:id.optional(),errorId:id.optional(),blockId:id.optional(),startedAt:stamp.optional()}).refine(v=>(v.hits??0)<=(v.questions??0),{message:'Acertos da caçada inválidos.'})),dungeonKeys:z.array(dungeonKeySchema).default([]),simulations:z.array(z.object({id,dungeonKeyId:id.optional(),objectiveId:id.optional(),disciplineId:id.nullable().optional(),title:text,questions:number,hits:number,minutes:z.number().finite().min(0).max(10000000),date:day}).refine(v=>v.hits<=v.questions)),errors:z.array(z.object({id,objectiveId:id.optional(),disciplineId:id.nullable().optional(),title:text,subject:text,answer:text,done:z.boolean(),date:day,reviewedAt:stamp.nullable().optional()})),rewards:z.array(z.object({id,name:text,description:text,cost:number,icon:z.enum(['film','book','moon','gift','coffee','game']),active:z.boolean()})),purchases:z.array(z.object({id,rewardId:id,name:text,cost:number,createdAt:stamp})),pillars:z.array(z.object({id,name:text,description:text})).length(4),entries:z.array(entrySchema),feed:z.array(z.object({id,text,createdAt:stamp})),contestProfile:z.object({id,name:text}).default({id:'personal',name:'Meu objetivo'}),contestSubjects:z.array(contestSubjectSchema).default([]),microtopics:z.array(microtopicSchema).default([]),recallHistory:z.array(z.object({id,reviewId:id,seriesId:id,title:text,stage:z.number().int().min(0).max(4),rating:z.enum(['hard','good','easy']),attempt:text,date:day,nextDue:day.nullable(),suggestedDue:day.nullable().optional(),followUpRating:z.enum(['hard','good','easy']).optional()})).default([]),reviewReschedules:z.array(z.object({id,reviewId:id,fromDate:day.nullable(),toDate:day.nullable(),createdAt:stamp,source:z.enum(['manual','recovery'])})).default([]),activeFocus:focusSchema.nullable().default(null),activeDungeon:dungeonRunSchema.nullable().default(null),notificationReads:z.array(z.string().min(1).max(500)).max(1000).default([]),preferences:preferencesSchema});
export type State=z.infer<typeof stateSchema>;
export type Subject=State['subjects'][number];
export type Entry=State['entries'][number];
export type Review=State['reviews'][number];
export type Reward=State['rewards'][number];
export type ContestSubject=State['contestSubjects'][number];
export type Objective=State['objectives'][number];
export type Discipline=State['disciplines'][number];
export type Microtopic=State['microtopics'][number];
export type ActiveFocus=NonNullable<State['activeFocus']>;
export type StudySession=State['sessions'][number];
export type Simulation=State['simulations'][number];
export type StudyError=State['errors'][number];
export const defaultPreferences:State['preferences']={theme:'shadow-monarch',fontFamily:'system',fontScale:'normal',density:'comfortable',highContrast:false,reducedMotion:false,showGlow:true,primary:'#38d8ec',secondary:'#9a78f7',background:'#080e1a',sidebarVisible:true};
const cycleNames=Array.from({length:20},()=> '');
export function initialState(date=today()): State {return {version:2,weeklyGoals:[],cycleBlockCount:0,cycleHistory:[],catalogImports:[],agentDeferrals:[],agentChoice:null,contestProfile:{id:'personal',name:'Meu objetivo'},objectives:[{id:'personal',name:'Meu objetivo',archived:false}],activeObjectiveId:'personal',disciplines:[],objectiveCycles:[],contestSubjects:[],microtopics:[],recallHistory:[],reviewReschedules:[],activeFocus:null,activeDungeon:null,notificationReads:[],profile:{name:'the awakened',hp:100,gold:0,level:1,lastStudyDate:null,lastDailyClaim:null,createdDay:date,lastCheck:date,hpReason:'Nenhuma perda de HP. Mantenha a consistência.'},subjects:[],batteries:[],reviews:[],quests:[],sessions:[],simulations:[],dungeonKeys:[],errors:[],purchases:[],entries:[],feed:[],pillars:[{id:'knowledge',name:'Conhecimento',description:'Aprender, compreender e aplicar.'},{id:'consistency',name:'Consistência',description:'Construir uma rotina sustentável.'},{id:'body',name:'Corpo',description:'Energia e cuidado para continuar.'},{id:'mind',name:'Mente',description:'Clareza, propósito e equilíbrio.'}],cycleBlocks:cycleNames.map((subject,i)=>({id:`block-${i+1}`,number:i+1,subject,weight:1,relevance:0,done:false,completedAt:null})),rewards:[{id:'film',name:'Assistir filme',description:'Uma pausa para entrar em outra história.',cost:2000,icon:'film',active:true},{id:'book',name:'Comprar livro',description:'Uma nova leitura para sua coleção.',cost:250,icon:'book',active:true},{id:'night',name:'Noite livre',description:'Descanse sem nada na lista.',cost:600,icon:'moon',active:true}],preferences:{...defaultPreferences}};}
export function subjectStats(s:State,subject:Subject) {const rows=s.batteries.filter(b=>b.subjectId===subject.id);const questions=rows.reduce((n,b)=>n+b.questions,0)+s.sessions.filter(x=>x.subjectId===subject.id).reduce((n,x)=>n+(x.questions??0),0),hits=rows.reduce((n,b)=>n+b.hits,0)+s.sessions.filter(x=>x.subjectId===subject.id).reduce((n,x)=>n+(x.hits??0),0),accuracy=questions?hits/questions*100:0,revisions=subject.revisions.filter(Boolean).length;let status='aguardando despertar',tone='muted';const progressed=questions>0||subject.theory||revisions>0;
if(revisions>=4&&accuracy>=90){status='ergam-se!';tone='purple';}else if(revisions>=4&&accuracy>=75){status='assassino';tone='blue';}else if(progressed&&accuracy<75){status='red intruder';tone='red';}else if(revisions>=2&&accuracy>=85){status='level up!';tone='cyan';}else if(revisions<2&&accuracy<80){status='o mais fraco';tone='muted';}else if(progressed){status='em evolução';tone='cyan';}
return {questions,hits,accuracy,revisions,status,tone,gold:questions+hits*5,mastered:revisions>=4&&accuracy>=90};}
export function stats(s:State){
  const questions=s.batteries.reduce((n,b)=>n+b.questions,0)+s.simulations.reduce((n,b)=>n+b.questions,0)+s.sessions.reduce((n,x)=>n+(x.questions??0),0);
  const hits=s.batteries.reduce((n,b)=>n+b.hits,0)+s.simulations.reduce((n,b)=>n+b.hits,0)+s.sessions.reduce((n,x)=>n+(x.hits??0),0);
  const earned=questions+hits*5,spent=s.purchases.reduce((n,b)=>n+b.cost,0);
  const mastery=s.subjects.filter(x=>subjectStats(s,x).accuracy>=90).length;
  const seconds=s.sessions.reduce((n,x)=>n+(x.seconds??x.minutes*60),0),minutes=seconds/60;
  const theories=s.subjects.filter(x=>x.theory).length;
  const recalls=s.reviews.filter(x=>x.done).length;
  const conquered=(s.microtopics??[]).filter(x=>x.done).length;
  const claimed=s.quests.filter(x=>x.claimed).length;
  const studyDays=new Set(s.sessions.map(x=>x.date)).size;
  const xpParts={questions,precision:hits*2,theory:theories*25,recalls:recalls*20,focus:Math.floor(minutes),microtopics:conquered*50,mastery:mastery*100,quests:claimed*100,consistency:studyDays*15};
  const xp=Object.values(xpParts).reduce((a,b)=>a+b,0);
  const level=Math.max(1+mastery,1+Math.floor(xp/250),s.profile.levelFloor??1);
  const nextLevelXp=level*250,levelProgress=Math.max(0,Math.min(100,(xp-(level-1)*250)/250*100));
  const rank=level>=21?'S':level>=16?'A':level>=11?'B':level>=7?'C':level>=4?'D':'E';
  return {questions,hits,accuracy:questions?hits/questions*100:0,earned,spent,gold:earned-spent,level,rank,mastery,seconds,minutes,theories,recalls,conquered,claimed,studyDays,xp,xpParts,nextLevelXp,levelProgress};
}
export function addFeed(s:State,message:string){s.feed.unshift({id:uid(),text:message,createdAt:new Date().toISOString()});s.feed=s.feed.slice(0,200);}
export function recordStudy(s:State,title:string,kind:State['sessions'][number]['kind'],minutes=0,subjectId:string|null=null,extra:Partial<StudySession>={}){
  const date=extra.date??today();
  if(!Number.isFinite(minutes)||minutes<0)throw Error('Informe uma duração válida.');
  const course=extra.courseId?s.contestSubjects.find(c=>c.id===extra.courseId):undefined;
  const subject=subjectId?s.subjects.find(x=>x.id===subjectId):undefined;
  const block=extra.blockId?s.cycleBlocks.find(x=>x.id===extra.blockId):undefined;
  s.sessions.push({id:uid(),subjectId,title,date,minutes,kind,seconds:minutes*60,note:'',origin:'manual',objectiveId:course?.objectiveId??subject?.objectiveId??block?.objectiveId??s.activeObjectiveId??s.contestProfile.id,disciplineId:course?.disciplineId??subject?.disciplineId??block?.disciplineId??null,...extra});
  s.profile.lastStudyDate=[...s.sessions.map(x=>x.date)].sort().at(-1)??null;
  if(date===today()&&kind!=='daily'&&s.profile.lastRecoveryDate!==date){
    const gain=Math.min(10,100-s.profile.hp);s.profile.hp+=gain;s.profile.lastRecoveryDate=date;
    if(gain>0){s.profile.hpReason=`+${gain} HP pela primeira caçada real do dia. Próximo dia protegido.`;addFeed(s,s.profile.hpReason);}
  }
}
export function reconcile(s:State,date=today()):State {if(s.profile.lastCheck>=date)return s;const days=new Set(s.sessions.map(x=>x.date)),claimed=new Set(s.quests.filter(x=>x.claimed).map(x=>x.date));let cursor=s.profile.lastCheck,missed=0,lastMiss='';for(let i=0;cursor<date&&i<366000;i++,cursor=shiftDay(cursor,1)){if(cursor<s.profile.createdDay||isMissionRestDay(s,cursor))continue;if(!days.has(cursor)&&!claimed.has(cursor)&&!days.has(shiftDay(cursor,-1))){missed++;lastMiss=cursor;}}if(missed){const loss=Math.min(s.profile.hp,missed*20);s.profile.hp=Math.max(0,s.profile.hp-missed*20);s.profile.hpReason=`−${loss} HP: ${missed} dia(s) sem estudo registrado, missão concluída ou proteção. Última ausência: ${formatDate(lastMiss)}.`;addFeed(s,s.profile.hpReason);}s.profile.lastCheck=date;return s;}
export function syncDerived(s:State){const t=stats(s);s.profile.gold=t.gold;s.profile.level=t.level;return s;}
export function missionPlanFor(s:State,date=today()){
 const plan=[...(s.missionPlans??[])].filter(p=>p.effectiveFrom<=date).sort((a,b)=>b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
 // Read-time adjustment for current/future goals; original plans and claimed snapshots stay intact.
 return plan&&date>=today()?{...plan,goals:plan.goals.map(g=>g.kind==='minutes'?{...g,target:Math.max(minimumStudyMinutes,g.target)}:g)}:plan;
}
export function isMissionRestDay(s:State,date=today()){const p=missionPlanFor(s,date);return !!p&&!p.maintenance&&!p.activeDays.includes(new Date(date+'T12:00:00').getDay());}
export function isMaintenanceDay(s:State,date=today()){const p=missionPlanFor(s,date);return !!p?.maintenance&&!p.activeDays.includes(new Date(date+'T12:00:00').getDay());}
export function availableReview(s:State,r:Review){
 if(s.objectives.find(o=>o.id===r.objectiveId)?.archived)return false;
 const micro=s.microtopics.find(m=>m.id===r.microtopicId),course=s.contestSubjects.find(c=>c.id===micro?.courseId),subject=s.subjects.find(x=>x.id===r.subjectId);
 return !course?.archived&&!subject?.archived&&!s.subjects.find(x=>x.id===course?.subjectId)?.archived&&!s.disciplines.find(d=>d.id===(course?.disciplineId??subject?.disciplineId))?.archived;
}
export function scheduleMissionPlan(s:State,input:Omit<MissionPlan,'effectiveFrom'>,date=today()){
 const plan=missionPlanSchema.parse({...input,effectiveFrom:shiftDay(date,1)});
 if(plan.goals.some(g=>g.kind==='minutes'&&g.target<minimumStudyMinutes))throw Error(`A meta de tempo deve ter pelo menos ${minimumStudyMinutes} minutos.`);
 s.missionPlans=[...(s.missionPlans??[]).filter(p=>p.effectiveFrom<plan.effectiveFrom),plan];
}
/** The first onboarding choice can take effect today; subsequent edits keep the next-day rule. */
export function canStartFirstMissionToday(s:State,date=today()){
 return s.profile.createdDay===date&&s.onboarding?.step===2&&!s.preferences.onboardingDismissed&&
  !(s.missionPlans?.length)&&!s.sessions.length&&!s.simulations.length&&!s.quests.some(q=>q.date===date)&&
  !s.reviews.some(r=>r.done&&r.completedAt&&localDay(new Date(r.completedAt))===date);
}
export function scheduleFirstMission(s:State,input:Omit<MissionPlan,'effectiveFrom'>,date=today()){
 if(!canStartFirstMissionToday(s,date))throw Error('A primeira missão do dia já foi iniciada. Programe os ajustes para amanhã.');
 const plan=missionPlanSchema.parse({...input,effectiveFrom:date});
 if(plan.goals.some(g=>g.kind==='minutes'&&g.target<minimumStudyMinutes))throw Error(`A meta de tempo deve ter pelo menos ${minimumStudyMinutes} minutos.`);
 s.missionPlans=[...(s.missionPlans??[]),plan];
}
/** Preserve first completion evidence when a checklist is reopened. */
export function completeStudyError(s:State,errorId:string){
 const error=s.errors.find(e=>e.id===errorId);if(!error)throw Error('Erro não encontrado.');if(error.done)return;
 error.done=true;
 if(error.reviewedAt===undefined){error.reviewedAt=new Date().toISOString();recordStudy(s,`Correção: ${error.title}`,'review',0,null,{errorId,activity:'review',completed:true});}
 addFeed(s,`Erro revisado: ${error.title}.`);
}
export function completedCycleDays(s:State){
 const first=new Map<string,string>();
 for(const row of s.sessions){if(row.kind!=='cycle'||row.completed===false)continue;const key=row.blockId??(row.id.startsWith('cycle-')?row.id.slice(6):null);if(!key||(!row.completed&&!row.id.startsWith('cycle-')))continue;const old=first.get(key);if(!old||row.date<old)first.set(key,row.date);}
 return first;
}
export const missionTitles={minutes:'Absorção de mana',questions:'Combate direto',reviews:'Revisão ativa',recalls:'Absorção de runas',dungeons:'Desafio de masmorra',errors:'Análise de drop',cycle:'Avanço do caçador'};
/** A key is offered only from saved evidence in the current objective. Accuracy tunes the rank; it does not deny access. */
export function dungeonReadiness(s:State,date=today()){
 const objectiveId=s.activeObjectiveId??s.contestProfile.id,from=shiftDay(date,-20);
 const sessions=s.sessions.filter(x=>(x.objectiveId??s.contestProfile.id)===objectiveId&&x.date>=from&&x.date<=date&&x.kind!=='daily'&&x.kind!=='simulation'&&x.minutes>0);
 const simulations=s.simulations.filter(x=>(x.objectiveId??s.contestProfile.id)===objectiveId&&x.date>=from&&x.date<=date);
 const days=new Set([...sessions,...simulations].map(x=>x.date)).size;
 const minutes=sessions.reduce((sum,x)=>sum+(x.seconds??x.minutes*60)/60,0);
 const questions=sessions.reduce((sum,x)=>sum+(x.questions??0),0)+simulations.reduce((sum,x)=>sum+x.questions,0);
 const hits=sessions.reduce((sum,x)=>sum+(x.hits??0),0)+simulations.reduce((sum,x)=>sum+x.hits,0);
 const completed=s.microtopics.filter(m=>m.done&&s.contestSubjects.some(c=>c.id===m.courseId&&(c.objectiveId??s.contestProfile.id)===objectiveId)).length;
 const reviews=s.reviews.filter(r=>r.done&&(r.objectiveId??s.contestProfile.id)===objectiveId).length;
 const prepared=days>=3&&minutes>=90&&(questions>=15||completed>=2&&reviews>=1);
 const accuracy=questions?hits/questions*100:null;
 const rank:'D'|'C'|'B'=questions>=120&&accuracy!==null&&accuracy>=80&&days>=6?'B':questions>=60&&accuracy!==null&&accuracy>=70&&days>=4?'C':'D';
 const challenge={D:{questions:10,minutes:25},C:{questions:20,minutes:40},B:{questions:30,minutes:60}}[rank];
 const evidence=s.disciplines.filter(d=>d.objectiveId===objectiveId&&!d.archived).map(d=>{
  const relevant=sessions.filter(x=>x.disciplineId===d.id),attempts=simulations.filter(x=>x.disciplineId===d.id);
  return {discipline:d,questions:relevant.reduce((n,x)=>n+(x.questions??0),0)+attempts.reduce((n,x)=>n+x.questions,0),hits:relevant.reduce((n,x)=>n+(x.hits??0),0)+attempts.reduce((n,x)=>n+x.hits,0),minutes:relevant.reduce((n,x)=>n+x.minutes,0)};
 }).filter(x=>x.questions>0||x.minutes>0).sort((a,b)=>Number(b.questions>=10)-Number(a.questions>=10)||(a.questions>=10&&b.questions>=10?a.hits/a.questions-b.hits/b.questions:b.minutes-a.minutes));
 const discipline=evidence[0]?.discipline??null;
 const available=s.dungeonKeys.some(k=>k.objectiveId===objectiveId&&k.status==='available');
 const last=[...s.dungeonKeys].filter(k=>k.objectiveId===objectiveId).sort((a,b)=>b.grantedOn.localeCompare(a.grantedOn))[0];
 const cooldown=!!last&&last.grantedOn>shiftDay(date,-7);
 return {objectiveId,days,minutes,questions,accuracy,completed,reviews,prepared,rank,challenge,discipline,available,cooldown,canAward:prepared&&!available&&!cooldown};
}
export function awardDungeonKey(s:State,date=today()):DungeonKey|null{
 const ready=dungeonReadiness(s,date);if(!ready.canAward||s.dungeonKeys.some(k=>k.objectiveId===ready.objectiveId&&k.grantedOn===date))return null;
 const key:DungeonKey={id:uid(),objectiveId:ready.objectiveId,grantedOn:date,grantedAt:new Date().toISOString(),status:'available',rank:ready.rank,targetQuestions:ready.challenge.questions,targetMinutes:ready.challenge.minutes,disciplineId:ready.discipline?.id??null,title:ready.discipline?'Dungeon de '+ready.discipline.name:'Dungeon do objetivo',reason:ready.days+' dias de estudo · '+Math.round(ready.minutes)+' min · '+ready.questions+' questões'+(ready.accuracy===null?'':', '+Math.round(ready.accuracy)+'% de acertos')+' · '+ready.completed+' microtemas concluídos.',usedAt:null,simulationId:null};
 s.dungeonKeys.push(key);addFeed(s,'Chave de Dungeon rank '+key.rank+' recebida pela missão diária.');return key;
}
export function daily(s:State,date=today()){
 const saved=s.quests.find(q=>q.date===date),plan=missionPlanFor(s,date);
 if(!plan)return {...(saved??{date,steps:[false,false,false,false,false,false],claimed:false}),items:undefined,rest:false,personalized:false};
 const rest=isMissionRestDay(s,date);
 if(isMaintenanceDay(s,date)){
  if(saved?.claimed&&saved.items)return {...saved,steps:saved.items.map(()=>true),items:saved.items,rest:false,personalized:true};
  const done=s.reviews.filter(r=>r.done&&r.completedAt&&localDay(new Date(r.completedAt))===date).length;
  const available=done+s.reviews.filter(r=>!r.done&&(r.objectiveId??s.contestProfile.id)===s.activeObjectiveId&&availableReview(s,r)&&(!r.due||r.due<=date)).length;
  const priorStudy=s.sessions.some(x=>x.kind!=='daily'&&x.minutes>0&&x.date<date);
  const minutes=s.sessions.filter(x=>x.date===date&&x.kind!=='daily'&&(x.activity==='review'||(!priorStudy&&x.activity==='theory'))).reduce((n,x)=>n+(x.seconds??x.minutes*60)/60,0);
  const item:MissionItem=available?{kind:'reviews',title:'Revisão ativa',progress:done,target:Math.min(plan.maintenance!.reviews,available),unit:'revisões',note:'Manutenção: conclua revisões ou recalls. Priorize os atrasados e depois os de hoje. Só precisa atingir esta meta; continuar é opcional.'}:{kind:'reviews',title:'Revisão ativa',progress:minutes,target:minimumStudyMinutes,unit:'min',note:priorStudy?`Sem revisões na fila: retome um conteúdo estudado e salve ${minimumStudyMinutes} minutos com a atividade Revisão.`:`Sem revisões na fila: salve ${minimumStudyMinutes} minutos de Teoria ou Revisão para dar seu primeiro passo.`};
  return {date,steps:[item.progress>=item.target],claimed:false,items:[item],rest:false,personalized:true};
 }

 const sessions=s.sessions.filter(x=>x.date===date&&x.kind!=='daily');
 const minutes=sessions.filter(x=>x.activity==='theory').reduce((n,x)=>n+(x.seconds??x.minutes*60)/60,0);
 const questions=sessions.reduce((n,x)=>n+(x.questions??0),0)+s.simulations.filter(x=>x.date===date).reduce((n,x)=>n+x.questions,0);
 const items:MissionItem[]=plan.goals.map(g=>{
  if(g.kind==='dungeons')return {...g,title:missionTitles[g.kind],progress:new Set(s.simulations.filter(x=>x.date===date&&x.questions>0&&x.minutes>0).map(x=>x.id)).size,unit:'simulados',note:'Simulados: registre o resultado em Dungeons. Cada simulado conta uma vez, sem repetir a caçada vinculada.'};
  if(g.kind==='errors'){
   const done=s.errors.filter(x=>x.done&&x.reviewedAt&&localDay(new Date(x.reviewedAt))===date).length;
   const available=done+s.errors.filter(x=>!x.done&&x.reviewedAt===undefined).length;
   return {...g,title:missionTitles[g.kind],progress:done,target:available?Math.min(g.target,available):g.target,unit:'erros',waived:!available,note:available?'Erros: conclua a revisão no caderno. Reabrir e marcar novamente não gera outra conclusão.':'Nenhum erro novo para revisar. Etapa dispensada do resgate.'};
  }
  if(g.kind==='cycle'){
   const first=completedCycleDays(s),done=[...first.values()].filter(d=>d===date).length;
   const available=done+s.cycleBlocks.slice(0,s.cycleBlockCount??20).filter(b=>b.subject.trim()&&!b.done&&!first.has(b.id)).length;
   return {...g,title:missionTitles[g.kind],progress:done,target:available?Math.min(g.target,available):g.target,unit:'blocos',waived:!available,note:available?'Ciclo: conclua blocos com tempo registrado. Cada bloco conta apenas na primeira conclusão.':'Nenhum bloco novo disponível no ciclo. Etapa dispensada do resgate.'};
  }

  if(g.kind==='minutes'||g.kind==='questions')return {...g,title:missionTitles[g.kind],progress:g.kind==='minutes'?minutes:questions,unit:g.kind==='minutes'?'min':'questões',note:g.kind==='questions'?'Resolva questões e registre respostas e acertos nas caçadas ou simulados. Baterias acumuladas não entram.':'Teoria: estude conceitos por leitura ou aulas. Conta apenas o tempo salvo com a atividade Teoria.'};
  const relevant=s.reviews.filter(r=>(r.objectiveId??s.contestProfile.id)===s.activeObjectiveId&&availableReview(s,r)&&(g.kind==='recalls'?r.kind==='recall':r.kind!=='recall'));
  const done=relevant.filter(r=>r.done&&r.completedAt&&localDay(new Date(r.completedAt))===date).length;
  const available=done+relevant.filter(r=>!r.done&&(!r.due||r.due<=date)).length;
  if(!available)return {...g,title:missionTitles[g.kind],progress:0,unit:'itens',waived:true,note:g.kind==='recalls'?'Nenhum exercício de memória (recall) para hoje. Etapa dispensada do resgate.':'Nenhuma revisão para hoje. Etapa dispensada do resgate.'};
  return {...g,title:missionTitles[g.kind],progress:done,target:Math.min(g.target,available),unit:'itens',note:(g.kind==='recalls'?'Memória: tente lembrar sem consultar, confira a resposta e avalie sua lembrança.':'Retome conteúdos já estudados e conclua as revisões na fila.')+(available<g.target?' Meta ajustada aos itens disponíveis para hoje.':'')};
 });
 if(saved?.claimed){const frozen=(saved.items??items).map(x=>({...x,title:missionTitles[x.kind]}));return {...saved,steps:frozen.filter(x=>!x.waived).map(()=>true),items:frozen,rest:false,personalized:true};}
 return {date,steps:rest?[]:items.filter(x=>!x.waived).map(x=>x.progress>=x.target),claimed:false,items:rest?[]:items,rest,personalized:true};
}
export function claimDaily(s:State){const q=daily(s);if(q.claimed||q.rest||!q.steps.length||!q.steps.every(Boolean))throw Error('Conclua as etapas de hoje para resgatar a missão.');
 const row={date:q.date,steps:[true,true,true,true,true,true],claimed:true,...(q.items?{items:q.items}: {})};
 const index=s.quests.findIndex(x=>x.date===q.date);if(index<0)s.quests.push(row);else s.quests[index]=row;
 if(s.penaltyRun?.status==='active'){s.penaltyRun.status='daily';s.penaltyRun.finished=today();}
 s.profile.hp=100;s.profile.lastDailyClaim=today();s.profile.hpReason='HP restaurado pela missão diária.';recordStudy(s,'Missão diária concluída','daily');addFeed(s,'Missão diária concluída. HP restaurado para 100.');return awardDungeonKey(s,q.date);}
export function recordKeyedDungeon(s:State,keyId:string,result:{questions:number;hits:number;minutes:number;date:string}){
 const key=s.dungeonKeys.find(k=>k.id===keyId);
 if(!key||key.status!=='available')throw Error('Esta chave já foi usada ou não está disponível.');
 if(key.objectiveId!==(s.activeObjectiveId??s.contestProfile.id))throw Error('Ative o objetivo da chave para abrir esta Dungeon.');
 if(!Number.isInteger(result.questions)||result.questions<key.targetQuestions||result.questions>10000||!Number.isInteger(result.hits)||result.hits<0||result.hits>result.questions||!Number.isFinite(result.minutes)||result.minutes<=0||result.minutes>1440||!day.safeParse(result.date).success||result.date>today())throw Error('Confira o resultado e registre pelo menos as questões do desafio.');
 const row={id:uid(),dungeonKeyId:key.id,objectiveId:key.objectiveId,disciplineId:key.disciplineId&&s.disciplines.some(d=>d.id===key.disciplineId&&!d.archived)?key.disciplineId:null,title:key.title,questions:result.questions,hits:result.hits,minutes:result.minutes,date:result.date};
 s.simulations.push(row);recordStudy(s,row.title,'simulation',row.minutes,null,{simulationId:row.id,origin:'manual',date:row.date,objectiveId:row.objectiveId,disciplineId:row.disciplineId});
 key.status='used';key.usedAt=new Date().toISOString();key.simulationId=row.id;addFeed(s,'Dungeon rank '+key.rank+' concluída: '+row.title+'.');return row;
}
export function buyReward(s:State,id:string){const r=s.rewards.find(x=>x.id===id);if(!r||!r.active)throw Error('Recompensa indisponível.');if(penaltyActive(s))throw Error('Zona de Penalidade ativa. Conclua a recuperação ou a missão diária para liberar a loja.');if(stats(s).gold<r.cost)throw Error('Gold insuficiente para esta recompensa.');s.purchases.push({id:uid(),rewardId:id,name:r.name,cost:r.cost,createdAt:new Date().toISOString()});addFeed(s,`Recompensa resgatada: ${r.name}. −${r.cost} gold.`);}
export function streak(s:State){const dates=new Set(s.sessions.map(x=>x.date));let d=today(),n=0;if(!dates.has(d))d=shiftDay(d,-1);for(let i=0;i<366000&&(dates.has(d)||d>=s.profile.createdDay);i++,d=shiftDay(d,-1)){if(dates.has(d)){n++;continue;}if(isMissionRestDay(s,d))continue;break;}return n;}
export function formatDate(s:string|null){return s?new Date(s+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}):'—';}
export function pendingReviews(s:State){return s.reviews.filter(r=>!r.done&&r.due&&r.due<=today()&&availableReview(s,r));}
export function validateBackup(data:unknown){const s=stateSchema.parse(normalizeLegacy(data));if(s.achievementHistory&&new Set(s.achievementHistory.map(x=>x.id)).size!==s.achievementHistory.length)throw Error('Backup contém conquistas duplicadas.');if(s.activeDungeon&&(s.activeFocus||s.activeDungeon.objectiveId!==s.activeObjectiveId||!s.dungeonKeys.some(k=>k.id===s.activeDungeon!.keyId&&k.objectiveId===s.activeDungeon!.objectiveId&&k.status==='available')||s.activeDungeon.phase==='result'&&s.activeDungeon.startedAt!==null))throw Error('Backup contém Dungeon ativa inconsistente.');const subjectIds=new Set(s.subjects.map(x=>x.id));if(s.batteries.some(b=>!subjectIds.has(b.subjectId)))throw Error('Backup contém baterias sem matéria.');const keys=s.batteries.map(b=>`${b.subjectId}:${b.index}`);if(new Set(keys).size!==keys.length)throw Error('Backup contém baterias duplicadas.');for(const list of [s.subjects,s.rewards,s.reviews,s.entries,s.errors,s.sessions,s.purchases,s.cycleBlocks,s.contestSubjects,s.microtopics,s.recallHistory,s.dungeonKeys])if(new Set(list.map(x=>x.id)).size!==list.length)throw Error('Backup contém identificadores duplicados.');if(new Set(s.dungeonKeys.map(k=>k.objectiveId+':'+k.grantedOn)).size!==s.dungeonKeys.length||s.dungeonKeys.some(k=>!s.objectives.some(o=>o.id===k.objectiveId)||k.status==='available'&&(k.usedAt!==null||k.simulationId!==null)||k.status==='used'&&k.usedAt===null))throw Error('Backup contém chaves de Dungeon inconsistentes.');if(s.simulations.some(sim=>sim.dungeonKeyId&&!s.dungeonKeys.some(k=>k.id===sim.dungeonKeyId&&k.status==='used'&&k.simulationId===sim.id))||new Set(s.simulations.map(sim=>sim.dungeonKeyId).filter(Boolean)).size!==s.simulations.filter(sim=>sim.dungeonKeyId).length)throw Error('Backup contém vínculo de Dungeon inválido.');if(new Set(s.quests.map(q=>q.date)).size!==s.quests.length||s.quests.some(q=>q.claimed&&!q.steps.every(Boolean)))throw Error('Backup contém missões inconsistentes.');if(new Set(s.cycleBlocks.map(b=>b.number)).size!==20)throw Error('Backup contém blocos duplicados.');if(s.reviews.some(r=>r.subjectId&&!subjectIds.has(r.subjectId)))throw Error('Backup contém revisão sem matéria válida.');const courseIds=new Set(s.contestSubjects.map(x=>x.id)),microIds=new Set(s.microtopics.map(x=>x.id));if(s.microtopics.some(x=>!courseIds.has(x.courseId)))throw Error('Backup contém microtema sem matéria de concurso.');if(s.reviews.some(x=>x.microtopicId&&!microIds.has(x.microtopicId)))throw Error('Backup contém recall sem microtema.');if(s.contestSubjects.some(x=>x.subjectId&&!subjectIds.has(x.subjectId)))throw Error('Backup contém vínculo de matéria inválido.');const objectiveIds=new Set(s.objectives.map(o=>o.id));if(new Set(s.weeklyGoals.map(g=>g.objectiveId+':'+g.weekStart)).size!==s.weeklyGoals.length||s.weeklyGoals.some(g=>!objectiveIds.has(g.objectiveId)))throw Error('Backup contém metas semanais inválidas.');if(objectiveIds.size!==s.objectives.length||!objectiveIds.has(s.activeObjectiveId??''))throw Error('Backup contém objetivos inválidos.');if(new Set(s.disciplines.map(d=>d.id)).size!==s.disciplines.length||s.disciplines.some(d=>!objectiveIds.has(d.objectiveId)))throw Error('Backup contém disciplinas inválidas.');const disciplineIds=new Map(s.disciplines.map(d=>[d.id,d.objectiveId]));if([...s.contestSubjects,...s.subjects].some(x=>!objectiveIds.has(x.objectiveId??s.contestProfile.id)||x.disciplineId&&disciplineIds.get(x.disciplineId)!==(x.objectiveId??s.contestProfile.id)))throw Error('Backup contém vínculo de disciplina inválido.');if(new Set(s.objectiveCycles.map(x=>x.objectiveId)).size!==s.objectiveCycles.length||s.objectiveCycles.some(x=>!objectiveIds.has(x.objectiveId)||new Set(x.blocks.map(b=>b.id)).size!==20))throw Error('Backup contém ciclos de objetivos inválidos.');if(stats(s).gold<0)throw Error('Backup possui saldo inconsistente.');return syncDerived(reconcile(s));}

/** Count only legacy slots that contain a plan; old 20-slot storage stays intact. */
function inferCycleBlockCount(blocks:unknown){
 if(!Array.isArray(blocks))return 20;
 return blocks.reduce((max,row:any)=>row&&(String(row.subject??'').trim()||row.done||row.fixed||row.plannedDate||row.durationMinutes!==undefined)?Math.max(max,Number(row.number)||0):max,0);
}

/** Accept the previous complete schema while retaining strict validation of records. */
export function normalizeLegacy(data:unknown):unknown{
  if(!data||typeof data!=='object')return data;
  const s=structuredClone(data) as Record<string,any>;
  if(s.version!==1&&s.version!==2)return s;
  if(s.version===1){s.profile={...s.profile,levelFloor:Math.max(1,Number(s.profile?.level)||1)};s.version=2;}
  s.preferences={...defaultPreferences,...s.preferences};
  // The personal-front experiment was reverted. Accept its saved states while
  // preserving studies and the previous four custom pillars. Fresh v90 states
  // had no old pillars; restore the standard categories without assigning any
  // existing subject to a guessed category. Keep the retired links in backups.
  if(s.pillarMode==='personal'){
   const pillars=Array.isArray(s.pillars)?s.pillars:[];
   s.retiredPersonalFronts??={pillars:structuredClone(pillars),objectives:(s.objectives??[]).map((o:any)=>({id:o.id,pillarId:o.pillarId??null})),subjects:(s.subjects??[]).map((row:any)=>({id:row.id,pillar:row.pillar??null}))};
   const legacy=pillars.filter((p:any)=>p.legacy===true);
   s.pillars=legacy.length===4?legacy.map((p:any)=>({id:p.id,name:p.name,description:p.description})):initialState().pillars;
   const pillarIds=new Set(s.pillars.map((p:any)=>p.id));
   for(const row of s.subjects??[])if(row.pillar!==null&&!pillarIds.has(row.pillar))row.pillar=null;
  }
  const originalId=String(s.contestProfile?.id||'personal');
  const originalName=String(s.contestProfile?.name||'Meu objetivo').trim()||'Meu objetivo';
  if(!Array.isArray(s.objectives)||!s.objectives.length)s.objectives=[{id:originalId,name:originalName,archived:false}];
  s.activeObjectiveId??=originalId;
  s.disciplines??=[];s.objectiveCycles??=[];s.cycleHistory??=[];s.cycleBlockCount??=inferCycleBlockCount(s.cycleBlocks);for(const cycle of s.objectiveCycles)cycle.blockCount??=inferCycleBlockCount(cycle.blocks);
  // A stable ID is derived once for older discipline names; subsequent edits use the stored ID.
  const key=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
  const legacyId=(objective:string,name:string)=>{let hash=2166136261;for(const char of `${objective}:${key(name)}`){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}return `discipline-${(hash>>>0).toString(16)}`;};
  const discipline=(row:any)=>{row.objectiveId??=originalId;if(!row.discipline?.trim())return;const existing=s.disciplines.find((d:any)=>d.id===row.disciplineId&&d.objectiveId===row.objectiveId)||s.disciplines.find((d:any)=>d.objectiveId===row.objectiveId&&key(d.name)===key(row.discipline));if(existing){row.disciplineId=existing.id;row.discipline=existing.name;}else{const id=legacyId(row.objectiveId,row.discipline);s.disciplines.push({id,name:row.discipline.trim().replace(/\s+/g,' '),objectiveId:row.objectiveId,archived:false});row.disciplineId=id;}};
  for(const row of [...(s.subjects??[]),...(s.contestSubjects??[])])discipline(row);
  const courses=new Map<string,any>((s.contestSubjects??[]).map((x:any)=>[x.id,x]));
  const subjects=new Map<string,any>((s.subjects??[]).map((x:any)=>[x.id,x]));
  const micros=new Map<string,any>((s.microtopics??[]).map((x:any)=>[x.id,x]));
  for(const row of [...(s.cycleBlocks??[]),...(s.objectiveCycles??[]).flatMap((x:any)=>x.blocks??[])]){
   row.objectiveId??=originalId;
   if(row.discipline&&!row.disciplineId){const name=String(row.discipline).replace(/^discipline:/,'');row.disciplineId=s.disciplines.find((d:any)=>d.objectiveId===row.objectiveId&&key(d.name)===key(name))?.id??null;}
  }
  for(const row of [...(s.sessions??[]),...(s.reviews??[])]){
   const course=courses.get(row.courseId??micros.get(row.microtopicId)?.courseId);
   const subject=subjects.get(row.subjectId);
   const block=(s.cycleBlocks??[]).find((x:any)=>x.id===row.blockId);
   row.objectiveId??=course?.objectiveId??subject?.objectiveId??block?.objectiveId??originalId;
   if('disciplineId' in row||'kind' in row&&'minutes' in row)row.disciplineId??=course?.disciplineId??subject?.disciplineId??block?.disciplineId??null;
  }
  for(const row of [...(s.simulations??[]),...(s.errors??[])])row.objectiveId??=originalId;
  if(Array.isArray(s.errors))s.errors=s.errors.map((e:any)=>e.done&&e.reviewedAt===undefined?{...e,reviewedAt:null}:e);
  return s;
}
export function recomputeStudyDates(s:State){s.profile.lastStudyDate=s.sessions.map(x=>x.date).sort().at(-1)??null;}

export function penaltyActive(s:State){return s.profile.hp<30||s.penaltyRun?.status==='active';}
