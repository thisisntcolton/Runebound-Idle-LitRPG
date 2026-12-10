import type {MusicTrack} from './AudioProfile';

type Voice={track:MusicTrack;source:AudioBufferSourceNode;gain:GainNode};

/** Keeps one score and one fading predecessor on the music bus. */
export class MusicMix {
 private active?:Voice;
 private fading?:{voice:Voice;endsAt:number};

 constructor(private context:AudioContext,private output:AudioNode,private sample:(track:MusicTrack)=>AudioBuffer|undefined){}

 update(track:MusicTrack){
  if(this.context.state!=='running')return;
  const ctx=this.context,now=ctx.currentTime,fade=1.25;
  if(this.fading&&now>=this.fading.endsAt)this.retire(this.fading.voice);
  if(this.active?.track===track)return;
  const resume=this.fading?.voice.track===track?this.fading.voice:undefined;
  const buffer=resume?.source.buffer??this.sample(track);
  if(!buffer)return;
  if(this.fading){
   if(!resume)this.retire(this.fading.voice);
   this.fading=undefined;
  }
  const previous=this.active;
  if(previous){
   this.fade(previous,0,now,fade);
   this.fading={voice:previous,endsAt:now+fade};
  }
  if(resume){
   this.fade(resume,1,now,fade);
   this.active=resume;
   return;
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  const voice={track,source,gain};
  source.buffer=buffer;source.loop=true;
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(1,now+fade);
  source.connect(gain).connect(this.output);
  this.active=voice;
  source.start();
 }

 private fade(voice:Voice,to:number,now:number,duration:number){
  const gain=voice.gain.gain,value=gain.value;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(value,now);
  gain.linearRampToValueAtTime(to,now+duration);
 }

 private retire(voice:Voice){
  voice.source.stop();voice.source.disconnect();voice.gain.disconnect();
  if(this.fading?.voice===voice)this.fading=undefined;
 }
}
