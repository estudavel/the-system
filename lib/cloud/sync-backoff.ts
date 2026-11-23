export function syncRetryDelay(error:{message?:string;details?:string;code?:string},failures:number,random=Math.random()):number{
 if(error.message?.includes('STUDY_RATE_LIMIT')){
  const seconds=Number(error.details);
  return Math.max(60000,Math.min(3600000,Number.isFinite(seconds)?seconds*1000:60000))+Math.floor(random*2000);
 }
 return Math.min(60000,15000*2**Math.min(Math.max(failures-1,0),2))+Math.floor(random*2000);
}
