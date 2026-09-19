import {type State,today,uid,penaltyActive,addFeed,pendingReviews,subjectStats,localDay} from './model.ts';
export type PenaltyRoute='memory'|'combat'|'rebuild';
export const penaltyRoutes={memory:{name:'Memória',subtitle:'Resgate o que está se apagando',activity:'review',objective:'25 min de revisão + concluir uma revisão da fila. Sem itens disponíveis, registre uma tentativa de lembrar e o que corrigiu.'},combat:{name:'Combate',subtitle:'Enfrente suas dificuldades',activity:'questions',objective:'25 min de questões + registrar pelo menos 5 questões com os acertos. Não é preciso acertar todas.'},rebuild:{name:'Reconstrução',subtitle:'Fortaleça a base do seu conhecimento',activity:'theory',objective:'25 min de teoria + explicar com suas palavras o que aprendeu e o que ainda precisa reforçar.'}} as const;
export function penaltyThreat(s:State,route:PenaltyRoute){
 const review=pendingReviews(s)[0];const course=s.contestSubjects.find(c=>c.id===(review?.microtopicId?s.microtopics.find(m=>m.id===review.microtopicId)?.courseId:null));
 if(route==='memory'&&review)return {title:course?.name??review.title,courseId:course?.id??null,subjectId:review.subjectId,reason:'Há uma revisão pendente neste conteúdo. Abra a fila para conferir e concluir o item.'};
 const weak=s.subjects.filter(x=>!x.archived).map(x=>({x,t:subjectStats(s,x)})).filter(x=>x.t.questions>0).sort((a,b)=>a.t.accuracy-b.t.accuracy)[0];
 if(route==='combat'&&weak){const c=s.contestSubjects.find(c=>c.subjectId===weak.x.id);return {title:c?.name??weak.x.name,subjectId:weak.x.id,courseId:c?.id??null,reason:`Precisão registrada: ${weak.t.accuracy.toFixed(0)}% em ${weak.t.questions} questões. Confira suas respostas e trabalhe os erros.`};}
 const c=s.contestSubjects.find(c=>s.microtopics.some(m=>m.courseId===c.id&&!m.done))??s.contestSubjects[0];
 return {title:c?.name??s.subjects.find(x=>!x.archived)?.name??'Seu próximo estudo',courseId:c?.id??null,subjectId:c?c.subjectId:s.subjects.find(x=>!x.archived)?.id??null,reason:c?'Este conteúdo oferece uma oportunidade de retomar o estudo. Você pode usar outro material da mesma atividade.':'Use seu próprio material. Não é necessário cadastrar conteúdo para iniciar a recuperação.'};
}
export function choosePenaltyRoute(s:State,route:PenaltyRoute){
 if(!penaltyActive(s)||s.penaltyRun?.status==='active')throw Error('Retome a recuperação ativa ou confira seu HP.');
 if(!Object.hasOwn(penaltyRoutes,route))throw Error('Rota inválida.');
 s.penaltyRun={id:uid(),route,started:today(),entryReason:s.profile.hpReason,...penaltyThreat(s,route),status:'active',finished:null,minutes:0,actions:0,baselineReviews:s.reviews.filter(r=>r.done).map(r=>r.id),reflection:''};
}
export function penaltyProgress(s:State){
 const run=s.penaltyRun;if(!run)return {minutes:0,actions:0,actionGoal:1,ready:false,percent:0,needsReflection:false};
 if(run.status!=='active')return {minutes:run.minutes,actions:run.actions,actionGoal:run.route==='combat'?5:1,ready:true,percent:100,needsReflection:false};
 const rows=s.sessions.filter(x=>x.date>=run.started&&x.date<=today()&&x.kind!=='daily'&&x.activity===penaltyRoutes[run.route].activity);
 const minutes=rows.reduce((n,x)=>n+(x.seconds??x.minutes*60)/60,0);
 const reviews=s.reviews.filter(r=>r.done&&!run.baselineReviews.includes(r.id)&&r.completedAt&&localDay(new Date(r.completedAt))>=run.started).length;
 const hasReview=reviews>0||s.reviews.some(r=>!r.done&&(!r.due||r.due<=today()));
 const needsReflection=run.route==='rebuild'||run.route==='memory'&&!hasReview;
 const actions=run.route==='combat'?rows.reduce((n,x)=>n+(x.questions??0),0):needsReflection?(run.reflection.trim().length>=30?1:0):reviews;
 const actionGoal=run.route==='combat'?5:1;
 return {minutes,actions,actionGoal,needsReflection,ready:minutes>=25&&actions>=actionGoal,percent:Math.min(100,(Math.min(minutes/25,1)+Math.min(actions/actionGoal,1))*50)};
}
export function finishPenalty(s:State){const run=s.penaltyRun,p=penaltyProgress(s);if(!run||run.status!=='active'||!p.ready)throw Error('Conclua o tempo e o objetivo da rota antes de sair.');run.status='completed';run.finished=today();run.minutes=p.minutes;run.actions=p.actions;s.profile.hp=Math.max(30,s.profile.hp);s.profile.hpReason='Sobrevivência concluída. HP mínimo de saída: 30. Nenhum bônus de XP ou gold.';s.penaltyHistory=[...(s.penaltyHistory??[]),{id:run.id,route:run.route,finished:today(),minutes:p.minutes,actions:p.actions,title:run.title}];addFeed(s,'Sobrevivência concluída. Retorno autorizado.');}
