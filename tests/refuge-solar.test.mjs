import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import sharp from 'sharp';
import {refugeSuns} from '../lib/system/refuge-sun.ts';
import {refugeAssets} from '../lib/system/refuge-assets.ts';
import {refugeWorldLayout} from '../lib/system/refuge-scene.ts';
import {refugeAtmospheres,refugeLightingOptions} from '../lib/system/refuge.ts';
import {solarSvg} from './helpers/refuge-solar.mjs';
import {skySvg} from './helpers/refuge-sky.mjs';
const require=createRequire(import.meta.url),ts=require('typescript');
function measure(data,width){let count=0,x=0,y=0;for(let i=0;i<data.length;i+=4)if(data[i+3]>128){count++;x+=(i/4)%width;y+=Math.floor(i/4/width);}return {count,x:x/count,y:y/count};}

test('actual solar discs rise or descend, remain partly visible at sunset and never paint on the cave, trees or mountains',async()=>{
 for(const shape of ['portrait','wide']){
  const sky=await sharp(Buffer.from(skySvg(shape))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(const phase of ['dawn','dusk']){
   const samples=[];
   for(const progress of [0,.5,1]){
    const {data,info}=await sharp(Buffer.from(solarSvg(shape,phase,progress,{halo:false}))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    for(let i=0;i<data.length;i+=4){if(sky.data[i+3]===0)assert.ok(data[i+3]<=2,'No sunlight paints on solid foreground');if(data[i+3]>200)assert.ok(sky.data[i+3]>180,'Opaque sun pixels stay within the sky silhouette');}
    samples.push(measure(data,info.width));
   }
   const [start,middle,end]=samples,sun=refugeSuns[shape][phase];
   assert.ok(start.count>50&&end.count>50,'The sun is visible at entry and in the settled scene');
   if(phase==='dawn'){assert.ok(end.y<start.y-15,'Sun rises');assert.ok(end.count>start.count*1.3,'The disc emerges above the skyline');}
   else {assert.ok(end.y>start.y+15,'Sun descends');assert.ok(end.count<start.count*.8,'The skyline covers the setting disc');assert.ok(end.count>Math.PI*sun.radius**2*.15,'The final sunset still shows a warm solar arc');}
   assert.ok(middle.y>Math.min(start.y,end.y)&&middle.y<Math.max(start.y,end.y));
  }
 }
});

test('the actual solar SVGs stay visible in the same undistorted world on 320–390px phones and desktop',async()=>{
 for(const [width,height]of [[320,568],[320,736],[360,736],[390,844],[1440,900],[1920,1080]]){
  const w=refugeWorldLayout(width,height),shape=w.portrait?'portrait':'wide';
  for(const phase of ['dawn','dusk']){
   const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><g transform="translate(${w.left},${w.top}) scale(${w.scale})">${solarSvg(shape,phase,1,{halo:false})}</g></svg>`;
   const {data}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true}),sun=measure(data,width);
   assert.ok(sun.count>20,`${width}×${height}: solar disc in the visible crop`);assert.ok(sun.x>8&&sun.x<width-8&&sun.y>8&&sun.y<height-8);
  }
 }
});

test('the backdrop mounts only the selected solar phase; Pôr do sol keeps the saved dusk value',()=>{
 const solar=()=>null,night=()=>null,exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync('components/system/refuge-environment.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>id==='react/jsx-runtime'?{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})}:id==='./refuge-solar-sky'?{RefugeSolarSky:solar}:id==='./refuge-night-sky'?{RefugeNightSky:night}:id==='@/lib/system/refuge-assets'?{refugeAssets}:{}});
 const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
 for(const phase of ['dawn','day','dusk','night']){const tree=nodes(exports.RefugeBackdrop({phase})),sun=tree.find(n=>n.type===solar);assert.equal(!!sun,phase==='dawn'||phase==='dusk');if(sun)assert.equal(sun.props.phase,phase);assert.ok(tree.some(n=>n.type===night),'The existing night sky stays present');}
 assert.equal(refugeLightingOptions.find(o=>o.value==='dusk').label,'Pôr do sol');assert.equal(refugeAtmospheres.dusk.label,'Pôr do sol');
});
