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
  bronze_weapon: 'gear/bronze-sword', bronze_helmet: 'gear/bronze-helm',
  iron_weapon: 'gear/iron-longsword', iron_helmet: 'gear/iron-helm', iron_chest: 'gear/iron-chestplate',
  pr_emberforge_cinder_iron: 'resources/pr_emberforge_cinder_iron', pr_emberforge_smelter_flux: 'resources/pr_emberforge_smelter_flux',
  pr_emberforge_ember_steel: 'resources/pr_emberforge_ember_steel', pr_bridge_caravan_frame: 'resources/pr_bridge_caravan_frame',
  cutpurse_coin: 'resources/gold-coins', pilfered_goods: 'resources/sack',
};
export const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function itemIcon(item, className = '') {
  const path = itemArt[item?.id];
  return path ? art(...path.split('/'), className) : item?.type === 'tome' ? art('gear', 'red-tome', className) : (item?.icon || '');
}
export function itemDescription(item, qty = null) {
  return escapeHtml([item.name, qty !== null ? `Owned: ${qty}` : '',
    ...Object.entries(item.stats || {}).map(([k,v]) => `+${v} ${k.toUpperCase()}`),
    item.heal ? `Heals ${item.heal} HP` : '', `Sell: ${item.sell} gold each`].filter(Boolean).join(' · '));
}
// Empty slots are silhouettes only, not a promise of owned gear.
export const slotArt = { weapon: 'iron-longsword', helmet: 'iron-helm', chest: 'iron-chestplate', boots: 'leather-boots' };
export const monsterArt = { slime: 'slime', boar: 'boar', goblin: 'goblin-scout', wolf: 'wolf', ent: 'treant', skeleton: 'skeleton-warrior', spider: 'spider' };
export function monsterIcon(monster) {
  return monsterArt[monster.id] ? art('bestiary', monsterArt[monster.id]) : monster.icon;
}
export const zoneArt = { meadow: 'sunlit-meadow', forest: 'gloomroot-forest' };
export function locationScene(file, title, subtitle = '') {
  return `<figure class="rb-location-scene">${art('locations', file)}<figcaption><div class="rb-eyebrow">${subtitle}</div><h2>${title}</h2></figcaption></figure>`;
}
export const abilityArt = { heavy_blow: 'strike', cleave: 'strike', parry: 'guard', iron_stance: 'guard', second_wind: 'healing', firebomb: 'flame' };
export function abilityIcon(ability) {
  return abilityArt[ability.id] ? art('abilities', abilityArt[ability.id]) : ability.icon;
}
