import {frontierItem} from '../data-frontier';
import {warGearById} from '../data-combat';

// Only existing item IDs and UI resource keys are mapped here. The rest of the pack is a library.
const icons = new Map<string, string>([
  ['wood', 'resources/wood'], ['stone', 'resources/stone'], ['water', 'resources/water-vial'],
  ['berries', 'resources/berries'], ['herbs', 'resources/herbs'], ['pelt', 'resources/hide'],
  ['leather', 'resources/leather'], ['axe', 'weapons-tools/logging-axe'],
  ['pickaxe', 'weapons-tools/mining-pick'], ['fishing-pole', 'weapons-tools/fishing-rod'],
  ['sword', 'weapons-tools/short-sword'], ['battleaxe', 'weapons-tools/battle-axe'],
]);

const frontierIcons: Record<string, readonly string[]> = {
  'resources/oak-wood': ['oak-log'], 'resources/birch-wood': ['birch-log'],
  'resources/cedar-wood': ['cedar-log'], 'resources/wood': ['willow-log', 'pine-log', 'heartwood'],
  'resources/berries': ['blackberry', 'blueberry', 'raspberry', 'elderberry'],
  'resources/herbs': ['wild-mint', 'wildflower', 'yarrow', 'rivercress', 'sage', 'thyme', 'nettle', 'wild-garlic'],
  'resources/mushroom': ['chanterelle', 'morel', 'button-mushroom', 'glowcap'],
  'resources/fiber': ['fiber', 'reeds'], 'resources/honey': ['honey'], 'resources/beeswax': ['beeswax'],
  'resources/copper-ore': ['copper-ore'], 'resources/tin-ore': ['tin-ore'],
  'resources/clay': ['clay'], 'resources/flint': ['flint'], 'resources/coal': ['coal'],
  'resources/resin': ['resin'], 'resources/moss': ['stone-moss'],
  'resources/hide': ['hide'], 'resources/antler': ['antler'], 'resources/bone': ['bone'],
  'resources/feather': ['feather'], 'resources/tooth': ['wolf-fang'],
  'resources/spider-silk': ['spider-silk', 'broodmother-silk'],
  'loot/spider-venom': ['venom-sac'], 'loot/wolf-pelt': ['wolf-pelt', 'fur'],
  'loot/boar-tusk': ['boar-tusk', 'bristleback-tusk'], 'loot/ancient-bone': ['ancient-bone'],
  'loot/scale-plate': ['copperback-scale'], 'loot/goblin-cloth': ['goblin-scrap'],
  'accessories/lucky-coin': ['old-copper-coin'], 'accessories/pouch': ['stolen-coin-purse'],
  'accessories/brooch': ['heartwood-brooch'], 'accessories/pendant': ['white-fang-pendant'],
  'consumables/ration': ['boar-meat'],
  'weapons-tools/hatchet': ['stone-handaxe'], 'weapons-tools/skinning-knife': ['flint-knife'],
  'weapons-tools/spear': ['bone-spear'], 'weapons-tools/short-sword': ['copper-sword'],
  'weapons-tools/long-sword': ['bronze-sword', 'ironwood-sword'],
  'weapons-tools/greatsword': ['ancient-sword', 'sentinel-blade'],
  'armor/fur-cloak': ['fur-mantle'], 'armor/gloves': ['cedar-gloves', 'brood-weave'],
  'armor/boots': ['reed-gaiters'], 'armor/belt': ['creek-tackle', 'amber-belt'],
  'armor/leather-armor': ['bristleback-guard'], 'armor/iron-helm': ['copperback-helm', 'ironwood-helm'],
};

for (const [asset, ids] of Object.entries(frontierIcons)) {
  for (const id of ids) icons.set(frontierItem(id), asset);
}

export function itemArt(id: string): string | undefined {
  const asset = icons.get(id);
  return asset ? `${import.meta.env.BASE_URL}assets/blackroot/beyond/icons/${asset}.png` : undefined;
}

const leatherEquipment = import.meta.glob('./sprites/gear-*.png', {eager: true, query: '?url', import: 'default'}) as Record<string, string>;

export function equipmentArt(id: string): string | undefined {
  const warArt=warGearById.get(id)?.art;
  if(warArt)return `${import.meta.env.BASE_URL}assets/blackroot/beyond/icons/${warArt}.png`;
  return itemArt(id) ?? leatherEquipment[`./sprites/gear-${id}.png`];
}

export const breadArt = `${import.meta.env.BASE_URL}assets/blackroot/beyond/icons/consumables/bread.png`;
export const stewArt = `${import.meta.env.BASE_URL}assets/blackroot/beyond/icons/consumables/stew.png`;
