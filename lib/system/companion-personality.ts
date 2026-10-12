import {companionDiscoveries,type Companion,type CompanionMemoryId} from './companion.ts';
import {refugeGrowthView} from './refuge.ts';
import type {State} from './model.ts';

export type CompanionMotion='rest'|'greeting'|'pet-left'|'pet-right'|'nuzzle'|'spark'|'sprout'|'lantern'|'listen'|'ritual'|'gift';
export type CompanionHabit={motion:CompanionMotion;text:string;object:CompanionMemoryId|null;scene?:'plant'|'water'|'present'|'sleep'|'stone'|'sit';durationMs?:number};
// Balloon copy is the companion's voice; memory descriptions remain narration.
export const companionMemoryThoughts:Record<CompanionMemoryId,string>={
 encounter:'Oi... posso ficar aqui com você?',
 light:'Meu cristal acendeu!',
 seed:'Achei uma sementinha. Vamos plantar?',
 trust:'Gosto de descansar perto de você.',
 sprout:'Nossa semente brotou!',
 gift:'Trouxe uma runa para você.',
 lantern:'Nossa lanterna acendeu!',
 memory:'Eu lembro dessa luz!',
 dungeon:'Guardei uma lembrança da nossa expedição.',
 weekly:'Você conseguiu! Quero guardar esse momento.',
 harmony:'Minha luz está em sintonia com a sua.',
 nook:'Achei um cantinho cheio de faíscas!',
 leaf:'Trouxe uma folha do nosso broto. Ela ainda guarda um pouco de luz.',
 passage:'Vi um caminho atrás do musgo.',
 stone:'Achei esta pedra azul no caminho. Pensei em trazer para você.',
 archive:'Posso ler ao seu lado?',
 rune:'Trouxe uma runa para o nosso reencontro.',
};
const discoveryThoughts={
 nook:'Vi umas faíscas atrás daquela pedra.',
 passage:'Vi o musgo atrás da lanterna se mexer...',
 archive:'Você também ouve essas páginas virando?',
};
export const companionRitualThought='Guardei uma faísca do nosso estudo.';
export const companionFocusThought='Vou descansar aqui pertinho.';
export function companionGreeting(returning:boolean){
 return returning?'Que bom que você voltou.':'Oi! Posso ficar perto de você?';
}
export function companionHabits(c:Companion|undefined):CompanionHabit[]{
 const has=(id:CompanionMemoryId)=>!!c?.memories.some(m=>m.id===id);
 const habits:CompanionHabit[]=[{motion:'spark',text:'Uma faísca... onde será que vai?',object:null}];
 if(has('sprout'))habits.push({motion:'sprout',text:'Quero ficar perto do nosso broto.',object:'sprout'});
 if(has('lantern'))habits.push({motion:'lantern',text:'Gosto dessa luz quentinha.',object:'lantern'});
 if(has('nook'))habits.push({motion:'listen',text:'Vi outra luz no nosso recanto.',object:'nook'});
 if(has('passage'))habits.push({motion:'listen',text:'Quero descobrir aonde esse caminho leva.',object:'passage'});
 if(has('archive'))habits.push({motion:'listen',text:'Ouvi uma página virar...',object:'archive'});
 for(const d of companionDiscoveries){if((c?.studyDays.length??0)>=d.days-2&&!has(d.id))habits.push({motion:'listen',text:discoveryThoughts[d.id],object:null});}
 return habits;
}
export function companionRefugeHabits(s:State):CompanionHabit[]{
 const garden=refugeGrowthView(s),c=s.companion;
 const habits:CompanionHabit[]=[{motion:'rest',scene:'sit',durationMs:24000,text:'Vou ficar aqui um pouquinho.',object:null},{motion:'listen',scene:'water',durationMs:14000,text:'Vou tomar um pouquinho de água.',object:null}];
 if(!['waiting','seed'].includes(garden.stage))habits.push({motion:'sprout',scene:'plant',durationMs:18000,text:garden.stage==='bloom'?'Que cheirinho bom...':garden.stage==='planted'?'Quero olhar nossa sementinha.':'Essas folhinhas cheiram bem.',object:null});
 if(c?.refuge)habits.push({motion:'nuzzle',scene:'stone',durationMs:28000,text:'Achei um cantinho para sentar.',object:null});
 const gift=([...c?.memories??[]].reverse().find(m=>['gift','leaf','stone','rune'].includes(m.id)))?.id;
 if(gift)habits.push({motion:'gift',scene:'present',durationMs:12000,text:'Olha o que eu trouxe.',object:gift});
 habits.push({motion:'rest',scene:'sleep',durationMs:45000,text:'Vou cochilar um pouquinho.',object:null});
 return [...habits,...companionHabits(c)];
}
export function companionPet(turn:number,side:'left'|'right'='left'){
 const variants=[{motion:`pet-${side}` as CompanionMotion,text:'Hmm... gostei desse carinho.'},{motion:'nuzzle' as CompanionMotion,text:'Posso me aconchegar aqui?'},{motion:`pet-${side}` as CompanionMotion,text:'Mais um pouquinho?'}];
 return variants[Math.abs(turn)%variants.length];
}
// Reception is presentation only, scoped to this tab, journey and surface.
// Storage failure must neither block the experience nor repeat every navigation.
const greeted=new Set<string>();
export function claimCompanionGreeting(storage:Pick<Storage,'getItem'|'setItem'>|null,key:string){
 if(greeted.has(key))return false;
 try{if(storage?.getItem(key)==='seen'){greeted.add(key);return false;}storage?.setItem(key,'seen');}catch{/* memory fallback for blocked browser storage */}
 greeted.add(key);return true;
}
