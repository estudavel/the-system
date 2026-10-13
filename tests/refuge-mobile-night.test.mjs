import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {refugeControlInsets,refugeWorldLayout,refugeGroundEdge} from '../lib/system/refuge-scene.ts';
import {refugeActivityDestinations} from '../lib/system/lumos-activities.ts';
import {createLumosJourney,sampleLumosJourney} from '../lib/system/lumos-journey.ts';
import {refugeNightSkies} from '../lib/system/refuge-night-sky.ts';
import {sprite,expand,nodes} from './helpers/companion-sprite.mjs';
import {skySvg,skySvgs} from './helpers/refuge-sky.mjs';

const sizes=[[320,480,156,190],[320,568,156,172],[355,685,144,172],[360,736,144,172],[390,844,144,172],[601,900,124,128],[1440,900,110,92],[1920,1080,110,92]];
function measuredWorld(width,height,header,footer){
 const row=32,offset=80,box=(top,height)=>({top,bottom:top+height,height});
 const controls={'.refuge-immersive-toolbar':box(offset,header),'.refuge-immersive-dock':box(offset+height-footer,footer),'.companion-stage-keepsakes':box(offset+height-footer-52,row)};
 const element={getBoundingClientRect:()=>({...box(offset,height),width}),querySelector:selector=>controls[selector]?{getBoundingClientRect:()=>controls[selector]}:null};
 return refugeWorldLayout(width,height,refugeControlInsets(element));
}

test('phones center Lumos inside the visible crop and keep her whole body and keepsakes clear of wrapped controls',()=>{
 for(const [width,height,header,footer]of sizes){
  const w=measuredWorld(width,height,header,footer),x=w.left+w.home.x*w.scale,top=w.top+(w.home.y-w.actorSize*.875)*w.scale,bottom=w.top+(w.home.y+w.actorSize*.125)*w.scale;
  if(w.portrait)assert.ok(Math.abs(x-width/2)<.01,`${width}×${height}: initial Lumos center`);
  assert.ok(top>=header+8-.01,`${width}×${height}: clear of the toolbar`);
  assert.ok(bottom<=height-footer-52+.01,`${width}×${height}: clear of the dock and keepsakes`);
  assert.ok(w.keepsakesTop+32<=height-footer-8+.01,'Keepsakes fit before the controls');
  assert.ok(w.home.y>=refugeGroundEdge(w.width,w.height,w.home.x,w.portrait),'The resting paws stay on the bank');
 }
});

test('responsive control insets preserve complete walking, drinking and return paths',()=>{
 for(const [width,height,header,footer]of sizes){
  const w=measuredWorld(width,height,header,footer),size=w.actorSize,scene={left:0,top:0,width:w.width,height:w.height,portrait:w.portrait,clip:w.clip},origin={left:w.home.x-size/2,top:w.home.y-size*.875,width:size,height:size};
  const home={x:0,y:0,scale:1,facing:'left'},target=refugeActivityDestinations(scene,origin,null,'waiting').drink,journey=createLumosJourney({...home,gait:0},home,target,'drink',14000,size,0,false,'drink',{terrain:{scene,origin}});
  for(let t=0;t<=journey.duration;t+=80){const s=sampleLumosJourney(journey,t),left=origin.left+size*(1-s.scale)/2+s.x;assert.ok(left>=w.clip.left-1&&left+size*s.scale<=w.clip.right+1,`${width}×${height}: the travelling body is not cropped`);}
  const last=sampleLumosJourney(journey,journey.duration);assert.equal(last.x,0);assert.equal(last.y,0);
 }
});

test('both actual night sky SVGs are black and starry while rock, pines, mountain and lake pixels remain uncovered',async()=>{
 const probes={portrait:{sky:[[520,120],[550,200],[660,250],[592,131]],foreground:[[430,115],[427,230],[515,250],[719,238],[885,680],[520,900]]},wide:{sky:[[800,25],[850,130],[970,100],[866,100]],foreground:[[430,115],[650,110],[767,140],[990,160],[1340,470],[760,800]]}};
 assert.equal(skySvgs().length,2);
 for(const [shape,points]of Object.entries(probes)){
  const sky=refugeNightSkies[shape],{data}=await sharp(Buffer.from(skySvg(shape))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const pixel=(x,y)=>data.subarray((y*sky.width+x)*4,(y*sky.width+x)*4+4);
  for(const [x,y]of points.sky){const [r,g,b,a]=pixel(x,y);assert.ok(a>240&&r<20&&g<20&&b<25,`${shape}: black sky at ${x},${y}`);}
  for(const [x,y]of points.foreground)assert.equal(pixel(x,y)[3],0,`${shape}: no night overlay on foreground at ${x},${y}`);
  for(const [x,y]of sky.stars){const [r,g,b,a]=pixel(x,y);assert.ok(a>240&&r>25&&g>25&&b>25,`${shape}: visible star at ${x},${y}`);}
 }
});

function reactNode(n){if(Array.isArray(n))return n.map((child,key)=>React.createElement(React.Fragment,{key},reactNode(child)));if(!n||typeof n!=='object')return n;const {ref,children,...props}=n.props;return React.createElement(n.type,props,reactNode(children));}
async function actualSprite(h,props){
 const svg=nodes(expand(h.render(props))).find(n=>n.type==='svg');let text=renderToStaticMarkup(reactNode(svg)).replace('<svg ','<svg width="256" height="256" ').replaceAll('var(--primary)','#32d9ec');
 for(const path of new Set([...text.matchAll(/href="(\/companion\/[^"]+)"/g)].map(m=>m[1])))text=text.replaceAll(`href="${path}"`,`href="data:image/png;base64,${(await sharp('public'+path).png().toBuffer()).toString('base64')}"`);
 return sharp(Buffer.from(text)).ensureAlpha().raw().toBuffer();
}
test('the actual night sprite darkens fur, themed details and sleeping/walking frames without changing alpha or body geometry',async()=>{
 const h=sprite();
 for(const props of [{},{walking:true,gait:.4},{activity:'drink',activityAmount:1},{activity:'nap',activityAmount:1,quiet:true}]){
  const day=await actualSprite(h,{...props,lighting:'day'}),night=await actualSprite(h,{...props,lighting:'night'});let daytime=0,nighttime=0,body=0;
  for(let i=0;i<day.length;i+=4){assert.ok(Math.abs(day[i+3]-night[i+3])<=1,'Ambient light preserves the opaque edges and alpha');if(day[i+3]>240){daytime+=day[i]*.2126+day[i+1]*.7152+day[i+2]*.0722;nighttime+=night[i]*.2126+night[i+1]*.7152+night[i+2]*.0722;body++;}}
  assert.ok(body>5000,'The real whole body is rendered');assert.ok(nighttime/daytime<.48&&nighttime/daytime>.3,'Night adapts the existing creature to the cave lighting');
 }
 h.cleanup();
});
