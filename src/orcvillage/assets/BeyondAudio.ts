import type Phaser from 'phaser';
import {regionalMusic,type AmbienceTrack,type MusicTrack} from '../systems/AudioProfile';

const base = import.meta.env.BASE_URL + 'assets/blackroot/beyond/audio/';
const advancedBase = import.meta.env.BASE_URL + 'assets/blackroot/beyond/advanced/';
const finalBase = import.meta.env.BASE_URL + 'assets/blackroot/beyond/audio7/';
const effects = {
 craft:.19,chop:.22,mine:.17,'ui-click':.14,'level-up':.19,discovery:.19,
 'footstep-stone':.085,'footstep-grass':.075,'creature-hurt':.12,
 'fishing-splash':.19,'sword-hit':.18,'sword-swing':.14,
} as const;
const advancedEffects = {'wolf-lunge':.16,'boar-charge':.16,'spider-strike':.14,'guardian-slam':.19} as const;
const finalEffects = {'door-open':.2,'door-close':.17,coin:.17,'quest-complete':.19,recruit:.19,drink:.15,buff:.15} as const;
/** These have no AAC copy yet; browsers without Ogg support stay silent. */
const combatEffects = {'forge-strike':.15,debuff:.14,'ui-error':.09} as const;
const musicTracks = [...new Set(Object.values(regionalMusic)), 'exploration','combat','boss'] as const;
const ambienceTracks: readonly AmbienceTrack[] = ['village-day','village-night','forest-night','forge-room'];
export type AdvancedCombatSound = keyof typeof advancedEffects;
const effectVolumes = {...effects,...advancedEffects,...finalEffects,...combatEffects};
export type BeyondEffect = keyof typeof effectVolumes;
const ambience:Readonly<Record<number,string>> = {3:'meadows',5:'creek',6:'ruins',7:'forest'};
const keyFor = (name:string) => 'beyond-audio-'+name;

export function preloadBeyondAudio(scene:Phaser.Scene) {
 for (const file of [...Object.keys(effects),...Object.values(ambience).map(name=>'ambience-'+name)])
  scene.load.audio(keyFor(file),base+file+'.wav');
 for (const file of Object.keys(advancedEffects)) scene.load.audio(keyFor(file),advancedBase+file+'.wav');
 for (const file of Object.keys(combatEffects)) scene.load.audio(keyFor(file),finalBase+file+'.ogg');
 for (const file of [...musicTracks,...ambienceTracks,...Object.keys(finalEffects)])
  scene.load.audio(keyFor(file),[finalBase+file+'.ogg',finalBase+'aac/'+file+'.m4a']);
}

export function beyondAmbience(scene:Phaser.Scene,region:number) {
 const name=ambience[region];
 const audio:unknown=name&&scene.cache.audio.get(keyFor('ambience-'+name));
 return typeof AudioBuffer!=='undefined'&&audio instanceof AudioBuffer ? audio : undefined;
}

export function beyondScore(scene:Phaser.Scene,track:MusicTrack|AmbienceTrack) {
 const sample:unknown=scene.cache.audio.get(keyFor(track));
 return typeof AudioBuffer!=='undefined'&&sample instanceof AudioBuffer?sample:undefined;
}

export function playBeyondEffect(scene:Phaser.Scene,effect:BeyondEffect) {
 const key=keyFor(effect);
 if (!scene.cache.audio.exists(key)) return false;
 if (document.hidden||scene.sound.mute||scene.sound.volume===0) return true;
 if (scene.sound.locked) return false;
 const playing=scene.sound.getAllPlaying();
 if(playing.length>=6||playing.some(sound=>sound.key===key))return true;
 return scene.sound.play(key,{volume:effectVolumes[effect]});
}
