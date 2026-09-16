import {type State,uid} from './model.ts';
export function addFirstContent(s:State,name:string,title:string){
 name=name.trim();title=title.trim();
 if(!name||name.length>120||!title||title.length>200)throw Error('Informe um tema e um conteúdo válidos.');
 let course=s.contestSubjects.find(c=>c.name.toLocaleLowerCase()===name.toLocaleLowerCase());
 if(!course){course={id:uid(),name,discipline:'',macrogroup:'',weight:null,macro:null,incidence:null,subjectId:null};s.contestSubjects.push(course);}
 if(!s.microtopics.some(m=>m.courseId===course.id&&m.title.toLocaleLowerCase()===title.toLocaleLowerCase()))s.microtopics.push({id:uid(),courseId:course.id,title,incidence:null,done:false,completedAt:null,notes:''});
}
export function needsFirstSteps(s:State){return !s.preferences.onboardingDismissed&&!s.sessions.length&&!s.subjects.length&&!s.contestSubjects.length&&!s.entries.length&&!s.simulations.length;}

export function shouldOpenFirstSteps(s:State,visitor=false){return !visitor&&!s.activeFocus&&!s.preferences.onboardingSeen&&needsFirstSteps(s);}
