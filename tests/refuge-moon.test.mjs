import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {refugeMoons} from '../lib/system/refuge-moon.ts';
import {refugeWorldLayout} from '../lib/system/refuge-scene.ts';
import {skySvg} from './helpers/refuge-sky.mjs';

test('the actual night art includes a softly shaded moon with visible relief, without illuminating the foreground',async()=>{
 for(const shape of ['portrait','wide']){
  const svg=skySvg(shape),moon=refugeMoons[shape];assert.match(svg,/class="refuge-moon-disc"/);
  const {data,info}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const pixel=(x,y)=>data.subarray((y*info.width+x)*4,(y*info.width+x)*4+4),center=pixel(moon.x,moon.y);
  assert.ok(center[3]>240&&center[0]>150&&center[1]>150&&center[2]>150,'The moon is a visible illuminated disc');
  let bright=0,min=255,max=0;
  for(let y=moon.y-moon.radius;y<=moon.y+moon.radius;y++)for(let x=moon.x-moon.radius;x<=moon.x+moon.radius;x++)if((x-moon.x)**2+(y-moon.y)**2<moon.radius**2){const p=pixel(x,y);if(p[3]>240&&p[0]>100){bright++;min=Math.min(min,p[0]);max=Math.max(max,p[0]);}}
  assert.ok(bright>Math.PI*moon.radius**2*.7,'Most of the moon fits the painted opening');assert.ok(max-min>25,'Lunar shading and relief are rendered');
  for(const [x,y]of shape==='portrait'?[[719,238],[515,250],[885,680],[520,900]]:[[990,160],[767,140],[1340,470],[760,800]])assert.equal(pixel(x,y)[3],0,'Cave, trees, mountains and lake retain their original silhouettes');
 }
});

test('the moon remains visible in the shared world on narrow phones and desktop',async()=>{
 for(const [width,height]of [[320,568],[320,736],[360,736],[390,844],[1440,900],[1920,1080]]){
  const w=refugeWorldLayout(width,height),shape=w.portrait?'portrait':'wide',moon=refugeMoons[shape],x=Math.floor(w.left+moon.x*w.scale),y=Math.floor(w.top+moon.y*w.scale);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><g transform="translate(${w.left},${w.top}) scale(${w.scale})">${skySvg(shape)}</g></svg>`;
  const {data}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true}),p=data.subarray((y*width+x)*4,(y*width+x)*4+4);
  assert.ok(x>moon.radius*w.scale&&x+moon.radius*w.scale<width&&y>0&&y<height,'Moon stays inside the visible crop');assert.ok(p[3]>240&&p[0]>150&&p[1]>150&&p[2]>150,`${width}×${height}: visible moon center`);
 }
});
