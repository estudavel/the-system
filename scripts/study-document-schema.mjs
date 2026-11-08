import {readFile,writeFile,readdir} from 'node:fs/promises';
import {stateSchema} from '../lib/system/model.ts';
import {z} from 'zod';
// Native input schema keeps optional/default fields compatible with older clients.
const inputSchema=z.toJSONSchema(stateSchema,{io:'input',target:'draft-07',cycles:'throw',reused:'inline'});
function normalize(s){if(!s||typeof s!=='object')return s;if(Array.isArray(s))return s.map(normalize);const out=Object.fromEntries(Object.entries(s).map(([k,v])=>[k,normalize(v)]));if(Array.isArray(out.type)){const {type,...rest}=out;return {anyOf:type.map(t=>({...rest,type:t}))};}return out;}
const schema=JSON.stringify(normalize(inputSchema));
const path='supabase/schema/study-document.schema.json';
const migration='supabase/migrations/'+(await readdir('supabase/migrations')).find(x=>x.endsWith('_security_hardening.sql'));
if(process.argv.includes('--write')){
 await writeFile(path,JSON.stringify(JSON.parse(schema),null,2)+'\n');
 const sql=await readFile(migration,'utf8');
 await writeFile(migration,sql.replace(/\$document_schema\$[\s\S]*?\$document_schema\$/,'$document_schema$'+schema+'$document_schema$'));
 console.log('Generated structural study schema; relational rules remain in validateBackup.');
}else{
 if(JSON.stringify(JSON.parse(await readFile(path,'utf8')))!==schema)throw Error('Study schema changed: prepare a new compatible migration.');
 console.log('Study schema matches the domain.');
}
