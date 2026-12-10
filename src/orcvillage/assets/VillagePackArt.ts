import Phaser from 'phaser';
import type {Building} from '../systems/Economy';

const base = import.meta.env.BASE_URL + 'assets/blackroot/beyond/buildings/';
export const villagePackKey = (name: string) => 'beyond-building-' + name;

// The threshold of the illustrated doorway sits directly above the existing approach.
export const reviewedExteriors: Partial<Record<Building, {id: string; doorX: number; scale: number}>> = {
 hall: {id: 'town-hall', doorX: 76, scale: .42},
 quarry: {id: 'quarry-office', doorX: 38, scale: .43},
 farm: {id: 'farmstead', doorX: 87, scale: .34},
};

const reviewed = [
 ...Object.values(reviewedExteriors).flatMap(({id}) => [`${id}-roof`, `${id}-wall`]),
 'barrel-pair',
];
const furnishings = ['bed','bookcase','table','banner','map','rug','floor-wood','floor-stone'];

export function preloadVillagePackArt(scene: Phaser.Scene) {
 for (const name of reviewed) scene.load.image(villagePackKey(name), base + `reviewed/${name}.png`);
 for (const name of furnishings) scene.load.image(villagePackKey(name), base + name + '.png');
}

export function setVillagePackFiltering(scene: Phaser.Scene) {
 for (const name of [...reviewed, ...furnishings]) {
  const key = villagePackKey(name);
  if (scene.textures.exists(key)) scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
 }
}
