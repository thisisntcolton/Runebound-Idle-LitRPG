// ============================================================
// PIECES THE DOMINION SCREENS SHARE — pictures cut from the building
// sheets, prices against what the town can reach, people, countdowns
//
// Drawing only. Buttons are data-act names handled in ui/dominion.js.
// ============================================================
import { state } from '../core/state.js';
import { getItem } from '../data/items.js';
import { getBuilding } from '../data/town.js';
import { fmt, fmtDuration } from '../core/format.js';
import { onHand } from '../systems/stores.js';
import { activeRealmQuests } from '../systems/quests.js';
import { ART_ROOT, itemIcon } from './realm-art.js';
import { realmQuestCard } from './realm-parts.js';

// sheet: columns, rows
const SHEETS = { 'buildings-expansion-a': [3, 3], 'buildings-expansion-b': [3, 2], 'building-variations': [3, 2], props: [4, 3] };
export const PROP = { wall: ['props', 6], scaffold: ['props', 9], timber: ['props', 11] };
const file = sheet => sheet === 'props' ? 'realms/modular-props.png' : `buildings/${sheet}.png`;

/** CSS that shows one cell of a sheet. */
export function cellStyle([sheet, cell]) {
  const [cols, rows] = SHEETS[sheet], pct = (n, of) => of > 1 ? n / (of - 1) * 100 : 0;
  return `background-image:url(${ART_ROOT}${file(sheet)});background-size:${cols * 100}% ${rows * 100}%;background-position:${pct(cell % cols, cols)}% ${pct(Math.floor(cell / cols), rows)}%`;
}
export const cell = (at, cls = '') => `<span class="dom-cell ${cls}" style="${cellStyle(at)}" aria-hidden="true"></span>`;
/** The same cell, inside another drawing. */
export function cellSvg([sheet, n], w, h) {
  const [cols, rows] = SHEETS[sheet], size = Math.min(w, h);
  return `<svg x="${(w - size) / 2}" y="${h - size}" width="${size}" height="${size}" viewBox="${n % cols} ${Math.floor(n / cols)} 1 1"><image href="${ART_ROOT}${file(sheet)}" width="${cols}" height="${rows}" preserveAspectRatio="none"/></svg>`;
}
export const buildingCell = (id, cls = '') => getBuilding(id)?.art ? cell(getBuilding(id).art, cls) : '';

export const header = (title, text, art = '') => `<div class="panel-header dom-header">${art}<div><div class="panel-title">${title}</div><div class="panel-subtitle">${text}</div></div></div>`;

/** A price, with what bags and, with a Caravan Depot, the Warehouse hold beside each part. */
export function price({ gold = 0, items = {} }) {
  const part = (ok, text) => `<span class="rb-good ${ok ? '' : 'short'}">${text}</span>`;
  return [gold ? part(state.gold >= gold, `🪙 ${fmt(gold)}`) : '', ...Object.entries(items).map(([id, n]) => part(onHand(id) >= n, `${itemIcon(getItem(id))} ${fmt(n)} ${getItem(id).name} <small>(you have ${fmt(onHand(id))})</small>`))].join(' ');
}
export const goods = pile => Object.entries(pile || {}).filter(([id, n]) => getItem(id) && n).map(([id, n]) => `<span class="rb-good">${itemIcon(getItem(id))} ${fmt(n < 10 ? Math.round(n * 10) / 10 : Math.round(n))} ${getItem(id).name}</span>`).join(' ');
export const wait = ms => fmtDuration(Math.max(0, Math.ceil(ms / 1000)));
/** Counts down by itself between redraws. */
export const until = at => `<span data-until="${at}">${wait(at - Date.now())}</span>`;
export const bar = (pct, label, live = '') => `<div class="action-bar-outer" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(pct * 100)}"><div class="action-bar-inner" ${live} style="width:${pct * 100}%"></div></div>`;
export const button = (act, text, data = {}, { off = false, main = false, pressed = null, cls = '' } = {}) =>
  `<button class="btn btn-sm ${main ? 'btn-primary' : ''} ${cls}" data-act="${act}" ${Object.entries(data).map(([k, v]) => `data-${k}="${v}"`).join(' ')} ${pressed === null ? '' : `aria-pressed="${pressed}"`} ${off ? 'disabled' : ''}>${text}</button>`;
export const tile = (label, value, tone = '') => `<div class="dom-tile ${tone}"><dt>${label}</dt><dd>${value}</dd></div>`;

export function questsFor(...views) {
  const list = activeRealmQuests().filter(q => views.includes(q.view));
  return list.length ? `<div class="rb-quest-grid">${list.map(q => realmQuestCard(q, { link: false })).join('')}</div>` : '';
}
/** What stands on a page that needs something built first. */
export const needsBuilding = (id, text) => `<div class="card dom-needs">${buildingCell(id, 'large') || `<img class="rb-civic-art" src="${ART_ROOT}buildings/${id}.png" alt="">`}<div><div class="card-title">${getBuilding(id).name}</div><div class="card-sub">${text}</div>
  ${button('dom-ground', 'Go to its ground', { building: id }, { main: true })}</div></div>`;
