import {type State,stats} from './model.ts';
import {summons,achievements} from './engine.ts';
export function identityEmblems(state:State){
 const level=stats(state).level;
 return [
  ...summons.map(s=>({id:`level:${s.icon}`,name:s.name,title:s.title,icon:s.icon,color:s.color,unlocked:level>=s.level,requirement:`Nível ${s.level}`,group:'level' as const})),
  ...achievements(state).map(a=>({id:`achievement:${a.id}`,name:a.name,title:a.name,icon:a.icon,color:'purple',unlocked:a.unlocked,requirement:a.description,group:'achievement' as const})),
 ];
}
export function currentEmblem(state:State){
 const rows=identityEmblems(state);
 const selected=rows.find(r=>r.id===state.profile.emblem&&r.unlocked);
 return selected??rows.filter(r=>r.group==='level'&&r.unlocked).at(-1)!;
}
export function chooseEmblem(state:State,id:string){
 if(id!=='auto'&&!identityEmblems(state).some(r=>r.id===id&&r.unlocked))throw Error('Este emblema ainda não foi desbloqueado.');
 state.profile.emblem=id;
}
