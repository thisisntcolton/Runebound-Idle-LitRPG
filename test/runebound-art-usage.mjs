// Explicit shipping inventory; candidate artwork stays in the original ZIP.
import { furnitureArt, itemArt, slotArt, monsterArt, zoneArt, abilityArt } from '../src/ui/realm-art.js';
import { TRAINABLE_SKILLS } from '../src/data/skills.js';
const category = (name, files) => files.map(file => `${name}/${file}.png`);
export const usedArt = new Set([
  ...Object.values(itemArt).map(path => `${path}.png`),
  ...category('furniture', [...Object.values(furnitureArt), 'nest-egg']),
  ...category('gear', [...Object.values(slotArt), 'red-tome', 'quest-scroll']),
  ...category('bestiary', Object.values(monsterArt)),
  ...category('locations', [...Object.values(zoneArt), 'mystic-rift', 'the-road', 'hearthwick-town-map']),
  ...category('abilities', [...Object.values(abilityArt), 'rune-burst']),
  ...category('skills', [...TRAINABLE_SKILLS, 'beastmaster-path', 'talents', 'ascension']),
  ...category('navigation', ['town-map','hero-sheet','codex','combat','journal','house','square-market','long-table','gate','achievements','inventory','settings']),
  ...category('rewards', ['runebound-emblem','sword-champion','master-craftsman','guild-laurel','rift-conqueror','realm-explorer','rune-sigil']),
  'controls/slot-stone.png', 'frames/stone-outer-frame.png',
  ...category('textures', ['walnut-texture','parchment-texture','slate-texture']),
]);
