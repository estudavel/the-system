import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import sharp from 'sharp';
import contacts from '../lib/system/lumos-ground-registration.json' with {type:'json'};
import {lumosSequences,lumosAsset} from '../lib/system/lumos-sequences.ts';
import {refugeAssets} from '../lib/system/refuge-assets.ts';
import {sprite,expand,nodes} from './helpers/companion-sprite.mjs';

const require=createRequire(import.meta.url),ts=require('typescript'),exports={};
const source=ts.transpileModule(readFileSync('components/system/lumos-ground-shadow.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
vm.runInNewContext(source,{exports,require:id=>id==='react'?{useId:()=>':ground-test:'}:id==='react/jsx-runtime'?require(id):id==='@/lib/system/lumos-ground-registration.json'?{default:contacts}:{}});
const shadowSvg=(sequence,index,facing)=>renderToStaticMarkup(React.createElement('svg',{xmlns:'http://www.w3.org/2000/svg',width:256,height:256,viewBox:'0 0 256 256'},exports.LumosGroundShadow({sequence,index,facing})));

test('contact shadows actually touch the opaque paws/belly in all 84 native frames',async()=>{
 for(const [sequence,atlas] of Object.entries(lumosSequences)){
  const png=(await sharp('public'+refugeAssets[lumosAsset(sequence)].src).png().toBuffer()).toString('base64');
  for(const [index,frame] of atlas.frames.entries()){
   const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><svg x="${frame.drawX}" y="${frame.drawY}" width="${frame.drawWidth}" height="${frame.drawHeight}" viewBox="${frame.x} ${frame.y} ${frame.width} ${frame.height}" overflow="hidden"><defs><clipPath id="body"><path d="${frame.clip}"/></clipPath></defs><image clip-path="url(#body)" width="${atlas.width}" height="${atlas.height}" href="data:image/png;base64,${png}"/></svg></svg>`;
   const [body,ground]=await Promise.all([sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer(),sharp(Buffer.from(shadowSvg(sequence,index))).ensureAlpha().raw().toBuffer()]);
   assert.ok(contacts[sequence][index].length);
   for(const pad of contacts[sequence][index]){
    const edge=[];
    for(let x=Math.ceil(pad.x-pad.rx);x<=Math.floor(pad.x+pad.rx);x++)if(body[((pad.y-1)*256+x)*4+3]>200&&body[((pad.y+1)*256+x)*4+3]<100)edge.push(x);
    assert.ok(edge.length,`${sequence}:${index} measured pad has an actual solid edge`);
    const x=edge.sort((a,b)=>Math.abs(a-pad.x)-Math.abs(b-pad.x))[0],i=((pad.y+1)*256+x)*4;
    assert.ok(ground[i+3]>=16,`${sequence}:${index} shadow directly below the body, with no transparent gap`);
    assert.ok(ground[i]>ground[i+1]&&ground[i+1]>ground[i+2],'Ground is neutral warm shade, independent of the theme');
   }
  }
 }
});

test('ground contact mirrors with the complete body and is separate from theme filters',async()=>{
 const left=await sharp(Buffer.from(shadowSvg('drink',11,'left'))).ensureAlpha().raw().toBuffer();
 const right=await sharp(Buffer.from(shadowSvg('drink',11,'right'))).ensureAlpha().raw().toBuffer();
 for(let y=210;y<235;y++)for(let x=0;x<256;x++)assert.ok(Math.abs(left[(y*256+x)*4+3]-right[(y*256+255-x)*4+3])<=1,'Floor support mirrors without drifting');
 const h=sprite();
 for(const props of [{},{walking:true,gait:.4},{activity:'drink',activityAmount:1},{activity:'nap',activityAmount:1,quiet:true}]){
  const all=nodes(expand(h.render({...props,grounded:true,facing:'right'}))),ground=all.find(n=>n.props?.className==='lumos-ground-shadow'),body=all.find(n=>n.props?.['data-model']==='lumos-whole-body');
  assert.equal(ground.props['data-sequence'],body.props['data-sequence']);assert.equal(ground.props['data-frame'],body.props['data-frame']);assert.equal(ground.props.transform,body.props.transform);
  const tinted=all.find(n=>n.props?.className==='lumos-colorized');assert.ok(!nodes(tinted).includes(ground),'Theme tint applies only to the creature');
 }
 assert.ok(!nodes(expand(h.render({}))).some(n=>n.props?.className==='lumos-ground-shadow'),'Compact product sprites have no floor decoration');
 h.cleanup();
});
