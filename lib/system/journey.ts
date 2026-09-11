import {type State,today,streak} from './model.ts';

export function dailyJourney(state:State) {
 const date=today();
 const sessions=state.sessions.filter(s=>s.date===date&&s.kind!=='daily');
 return {
  date,sessions,
  seconds:sessions.reduce((total,s)=>total+(s.seconds??s.minutes*60),0),
  completed:sessions.filter(s=>s.completed!==false).length,
  streak:streak(state),
 };
}

export function journeyDuration(seconds:number) {
 if(seconds>0&&seconds<60)return '< 1 min';
 const minutes=Math.floor(seconds/60);
 return minutes>=60?`${Math.floor(minutes/60)} h${minutes%60?` ${minutes%60} min`:''}`:`${minutes} min`;
}
