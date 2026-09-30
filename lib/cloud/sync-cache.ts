import type {State} from '../system/model.ts';
import type {SupabaseClient} from '@supabase/supabase-js';
import {cloudSnapshot} from './snapshot.ts';

// SystemProvider commits immutable states. Reuse the snapshot until a new
// state is committed, including while requests are in flight.
export function createSnapshotCache(){
 let source:State|undefined;
 let cached:{snapshot:State;serialized:string};
 return (state:State)=>{
  if(source!==state){
   if(source&&Object.keys(source).length===Object.keys(state).length&&
      (Object.keys(state) as (keyof State)[]).every(key=>key==='activeFocus'||key==='activeDungeon'||source![key]===state[key])){
    source=state;return cached;
   }
   const snapshot=cloudSnapshot(state);
   cached={snapshot,serialized:JSON.stringify(snapshot)};
   source=state;
  }
  return cached;
 };
}

export async function readRemoteChange(client:Pick<SupabaseClient,'from'>,userId:string,revision:number){
 const {data:head,error:headError}=await client.from('study_state').select('revision').eq('user_id',userId).single();
 if(headError)throw headError;
 if(head.revision===revision)return null;
 // Read revision together with payload again: another device may save
 // between these requests. The caller also checks for new local edits.
 const {data,error}=await client.from('study_state').select('payload,revision').eq('user_id',userId).single();
 if(error)throw error;
 return data as {payload:unknown;revision:number};
}
