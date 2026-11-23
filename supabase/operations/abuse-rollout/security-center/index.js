import {createClient} from 'npm:@supabase/supabase-js@2.116.0';
import {createSecurityHandler} from './handler.js';
const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
Deno.serve(createSecurityHandler({admin,budgetSecret:key,reauthenticate:async(user,password)=>{
 const isolated=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const {data,error}=await isolated.auth.signInWithPassword({email:user.email,password});
  return !error&&data.user?.id===user.id;
 }finally{
  // Only the temporary reauthentication session; never sign out other devices.
  await isolated.auth.signOut({scope:'local'}).catch(()=>{});
 }
}}));

