export interface EnvironmentalSound {
 buffer:AudioBuffer;
 x:number;
 y:number;
 radius:number;
 volume:number;
}
type Listener={x:number;y:number};
type SpatialVoice={site:EnvironmentalSound;source:AudioBufferSourceNode;gain:GainNode;pan?:StereoPannerNode};

export function environmentalMix(site:Pick<EnvironmentalSound,'x'|'y'|'radius'|'volume'>,listener:Listener) {
 const offsetX=site.x-listener.x,offsetY=site.y-listener.y;
 const distance=Math.hypot(offsetX,offsetY)/site.radius;
 return {
  gain:site.volume*Math.max(0,1-distance)**2,
  pan:Math.max(-1,Math.min(1,offsetX/site.radius)),
 };
}

/** Mixes regional loops over the procedural bed using the existing ambience settings. */
export class AmbientAudio {
 private context?:AudioContext; private output?:GainNode; private voices:AudioNode[]=[];
 private spatialRegion?:number; private spatialVoices:SpatialVoice[]=[]; private spatialUpdateAt=0;
 private profile=''; private volume=.15; private muted=false; private controls?:HTMLElement;
 constructor(private readonly sampleForRegion?:(region:number)=>AudioBuffer|undefined,
  private readonly soundsForRegion?:(region:number)=>EnvironmentalSound[]){
  try { const s=JSON.parse(localStorage.getItem('blackroot-ambience')||'{}'); if(typeof s.volume==='number'&&Number.isFinite(s.volume))this.volume=Math.max(0,Math.min(1,s.volume));this.muted=s.muted===true; } catch {}
  const tools=document.querySelector('.orc-tools'); if(!tools)return;
  const controls=document.createElement('div'); controls.setAttribute('aria-label','Ambient sound settings');
  const label=document.createElement('label');label.textContent='Ambience volume ';const range=document.createElement('input');range.type='range';range.min='0';range.max='1';range.step='.05';range.value=String(this.volume);label.append(range);
  const muteLabel=document.createElement('label');const mute=document.createElement('input');mute.type='checkbox';mute.checked=this.muted;muteLabel.append(mute,document.createTextNode(' Mute ambience'));controls.append(label,muteLabel);tools.append(controls);this.controls=controls;
  range.addEventListener('input',()=>{this.volume=Number(range.value);this.save();this.setVolume();});mute.addEventListener('change',()=>{this.muted=mute.checked;this.save();this.setVolume();});
 }
 private save(){try{localStorage.setItem('blackroot-ambience',JSON.stringify({volume:this.volume,muted:this.muted}));}catch{}}
 private setVolume(){if(this.output&&this.context)this.output.gain.setTargetAtTime(this.muted?0:this.volume,this.context.currentTime,.15);}
 start(){if(this.context){if(this.context.state==='suspended')void this.context.resume().catch(()=>{});return;}try{this.context=new AudioContext();this.output=this.context.createGain();this.output.gain.value=this.muted?0:this.volume;this.output.connect(this.context.destination);if(this.context.state==='suspended')void this.context.resume().catch(()=>{});}catch{this.context=undefined;}}
 update(region:number,night:boolean,nearFire:boolean,listener?:Listener){
  if(this.context?.state!=='running'||!this.output)return;
  if(listener)this.updateSpatial(region,listener,this.context,this.output);
  const kind=region===10?'swamp':region===6?'cave':region===4||region===9?'village':region===5?'river':'forest';
  const sample=this.sampleForRegion?.(region);
  const profile=`${sample?region:kind}:${night}:${nearFire}`;if(profile===this.profile)return;this.profile=profile;
  const ctx=this.context,now=ctx.currentTime;for(const n of this.voices){if(n instanceof GainNode){n.gain.cancelScheduledValues(now);n.gain.setTargetAtTime(0,now,.8);}else if(n instanceof AudioBufferSourceNode||n instanceof OscillatorNode){try{n.stop(now+4);}catch{}}}this.voices=[];
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const layer=(frequency:number,gain:number,type:BiquadFilterType)=>{const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;const filter=ctx.createBiquadFilter();filter.type=type;filter.frequency.value=frequency;const g=ctx.createGain();g.gain.setValueAtTime(0,now);g.gain.setTargetAtTime(gain,now,.8);source.connect(filter).connect(g).connect(this.output!);source.start();this.voices.push(source,g);};
  layer(kind==='river'?650:kind==='cave'?190:kind==='swamp'?430:300,kind==='river'?.24:.12,'lowpass');
  if(sample){
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=sample;source.loop=true;
   gain.gain.setValueAtTime(0,now);gain.gain.setTargetAtTime(.48,now,.8);
   source.connect(gain).connect(this.output);source.start();this.voices.push(source,gain);
  }
  if(nearFire)layer(1600,.035,'highpass');
  // Soft tonal wildlife and distant activity, modulated continuously rather than scheduled timers.
  const osc=ctx.createOscillator(), tremolo=ctx.createOscillator(),depth=ctx.createGain(),g=ctx.createGain();osc.type='sine';osc.frequency.value=night?1250:kind==='swamp'?1800:kind==='village'?230:2200;tremolo.frequency.value=night?4:kind==='village'?1.5:3;depth.gain.value=.012;g.gain.value=.012;tremolo.connect(depth).connect(g.gain);osc.connect(g).connect(this.output);osc.start();tremolo.start();this.voices.push(g,osc,tremolo);
 }
 private updateSpatial(region:number,listener:Listener,ctx:AudioContext,output:GainNode){
  const now=ctx.currentTime;
  if(this.spatialRegion!==region){
   for(const {source,gain} of this.spatialVoices){
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,.09);
    source.stop(now+.4);
   }
   this.spatialRegion=region;
   this.spatialVoices=(this.soundsForRegion?.(region)??[]).map(site=>{
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    const pan=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():undefined;
    source.buffer=site.buffer;source.loop=true;gain.gain.value=0;
    source.connect(gain);
    if(pan)gain.connect(pan).connect(output);else gain.connect(output);
    source.onended=()=>{source.disconnect();gain.disconnect();pan?.disconnect();};
    source.start();
    return {site,source,gain,pan};
   });
   this.spatialUpdateAt=0;
  }
  if(now<this.spatialUpdateAt||!this.spatialVoices.length)return;
  this.spatialUpdateAt=now+.075;
  for(const {site,gain,pan} of this.spatialVoices){
   const mix=environmentalMix(site,listener);
   gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(mix.gain,now,.08);
   if(pan){pan.pan.cancelScheduledValues(now);pan.pan.setTargetAtTime(mix.pan,now,.08);}
  }
 }
 destroy(){this.controls?.remove();if(this.context)void this.context.close();}
}
