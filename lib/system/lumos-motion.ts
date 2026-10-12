export const lumosClamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n));
export const lumosEase=(n:number)=>{const t=lumosClamp(n);return t*t*(3-2*t);};
