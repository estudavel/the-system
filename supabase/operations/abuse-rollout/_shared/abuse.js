// Durable budgets; forwarded addresses are abuse signals, never authentication.
export function trafficAddress(request){
 const chain=request.headers.get('x-forwarded-for')?.split(',');
 return (chain?.at(-1)?.trim()||'unknown').slice(0,200);
}
export async function enforceBudget(admin,scope,identity,secret){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const day=new Date().toISOString().slice(0,10);
 const signature=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(scope+':'+day+':'+identity));
 const fingerprint=Array.from(new Uint8Array(signature),b=>b.toString(16).padStart(2,'0')).join('');
 const {data,error}=await admin.rpc('reserve_abuse_budget',{p_scope:scope,p_key:fingerprint});
 if(error||!Number.isInteger(data)||data<0)return {status:503,retryAfter:60};
 return data===0?null:{status:429,retryAfter:data};
}
export function budgetResponse(budget,headers){
 return new Response(JSON.stringify({error:budget.status===429?'Muitas solicitações. Aguarde um pouco antes de tentar novamente.':'Serviço temporariamente indisponível. Tente novamente em instantes.',retryAfter:budget.retryAfter}),{status:budget.status,headers:{...headers,'Retry-After':String(budget.retryAfter),'Access-Control-Expose-Headers':'Retry-After'}});
}
