'use client';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import type {State} from '../system/model';
import {resolveCloudConfiguration} from './environment';
type Row={user_id:string;payload:State;revision:number;mutation_id:string;updated_at:string};
type Database={public:{Tables:{app_members:{Row:{user_id:string;email:string;role:string;active:boolean;created_at:string;invitation_expires_at:string|null};Insert:never;Update:never;Relationships:[]};study_state:{Row:Row;Insert:Row;Update:Partial<Row>;Relationships:[]}};Views:Record<string,never>;Functions:{save_study_state:{Args:{p_payload:State;p_expected_revision:number;p_mutation_id:string};Returns:{revision:number;mutation_id:string}[]}};Enums:Record<string,never>;CompositeTypes:Record<string,never>}};
// Public browser configuration. RLS and authenticated RPCs enforce data access.
// Environment overrides allow a separate Supabase project for development/previews.
const productionProjectUrl="https://rmzbbgwzemdmslqxfxwx.supabase.co";
const productionPublishableKey="sb_publishable_IDx8fSNhoHZaiMTOoZxQJw_NmBo_VB4";
export const cloudEnvironment=process.env.NEXT_PUBLIC_APP_ENV==='laboratory'?'laboratory':'product';
const configuration=resolveCloudConfiguration({environment:cloudEnvironment,url:process.env.NEXT_PUBLIC_SUPABASE_URL||'',key:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||'',productionUrl:productionProjectUrl,productionKey:productionPublishableKey});
export const cloudConfigured=configuration.configured;
let client:SupabaseClient<Database>|undefined;
export function cloudClient(){
 if(!cloudConfigured)throw Error('A conexão da sua conta ainda está sendo preparada.');
 return client??=createClient<Database>(configuration.url,configuration.key);
}
