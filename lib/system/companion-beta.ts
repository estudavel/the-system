import type {State} from './model.ts';

export function shouldIntroduceLumos(state:State){
 return !state.preferences.lumosBetaSeen&&!state.activeFocus&&!state.activeDungeon;
}

/** Presentation acknowledgement only; no study, relationship or reward changes. */
export function acknowledgeLumosBeta(state:State){
 state.preferences.lumosBetaSeen=true;
}
