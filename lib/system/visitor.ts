import {initialState,syncDerived,today,shiftDay,type State} from './model.ts';
export type VisitorIntent={view:string;action?:'focus'|'agent'};
export function visitorState(date=today()):State{
 const s=initialState(date);s.profile.name='Caçador visitante';s.contestProfile.name='Jornada de exemplo';
 const stamp=`${date}T12:00:00.000Z`;
 s.subjects=[{id:'demo-subject',name:'Aprender a aprender',discipline:'Métodos de estudo',pillar:'knowledge',theory:true,revisions:[true,false,false,false,false],notes:'Conteúdo fictício para conhecer o Sistema.',updatedAt:stamp,archived:false}];
 s.contestSubjects=[{id:'demo-theme',name:'Memória e aprendizagem',discipline:'Métodos de estudo',macrogroup:'Aprendizagem',weight:1,macro:80,incidence:80,subjectId:'demo-subject'}];
 s.microtopics=['Recuperação ativa','Repetição espaçada','Intercalar exercícios'].map((title,i)=>({id:`demo-micro-${i}`,courseId:'demo-theme',title,incidence:80-i*10,done:i===0,completedAt:i===0?stamp:null,notes:''}));
 s.batteries=[{id:'demo-battery',subjectId:'demo-subject',index:0,questions:20,hits:16}];
 s.sessions=[0,1,2].map((n)=>({id:`demo-session-${n}`,courseId:'demo-theme',subjectId:'demo-subject',title:n===0?'Praticar recuperação ativa':'Conhecer métodos de estudo',date:shiftDay(date,-n),minutes:25,kind:'study' as const,completed:true,origin:'manual' as const}));
 s.profile.lastStudyDate=date;
 s.reviews=[{id:'demo-review',title:'Revisar recuperação ativa',kind:'flashcard',subjectId:'demo-subject',due:shiftDay(date,1),done:false,answer:'Tentar recordar antes de consultar o material.',completedAt:null}];
 s.quests=[{date,steps:[true,true,false,false,false,false],claimed:false}];
 s.cycleBlocks[0].subject='Métodos de estudo';
 s.cycleBlockCount=1;
 s.entries=[{id:'demo-task',kind:'task',title:'Estudar por 25 minutos',body:'Exemplo de uma pequena meta diária.',date,done:false,createdAt:stamp}];
 return syncDerived(s);
}
// Resume only a destination or a fresh study action; never retain demo IDs or edits.
export function visitorIntent(view:string,action?:'focus'|'agent'):VisitorIntent{
 const safe=/^[a-z]+$/.test(view)?view:'hub';return {view:safe,...(action==='focus'||action==='agent'?{action}:{})};
}
