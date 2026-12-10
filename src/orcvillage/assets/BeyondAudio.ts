import type Phaser from 'phaser';

const base = import.meta.env.BASE_URL + 'assets/blackroot/beyond/audio/';
const advancedBase = import.meta.env.BASE_URL + 'assets/blackroot/beyond/advanced/';
const effects = {
 craft:.19,chop:.22,mine:.17,'ui-click':.14,'level-up':.19,discovery:.19,
 'footstep-stone':.085,'footstep-grass':.075,'creature-hurt':.12,
 'fishing-splash':.19,'sword-hit':.18,'sword-swing':.14,
} as const;
const advancedEffects = {'wolf-lunge':.16,'boar-charge':.16,'spider-strike':.14,'guardian-slam':.19} as const;
export type AdvancedCombatSound = keyof typeof advancedEffects;
const effectVolumes = {...effects,...advancedEffects};
export type BeyondEffect = keyof typeof effectVolumes;
const ambience:Readonly<Record<number,string>> = {3:'meadows',5:'creek',6:'ruins',7:'forest'};
const keyFor = (name:string) => 'beyond-audio-'+name;

export function preloadBeyondAudio(scene:Phaser.Scene) {
 for (const file of [...Object.keys(effects),...Object.values(ambience).map(name=>'ambience-'+name)])
  scene.load.audio(keyFor(file),base+file+'.wav');
 for (const file of Object.keys(advancedEffects)) scene.load.audio(keyFor(file),advancedBase+file+'.wav');
}

export function beyondAmbience(scene:Phaser.Scene,region:number) {
 const name=ambience[region];
 const audio:unknown=name&&scene.cache.audio.get(keyFor('ambience-'+name));
 return typeof AudioBuffer!=='undefined'&&audio instanceof AudioBuffer ? audio : undefined;
}

export function playBeyondEffect(scene:Phaser.Scene,effect:BeyondEffect) {
 const key=keyFor(effect);
 if (scene.sound.locked||!scene.cache.audio.exists(key)) return false;
 return scene.sound.play(key,{volume:effectVolumes[effect]});
}
