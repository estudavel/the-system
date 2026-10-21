import {type State,stats,recomputeStudyDates,syncDerived} from './model.ts';

/** A simulation and all its linked sessions are a single study event. */
export function removeSimulation(s:State,id:string){
  if(!s.simulations.some(x=>x.id===id))throw Error('Simulado não encontrado.');
  const simulations=s.simulations.filter(x=>x.id!==id),sessions=s.sessions.filter(x=>x.simulationId!==id);
  assertBalance({...s,simulations,sessions});
  s.simulations=simulations;
  s.sessions=sessions;
  for(const key of s.dungeonKeys)if(key.simulationId===id)key.simulationId=null;
  recomputeStudyDates(s);
  syncDerived(s);
}

export function removeStudySession(s:State,id:string){
  const session=s.sessions.find(x=>x.id===id);
  if(!session)throw Error('Caçada não encontrada.');
  if(session.simulationId&&s.simulations.some(x=>x.id===session.simulationId)){
    removeSimulation(s,session.simulationId);
    return;
  }
  const sessions=s.sessions.filter(x=>x.id!==id);
  assertBalance({...s,sessions});
  s.sessions=sessions;
  recomputeStudyDates(s);
  syncDerived(s);
}

function assertBalance(s:State){
  if(stats(s).gold<0)throw Error('A correção deixaria o saldo negativo. Revise os valores de questões e acertos.');
}
