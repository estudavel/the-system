// Measure the head/ear region of complete illustrations; do not edit bitmap pixels.
import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
import {lumosSequences,lumosAsset} from '../lib/system/lumos-sequences.ts';
import {refugeAssets} from '../lib/system/refuge-assets.ts';
const heads={};
for(const [sequence,atlas]of Object.entries(lumosSequences)){
 const art=(await sharp('public'+refugeAssets[lumosAsset(sequence)].src).png().toBuffer()).toString('base64');
 heads[sequence]=[];
 for(const f of atlas.frames){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><svg x="${f.drawX}" y="${f.drawY}" width="${f.drawWidth}" height="${f.drawHeight}" viewBox="${f.x} ${f.y} ${f.width} ${f.height}"><defs><clipPath id="head"><path d="${f.clip}"/></clipPath></defs><image clip-path="url(#head)" href="data:image/png;base64,${art}" width="${atlas.width}" height="${atlas.height}"/></svg></svg>`;
  const pixels=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  let top=256;for(let y=0;y<224&&top===256;y++)for(let x=15;x<145;x++)if(pixels[(y*256+x)*4+3]>200){top=y;break;}
  if(top===256)throw Error(`Missing head in ${sequence}`);
  heads[sequence].push({x:84.5,y:top});
 }
}
writeFileSync('lib/system/lumos-head-registration.json',JSON.stringify(heads)+'\n');
console.log('Registered head heights for all 84 complete illustrations.');
