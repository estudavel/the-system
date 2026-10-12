import test from 'node:test';
import assert from 'node:assert/strict';
import {refugeWorldLayout,refugeGroundEdge} from '../lib/system/refuge-scene.ts';
import {refugeActivityDestinations,lumosActivities} from '../lib/system/lumos-activities.ts';
import {createLumosJourney,sampleLumosJourney,lumosRestDestination} from '../lib/system/lumos-journey.ts';
import sharp from 'sharp';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {sprite,expand,nodes} from './helpers/companion-sprite.mjs';
import {refugeAssets} from '../lib/system/refuge-assets.ts';

function reactNode(n){
 if(Array.isArray(n))return n.map((child,key)=>React.createElement(React.Fragment,{key},reactNode(child)));
 if(!n||typeof n!=='object')return n;const {ref,children,...props}=n.props;
 return React.createElement(n.type,props,reactNode(children));
}
test('the actual drinking tongue and retracted mouth meet lake pixels rather than the painted bank',async()=>{
 const backgrounds={};for(const shape of ['tall','wide'])backgrounds[shape]=await sharp('public'+refugeAssets[`refuge-illustrated-${shape}`].src).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const tongues=[];
 for(const activitySeconds of [0,.6]){
  const h=sprite(),root=nodes(expand(h.render({grounded:true,activity:'drink',activityAmount:1,activitySeconds,facing:'right'}))).find(n=>n.type==='svg');
  let svg=renderToStaticMarkup(reactNode(root)).replace('<svg ','<svg width="256" height="256" ').replaceAll('var(--primary)','#32d9ec');
  const asset=refugeAssets['lumos-v2-drink'];svg=svg.replaceAll(`href="${asset.src}"`,`href="data:image/png;base64,${(await sharp('public'+asset.src).png().toBuffer()).toString('base64')}"`);
  const {data}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});let xsum=0,ysum=0,count=0;
  for(let y=205;y<(activitySeconds?220:235);y++)for(let x=activitySeconds?185:160;x<(activitySeconds?198:220);x++){
   const i=(y*256+x)*4,[r,g,b,a]=data.subarray(i,i+4);
   const contact=activitySeconds?a>200&&r<110&&g<100&&b<110:a>160&&r>120&&g<160&&r>g*1.3&&r>b*1.1&&b>60;
   if(contact){xsum+=x;ysum+=y;count++;}
  }
  assert.ok(count>=4,'Actual tongue or closed mouth is present');
  const feet=[];
  for(const [left,right]of [[30,65],[130,155]]){
   let bottom=0,foot=[];
   for(let y=205;y<235;y++)for(let x=left;x<right;x++)if(data[(y*256+x)*4+3]>200){if(y>bottom){bottom=y;foot=[];}if(y===bottom)foot.push(x);}
   assert.ok(foot.length,'Actual paw contacts are present');feet.push({x:foot.reduce((sum,x)=>sum+x,0)/foot.length/256,y:(bottom+1)/256});
  }
  tongues.push({x:xsum/count/256,y:ysum/count/256,feet});h.cleanup();
 }
 for(const width of [320,360,390,600,601,1440,1920])for(const height of [568,736,900])for(const tongue of tongues){
  const layout=refugeWorldLayout(width,height),size=layout.actorSize;
  const scene={left:0,top:0,width:layout.width,height:layout.height,portrait:layout.portrait,clip:layout.clip},origin={left:layout.home.x-size/2,top:layout.home.y-size*.875,width:size,height:size},target=refugeActivityDestinations(scene,origin,null,'waiting').drink;
  const x=origin.left+size/2+(tongue.x-.5)*size*target.scale+target.x,y=origin.top+size*.875+(tongue.y-.875)*size*target.scale+target.y;
  const image=backgrounds[layout.portrait?'tall':'wide'],px=Math.round(x/layout.width*image.info.width),py=Math.round(y/layout.height*image.info.height),i=(py*image.info.width+px)*image.info.channels,[r,g,b]=image.data.subarray(i,i+3);
  assert.ok(g>r+12&&b>r-10,`Tongue must meet lake color: ${width}×${height} at ${px},${py} (${r},${g},${b})`);
  for(const foot of tongue.feet){
   const fx=origin.left+size/2+(foot.x-.5)*size*target.scale+target.x,fy=origin.top+size*.875+(foot.y-.875)*size*target.scale+target.y;
   const pixel=(Math.round(fy/layout.height*image.info.height)*image.info.width+Math.round(fx/layout.width*image.info.width))*image.info.channels,[fr,fg,fb]=image.data.subarray(pixel,pixel+3);
   assert.ok(!(fg>fr+12&&fb>fr-10),`Actual paws remain on land: ${width}×${height}`);
  }
 }
});

test('Lumos walks on the bank and drinks at its edge across narrow phones and desktop',()=>{
 for(const width of [320,360,390,600,601,1440,1920])for(const height of [568,736,900]){
  const layout=refugeWorldLayout(width,height),size=layout.actorSize;
  const scene={left:0,top:0,width:layout.width,height:layout.height,portrait:layout.portrait,clip:layout.clip},origin={left:layout.home.x-size/2,top:layout.home.y-size*.875,width:size,height:size};
  const targets=refugeActivityDestinations(scene,origin,null,'waiting');
  for(const spot of ['home','water','stone','gift']){
   const home=lumosRestDestination(scene,origin,spot,'home',targets),plan=createLumosJourney({...home,gait:0},home,targets.drink,'drink',14000,size,0,false,'drink',{terrain:{scene,origin}});
   for(let elapsed=0;elapsed<=plan.duration;elapsed+=40){
    const sample=sampleLumosJourney(plan,elapsed),left=origin.left+size*(1-sample.scale)/2+sample.x;
    assert.ok(left>=layout.clip.left-1&&left+size*sample.scale<=layout.clip.right+1,'The complete actor remains inside the visible crop');
   }
   const drink=targets.drink,nose=lumosActivities.drink.nose;
   const x=origin.left+size/2+((drink.facing==='left'?nose.x:1-nose.x)-.5)*size*drink.scale+drink.x;
   const y=origin.top+size*.875+(nose.y-.875)*size*drink.scale+drink.y;
   assert.ok(Math.abs(x-layout.drink.x)<.01&&Math.abs(y-layout.drink.y)<.01,'The visible mouth meets the near shoreline');
   assert.equal(drink.facing,'right');
   assert.equal(sampleLumosJourney(plan,plan.duration).x,home.x);
  }
 }
});
