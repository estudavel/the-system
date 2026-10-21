import test from 'node:test';
import assert from 'node:assert/strict';
import {companionPerch,companionRestAfter} from '../lib/system/refuge-companion-intentions.ts';
import {refugeWorldLayout} from '../lib/system/refuge-scene.ts';
import {refugeActivityDestinations,refugeWalkingPosition} from '../lib/system/lumos-activities.ts';
import {chooseCompanionHabit,companionHabitSpeaks} from '../lib/system/companion-autonomy.ts';

test('temporary perches remain inside the actual phone and desktop scene and closer to the place just visited',()=>{
 for(const [width,height]of [[320,736],[390,844],[1440,900]]){
  const world=refugeWorldLayout(width,height),scene={left:0,top:0,width:world.width,height:world.height,portrait:world.portrait,clip:world.clip},origin={left:world.home.x-world.actorSize/2,top:world.home.y-world.actorSize*.875,width:world.actorSize,height:world.actorSize};
  const terrain={scene,origin},targets=refugeActivityDestinations(scene,origin,null,'bloom'),home={x:0,y:0,scale:1,facing:'left'};
  for(const place of ['visitor','water','plant','stone']){
   const perch=companionPerch(place,terrain,targets,home);assert.deepEqual(refugeWalkingPosition(perch,terrain),perch);
   const x=origin.left+origin.width/2+perch.x,half=origin.width*perch.scale/2;
   assert.ok(x-half>=scene.clip.left&&x+half<=scene.clip.right);
   if(place==='visitor'){assert.ok(perch.y>home.y);assert.ok(perch.scale>home.scale);}
   if(place==='water'){
    const at=targets.drink.stand??targets.drink;
    assert.ok(Math.hypot(perch.x-at.x,perch.y-at.y)<Math.hypot(home.x-at.x,home.y-at.y));
   }
  }
 }
 assert.equal(companionRestAfter('call',null),'visitor');assert.equal(companionRestAfter('water','visitor'),'water');
 assert.equal(companionRestAfter('sit','water'),'water');assert.equal(companionRestAfter('sleep','plant'),'plant');
});

test('nearby rest is preferred while routine actions stay silent and meaningful speech has a cooldown',()=>{
 const habits=[{scene:'sit',motion:'rest',text:'Pausa.',object:null},{scene:'water',motion:'listen',text:'Água.',object:null},{scene:'plant',motion:'sprout',text:'Flor.',object:null}];
 let ordinary=0,near=0;
 for(let i=0;i<1000;i++){
  ordinary+=chooseCompanionHabit(habits,[],0,'day',()=>i/1000).scene==='sit';
  near+=chooseCompanionHabit(habits,[],0,'day',()=>i/1000,'water').scene==='sit';
 }
 assert.ok(near>ordinary);
 for(const habit of habits)assert.equal(companionHabitSpeaks(habit,999999,-Infinity,()=>0),false);
 const discovery={motion:'listen',text:'Ouvi uma página.',object:null};
 assert.equal(companionHabitSpeaks(discovery,179999,0,()=>0),false);assert.equal(companionHabitSpeaks(discovery,180000,0,()=>0),true);
 assert.equal(companionHabitSpeaks(discovery,180000,0,()=>.9),false);
});
