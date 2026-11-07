export type CloudEnvironment='product'|'laboratory';
type Configuration={environment:CloudEnvironment;url:string;key:string;productionUrl:string;productionKey:string};

/** A test build must never silently fall back to the production service. */
export function resolveCloudConfiguration(input:Configuration){
 const laboratory=input.environment==='laboratory';
 const url=laboratory?input.url:input.url||input.productionUrl;
 const key=laboratory?input.key:input.key||input.productionKey;
 let configured=false;
 try{
  const target=new URL(url),production=new URL(input.productionUrl);
  const publicKey=key.startsWith('sb_publishable_')||legacyAnonymousKey(key);
  configured=publicKey&&target.protocol==='https:'&&!target.username&&!target.password&&!target.search&&!target.hash&&target.pathname==='/'&&(!laboratory||target.origin!==production.origin);
 }catch{}
 return {environment:input.environment,url,key,configured};
}

function legacyAnonymousKey(key:string){
 try{return JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';}catch{return false;}
}
