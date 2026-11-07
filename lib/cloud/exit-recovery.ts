import type {State} from '../system/model.ts';
import {pauseFocus} from '../system/engine.ts';
import {pauseDungeon} from '../system/dungeon.ts';
import {cloudSnapshot} from './snapshot.ts';

type PendingSave={state:State;revision:number;id:string};
export function pausedExitState(state:State,now=Date.now()):State{
 const copy=structuredClone(state);pauseFocus(copy,now);pauseDungeon(copy,now);return copy;
}

/** Check exported content while disregarding only running-clock heartbeat fields. */
export function exitContentSignature(state:State):string{
 const copy=structuredClone(state);
 for(const clock of [copy.activeFocus,copy.activeDungeon])if(clock){clock.startedAt=null;clock.accumulatedMs=0;clock.lastSeenAt=0;}
 return JSON.stringify(copy);
}

/** Preserve latest edits and the original uncertain mutation as separate records. */
export function preserveAccountExit(input:{state:State;userId:string;storageKey:string;revision:number;pending?:PendingSave;unsaved:boolean;storageError:string;storage:Pick<Storage,'setItem'>}){
 if(input.storageError)throw Error('Exporte e confira uma cópia antes de sair. O arquivo local anterior será preservado.');
 const device=pausedExitState(input.state),snapshot=cloudSnapshot(device);
 const pending=input.pending??(input.unsaved?{state:snapshot,revision:input.revision,id:crypto.randomUUID()}:undefined);
 try{
  input.storage.setItem(input.storageKey,JSON.stringify(device));
  if(pending){
   input.storage.setItem(`the-system:recovery:${input.userId}`,JSON.stringify(snapshot));
   input.storage.setItem(`the-system:pending:${input.userId}`,JSON.stringify(pending));
  }
 }catch{throw Error('Não foi possível guardar a cópia neste dispositivo. Exporte e confira seu backup antes de sair.');}
 return pending;
}
