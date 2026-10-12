import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {refugeProjection,refugeWorldLayout} from '../lib/system/refuge-scene.ts';
import {refugeActivityDestinations} from '../lib/system/lumos-activities.ts';
import {createLumosJourney,sampleLumosJourney} from '../lib/system/lumos-journey.ts';
import {lumosFrame} from '../lib/system/lumos-sequences.ts';
import {refugeAssets} from '../lib/system/refuge-assets.ts';
import {sprite,expand,nodes} from './helpers/companion-sprite.mjs';
function reactNode(n){if(Array.isArray(n))return n.map((child,key)=>React.createElement(React.Fragment,{key},reactNode(child)));if(!n||typeof n!=='object')return n;const {ref,children,...props}=n.props;return React.createElement(n.type,props,reactNode(children));}
const cache=new Map();
async function realFeet(sample){
 const selected=lumosFrame({activity:sample.activity,amount:sample.amount,seconds:sample.seconds,walking:sample.walking,walkingAmount:sample.stride,gait:sample.gait}),key=`${selected.sequence}:${selected.index}:${sample.facing}`;
 if(cache.has(key))return cache.get(key);
 const h=sprite({idleSeconds:sample.seconds}),all=nodes(expand(h.render({grounded:true,activity:sample.activity,activityAmount:sample.amount,activitySeconds:sample.seconds,walking:sample.walking,walkingAmount:sample.stride,gait:sample.gait,facing:sample.facing}))),model=all.find(n=>n.props?.['data-model']==='lumos-whole-body');
 assert.equal(model.props['data-sequence'],selected.sequence);assert.equal(model.props['data-frame'],selected.index);
 const root=all.find(n=>n.type==='svg');root.props.children=root.props.children.filter(n=>n?.props?.className!=='lumos-ground-shadow');
 let svg=renderToStaticMarkup(reactNode(root)).replace('<svg ','<svg width="256" height="256" ').replaceAll('var(--primary)','#32d9ec');
 for(const path of new Set([...svg.matchAll(/href="(\/companion\/[^"]+)"/g)].map(m=>m[1])))svg=svg.replaceAll(`href="${path}"`,`href="data:image/png;base64,${(await sharp('public'+path).png().toBuffer()).toString('base64')}"`);
 const {data}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true}),feet=[];
 const regions=selected.sequence==='drink'&&selected.index>=5?[[85,145],[150,230]]:[[35,85],[85,145],[150,230]];
 for(const [left,right] of regions){let bottom=0,xs=[];for(let y=207;y<230;y++)for(let px=left;px<right;px++){const x=sample.facing==='right'?255-px:px;if(data[(y*256+x)*4+3]>200){if(y>bottom){bottom=y;xs=[];}if(y===bottom)xs.push(x);}}if(xs.length)feet.push({x:xs.reduce((a,b)=>a+b)/xs.length/256,y:(bottom+1)/256});}
 assert.ok(feet.length>=2,'Actual solid paw edges are visible');h.cleanup();cache.set(key,feet);return feet;
}
test('the background and all physical objects preserve a single scale through narrow, wide and focus-sized scenes',()=>{
 for(const width of [320,390,601,900,1440,1920])for(const height of [390,568,736,900,1200]){
  const p=refugeProjection(width,height),w=refugeWorldLayout(width,height);
  assert.equal(p.width/p.height,p.portrait?2/3:3/2);assert.ok(p.width*p.scale>=width-1&&p.height*p.scale>=height-1);
  assert.ok(w.home.x-w.actorSize/2>=p.clip.left&&w.home.x+w.actorSize/2<=p.clip.right);
  assert.ok(w.home.y-w.actorSize*.875>=p.clip.top&&w.home.y+w.actorSize*.125<=p.clip.bottom,'The complete actor fits short focus screens vertically');
  for(const x of [w.plantEntrance,w.plantNook,w.plantLake,w.discoveryLeft,w.discoveryRight])assert.ok(x>=p.clip.left+60&&x<=p.clip.right-60,'Clickable objects stay in the visible crop');
 }
});
test('actual paw pixels stay on earth during arrival, bending, lapping, rising, return and interruption',async()=>{
 const backgrounds={};for(const shape of ['tall','wide'])backgrounds[shape]=await sharp('public'+refugeAssets[`refuge-illustrated-${shape}`].src).removeAlpha().raw().toBuffer({resolveWithObject:true});
 for(const [width,height]of [[320,736],[390,844],[601,900],[1440,900],[1920,1080]]){
  const w=refugeWorldLayout(width,height),size=w.actorSize,scene={left:0,top:0,width:w.width,height:w.height,portrait:w.portrait,clip:w.clip},origin={left:w.home.x-size/2,top:w.home.y-size*.875,width:size,height:size},terrain={scene,origin},home={x:0,y:0,scale:1,facing:'left'},targets=refugeActivityDestinations(scene,origin,null,'waiting'),plan=createLumosJourney({...home,gait:0},home,targets.drink,'drink',14000,size,0,false,'drink',{terrain});
  const checks=[];for(let elapsed=0;elapsed<=plan.duration;elapsed+=160)checks.push(sampleLumosJourney(plan,elapsed));
  for(const elapsed of [plan.approach-1,plan.approach,plan.approach+plan.settle,plan.duration-plan.returnDuration,plan.duration])checks.push(sampleLumosJourney(plan,elapsed));
  const interrupted=sampleLumosJourney(plan,plan.approach+plan.settle*.6),recovery=createLumosJourney(interrupted,home,home,null,0,size,interrupted.amount,false,'drink',{terrain});for(let t=0;t<=recovery.duration;t+=160)checks.push(sampleLumosJourney(recovery,t));
  for(const sample of checks){
   const image=backgrounds[w.portrait?'tall':'wide'];for(const foot of await realFeet(sample)){
    const x=origin.left+size/2+(foot.x-.5)*size*sample.scale+sample.x,y=origin.top+size*.875+(foot.y-.875)*size*sample.scale+sample.y,px=Math.round(x/w.width*image.info.width),py=Math.round(y/w.height*image.info.height),i=(py*image.info.width+px)*image.info.channels,[r,g,b]=image.data.subarray(i,i+3);
    assert.ok(!(g>r+12&&b>r-10),`Actual foot on water: ${width}×${height}, ${sample.phase}, ${sample.amount}, ${px},${py}: ${r},${g},${b}`);
   }
  }
  assert.ok(targets.drink.stand.x!==targets.drink.x||targets.drink.stand.y!==targets.drink.y,'Standing and drinking positions are distinct');
 }
});
test('flower locations and growth stages, sitting and sleep keep the real support on dry ground',async()=>{
 const backgrounds={};for(const shape of ['tall','wide'])backgrounds[shape]=await sharp('public'+refugeAssets[`refuge-illustrated-${shape}`].src).removeAlpha().raw().toBuffer({resolveWithObject:true});
 for(const [width,height]of [[320,736],[390,844],[1440,900]]){
  const w=refugeWorldLayout(width,height),size=w.actorSize,scene={left:0,top:0,width:w.width,height:w.height,portrait:w.portrait,clip:w.clip},origin={left:w.home.x-size/2,top:w.home.y-size*.875,width:size,height:size},terrain={scene,origin},home={x:0,y:0,scale:1,facing:'left'},image=backgrounds[w.portrait?'tall':'wide'];
  const goals=[];
  for(const location of ['Entrance','Nook','Lake'])for(const stage of ['planted','sprout','leaves','bud','bloom']){
   const pw=w.portrait?128:160,ph=pw*(['bud','bloom'].includes(stage)?610:512)/768,groundY=w.height*(w.portrait?(location==='Lake'?.62:.66):(location==='Lake'?.68:.72)),plant={left:w[`plant${location}`]-pw/2,top:groundY-ph,width:pw,height:ph};
   goals.push({activity:'sniff',target:refugeActivityDestinations(scene,origin,plant,stage).sniff});
  }
  goals.push({activity:'sit',target:home},{activity:'nap',target:home});
  for(const {activity,target}of goals){
   const plan=createLumosJourney({...home,gait:0},home,target,activity,14000,size,0,false,activity,{terrain}),times=[plan.approach-1,plan.duration];for(let t=0;t<=plan.duration;t+=200)times.push(t);for(let t=0;t<=plan.settle;t+=50)times.push(plan.approach+t);
   for(const t of times){const sample=sampleLumosJourney(plan,t);for(const foot of await realFeet(sample)){
    const x=origin.left+size/2+(foot.x-.5)*size*sample.scale+sample.x,y=origin.top+size*.875+(foot.y-.875)*size*sample.scale+sample.y,i=(Math.round(y/w.height*image.info.height)*image.info.width+Math.round(x/w.width*image.info.width))*image.info.channels,[r,g,b]=image.data.subarray(i,i+3);
    assert.ok(!(g>r+12&&b>r-10),`${activity} support touches water in ${width}px at ${sample.phase}`);
   }}
  }
 }
});
