import {recordStudy,shiftDay,today} from '../../lib/system/model.ts';
import {initializeCompanion,syncCompanion,visitCompanion,companionDailyMinutes} from '../../lib/system/companion.ts';
import {plantRefugeSeed,examineRefugeDiscovery} from '../../lib/system/refuge.ts';
import {weekStart} from '../../lib/system/weekly.ts';

// Test-only setup through the real domain operations. Importing this module
// creates no state, and application entry points never import it.
const prefix='test-companion:';
export function studyTogetherForDays(state,count,date=today()){
 state.sessions=state.sessions.filter(row=>!row.id.startsWith(prefix));
 state.weeklyGoals=state.weeklyGoals.filter(goal=>goal.objectiveId!==prefix+'weekly');
 delete state.companion;
 const returning=count==='return';
 const end=returning?shiftDay(date,-4):date;
 const days=returning?5:count;
 const first=days?shiftDay(end,1-days):end;
 const relationship=initializeCompanion(state,first);
 relationship.name=days?'Lumos':null;
 for(let index=0;index<days;index++){
  const day=shiftDay(first,index);
  recordStudy(state,'Estudo de teste','study',companionDailyMinutes,null,{id:prefix+day,date:day,activity:index===2?'review':'theory'});
  syncCompanion(state,day);
 }
 relationship.lastVisitOn=end;
 visitCompanion(state,date);
 return state;
}

export function growTestGarden(state,stage,date=today()){
 const growth={sprout:2,leaves:4,bud:6,bloom:8,inscription:8,crystal:8,weekly:8,paused:8}[stage]??0;
 const end=stage==='paused'?shiftDay(date,-4):date;
 const plantingDay=shiftDay(end,-growth);
 studyTogetherForDays(state,5,plantingDay);
 if(stage!=='seed'){
  plantRefugeSeed(state,'lake',plantingDay);
  for(let index=1;index<=growth;index++){
   const day=shiftDay(plantingDay,index);
   recordStudy(state,'Cultivo de teste','study',companionDailyMinutes,null,{id:prefix+day,date:day,activity:'theory'});
   syncCompanion(state,day);
  }
 }
 if(['inscription','crystal','weekly','paused'].includes(stage))examineRefugeDiscovery(state,'stone',end);
 if(['crystal','weekly','paused'].includes(stage))examineRefugeDiscovery(state,'crystal',end);
 if(stage==='weekly'){
  const objectiveId=prefix+'weekly';
  if(!state.objectives.some(row=>row.id===objectiveId))state.objectives.push({id:objectiveId,name:'Objetivo de teste',archived:true});
  state.weeklyGoals.push({objectiveId,weekStart:weekStart(end),minutes:companionDailyMinutes,questions:null,reviews:null,availableDays:[0,1,2,3,4,5,6],dailyMinutes:companionDailyMinutes});
  state.sessions.find(row=>row.id===prefix+end).objectiveId=objectiveId;
  syncCompanion(state,end);
 }
 state.companion.lastVisitOn=end;
 visitCompanion(state,date);
 return state;
}
