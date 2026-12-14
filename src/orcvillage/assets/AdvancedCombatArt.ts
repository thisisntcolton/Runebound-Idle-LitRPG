import Phaser from 'phaser';
import type {AdvancedCombatSound} from './BeyondAudio';

const base = import.meta.env.BASE_URL + 'assets/blackroot/beyond/advanced/';
const key = (name: string) => 'beyond-advanced-' + name;
const archer = 'wilds.creature.goblin-archer';
const wolf = 'wilds.creature.forest-wolf';
const archerSheet = 'goblin-archer', wolfSheet = 'forest-wolf-combat', boarSheet = 'wild-boar-walk';

const actorAnimations = [
 [archerSheet, 'idle', [0], 1, -1],
 [archerSheet, 'walk', [0, 1], 6, -1],
 [archerSheet, 'attack', [2], 1, 0],
 [wolfSheet, 'contact', [0, 1], 12, 0],
 [wolfSheet, 'hurt', [2], 7, 0],
 [wolfSheet, 'death', [2, 3], 7, 0],
 [boarSheet, 'walk', [0, 1, 2, 3], 7, -1],
] as const;

const effects = {
 impact: {scale: .48, origin: .82, alpha: .72},
 slash: {scale: .58, origin: .76, alpha: .78},
 dust: {scale: .68, origin: .92, alpha: .72},
 rocks: {scale: .72, origin: .92, alpha: .75},
} as const;

export type AdvancedCombatEffect = keyof typeof effects;
export const frontierContactCues: Readonly<Partial<Record<string, {
 sound?: AdvancedCombatSound; ground?: AdvancedCombatEffect; hit?: AdvancedCombatEffect;
}>>> = {
 [wolf]: {sound: 'wolf-lunge'},
 'wilds.creature.wild-boar': {sound: 'boar-charge', ground: 'dust'},
 'wilds.creature.bristleback': {sound: 'boar-charge', ground: 'dust'},
 'wilds.creature.cave-spider': {sound: 'spider-strike', hit: 'slash'},
 'wilds.creature.giant-forest-spider': {sound: 'spider-strike', hit: 'slash'},
 'wilds.creature.broodmother': {sound: 'spider-strike', hit: 'slash'},
 'wilds.creature.copperback': {sound: 'guardian-slam', ground: 'rocks'},
 'wilds.creature.forgotten-sentinel': {hit: 'slash'},
 [archer]: {hit: 'impact'},
};

export function preloadAdvancedCombatArt(scene: Phaser.Scene) {
 const cell = {frameWidth: 64, frameHeight: 64};
 for (const sheet of [archerSheet, wolfSheet]) scene.load.spritesheet(key(sheet), base + `reviewed/${sheet}.png`, cell);
 scene.load.spritesheet(key(boarSheet), base + boarSheet + '.png', cell);
 for (const effect of Object.keys(effects)) scene.load.spritesheet(key(effect), base + `vfx-${effect}.png`, cell);
}

export function createAdvancedCombatAnimations(scene: Phaser.Scene) {
 for (const [sheet, pose, frames, frameRate, repeat] of actorAnimations) {
  const texture = key(sheet), animation = `${texture}-${pose}`;
  if (!scene.textures.exists(texture) || scene.anims.exists(animation)) continue;
  scene.textures.get(texture).setFilter(Phaser.Textures.FilterMode.NEAREST);
  scene.anims.create({key: animation, frames: scene.anims.generateFrameNumbers(texture, {frames: [...frames]}), frameRate, repeat});
 }
 for (const effect of Object.keys(effects)) {
  const texture = key(effect);
  if (!scene.textures.exists(texture) || scene.anims.exists(texture)) continue;
  scene.textures.get(texture).setFilter(Phaser.Textures.FilterMode.NEAREST);
  scene.anims.create({key: texture, frames: scene.anims.generateFrameNumbers(texture, {start: 0, end: 5}), frameRate: 12});
 }
}

export function advancedCreatureArt(scene: Phaser.Scene, id: string) {
 const texture = key(archerSheet);
 if (id === archer && scene.anims.exists(texture + '-idle')) return {texture, scale: .7, originY: 54 / 64};
 if (id === 'wilds.creature.wild-boar' && scene.anims.exists(key(boarSheet) + '-walk')){
  return {texture:key(boarSheet),scale:.56,originY:60/64};
 }
}

export function spawnAdvancedCombatEffect(scene: Phaser.Scene, effect: AdvancedCombatEffect, x: number, y: number, flip = false) {
 const animation = key(effect);
 if (!scene.anims.exists(animation)) return;
 const style = effects[effect];
 const sprite = scene.add.sprite(x, y, animation, 0).setOrigin(.5, style.origin)
  .setDepth(y + 2).setScale(style.scale).setAlpha(style.alpha).setFlipX(flip);
 sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sprite.destroy());
 return sprite.play(animation);
}
