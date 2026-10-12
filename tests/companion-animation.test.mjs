import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {sprite,expand,nodes} from './helpers/companion-sprite.mjs';
import {refugeAssets} from '../lib/system/refuge-assets.ts';
import {lumosSequences,lumosAsset,lumosFrame} from '../lib/system/lumos-sequences.ts';
import sharp from 'sharp';

test('all poses render one entire connected illustration, never separately assembled limbs or eye patches',()=>{
 const h=sprite();
 for(const props of [{pose:'idle'},{pose:'curious'},{pose:'sleeping'},{pose:'celebrating'},...['sit','sniff','drink','nap'].flatMap(activity=>[0,.5,1].map(activityAmount=>({activity,activityAmount}))),{walking:true,gait:.3},{stretchAmount:1}]){
  const n=h.render({...props,label:'Companheira'}),all=nodes(expand(n));
  assert.equal(n.props.role,'img');assert.equal(n.props['aria-label'],'Companheira');
  assert.equal(all.find(x=>x.props?.className==='companion-puppet').props['aria-hidden'],'true');
  assert.equal(all.filter(x=>x.props?.['data-part']==='complete').length,1);assert.equal(all.filter(x=>x.type==='image').length,1);
  assert.equal(all.filter(x=>x.props?.['data-joint']).length,0);assert.equal(all.filter(x=>x.type==='mask').length,0,'No mismatched head/eye reveal remains');
  const image=all.find(x=>x.type==='image'),model=all.find(x=>x.props?.['data-model']==='lumos-whole-body');
  assert.equal(image.props.href,refugeAssets[lumosAsset(model.props['data-sequence'])].src);
 }
 h.cleanup();
});

test('native complete atlases decode with transparency and every frame fits the source and actor',async()=>{
 for(const [sequence,atlas] of Object.entries(lumosSequences)){
  const asset=refugeAssets[lumosAsset(sequence)],{data,info}=await sharp('public'+asset.fallback).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,atlas.width);assert.equal(info.height,atlas.height);assert.equal(atlas.frames.length,12);
  let clear=false,opaque=false;for(let i=3;i<data.length;i+=4){if(data[i]===0)clear=true;if(data[i]>220)opaque=true;}assert.ok(clear&&opaque,sequence);
  const scale=atlas.frames[0].drawWidth/atlas.frames[0].width;
  for(const f of atlas.frames){
   assert.ok(f.x>=0&&f.y>=0&&f.x+f.width<=atlas.width&&f.y+f.height<=atlas.height);
   assert.ok(f.drawX>0&&f.drawY>0&&f.drawX+f.drawWidth<256&&f.drawY+f.drawHeight<256,`${sequence} full outline stays inside actor`);
   assert.ok(Math.abs(f.drawWidth/f.width-scale)<.0001&&Math.abs(f.drawHeight/f.height-scale)<.0001,'One common scale; heads never inflate when a pose gets shorter');
   assert.ok(Math.abs(f.drawY+(f.baseline-f.y)*scale-224)<.001,'Ground contact remains fixed');
  }
 }
});

test('whole-body expression loops return to origin and quiet/reduced preferences stop CSS motion',()=>{
 const css=createRequire(import.meta.url)('postcss').parse(readFileSync('app/globals.css','utf8'));let loops=0,quiet=false,preference=false,os=false;
 css.walkAtRules('keyframes',rule=>{if(!rule.params.startsWith('lumos-whole-'))return;const values=new Map();rule.each(frame=>frame.walkDecls(decl=>{assert.equal(decl.prop,'transform');assert.ok(!decl.value.includes('scale'),'Never squash the complete illustration');for(const p of frame.selector.split(','))values.set(parseFloat(p),decl.value);}));assert.equal(values.get(0),values.get(100));loops++;});
 css.walkRules(rule=>rule.walkDecls(d=>{if(d.prop!=='animation'||d.value!=='none'||!d.important)return;if(rule.selector==='.companion-sprite.is-quiet *')quiet=true;if(rule.selector==='[data-motion="false"] .companion-sprite *')preference=true;if(rule.parent.type==='atrule'&&rule.parent.params==='(prefers-reduced-motion:reduce)'&&rule.selector.includes('.companion-sprite'))os=true;}));
 assert.equal(loops,5);assert.ok(quiet&&preference&&os);
});

test('sprite pauses out of view and hidden tabs and removes observers on exit',()=>{
 const h=sprite();assert.equal(h.render().props['data-motion-visible'],true);assert.equal(h.intersect(false).props['data-motion-visible'],false);assert.equal(h.hide(true).props['data-motion-visible'],false);assert.equal(h.intersect(true).props['data-motion-visible'],false);assert.equal(h.hide(false).props['data-motion-visible'],true);
 assert.ok(h.render({quiet:true}).props.className.includes('is-quiet'));const {observer,events}=h.cleanup();assert.ok(observer.disconnected);assert.equal(events.size,0);
});

test('affection uses a native closed expression and repeats restart the complete-body gesture',()=>{
 const h=sprite({idleSeconds:1});let clip;
 for(const motionId of [1,2,3]){
  const all=nodes(expand(h.render({motion:'pet-left',motionId}))),body=all.find(n=>n.props?.className==='lumos-full-body'),model=all.find(n=>n.props?.['data-model']==='lumos-whole-body');
  assert.equal(body.key,motionId);assert.equal(model.props['data-frame'],6);const id=all.find(n=>n.type==='clipPath').props.id;clip??=id;assert.equal(id,clip);
 }
 h.cleanup();
});

test('loading an action keeps the complete neutral creature visible while missing base art shows one placeholder',()=>{
 const loading=sprite({actionReady:false});const all=nodes(expand(loading.render({activity:'nap',activityAmount:1})));
 assert.equal(all.filter(n=>n.type==='image').length,1);assert.equal(all.find(n=>n.type==='image').props.href,refugeAssets['lumos-v2-idle'].src);loading.cleanup();
 const failed=sprite({actionReady:false,actionFailed:true}),fallback=failed.render({activity:'nap',activityAmount:1});
 assert.equal(fallback.props['aria-busy'],false,'A failed action keeps the neutral creature without announcing endless loading');
 assert.equal(nodes(expand(fallback)).filter(n=>n.type==='image').length,1);failed.cleanup();
 const h=sprite({imagesReady:false});for(const props of [{},{pose:'sleeping'},{activity:'sniff',activityAmount:1}]){const tree=nodes(expand(h.render(props)));assert.ok(!tree.some(n=>n.type==='image'));assert.ok(tree.some(n=>n.props?.className==='lumos-art-placeholder'));}h.cleanup();
});

test('the native frame sampler follows distance, reverses complete actions, and never samples an invalid frame',()=>{
 for(const gait of [-1,0,.12,.7,1,27.35])assert.deepEqual(lumosFrame({walking:true,gait}).index,lumosFrame({walking:true,gait:gait+1}).index);
 for(const activity of ['sit','sniff','drink','nap']){
  const forward=Array.from({length:101},(_,i)=>lumosFrame({activity,amount:i/100,quiet:true}));
  assert.equal(forward[0].sequence,'idle');assert.equal(forward.at(-1).index,11);
  for(let i=1;i<forward.length;i++)assert.ok(forward[i].index>=forward[i-1].index&&forward[i].index-forward[i-1].index<=1);
 }
 assert.equal(lumosFrame({quiet:true,seconds:5}).index,0);assert.equal(lumosFrame({activity:'nap',amount:1,quiet:true}).index,11);
 assert.equal(lumosFrame({walking:false,walkingAmount:0,gait:.7}).index,0);
 assert.equal(lumosFrame({walking:true,walkingAmount:.01,gait:.7}).index,lumosFrame({walking:true,walkingAmount:1,gait:.7}).index,'Braking must not rewind a moving paw cycle');
 for(const activity of ['sniff','drink']){
  const cycle=activity==='drink'?1.2:3.2;
  assert.equal(lumosFrame({activity,amount:1,seconds:0}).index,11);
  assert.equal(lumosFrame({activity,amount:1,seconds:cycle/2}).index,10);
  assert.equal(lumosFrame({activity,amount:1,seconds:cycle}).index,11);
  assert.equal(lumosFrame({activity,amount:1,seconds:cycle/2,quiet:true}).index,11);
 }
});
