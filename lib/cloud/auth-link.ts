export function authLinkFailure(hash:string){
 const params=new URLSearchParams(hash.replace(/^#/,''));
 if(!params.has('error'))return null;
 const code=params.get('error_code');
 return code==='otp_expired'||code==='expired_token'?'expired':'invalid';
}
