// ============================================================
// PIECES THE REALM SCREENS SHARE — quest cards, costs, effects, the door
//
// Drawing only. Buttons are data-act names handled in render.js.
// ============================================================
import { state } from '../core/state.js';
import { getItem } from '../data/items.js';
import { questProgress, stepProgress, activeRealmQuests } from '../systems/quests.js';
import { door, handover, here } from '../systems/portals.js';
import { HOME, getRealm } from '../data/realms.js';
import { fmt, fmtDuration } from '../core/format.js';
import { ART_ROOT, art, itemIcon, escapeHtml } from './realm-art.js';

/** What is open on the realm screens. This device only, never saved. */
export const realmUI = { site: 'foundry', realm: 'emberforge', said: null, more: false };

export const goodsLine = goods => Object.entries(goods || {}).map(([id, n]) => {
  const it = getItem(id);
  return it ? `<span class="rb-good">${itemIcon(it)} ${fmt(n)} ${it.name}</span>` : '';
}).join(' ');

/** A price, with what you hold beside each part. */
export function priceLine(price) {
  const part = (ok, text) => `<span class="rb-good ${ok ? '' : 'short'}">${text}</span>`;
  return [price.gold ? part(state.gold >= price.gold, `🪙 ${fmt(price.gold)}`) : '',
    ...Object.entries(price.items || {}).map(([id, n]) => part((state.inventory[id] || 0) >= n, `${itemIcon(getItem(id))} ${fmt(n)} ${getItem(id).name} <small>(you have ${fmt(state.inventory[id] || 0)})</small>`))].join(' ');
}
export const affordable = price => state.gold >= (price.gold || 0) && Object.entries(price.items || {}).every(([id, n]) => (state.inventory[id] || 0) >= n);

/** A looping piece of the regional effects sheet. Only ever drawn where work is really going on. */
export const fxLoop = (kind, x, y, size = 150, delay = 0) =>
  `<span class="rb-fxloop ${kind}" style="left:${x}%;top:${y}%;--size:${size}px;animation-delay:-${(Date.now() + delay) % 1160}ms" aria-hidden="true"></span>`;

export const emblem = n => `<span class="rb-emblem" style="background-position:${(n % 4) * 33.333}% ${Math.floor(n / 4) * 33.333}%" aria-hidden="true"></span>`;

export function doorPicture(className = '') {
  const d = door();
  return `<span class="rb-door ${d.look} ${className}"><img src="${ART_ROOT}realms/portal_${d.look}.png" alt="" decoding="async">${d.tier ? '<i class="rb-door-swirl"></i>' : ''}</span>`;
}

/** Who said what, where it was asked. */
export const speech = key => realmUI.said?.key === key ? `<blockquote class="rb-speech" role="status">${realmUI.said.line}</blockquote>` : '';

// ---------------- Quests ----------------

const VIEW_NAME = { town: 'Go to town', workforce: 'Go to the Workforce', orders: 'See the orders', works: 'Go to the workshops', greatworks: 'See the Great Works', guild: 'Go to the Guild', finance: 'Open the books' };
const PLACE_NAME = { atlas: 'Go to the door', foundry: 'Go to the Foundry', survey: 'Go to the Survey', halls: 'Go to the Halls', depths: 'Go to the Depths', sanctum: 'Go to the Sanctum', outpost: 'Go to the outpost', cargo: 'Go to the loading dock' };

export function realmQuestCard(q, { link = true } = {}) {
  const { cur, max } = questProgress(q), h = handover(q.id), r = q.reward || {};
  return `<article class="card rb-quest-card rb-realm-quest ${q.main ? 'main-quest' : ''}">
    <div class="card-title">${art('gear', 'quest-scroll')} ${q.name} ${q.main ? `<span class="pill">${q.badge || 'THE DOOR'}</span>` : ''}</div>
    <div class="card-sub">${q.giver} — ${q.brief}</div>
    <ul class="rb-steps">${q.goal.steps.map(s => { const p = stepProgress(s); return `<li class="${p.done ? 'done' : ''}"><span aria-hidden="true">${p.done ? '✓' : '○'}</span> ${s.text}${s.count > 1 ? ` <b>${fmt(p.cur)} / ${fmt(p.max)}</b>` : p.done ? '<span class="rb-sr"> (done)</span>' : ''}</li>`; }).join('')}</ul>
    ${h ? `<div class="rb-handover">${h.lines.map(l => `<span class="rb-good ${l.have >= l.need ? '' : 'short'}">${l.id ? itemIcon(getItem(l.id)) : '🍽️'} ${fmt(l.need)} ${l.name} <small>(you have ${fmt(l.have)})</small></span>`).join(' ')}
      <button class="btn btn-sm btn-primary" data-act="realm-give" data-quest="${q.id}" ${h.ready ? '' : 'disabled'}>Hand it over</button></div>` : ''}
    <div class="card-yield"><span>${cur} / ${max}</span><span>🪙 ${fmt(r.gold || 0)}${r.items ? ' · ' + goodsLine(r.items) : ''}</span></div>
    <div class="card-sub"><b>Opens:</b> ${q.unlocks}</div>
    ${link && q.view ? `<nav class="rb-quest-links" aria-label="Quest activities"><button class="btn btn-sm" data-act="nav" data-view="${q.view}">${VIEW_NAME[q.view]}</button></nav>` : ''}
    ${link && q.place ? `<nav class="rb-quest-links" aria-label="Quest activities"><button class="btn btn-sm" data-act="realm-place" data-place="${q.place}">${PLACE_NAME[q.place]}</button></nav>` : ''}
  </article>`;
}
export const questsAt = (...places) => activeRealmQuests().filter(q => places.includes(q.place));

// ---------------- Away from home ----------------

/** Along the top of every screen while the hero is through the door. */
export function awayBar() {
  if (here() === HOME) return '';
  const r = getRealm(here());
  return `<div class="rb-away">${emblem(r.emblem)}<span><b>You are in ${r.name}.</b> <span class="rb-away-more">Work in Hearthwick takes you straight back there.</span></span>
    <button class="btn btn-sm btn-primary" data-act="realm-travel" data-realm="${HOME}"><span class="rb-away-more">Return to </span>Hearthwick</button></div>`;
}

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let arrivalTimer = 0;
/** The moment of stepping through. Laid over the screen, touches nothing, and never waited for. */
export function showArrival(to) {
  const r = getRealm(to);
  if (!r || typeof document === 'undefined') return;
  document.getElementById('rb-arrival')?.remove();
  clearTimeout(arrivalTimer);
  const el = document.createElement('div');
  el.id = 'rb-arrival';
  el.className = `${to} ${calm() ? 'calm' : ''}`;
  el.setAttribute('role', 'status');
  el.innerHTML = `<i class="rb-arrival-ring"></i><div><small>${escapeHtml(r.epithet)}</small><b>${escapeHtml(r.name)}</b></div>`;
  document.body.append(el);
  arrivalTimer = setTimeout(() => el.remove(), calm() ? 1400 : 1100);
}

export const minutes = ms => fmtDuration(Math.max(0, ms) / 1000);
