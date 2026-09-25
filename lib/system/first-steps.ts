import {type State,uid} from './model.ts';
import {currentObjective} from './content-organization.ts';
export function addFirstContent(s:State,name:string,title:string){
 name=name.trim();title=title.trim();
 if(!name||name.length>120||!title||title.length>200)throw Error('Informe um tema e um conteúdo válidos.');
 let course=s.contestSubjects.find(c=>c.objectiveId===currentObjective(s)&&c.name.toLocaleLowerCase()===name.toLocaleLowerCase());
 if(!course){course={id:uid(),name,discipline:'',disciplineId:null,objectiveId:currentObjective(s),macrogroup:'',weight:null,macro:null,incidence:null,subjectId:null};s.contestSubjects.push(course);}
 if(!s.microtopics.some(m=>m.courseId===course.id&&m.title.toLocaleLowerCase()===title.toLocaleLowerCase()))s.microtopics.push({id:uid(),courseId:course.id,title,incidence:null,done:false,completedAt:null,notes:''});
}
export function needsFirstSteps(s:State){return !s.preferences.onboardingDismissed&&!s.sessions.length&&!s.subjects.length&&!s.contestSubjects.length&&!s.entries.length&&!s.simulations.length;}

export function shouldOpenFirstSteps(s:State,visitor=false){return !visitor&&!s.activeFocus&&!s.preferences.onboardingSeen&&needsFirstSteps(s);}

export function firstStudyProgress(s:State){
 return [
  {label:'Preparar seu conteúdo',done:s.microtopics.length>0||s.subjects.length>0,description:'Cadastre um tema e o assunto que deseja estudar. Isso ainda não registra tempo ou conclusão.',href:'#contests',action:'Abrir meus conteúdos'},
  {label:'Salvar sua primeira caçada',done:s.sessions.some(x=>x.kind!=='daily'&&x.minutes>0),description:'Abra o agente ou Foco livre, estude e finalize. Confira o resumo e toque em Salvar caçada.',href:'#agent',action:'Escolher meu próximo estudo'},
  {label:'Preparar a próxima revisão',done:s.reviews.length>0,description:'Ao salvar um microtema como Concluído, confira a data da revisão. Também é possível cadastrar uma revisão manualmente.',href:'#reviews',action:'Consultar minhas revisões'},
  {label:'Praticar a recuperação de memória',done:s.recallHistory.length>0,description:'Inicie um recall, escreva o que lembra, confira seu material e avalie a dificuldade. Salve a sessão para registrar o resultado.',href:'#reviews',action:'Abrir fila de recalls'},
 ];
}

export function canResumeFirstSteps(s:State){return !s.preferences.onboardingDismissed&&(!!s.onboarding||needsFirstSteps(s));}
