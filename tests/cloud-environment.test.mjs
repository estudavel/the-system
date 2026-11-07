import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {resolveCloudConfiguration} from '../lib/cloud/environment.ts';

const defaults={productionUrl:'https://production.example.test',productionKey:'sb_publishable_synthetic',environment:'laboratory',url:'',key:''};
test('laboratory fails closed with missing credentials or the production origin, including URL normalization',()=>{
 for(const extra of [{},{url:'https://test.example.test'},{key:'sb_publishable_synthetic'},{url:'https://production.example.test',key:'sb_publishable_synthetic'},{url:'https://PRODUCTION.example.test:443/',key:'sb_publishable_synthetic'},{url:'https://user:password@test.example.test',key:'sb_publishable_synthetic'}])assert.equal(resolveCloudConfiguration({...defaults,...extra}).configured,false);
});
test('a distinct test configuration works; privileged credentials and non-HTTPS URLs are refused',()=>{
 const config={...defaults,url:'https://test.example.test',key:'sb_publishable_synthetic'};
 assert.equal(resolveCloudConfiguration(config).configured,true);
 for(const key of ['sb_secret_synthetic',`e30.${Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')}.synthetic`])assert.equal(resolveCloudConfiguration({...config,key}).configured,false);
 assert.equal(resolveCloudConfiguration({...config,url:'http://test.example.test'}).configured,false);
 const anon=`e30.${Buffer.from(JSON.stringify({role:'anon'})).toString('base64url')}.synthetic`;
 assert.equal(resolveCloudConfiguration({...config,key:anon}).configured,true);
 assert.equal(resolveCloudConfiguration({...defaults,environment:'product'}).configured,true);
});
test('actual laboratory client never constructs the SDK for an absent or production configuration',()=>{
 const source=ts.transpileModule(readFileSync('lib/cloud/client.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 for(const env of [{},{NEXT_PUBLIC_SUPABASE_URL:'https://rmzbbgwzemdmslqxfxwx.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic'}]){
  const exports={};let calls=0;
  vm.runInNewContext(source,{exports,process:{env:{NEXT_PUBLIC_APP_ENV:'laboratory',...env}},require(id){if(id==='./environment')return{resolveCloudConfiguration};if(id==='@supabase/supabase-js')return{createClient(){calls++;}};throw Error(id);}});
  assert.equal(exports.cloudConfigured,false);assert.throws(()=>exports.cloudClient());assert.equal(calls,0);
 }
});
