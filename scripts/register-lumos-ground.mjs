// Measures the real, clipped paw/belly outline; generates SVG geometry, not art.
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
import {lumosSequences,lumosAsset} from '../lib/system/lumos-sequences.ts';
import {refugeAssets} from '../lib/system/refuge-assets.ts';

const contacts={},paws={};
for(const [sequence,atlas] of Object.entries(lumosSequences)){
 const png=await sharp('public'+refugeAssets[lumosAsset(sequence)].src).png().toBuffer();
 contacts[sequence]=[];
 paws[sequence]=[];
 for(const frame of atlas.frames){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><svg x="${frame.drawX}" y="${frame.drawY}" width="${frame.drawWidth}" height="${frame.drawHeight}" viewBox="${frame.x} ${frame.y} ${frame.width} ${frame.height}" overflow="hidden"><defs><clipPath id="outline"><path d="${frame.clip}"/></clipPath></defs><image clip-path="url(#outline)" width="${atlas.width}" height="${atlas.height}" href="data:image/png;base64,${png.toString('base64')}"/></svg></svg>`;
  const {data}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const columns=[];
  for(let x=0;x<256;x++){
   let bottom=-1;for(let y=204;y<230;y++)if(data[(y*256+x)*4+3]>200)bottom=y;
   if(bottom>=217)columns.push({x,y:bottom+1});
  }
  const runs=[];for(const point of columns){const run=runs.at(-1);if(!run||point.x>run.at(-1).x+3)runs.push([point]);else run.push(point);}
  const pads=runs.filter(run=>run.length>=3).map(run=>({
   x:Math.round((run[0].x+run.at(-1).x)/2*10)/10,
   y:Math.max(...run.map(p=>p.y)),rx:Math.round(((run.at(-1).x-run[0].x)/2+4)*10)/10,
  }));
  if(!pads.length)throw new Error(`No ground contacts in ${sequence}`);
  contacts[sequence].push(pads);
  const paw=(left,right)=>{let bottom=-1,xs=[];for(let y=195;y<230;y++)for(let x=left;x<right;x++)if(data[(y*256+x)*4+3]>200){if(y>bottom){bottom=y;xs=[];}if(y===bottom)xs.push(x);}if(!xs.length)throw new Error(`Missing paw in ${sequence}`);return {x:Math.round(xs.reduce((a,b)=>a+b)/xs.length*100)/100,y:bottom+1};};
  paws[sequence].push({front:paw(80,145),rear:paw(150,230)});
 }
}
await writeFile('lib/system/lumos-ground-registration.json',JSON.stringify(contacts)+'\n');
await writeFile('lib/system/lumos-paw-registration.json',JSON.stringify(paws)+'\n');
console.log('Registered ground contacts for all 84 complete body frames.');
