import { state } from '../core/state.js';
import { heroBust } from './heroart.js';
import { HERO_ARMOR } from '../data/hero-art.js';
// Explicit presentation mappings. Unknown entities retain their original art.
// Artwork never creates an item, changes an ID, or consumes gameplay RNG.
export const ART_ROOT = '/assets/runebound/runtime/';
export const furnitureArt = {
  plain_chair: 'chair', straw_bed: 'bed', stone_hearth: 'hearth',
  tall_shelf: 'bookshelf', quiet_chair: 'chair', long_bench: 'bench',
  guest_bed: 'bed', welcome_mat: 'welcome-mat', window_box: 'flowerpot',
};
export function art(category, file, className = '') {
  return `<img class="rb-art ${className}" src="${ART_ROOT}${category}/${file}.png" alt="" loading="lazy" decoding="async">`;
}
export function furnitureIcon(f) {
  return furnitureArt[f.id] ? art('furniture', furnitureArt[f.id]) : f.icon;
}
export const placeIcons = { home: 'house', square: 'square-market', table: 'long-table', gate: 'gate' };
export function placeIntro(id, name, blurb, sub = '') {
  return `<header class="rb-place-intro"><div class="rb-place-emblem">${art('navigation', placeIcons[id])}</div><div><div class="rb-eyebrow">Hearthwick · ${sub}</div><h1>${name}</h1><p>${blurb}</p></div><button class="btn" data-act="nav" data-view="town">Back to town</button></header>`;
}

export const itemArt = {
  oak_log: 'resources/oak-logs', willow_log: 'resources/willow-logs',
  maple_log: 'resources/maple-logs', yew_log: 'resources/yew-logs', elder_log: 'resources/elderwood-logs',
  copper_ore: 'resources/copper-ore', iron_ore: 'resources/iron-ore',
  bronze_bar: 'resources/bronze-ingot', iron_bar: 'resources/iron-ingot',
  raw_trout: 'resources/raw-fish', trout: 'resources/cooked-fish', bread: 'resources/bread',
  wheat: 'resources/wheat', rune_shard: 'resources/runic-shard',
  herb_sagewort: 'resources/green-herb', herb_mooncap: 'resources/mushroom',
  bronze_weapon: 'gear/bronze-sword', iron_weapon: 'gear/iron-longsword',
  cutpurse_coin: 'resources/gold-coins', pilfered_goods: 'resources/sack',
};
export const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** Painted icon for an item, under ART_ROOT and without its ending, or null. */
export const itemArtPath = item => itemArt[item?.id] || (item?.id?.startsWith('pr_') ? `resources/${item.id}` : HERO_ARMOR[item?.id] ? `gear/armor/${item.id}` : null);
export function itemIcon(item, className = '') {
  const path = itemArtPath(item);
  return path ? art(path.slice(0, path.lastIndexOf('/')), path.slice(path.lastIndexOf('/') + 1), className) : item?.type === 'tome' ? art('gear', 'red-tome', className) : (item?.icon || '');
}
export function itemDescription(item, qty = null) {
  return escapeHtml([item.name, qty !== null ? `Owned: ${qty}` : '',
    ...Object.entries(item.stats || {}).map(([k,v]) => `+${v} ${k.toUpperCase()}`),
    item.heal ? `Heals ${item.heal} HP` : '', item.ward ? `Turns aside ${Math.round(item.ward * 100)}% of heat` : '', item.use || '', `Sell: ${item.sell} gold each`].filter(Boolean).join(' · '));
}
// Empty slots are silhouettes only, not a promise of owned gear.
export const slotArt = { weapon: 'iron-longsword', helmet: 'iron-helm', chest: 'iron-chestplate', boots: 'leather-boots' };
export const monsterArt = { slime: 'slime', boar: 'boar', goblin: 'goblin-scout', wolf: 'wolf', ent: 'treant', skeleton: 'skeleton-warrior', spider: 'spider',
  ...Object.fromEntries(['rat', 'bat', 'orc', 'golem', 'wyvern', 'drake', 'knight', 'repo_clerk', 'repo_bailiff', 'repo_auditor', 'the_vigil'].map(id => [id, id])),
  ...Object.fromEntries(['cinder_mite', 'basalt_shell', 'forge_wraith', 'brass_jackal', 'crucible_warden'].map(id => ['pr_emberforge_' + id, 'pr_' + id.replace('_', '-')])) };

// Portraits for enemies that have no place on the map: rift bosses, the things
// in the Descent, and whatever comes out of an Unstable Rift. Chosen by where
// the fight is and the name it goes by there. They are still pictures.
export const NAMED = {
  dungeon: { 'The Rat King': 'dungeon-boss-the-rat-king', 'The Grave Warden': 'dungeon-boss-the-grave-warden', 'Forgemaster Vulkan': 'dungeon-boss-forgemaster-vulkan', 'The Unwritten': 'dungeon-boss-the-unwritten' },
  descent: { 'The Foreman': 'descent-warden-the-foreman', 'Archivist of Silt': 'descent-warden-archivist-of-silt', 'The Long Auditor': 'descent-warden-the-long-auditor', 'Compression Wyrm': 'descent-warden-compression-wyrm',
    'Orphaned Process': 'descent-denizen-orphaned-process', 'Sump Crawler': 'descent-denizen-sump-crawler', 'Half-Deleted Man': 'descent-denizen-half-deleted-man', 'Stack of Wolves': 'descent-denizen-stack-of-wolves',
    'Cache Revenant': 'descent-denizen-cache-revenant', 'Sediment Golem': 'descent-denizen-sediment-golem', 'Null Weaver': 'descent-denizen-null-weaver', Recursion: 'descent-denizen-recursion' },
  unstable: { 'Spilled Thing': 'unstable-rift-spilled-thing', 'Edge Crawler': 'unstable-rift-edge-crawler', 'Half-Written Hound': 'unstable-rift-half-written-hound', 'Unindexed Horror': 'unstable-rift-unindexed-horror', 'Bleed-Through': 'unstable-rift-bleed-through', 'Torn Sentinel': 'unstable-rift-torn-sentinel' },
};
export function namedPortrait(monster) {
  const where = monster?.id?.startsWith('deep_') ? 'descent' : monster?.id ? null : monster?.boss ? 'dungeon' : 'unstable';
  return NAMED[where]?.[monster.name] || null;
}
export function monsterIcon(monster) {
  // It is wearing your build, so it wears your face.
  if (monster.name === 'The Understudy' && monster.id?.startsWith('deep_')) return `<span class="rb-understudy">${heroBust(state.look, 116)}</span>`;
  const named = namedPortrait(monster);
  if (named) return art('bestiary', 'special/' + named);
  return monsterArt[monster.id] ? art('bestiary', monsterArt[monster.id]) : monster.icon;
}
export const zoneArt = { meadow: 'battle/meadow.png', forest: 'battle/forest.png', caves: 'battle/caves.png', peaks: 'battle/peaks.png', dragonspire: 'battle/dragonspire.png', repo_camp: 'battle/repo_camp.png', emberforge: 'realms/crucible-depths.webp' };
export function locationScene(file, title, subtitle = '') {
  return `<figure class="rb-location-scene"><img class="rb-art" src="${ART_ROOT}${file}" alt="" loading="lazy" decoding="async"><figcaption><div class="rb-eyebrow">${subtitle}</div><h2>${title}</h2></figcaption></figure>`;
}
export const abilityArt = { heavy_blow: 'strike', cleave: 'strike', parry: 'guard', iron_stance: 'guard', second_wind: 'healing', firebomb: 'flame' };
export function abilityIcon(ability) {
  return abilityArt[ability.id] ? art('abilities', abilityArt[ability.id]) : ability.icon;
}
