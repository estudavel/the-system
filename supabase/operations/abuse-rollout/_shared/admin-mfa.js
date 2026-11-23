/** Call only after Auth.getUser has validated this token. Decoding is not authentication. */
export function adminMfaError(user,token,now=Date.now(),fresh=false){
 try{
  const claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(claims.sub!==user.id||typeof claims.session_id!=='string')return 'Sessão administrativa inválida.';
  // Enrollment is optional. Only a verified factor opts this account into MFA.
  const enabled=user.factors?.some(f=>f.factor_type==='totp'&&f.status==='verified')===true;
  if(!enabled&&!fresh)return null;
  if(!enabled||claims.aal!=='aal2')return 'Confirme seu aplicativo autenticador antes de usar a administração.';
  if(fresh&&!claims.amr?.some(m=>m.method==='totp'&&typeof m.timestamp==='number'&&m.timestamp*1000<=now+30000&&m.timestamp*1000>=now-300000))return 'Confirme um novo código do autenticador para redefinir a senha da central.';
  return null;
 }catch{return 'Confirme seu aplicativo autenticador antes de usar a administração.';}
}
export async function boundedJson(request,maxBytes=4096){
 if(!request.headers.get('content-type')?.startsWith('application/json'))throw Error('Solicitação inválida.');
 const reader=request.body?.getReader();if(!reader)throw Error('Solicitação inválida.');
 const parts=[];let length=0;
 while(true){const r=await reader.read();if(r.done)break;length+=r.value.byteLength;if(length>maxBytes){await reader.cancel();throw Error('Solicitação grande demais.');}parts.push(r.value);}
 const bytes=new Uint8Array(length);let position=0;for(const part of parts){bytes.set(part,position);position+=part.length;}
 const body=JSON.parse(new TextDecoder().decode(bytes));if(!body||Array.isArray(body)||typeof body!=='object')throw Error('Solicitação inválida.');return body;
}
