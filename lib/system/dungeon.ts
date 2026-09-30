import {dungeonRunSchema,recordKeyedDungeon,today,uid,type State,type Simulation} from './model.ts';
export type DungeonRun=NonNullable<State['activeDungeon']>;
export function dungeonElapsed(run:DungeonRun,now=Date.now()){
 return Math.min(86400000,Math.max(0,run.accumulatedMs+(run.startedAt===null?0:Math.max(0,now-run.startedAt))));
}
export function startDungeon(s:State,keyId:string,now=Date.now()){
 if(s.activeFocus||s.activeDungeon)throw Error('Finalize a sessão em andamento antes de iniciar a Dungeon.');
 const key=s.dungeonKeys.find(k=>k.id===keyId&&k.status==='available');
 if(!key||key.objectiveId!==(s.activeObjectiveId??s.contestProfile.id))throw Error('Esta chave não está disponível neste objetivo.');
 s.activeDungeon={id:uid(),keyId,objectiveId:key.objectiveId,phase:'combat',startedAt:now,accumulatedMs:0,lastSeenAt:now,recovered:false,draft:{questions:key.targetQuestions,hits:0,minutes:0,date:today()}};
}
export function pauseDungeon(s:State,now=Date.now()){
 const r=s.activeDungeon;if(!r)return;
 r.accumulatedMs=dungeonElapsed(r,now);r.startedAt=null;r.lastSeenAt=now;
}
export function resumeDungeon(s:State,now=Date.now()){
 const r=s.activeDungeon;if(!r||r.phase!=='combat'||r.startedAt!==null)return;
 if(s.activeFocus)throw Error('Finalize o foco antes de retomar a Dungeon.');
 r.startedAt=now;r.lastSeenAt=now;r.recovered=false;
}
export function recoverDungeon(s:State){
 if(s.activeDungeon){pauseDungeon(s,s.activeDungeon.lastSeenAt);s.activeDungeon.recovered=true;}return s;
}
// Restore only the device clock when its key is still available in the account.
export function restoreDeviceDungeon(seed:State,local:State|null){
 const run=local?.activeDungeon;
 if(run&&!seed.activeFocus&&!seed.activeDungeon&&run.objectiveId===seed.activeObjectiveId&&seed.dungeonKeys.some(k=>k.id===run.keyId&&k.objectiveId===run.objectiveId&&k.status==='available'))seed.activeDungeon=structuredClone(run);
 return recoverDungeon(seed);
}
export function completeDungeonCombat(s:State,now=Date.now()){
 const run=s.activeDungeon;if(!run||run.phase!=='combat')throw Error('Nenhum combate em andamento.');
 pauseDungeon(s,now);run.phase='result';run.draft.minutes=Math.round(run.accumulatedMs/600)/100;run.draft.date=today();
}
export function updateDungeonDraft(s:State,patch:Partial<DungeonRun['draft']>){
 const run=s.activeDungeon;if(!run||run.phase!=='result')throw Error('Nenhum resultado em edição.');
 run.draft=dungeonRunSchema.shape.draft.parse({...run.draft,...patch});
}
export function finishDungeon(s:State){
 const run=s.activeDungeon;if(!run||run.phase!=='result')throw Error('Encerre o combate antes de salvar o resultado.');
 const row=recordKeyedDungeon(s,run.keyId,run.draft);s.activeDungeon=null;return row;
}
export function dungeonAnalysis(s:State,row:Simulation){
 const objective=row.objectiveId??s.contestProfile.id,index=s.simulations.findIndex(x=>x.id===row.id);
 const prior=s.simulations.filter((x,i)=>i<index&&x.date<=row.date&&(x.objectiveId??s.contestProfile.id)===objective&&(x.disciplineId??null)===(row.disciplineId??null)&&x.questions>0);
 const questions=prior.reduce((n,x)=>n+x.questions,0),hits=prior.reduce((n,x)=>n+x.hits,0),minutes=prior.reduce((n,x)=>n+x.minutes,0);
 const accuracy=row.questions?row.hits/row.questions*100:0,previous=questions?hits/questions*100:null;
 const errors=row.questions-row.hits;
 const suggestion=errors>0?{title:accuracy<60?'Retome a teoria e revise os erros':'Revise os erros antes da próxima Dungeon',description:`${errors} questão(ões) ficaram sem acerto. Registre os tópicos no caderno e confira a explicação antes de repetir questões.`,destination:'errors'}:{title:'Avance para questões variadas',description:'Você acertou todas as questões deste registro. Experimente outro bloco do mesmo conteúdo e mantenha as revisões agendadas.',destination:'contests'};
 return {accuracy,previous,delta:previous===null?null:accuracy-previous,samples:prior.length,errors,pace:row.questions?row.minutes/row.questions:null,previousPace:questions?minutes/questions:null,suggestion};
}
export function insidePortal(x:number,y:number,rect:{left:number;top:number;right:number;bottom:number}){return x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom;}
