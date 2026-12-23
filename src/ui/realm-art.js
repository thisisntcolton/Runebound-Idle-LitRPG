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
