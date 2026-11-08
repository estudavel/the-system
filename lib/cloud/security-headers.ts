/** Shared by Next and the laboratory Worker. Keep CSP compatible with hydration. */
export const securityHeaders={
 'X-Content-Type-Options':'nosniff',
 'X-Frame-Options':'DENY',
 'Referrer-Policy':'no-referrer',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
 'Content-Security-Policy':"object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
 'Content-Security-Policy-Report-Only':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https: wss:; media-src 'self' blob: data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
} as const;
export function secureResponse(response:Response,url:string){
 const copy=new Response(response.body,response);
 for(const [key,value] of Object.entries(securityHeaders))copy.headers.set(key,value);
 if(new URL(url).protocol==='https:')copy.headers.set('Strict-Transport-Security','max-age=31536000');
 return copy;
}
