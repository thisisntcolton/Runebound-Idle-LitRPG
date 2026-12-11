import type Phaser from 'phaser';
import {ambienceFor,type AmbienceTrack,type MusicTrack} from './AudioProfile';
import {MusicMix} from './MusicMix';

export interface EnvironmentalSound {
 buffer:AudioBuffer;
 x:number;
 y:number;
 radius:number;
 volume:number;
}
type Listener={x:number;y:number};
type SpatialVoice={source:AudioBufferSourceNode;gain:GainNode;pan?:StereoPannerNode};
type SpatialEmitter={site:EnvironmentalSound;voice?:SpatialVoice;quietSince?:number};
const spatialFadeSeconds=.4;

export function environmentalMix(site:Pick<EnvironmentalSound,'x'|'y'|'radius'|'volume'>,listener:Listener) {
 const offsetX=site.x-listener.x,offsetY=site.y-listener.y;
 const distance=Math.hypot(offsetX,offsetY)/site.radius;
 return {
  gain:site.volume*Math.max(0,1-distance)**2,
  pan:Math.max(-1,Math.min(1,offsetX/site.radius)),
 };
}

type Channel={volume:number;muted:boolean};

function readChannel(raw:Partial<Channel>|undefined,volume:number):Channel{
 return {volume:typeof raw?.volume==='number'&&Number.isFinite(raw.volume)?Math.max(0,Math.min(1,raw.volume)):volume,muted:raw?.muted===true};
}

/** Owns the score and ambience buses. Phaser's existing manager is the effects bus. */
export class AmbientAudio {
 private context?:AudioContext; private output?:GainNode; private voices:AudioNode[]=[];
 private musicOutput?:GainNode; private music?:MusicMix; private fireGain?:GainNode; private nearFire=false;
 private spatialRegion?:number; private spatialEmitters:SpatialEmitter[]=[]; private spatialUpdateAt=0;
 private profile=''; private controls?:HTMLElement; private pageActive=true;
 private ambienceSettings=readChannel(undefined,.15);
 private musicSettings=readChannel(undefined,.20);
 private effectSettings=readChannel(undefined,1);
 constructor(private readonly effects:Phaser.Sound.BaseSoundManager,
  private readonly sampleForRegion:(region:number)=>AudioBuffer|undefined,
  private readonly soundsForRegion:(region:number)=>EnvironmentalSound[],
  private readonly scoreFor:(track:MusicTrack|AmbienceTrack)=>AudioBuffer|undefined){
  try{this.ambienceSettings=readChannel(JSON.parse(localStorage.getItem('blackroot-ambience')??'null'),.15);}catch{}
  try{
   const saved=JSON.parse(localStorage.getItem('blackroot-audio')??'{}');
   this.musicSettings=readChannel(saved?.music,.20);
   this.effectSettings=readChannel(saved?.effects,1);
  }catch{}
  this.setVolume();
  document.addEventListener('visibilitychange',this.syncVisibility);
  window.addEventListener('pagehide',this.hidePage);
  window.addEventListener('pageshow',this.showPage);
  const tools=document.querySelector('.orc-tools');if(!tools)return;
  const controls=document.createElement('fieldset');controls.className='orc-audio-settings';
  const heading=document.createElement('legend');heading.textContent='Audio';controls.append(heading);
  for(const [name,channel] of [['Music',this.musicSettings],['Ambience',this.ambienceSettings],['Sound effects',this.effectSettings]] as const){
   const label=document.createElement('label');label.textContent=name+' volume';
   const range=document.createElement('input');range.type='range';range.min='0';range.max='1';range.step='.05';range.value=String(channel.volume);label.append(range);
   const muteLabel=document.createElement('label');const mute=document.createElement('input');mute.type='checkbox';mute.checked=channel.muted;
   muteLabel.append(mute,document.createTextNode(' Mute '+name.toLowerCase()));controls.append(label,muteLabel);
   range.addEventListener('input',()=>{channel.volume=Number(range.value);this.save();this.setVolume();});
   mute.addEventListener('change',()=>{channel.muted=mute.checked;this.save();this.setVolume();});
  }
  tools.append(controls);this.controls=controls;
 }
 private save(){
  try{
   localStorage.setItem('blackroot-ambience',JSON.stringify(this.ambienceSettings));
   localStorage.setItem('blackroot-audio',JSON.stringify({music:this.musicSettings,effects:this.effectSettings}));
  }catch{}
 }
 private setVolume(){
  this.effects.volume=this.effectSettings.volume;
  this.effects.mute=this.effectSettings.muted;
  if(!this.context)return;
  for(const [bus,settings] of [[this.output,this.ambienceSettings],[this.musicOutput,this.musicSettings]] as const){
   if(!bus)continue;
   const now=this.context.currentTime;
   bus.gain.cancelScheduledValues(now);
   bus.gain.setTargetAtTime(settings.muted?0:settings.volume,now,.075);
  }
 }
 private hidePage=(event:PageTransitionEvent)=>{if(event instanceof PageTransitionEvent){this.pageActive=false;this.syncVisibility();}};
 private showPage=()=>{this.pageActive=true;this.syncVisibility();};
 private syncVisibility=()=>{
  if(!this.pageActive||document.hidden){
   this.effects.stopAll();
   if(this.context)void this.context.suspend().catch(()=>{});
  }else if(this.context)void this.context.resume().catch(()=>{});
 };
 start(){
  if(!this.pageActive||document.hidden)return;
  if(this.context){if(this.context.state!=='running')this.syncVisibility();return;}
  try{
   const ctx=new AudioContext();this.context=ctx;
   this.output=ctx.createGain();this.output.gain.value=this.ambienceSettings.muted?0:this.ambienceSettings.volume;this.output.connect(ctx.destination);
   this.musicOutput=ctx.createGain();this.musicOutput.gain.value=this.musicSettings.muted?0:this.musicSettings.volume;this.musicOutput.connect(ctx.destination);
   this.music=new MusicMix(ctx,this.musicOutput,this.scoreFor);
   if(ctx.state!=='running')this.syncVisibility();
  }catch{this.context=undefined;}
 }
 updateMusic(track:MusicTrack){if(this.pageActive&&!document.hidden)this.music?.update(track);}
 update(region:number,night:boolean,nearFire:boolean,listener:Listener,inForge=false){
  if(!this.pageActive||document.hidden||this.context?.state!=='running'||!this.output)return;
  this.updateSpatial(region,listener,this.context,this.output);
  const ctx=this.context,now=ctx.currentTime;
  if(this.nearFire!==nearFire){
   this.nearFire=nearFire;
   this.fireGain?.gain.setTargetAtTime(nearFire?.035:0,now,.23);
  }
  const kind=region===10?'swamp':region===6?'cave':region===4||region===9?'village':region===5?'river':'forest';
  const track=ambienceFor(region,night,inForge);
  const sample=(track?this.scoreFor(track):undefined)??this.sampleForRegion(region);
  const profile=`${region}:${night}:${track??kind}`;if(profile===this.profile)return;this.profile=profile;
  for(const n of this.voices){if(n instanceof GainNode){n.gain.cancelScheduledValues(now);n.gain.setTargetAtTime(0,now,.24);}else if(n instanceof AudioBufferSourceNode||n instanceof OscillatorNode){n.stop(now+1.2);}}this.voices=[];
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const layer=(frequency:number,gain:number,type:BiquadFilterType)=>{const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;const filter=ctx.createBiquadFilter();filter.type=type;filter.frequency.value=frequency;const g=ctx.createGain();g.gain.setValueAtTime(0,now);g.gain.setTargetAtTime(gain,now,.45);source.connect(filter).connect(g).connect(this.output!);source.onended=()=>{source.disconnect();filter.disconnect();g.disconnect();};source.start();this.voices.push(source,g);return g;};
  layer(kind==='river'?650:kind==='cave'?190:kind==='swamp'?430:300,kind==='river'?.24:.12,'lowpass');
  if(sample){
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=sample;source.loop=true;
   gain.gain.setValueAtTime(0,now);gain.gain.setTargetAtTime(.48,now,.8);
   source.connect(gain).connect(this.output);source.onended=()=>{source.disconnect();gain.disconnect();};source.start();this.voices.push(source,gain);
  }
  this.fireGain=layer(1600,nearFire?.035:0,'highpass');
  // Keep the low daytime village tone. Recorded ambience and the noise bed
  // supply the wilderness and nighttime sound without a continuous high note.
  if(kind==='village'&&!night){
   const osc=ctx.createOscillator(),tremolo=ctx.createOscillator(),depth=ctx.createGain(),g=ctx.createGain();
   osc.frequency.value=230;tremolo.frequency.value=1.5;depth.gain.value=.012;g.gain.value=.012;
   tremolo.connect(depth).connect(g.gain);osc.connect(g).connect(this.output);
   osc.onended=()=>{osc.disconnect();tremolo.disconnect();depth.disconnect();g.disconnect();};
   osc.start();tremolo.start();this.voices.push(g,osc,tremolo);
  }
 }
 private updateSpatial(region:number,listener:Listener,ctx:AudioContext,output:GainNode){
  const now=ctx.currentTime;
  if(this.spatialRegion!==region){
   for(const emitter of this.spatialEmitters){
    if(!emitter.voice)continue;
    const {source,gain}=emitter.voice;
    gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.09);
    source.stop(now+spatialFadeSeconds);
   }
   this.spatialRegion=region;
   this.spatialEmitters=this.soundsForRegion(region).map(site=>({site}));
   this.spatialUpdateAt=0;
  }
  if(now<this.spatialUpdateAt||!this.spatialEmitters.length)return;
  this.spatialUpdateAt=now+.075;
  for(const emitter of this.spatialEmitters){
   const mix=environmentalMix(emitter.site,listener);
   if(mix.gain>0){
    emitter.quietSince=undefined;
    emitter.voice??=this.startSpatial(emitter.site,mix.pan,ctx,output);
   }else if(emitter.voice){
    emitter.quietSince??=now;
    if(now-emitter.quietSince>=spatialFadeSeconds){
     emitter.voice.source.stop();
     emitter.voice=undefined;
    }
   }
   if(!emitter.voice)continue;
   const {gain,pan}=emitter.voice;
   gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(mix.gain,now,.08);
   if(pan){pan.pan.cancelScheduledValues(now);pan.pan.setTargetAtTime(mix.pan,now,.08);}
  }
 }
 private startSpatial(site:EnvironmentalSound,initialPan:number,ctx:AudioContext,output:GainNode):SpatialVoice{
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  const pan=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():undefined;
  source.buffer=site.buffer;source.loop=true;gain.gain.value=0;
  source.connect(gain);
  if(pan){pan.pan.value=initialPan;gain.connect(pan).connect(output);}
  else gain.connect(output);
  source.onended=()=>{source.disconnect();gain.disconnect();pan?.disconnect();};
  source.start();
  return {source,gain,pan};
 }
 destroy(){
  document.removeEventListener('visibilitychange',this.syncVisibility);
  window.removeEventListener('pagehide',this.hidePage);
  window.removeEventListener('pageshow',this.showPage);
  this.controls?.remove();this.effects.stopAll();
  if(this.context)void this.context.close().catch(()=>{});
 }
}
