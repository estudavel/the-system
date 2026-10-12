export const refugeSoundLayers=['wind','waterfall','lake'] as const;
export type RefugeSoundLayer=typeof refugeSoundLayers[number];
export type RefugeSoundMix={volume:number;layers:Record<RefugeSoundLayer,{enabled:boolean;volume:number}>};
export const refugeSoundStorageKey='estudavel:refuge-sounds:v2';
export const refugeLegacyVolumeKey='estudavel:refuge-volume:v1';
export function defaultRefugeSoundMix():RefugeSoundMix{
 return {volume:25,layers:{wind:{enabled:false,volume:50},waterfall:{enabled:false,volume:55},lake:{enabled:false,volume:65}}};
}
const bounded=(value:number)=>Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
/** A wider audible range than linear amplitude, with an exact mute at zero. */
export const refugeSoundLevel=(volume:number)=>Math.pow(bounded(volume)/100,1.5)*.45;
/** Device settings only. Restoring a selection never starts playback. */
export function readRefugeSoundMix(saved:string|null,legacyVolume:string|null=null):RefugeSoundMix{
 const mix=defaultRefugeSoundMix();
 if(legacyVolume!==null&&legacyVolume.trim()!==''&&Number.isFinite(Number(legacyVolume)))mix.volume=bounded(Number(legacyVolume));
 try{
  const value=saved?JSON.parse(saved):null;
  if(!value||typeof value!=='object'||Array.isArray(value))return mix;
  if(typeof value.volume==='number'&&Number.isFinite(value.volume))mix.volume=bounded(value.volume);
  for(const layer of refugeSoundLayers){
   const setting=value.layers?.[layer];
   if(typeof setting?.enabled==='boolean')mix.layers[layer].enabled=setting.enabled;
   if(typeof setting?.volume==='number'&&Number.isFinite(setting.volume))mix.layers[layer].volume=bounded(setting.volume);
  }
 }catch{}
 return mix;
}

/** Original stereo textures, generated locally; each layer has a distinct spectrum. */
export function refugeSoundSamples(layer:RefugeSoundLayer,sampleRate=22050,seconds=16,random:()=>number=Math.random){
 const length=Math.round(sampleRate*seconds),channels=[new Float32Array(length),new Float32Array(length)];
 for(let channel=0;channel<2;channel++){
  let slow=0,water=0;
  for(let i=0;i<length;i++){
   const t=i/sampleRate,white=random()*2-1;
   slow=slow*.985+white*.015;water=water*(layer==='lake'?.95:.87)+white*(layer==='lake'?.05:.13);
   let value=layer==='wind'?slow*1.7*(.75+.25*Math.sin(2*Math.PI*t/8+channel*.3)):
    layer==='waterfall'?(water*.85+white*.055)*(1+.08*Math.sin(2*Math.PI*t/16+channel)):
    water*.9*(.55+.45*(.5+.5*Math.sin(2*Math.PI*t/4+channel*.4)));
   if(layer==='lake')for(const at of [2.7,7.9,13.1]){
    const age=t-at-channel*.009;
    if(age>=0&&age<.55)value+=Math.sin(2*Math.PI*(470*age+620*age*age))*Math.exp(-age*16)*.045;
   }
   const edge=Math.min(1,i/(sampleRate*.025),(length-1-i)/(sampleRate*.025));
   channels[channel][i]=Math.max(-.8,Math.min(.8,value))*edge;
  }
  // Match the three textures before their individual volume controls. Quiet
  // wind/lake samples otherwise disappear underneath the rushing waterfall.
  const samples=channels[channel],rms=Math.sqrt(samples.reduce((sum,value)=>sum+value*value,0)/length),gain=rms>0?.28/rms:0;
  for(let i=0;i<length;i++)samples[i]=Math.max(-.78,Math.min(.78,samples[i]*gain));
 }
 return channels;
}

export type RefugeAmbience={resume:()=>Promise<void>;suspend:()=>Promise<void>;setMix:(mix:RefugeSoundMix,focused:boolean)=>void;dispose:()=>void};
/** Create only during a user gesture. Independent gains prevent one switch from muting another layer. */
export function createRefugeAmbience():RefugeAmbience{
 const Audio=window.AudioContext??(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
 if(!Audio)throw new Error('Audio unavailable');
 const context=new Audio({latencyHint:'playback'});
 try{
  const mix=context.createGain(),output=context.createGain();
  mix.connect(output);output.connect(context.destination);output.gain.value=0;
  const sources:AudioBufferSourceNode[]=[],gains={} as Record<RefugeSoundLayer,GainNode>;
  for(const layer of refugeSoundLayers){
   const source=context.createBufferSource(),samples=refugeSoundSamples(layer),buffer=context.createBuffer(2,samples[0].length,22050);
   samples.forEach((data,i)=>buffer.getChannelData(i).set(data));source.buffer=buffer;source.loop=true;
   const low=context.createBiquadFilter(),high=context.createBiquadFilter(),gain=context.createGain();
   low.type='lowpass';low.frequency.value=layer==='wind'?450:layer==='waterfall'?2600:850;low.Q.value=.45;
   high.type='highpass';high.frequency.value=layer==='wind'?35:layer==='waterfall'?80:45;high.Q.value=.45;
   gain.gain.value=0;source.connect(low);low.connect(high);high.connect(gain);gain.connect(mix);
   gains[layer]=gain;sources.push(source);
  }
  // Shared short cave echo follows the selected layers, including their volumes.
  const echo=context.createConvolver(),wet=context.createGain(),impulse=context.createBuffer(2,Math.round(context.sampleRate*1.1),context.sampleRate);
  for(let channel=0;channel<2;channel++){
   const data=impulse.getChannelData(channel);
   for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,3)*.25;
  }
  echo.buffer=impulse;wet.gain.value=.12;mix.connect(echo);echo.connect(wet);wet.connect(output);
  sources.forEach(source=>source.start());
  let closed=false,wantsSound=false,settings=defaultRefugeSoundMix(),focused=false;
  const targets=new Map<AudioParam,number>();
  const fade=(param:AudioParam,value:number)=>{
   if(targets.get(param)===value)return;targets.set(param,value);
   const now=context.currentTime;
   if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now);
   else{const current=param.value;param.cancelScheduledValues(now);param.setValueAtTime(current,now);}
   // Cancel stale ramps during a drag; zero is reached fully within 80 ms.
   param.linearRampToValueAtTime(value,now+.08);
  };
  const apply=()=>{
   if(closed)return;
   fade(output.gain,wantsSound?bounded(settings.volume)/100*.6*(focused?.65:1):0);
   for(const layer of refugeSoundLayers){const setting=settings.layers[layer];fade(gains[layer].gain,setting.enabled?refugeSoundLevel(setting.volume):0);}
  };
  return {
   async resume(){if(closed)return;wantsSound=true;await context.resume();if(closed)return;if(!wantsSound){await context.suspend();return;}if(context.state!=='running')throw new Error('Audio interrupted');apply();},
   async suspend(){if(closed)return;wantsSound=false;apply();await context.suspend();if(wantsSound&&!closed){await context.resume();apply();}},
   setMix(next,inFocus){settings=next;focused=inFocus;apply();},
   dispose(){if(closed)return;closed=true;wantsSound=false;output.gain.cancelScheduledValues(context.currentTime);output.gain.value=0;for(const source of sources){source.stop();source.disconnect();}void context.close().catch(()=>{});},
  };
 }catch(error){void context.close().catch(()=>{});throw error;}
}
