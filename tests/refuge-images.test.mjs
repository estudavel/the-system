import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import sharp from 'sharp';
import {refugeAssets} from '../lib/system/refuge-assets.ts';

function loader(){
 const images=[],exports={},ts=createRequire(import.meta.url)('typescript');
 class Image{set src(value){this.url=value;this.priorityAtStart=this.fetchPriority;this.decodingAtStart=this.decoding;images.push(this);}decode(){return Promise.resolve();}}
 vm.runInNewContext(ts.transpileModule(readFileSync('components/system/use-refuge-images.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,Image,require:id=>id==='react'?{}:{refugeAssets}});
 return {images,load:exports.loadRefugeImage};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('the cave background has priority over secondary atlases before requests start, including fallback requests',async()=>{
 const h=loader(),cave=h.load('refuge-illustrated-tall');assert.equal(h.images[0].priorityAtStart,'high');assert.equal(h.images[0].decodingAtStart,'async');h.images[0].onload();await cave;
 const garden=h.load('refuge-growth-atlas');assert.equal(h.images[1].priorityAtStart,'low');h.images[1].onerror();await flush();assert.equal(h.images[2].priorityAtStart,'low');assert.equal(h.images[2].url,refugeAssets['refuge-growth-atlas'].fallback);h.images[2].onload();await garden;
 const lumos=h.load('lumos-v2-idle');assert.equal(h.images[3].priorityAtStart,'auto');h.images[3].onload();await lumos;
});

test('concurrent consumers share a single decode and recover from missing optimized images',async()=>{
 const h=loader(),one=h.load('lumos-v2-idle'),two=h.load('lumos-v2-idle');assert.equal(one,two);assert.equal(h.images.length,1);
 h.images[0].onerror();await flush();assert.equal(h.images.length,2);assert.equal(h.images[1].url,refugeAssets['lumos-v2-idle'].fallback);
 h.images[1].onload();assert.equal(await one,refugeAssets['lumos-v2-idle'].fallback);assert.equal(await h.load('lumos-v2-idle'),refugeAssets['lumos-v2-idle'].fallback);assert.equal(h.images.length,2);
});
test('a failed decode falls back, and a complete failure can be retried without caching broken art',async()=>{
 const h=loader(),result=h.load('lumos-v2-walk');let completed=false;result.then(()=>completed=true,()=>{});
 let decode;h.images[0].decode=()=>new Promise((resolve,reject)=>decode={resolve,reject});h.images[0].onload();await flush();assert.equal(completed,false);
 decode.reject(new Error('Corrupt bytes'));await flush();assert.equal(h.images.length,2);const failure=assert.rejects(result,/Image load failed/);h.images[1].onerror();await failure;
 const retry=h.load('lumos-v2-walk');assert.equal(h.images.length,3);h.images[2].onload();assert.equal(await retry,refugeAssets['lumos-v2-walk'].src);
});
test('optimized refuge images fully decode at the original dimensions and preserve visible lossless pixels',async()=>{
 let before=0,after=0;
 for(const [key,asset] of Object.entries(refugeAssets)){
  const original=await sharp('public'+asset.fallback).ensureAlpha().raw().toBuffer({resolveWithObject:true}),optimized=await sharp('public'+asset.src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(optimized.info.width,asset.width,key);assert.equal(optimized.info.height,asset.height,key);assert.equal(original.data.length,optimized.data.length);
  let colorError=0,visibleChannels=0;
  for(let i=0;i<original.data.length;i+=4){
   assert.equal(optimized.data[i+3],original.data[i+3],key+' alpha');
   if(original.data[i+3]&&(asset.lossless||original.data[i+3]>128))for(let channel=0;channel<3;channel++){
    if(asset.lossless)assert.equal(optimized.data[i+channel],original.data[i+channel],key+' visible color');
    else {colorError+=(optimized.data[i+channel]-original.data[i+channel])**2;visibleChannels++;}
   }
  }
  if(!asset.lossless)assert.ok(Math.sqrt(colorError/visibleChannels)<8,key+' compression preserves the visible illustration');
  assert.ok(readFileSync('public'+asset.src).length===asset.bytes);assert.ok(asset.bytes<asset.originalBytes);before+=asset.originalBytes;after+=asset.bytes;
 }
 assert.ok(after/before<.61,'At least 39% less image transfer, without resizing the character or garden');
});
