import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';

// Artifact check only: this does not start a runtime, server or outbound request.
// Rendering in a browser/Worker remains a separate environment verification.
test('build contains the Worker entry, Portuguese System shell and client assets',async()=>{
 const root=resolve('dist/server');
 const source=await readFile(resolve(root,'index.js'),'utf8');
 assert.match(source,/export\s*\{[^}]*default\s*\}/);
 assert.ok(source.includes('/_vinext/image'));
 const manifest=JSON.parse(await readFile('dist/client/vinext-client-entry-manifest.json','utf8'));assert.ok(Object.keys(manifest).length>0);
 let title=false,language=false,headers=false;
 for(const file of await readdir(root,{recursive:true}))if(file.endsWith('.js')){
  const chunk=await readFile(resolve(root,file),'utf8');title||=chunk.includes('The System');language||=chunk.includes('pt-BR');headers||=chunk.includes('X-Content-Type-Options')&&chunk.includes('nosniff');
 }
 assert.ok(title,'compiled application title');assert.ok(language,'Portuguese document shell');assert.ok(headers,'compiled security headers');
});
