/** A planned goal is different from actual time: shorter studies are still saved in full. */
export const minimumStudyMinutes=25;
export const studyTimeChoices=[25,40,50,60] as const;
export type StudyTimeChoice=typeof studyTimeChoices[number];
export function studyGoalMinutes(value:number|undefined,fallback=minimumStudyMinutes){
 return Math.max(minimumStudyMinutes,Math.min(180,Number.isFinite(value)?value!:fallback));
}
