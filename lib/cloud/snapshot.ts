import {type State,validateBackup} from '../system/model.ts';
export function cloudSnapshot(state:State){
 const copy=structuredClone(state);
 // A running clock belongs to its device. Completed sessions are synchronized.
 copy.activeFocus=null;
 copy.activeDungeon=null;
 return copy;
}
export function readImport(text:string){
 if(new TextEncoder().encode(text).length>8_000_000)throw Error('O backup excede o limite de 8 MB.');
 return cloudSnapshot(validateBackup(JSON.parse(text)));
}
export function importCounts(state:State){return {sessions:state.sessions.length,themes:state.contestSubjects.length,microtopics:state.microtopics.length,reviews:state.reviews.length};}
