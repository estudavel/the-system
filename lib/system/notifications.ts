import {daily,today,type State} from './model.ts';
import {currentObjective,reviewAvailable} from './content-organization.ts';
export type SystemNotice={id:string;title:string;description:string;action:string;target:string;reference?:string};
export function systemNotices(s:State):SystemNotice[]{
 const objective=currentObjective(s),items:SystemNotice[]=[];
 if(s.activeDungeon)items.push({id:`dungeon:${s.activeDungeon.id}:${s.activeDungeon.phase}`,title:s.activeDungeon.phase==='result'?'Resultado de Dungeon pendente':'Dungeon em andamento',description:s.activeDungeon.phase==='result'?'Seu rascunho está preservado neste dispositivo.':'Retome o combate a partir do tempo salvo neste dispositivo.',action:s.activeDungeon.phase==='result'?'Concluir resultado':'Retomar Dungeon',target:'simulations',reference:s.activeDungeon.keyId});
 if(s.activeFocus)items.push({id:`focus:${s.activeFocus.id}:${s.activeFocus.phase??'focus'}`,title:'Sessão não finalizada',description:s.activeFocus.title,action:s.activeFocus.phase==='summary'?'Concluir resumo':'Retomar foco',target:'focus'});
 for(const key of s.dungeonKeys.filter(k=>k.objectiveId===objective&&k.status==='available'&&k.id!==s.activeDungeon?.keyId))items.push({id:`key:${key.id}`,title:`Chave rank ${key.rank} disponível`,description:`${key.title} · ${key.targetQuestions} questões. Você pode usá-la quando estiver pronto.`,action:'Abrir portal',target:'simulations',reference:key.id});
 const due=s.reviews.filter(r=>r.objectiveId===objective&&reviewAvailable(s,r)&&!r.done&&r.due&&r.due<=today()).sort((a,b)=>a.due!.localeCompare(b.due!)||a.id.localeCompare(b.id));
 if(due.length){const overdue=due.filter(r=>r.due!<today()).length;items.push({id:`review:${due[0].id}:${due[0].due}`,title:overdue?`${overdue} revisão(ões) atrasada(s)`:'Revisões previstas para hoje',description:`${due.length} revisão(ões) exigem atenção. Comece por “${due[0].title}”.`,action:'Abrir fila de revisões',target:'reviews'});}
 const q=daily(s);if(!q.claimed&&!q.rest&&q.steps.length&&q.steps.every(Boolean))items.push({id:`mission:${q.date}`,title:'Missão pronta para resgate',description:'Resgate 100 XP e restaure seu HP.',action:'Ver missão',target:'today'});
 for(const row of s.simulations.filter(x=>(x.objectiveId??s.contestProfile.id)===objective).slice(-3).reverse())items.push({id:`analysis:${row.id}`,title:'Análise de Dungeon disponível',description:row.title,action:'Ver evolução e próximo estudo',target:'analysis',reference:row.id});
 return items;
}
export function markNoticesRead(s:State,ids:string[]){s.notificationReads=[...new Set([...s.notificationReads,...ids])].slice(-1000);}
