// Explicit shipping inventory; candidate artwork stays in the original ZIP.
import { furnitureArt, itemArt, slotArt, monsterArt, zoneArt, abilityArt, NAMED } from '../src/ui/realm-art.js';
import { TRAINABLE_SKILLS } from '../src/data/skills.js';
import { battleActors, battleStages } from '../src/data/battle-art.js';
import { ITEMS } from '../src/data/items.js';
import { EMBERFORGE_PEOPLE, EMBERFORGE_SITES, EMBERFORGE_ACHIEVEMENTS } from '../src/data/emberforge.js';
import { OUTPOSTS, PORTAL_TIERS, ROAD } from '../src/data/realms.js';
import { HERO_ARMOR, HERO_SHEETS } from '../src/data/hero-art.js';
import { DOMINION_CIVIC, GREAT_WORKS, MISSIONS } from '../src/data/dominion.js';
const category = (name, files) => files.map(file => `${name}/${file}.png`);
export const usedArt = new Set([
  ...Object.values(itemArt).map(path => `${path}.png`),
  ...category('furniture', [...Object.values(furnitureArt), 'nest-egg']),
  ...category('gear', [...Object.values(slotArt), 'red-tome', 'quest-scroll']),
  ...category('bestiary', Object.values(monsterArt)),
  ...Object.values(zoneArt), ...Object.values(battleStages), ...Object.values(battleActors).map(a => a.sheet),
  ...category('bestiary/special', Object.values(NAMED).flatMap(o => Object.values(o))),
  ...category('resources', Object.keys(ITEMS).filter(id => id.startsWith('pr_'))),
  ...category('rewards', EMBERFORGE_ACHIEVEMENTS.map(a => a.id)),
  ...category('realms', [...new Set([...PORTAL_TIERS.map(t => t.look), ROAD.look])].map(l => 'portal_' + l)),
  ...category('realms', ['portal-vfx', 'ui-emblems', 'modular-props', 'warden-trophy', ...OUTPOSTS.emberforge.levels.map(l => 'outpost_' + l.art), ...Object.values(EMBERFORGE_PEOPLE).map(p => 'npc_' + p.art)]),
  ...EMBERFORGE_SITES.map(s => `realms/${s.scene}.webp`), 'realms/world-atlas.webp', 'realms/regional-fx.webp', 'locations/old-hearthwick.webp', 'locations/merchant-quarter.webp',
  ...category('buildings', ['buildings-legacy', 'pr_town_hall', 'pr_warehouse', 'pr_warehouse_advanced']),
  ...category('locations', ['mystic-rift', 'the-road', 'hearthwick-town-map']),
  ...category('abilities', [...Object.values(abilityArt), 'rune-burst']),
  ...category('skills', [...TRAINABLE_SKILLS, 'beastmaster-path', 'talents', 'ascension']),
  ...category('navigation', ['town-map','hero-sheet','codex','combat','journal','house','square-market','long-table','gate','achievements','inventory','settings']),
  ...category('rewards', ['runebound-emblem','sword-champion','master-craftsman','guild-laurel','rift-conqueror','realm-explorer','rune-sigil']),
  // The Age of Dominion: the hero in armour, the newer buildings, the newer districts.
  ...Object.values(HERO_SHEETS).map(s => s[0]), ...category('gear/armor', Object.keys(HERO_ARMOR)),
  ...category('buildings', [...Object.values(DOMINION_CIVIC), ...GREAT_WORKS].map(b => b.art[0]).filter(Boolean)), ...MISSIONS.map(m => m.scene),
  'locations/craftsmens-ward.webp', 'locations/arcane-district.webp',
  'controls/slot-stone.png', 'frames/stone-outer-frame.png',
  ...category('textures', ['walnut-texture','parchment-texture','slate-texture']),
]);
