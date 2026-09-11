'use client';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import type {State} from '../system/model';
type Row={user_id:string;payload:State;revision:number;mutation_id:string;updated_at:string};
type Database={public:{Tables:{study_state:{Row:Row;Insert:Row;Update:Partial<Row>;Relationships:[]}};Views:Record<string,never>;Functions:{save_study_state:{Args:{p_payload:State;p_expected_revision:number;p_mutation_id:string};Returns:{revision:number;mutation_id:string}[]}};Enums:Record<string,never>;CompositeTypes:Record<string,never>}};
export const cloudConfigured=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
let client:SupabaseClient<Database>|undefined;
export function cloudClient(){
 if(!cloudConfigured)throw Error('A conexão da sua conta ainda está sendo preparada.');
 return client??=createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
