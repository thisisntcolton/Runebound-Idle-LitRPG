// ============================================================
// THE HERO SHEET — you, what you are wearing, and what you could be
//
// Slots stand round the living hero. Choosing one opens the inspector; it
// never takes anything off. Choosing a replacement tries it on and shows
// the difference first, and nothing changes hands until Equip or Unequip.
// ============================================================
import { state, gearStats, maxHp, playerAccuracy, playerMinHit, playerMaxHit, playerDefenseRating, damageReduction, charLevel, enchantMult } from '../core/state.js';
import { EQUIP_SLOTS, getItem } from '../data/items.js';
import { enchantCost, canEnchant, MAX_ENCHANT } from '../systems/enchant.js';
import { currentClass } from '../systems/classes.js';
import { fmt } from '../core/format.js';
import { art, escapeHtml, itemIcon, slotArt } from './realm-art.js';
import { heroFigure, myKit, unworn } from './living-hero.js';

export const heroUI = { slot: null, trying: null };
const SLOT_NAMES = { weapon: 'Weapon', helmet: 'Helmet', chest: 'Chest', legs: 'Legs', boots: 'Boots', ring: 'Ring', amulet: 'Amulet' };
const LEFT = ['helmet', 'chest', 'legs', 'boots'], RIGHT = ['weapon', 'amulet', 'ring'];

export function openSlot(slot) { if (EQUIP_SLOTS.includes(slot)) { heroUI.slot = slot; heroUI.trying = null; } }
export function closeInspector() { const open = !!heroUI.slot; heroUI.slot = heroUI.trying = null; return open; }
export function tryOn(itemId) {
  const item = getItem(itemId);
  if (item?.type !== 'equipment' || !state.inventory[itemId]) return;
  heroUI.slot = item.slot;
  heroUI.trying = heroUI.trying === itemId || state.equipment[item.slot] === itemId ? null : itemId;
}

const rank = id => state.enchants?.[id] || 0;
const withRank = id => rank(id) ? ` <b class="rb-rank">+${rank(id)}</b>` : '';
/** What an item is worth to you today, enchantment included, exactly as the fight adds it up. */
const worth = id => Object.fromEntries(['atk', 'str', 'def', 'hp'].map(key => [key, id ? Math.floor((getItem(id)?.stats?.[key] || 0) * enchantMult(id)) : 0]));

/** Your numbers as they would be with something else in one slot. Puts everything back. */
function numbersWith(slot, itemId) {
  const worn = state.equipment[slot];
  try {
    state.equipment[slot] = itemId;
    return { 'Top damage': playerMaxHit(), Accuracy: Math.round(playerAccuracy()), 'Defense rating': Math.round(playerDefenseRating()), 'Blows softened': Math.round(damageReduction() * 1000) / 10, 'Maximum health': maxHp() };
  } finally { state.equipment[slot] = worn; }
}

function slotButton(slot) {
  const id = state.equipment[slot], item = id && getItem(id);
  return `<button class="rb-slot ${item ? 'border-' + item.rarity : 'empty'} ${heroUI.slot === slot ? 'chosen' : ''}" data-act="hero-slot" data-slot="${slot}" aria-expanded="${heroUI.slot === slot}" aria-label="${SLOT_NAMES[slot]}: ${item ? escapeHtml(item.name) : 'empty'}">
    <span class="slot-label">${SLOT_NAMES[slot]}</span>
    <span class="inv-icon">${item ? itemIcon(item) : slotArt[slot] ? art('gear', slotArt[slot]) : '<i>◇</i>'}</span>
    <span class="inv-name ${item ? 'rarity-' + item.rarity : ''}">${item ? escapeHtml(item.name) + withRank(id) : 'Empty'}</span></button>`;
}

/** The figure in the middle, wearing whatever is being tried on. */
function figure() {
  const kit = myKit(), trying = heroUI.trying && getItem(heroUI.trying);
  if (trying) kit.equipment = { ...kit.equipment, [trying.slot]: trying.id };
  const byIcon = unworn(kit.equipment);
  return `<div class="rb-armory">
      ${heroFigure(kit, { close: true, attrs: 'data-live id="hero-figure"', label: `${state.look?.name || 'Your hero'}${currentClass() ? ', ' + currentClass().name : ''}` })}
      ${trying ? `<span class="rb-trying">Trying on ${escapeHtml(trying.name)}</span>` : ''}
      ${byIcon.length ? `<div class="rb-by-icon" title="These are equipped. They have not been drawn on a body yet.">${byIcon.map(({ item }) => `<span>${itemIcon(item)}<small>${escapeHtml(item.name)}</small></span>`).join('')}</div>` : ''}
    </div>
    <div class="rb-armory-buttons">
      <button class="btn btn-sm" data-act="hero-show">Show me a swing</button>
      <button class="btn btn-sm" data-act="hero-helmet" aria-pressed="${!!state.settings?.hideHelmet}">${state.settings?.hideHelmet ? 'Show helmet' : 'Hide helmet'}</button>
      <button class="btn btn-sm" data-act="nav" data-view="look">Change appearance</button>
    </div>`;
}

const change = (now, next, unit = '') => {
  const d = Math.round((next - now) * 10) / 10;
  return d === 0 ? '<span class="rb-same">no change</span>' : `<span class="${d > 0 ? 'rb-better' : 'rb-worse'}">${d > 0 ? '▲ +' : '▼ −'}${fmt(Math.abs(d))}${unit}</span>`;
};

function comparison(slot, itemId) {
  const now = numbersWith(slot, state.equipment[slot]), next = numbersWith(slot, itemId), a = worth(state.equipment[slot]), b = worth(itemId);
  const row = (name, from, to, unit = '') => `<tr><th scope="row">${name}</th><td>${fmt(from)}${unit}</td><td>${fmt(to)}${unit}</td><td>${change(from, to, unit)}</td></tr>`;
  return `<table class="rb-compare"><thead><tr><th scope="col"></th><th scope="col">Now</th><th scope="col">With this</th><th scope="col">Difference</th></tr></thead><tbody>
    ${['atk', 'str', 'def', 'hp'].filter(key => a[key] || b[key]).map(key => row(key.toUpperCase(), a[key], b[key])).join('')}
    ${Object.keys(now).filter(key => now[key] !== next[key]).map(key => row(key, now[key], next[key], key === 'Blows softened' ? '%' : '')).join('')}</tbody></table>`;
}

function statsOf(item) {
  const stats = worth(item.id);
  return `<div class="rb-stat-chips">${Object.entries(stats).filter(([, v]) => v).map(([key, v]) => `<span><b>+${fmt(v)}</b> ${key.toUpperCase()}</span>`).join('')}${item.ward ? `<span><b>${Math.round(item.ward * 100)}%</b> heat turned aside</span>` : ''}</div>`;
}

function enchanting(itemId) {
  const cost = enchantCost(itemId);
  if (!cost) return '<p class="muted">Fully enchanted. It hums when nobody is listening.</p>';
  const rune = getItem(cost.rune), ready = canEnchant(itemId);
  return `<div class="rb-enchant"><span>Next rank <b>+${cost.next}</b> of ${MAX_ENCHANT} · stats +${cost.next * 10}%<br><small>${itemIcon(rune)} ${cost.runeQty} ${rune.name} (you have ${fmt(state.inventory[cost.rune] || 0)}) · 🪙 ${fmt(cost.gold)}</small></span>
    <button class="btn btn-sm ${ready ? 'btn-primary' : ''}" data-act="enchant" data-item="${itemId}" ${ready ? '' : 'disabled'}>Enchant</button></div>`;
}

function inspector() {
  const { slot, trying } = heroUI, id = state.equipment[slot], item = id && getItem(id);
  const others = Object.keys(state.inventory).map(getItem).filter(x => x?.type === 'equipment' && x.slot === slot)
    .sort((a, b) => Object.values(worth(b.id)).reduce((n, v) => n + v, 0) - Object.values(worth(a.id)).reduce((n, v) => n + v, 0));
  return `<section class="rb-inspector" id="hero-inspector" aria-label="${SLOT_NAMES[slot]} slot">
    <header><h2>${SLOT_NAMES[slot]}</h2><button class="btn btn-sm" data-act="hero-close" aria-label="Close">✕</button></header>
    ${item ? `<div class="rb-worn border-${item.rarity}"><span class="rb-worn-icon">${itemIcon(item)}</span><div>
        <b class="rarity-${item.rarity}">${escapeHtml(item.name)}${withRank(id)}</b><small>${item.rarity[0].toUpperCase() + item.rarity.slice(1)} · equipped · sells for 🪙 ${fmt(item.sell)}</small>${statsOf(item)}</div></div>
        ${enchanting(id)}<button class="btn btn-block" data-act="hero-unequip" data-slot="${slot}">Unequip ${escapeHtml(item.name)}</button>`
      : `<p class="muted">Nothing here. ${others.length ? 'Pick something below to try it on.' : 'Forge some at the smithy, or take it from something that no longer needs it.'}</p>`}
    ${others.length ? `<h3>In your bags</h3><div class="rb-options">${others.map(x => `<button class="rb-option ${trying === x.id ? 'chosen' : ''} border-${x.rarity}" data-act="hero-try" data-item="${x.id}" aria-pressed="${trying === x.id}">
        <span class="inv-icon">${itemIcon(x)}</span><span><b class="rarity-${x.rarity}">${escapeHtml(x.name)}${withRank(x.id)}</b><small>${Object.entries(worth(x.id)).filter(([, v]) => v).map(([key, v]) => `+${fmt(v)} ${key.toUpperCase()}`).join(' · ')}${state.inventory[x.id] > 1 ? ` · ${fmt(state.inventory[x.id])} owned` : ''}</small></span></button>
        ${trying === x.id ? `<div class="rb-verdict">${comparison(slot, x.id)}<div class="rb-verdict-buttons"><button class="btn btn-primary" data-act="hero-equip" data-item="${x.id}">Equip ${escapeHtml(x.name)}</button><button class="btn" data-act="hero-try" data-item="${x.id}">Keep what I have</button></div></div>` : ''}`).join('')}</div>` : ''}
  </section>`;
}

/** Hero, slots, summary and inspector. Shared by the Character and Equipment pages. */
export function heroStage() {
  const gear = gearStats(), cls = currentClass();
  return `<section class="rb-hero-sheet ${heroUI.slot ? 'inspecting' : ''}" aria-label="Your hero">
    <div class="rb-hero-main">
      <header class="rb-hero-name"><h1>${escapeHtml(state.look?.name || 'Adventurer')}</h1><span>${state.activeTitle ? `<i>“${escapeHtml(state.activeTitle)}”</i> · ` : ''}${cls ? cls.name : 'No path chosen'} · Level ${charLevel()}</span></header>
      <div class="rb-hero-ring"><div class="rb-slots">${LEFT.map(slotButton).join('')}</div><div class="rb-hero-middle">${figure()}</div><div class="rb-slots">${RIGHT.map(slotButton).join('')}</div></div>
      <dl class="rb-hero-sums">
        <div><dt>Damage</dt><dd>${fmt(playerMinHit())}–${fmt(playerMaxHit())}</dd></div><div><dt>Health</dt><dd>${fmt(maxHp())}</dd></div>
        <div><dt>Accuracy</dt><dd>${fmt(Math.round(playerAccuracy()))}</dd></div><div><dt>Defense</dt><dd>${fmt(Math.round(playerDefenseRating()))} <small>${Math.round(damageReduction() * 100)}% softer</small></dd></div>
        <div><dt>From gear</dt><dd><small>ATK +${fmt(gear.atk)} · STR +${fmt(gear.str)} · DEF +${fmt(gear.def)} · HP +${fmt(gear.hp)}</small></dd></div></dl>
    </div>
    ${heroUI.slot ? inspector() : '<p class="rb-hero-hint muted">Choose a slot to see what is in it, enchant it, or compare it with what is in your bags.</p>'}
  </section>`;
}
