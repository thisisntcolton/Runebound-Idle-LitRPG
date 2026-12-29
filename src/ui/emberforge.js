// ============================================================
// EMBERFORGE — the five places and the outpost
// ============================================================
import { state, levelCap, skillLevel, questDone, actionOpen, buyPrice } from '../core/state.js';
import { HOME, getOutpost } from '../data/realms.js';
import { EMBERFORGE_SITES, EMBERFORGE_PEOPLE, EMBERFORGE_ZONE, CONTRACTS, TRADES, WARDEN, REALM_QUESTS } from '../data/emberforge.js';
import { SKILLS } from '../data/skills.js';
import { STAFF_TRAITS, REROLL_COST } from '../data/town.js';
import { getItem } from '../data/items.js';
import { here, siteOpen, contractsOpen, contractDone, firstClear } from '../systems/portals.js';
import { outpost, shiftPlan, nextLevel, priceOf, licenseBlocked, STATUS_TEXT } from '../systems/outpost.js';
import { cargoOpen, depot } from '../systems/cargo.js';
import { heatWard, habitNow, foeStance, WARD_CAP } from '../systems/heat.js';
import { hasInputs } from '../systems/inventory.js';
import { currentMonster } from '../systems/combat.js';
import { fmt, fmtInt } from '../core/format.js';
import { ART_ROOT, itemIcon, escapeHtml } from './realm-art.js';
import { actionCard, arenaBlock, fightControls, monsterCard } from './panels.js';
import { affordable, fxLoop, goodsLine, minutes, priceLine, questsAt, realmQuestCard, realmUI, speech } from './realm-parts.js';

const REALM = 'emberforge';
const getSite = id => EMBERFORGE_SITES.find(s => s.id === id);
const working = skill => state.activity?.type === 'skill' && (!skill || state.activity.skillId === skill)
  && SKILLS[state.activity.skillId]?.actions.find(a => a.id === state.activity.actionId)?.realm === REALM;
export const fightingHere = () => state.activity?.type === 'combat' && state.combat.zoneId === REALM && !state.combat.deep && !state.combat.dungeonId && !state.combat.unstable && !state.combat.worldBoss && !state.combat.guard;

// ---------------- The way round ----------------

function tabs(current) {
  const tab = (id, name, open, live) => `<button class="btn ${current === id ? 'btn-primary' : ''}" data-act="realm-site" data-site="${id}" ${open ? '' : 'disabled'} aria-pressed="${current === id}">${name}${live ? '<span class="working-dot"></span>' : ''}${open ? '' : '<small>Not open yet</small>'}</button>`;
  const boss = state.combat.monsterId === WARDEN;
  const live = { survey: working('mining'), halls: working() && !working('mining'), depths: fightingHere() && !boss, sanctum: fightingHere() && boss };
  return `<nav class="rb-site-tabs" aria-label="Places in Emberforge">${EMBERFORGE_SITES.map(s => tab(s.id, s.name, siteOpen(s), live[s.id])).join('')}
    ${tab('outpost', 'The Outpost', questDone('pr_q012'), shiftPlan(REALM)?.status === 'working')}</nav>`;
}

/** The painting, with whatever is really going on drawn over it. */
function scene(site, over = '') {
  return `<figure class="rb-site-scene ${site.id}"><img src="${ART_ROOT}realms/${site.scene}.webp" width="1280" height="720" alt="" decoding="async"><i class="rb-embers" style="animation-delay:-${Date.now() % 14000}ms" aria-hidden="true"></i>${over}
    <figcaption><div class="rb-eyebrow">Emberforge</div><h2>${site.name}</h2><p>${site.blurb}</p></figcaption></figure>`;
}
const hotspot = (id, name, [x, y, w, h]) => `<button class="rb-hotspot" style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%" data-act="realm-site" data-site="${id}"><span>${name}</span></button>`;

// ---------------- Cinderwake Foundry ----------------

function person(p) {
  return `<article class="card rb-npc"><img src="${ART_ROOT}realms/npc_${p.art}.png" alt="" loading="lazy" decoding="async"><div>
    <div class="card-title">${p.name}</div><div class="card-sub">${p.role}</div>
    <button class="btn btn-sm" data-act="realm-meet" data-person="${p.id}">Speak to ${p.short}</button></div>${speech(p.id)}</article>`;
}

function traderBlock() {
  const held = state.inventory.pr_emberforge_cinderwake_insignia || 0;
  const offers = TRADES.filter(t => !t.quest || questDone(t.quest));
  return `<div class="section-title">Pim's shelf</div><p class="panel-desc">Pim takes Cinderwake Insignia. You have ${fmtInt(held)}.</p>
    <div class="rb-trade-grid">${offers.map(t => { const ok = hasInputs(t.price); return `<div class="shop-row"><div class="shop-row-info"><div class="shop-row-title">${goodsLine(t.gives)}</div><div class="shop-row-desc">for ${goodsLine(t.price)}</div></div>
      <button class="btn btn-sm ${ok ? 'btn-primary' : ''}" data-act="realm-trade" data-id="${t.id}" ${ok ? '' : 'disabled'}>Trade</button></div>`; }).join('')}</div>
    <div class="section-title">The contract board</div>
    ${contractsOpen() ? `<div class="rb-trade-grid">${CONTRACTS.map(c => { const done = contractDone(c.id), ok = hasInputs(c.items); return `<div class="shop-row ${done ? 'packed' : ''}"><div class="shop-row-info"><div class="shop-row-title">${c.name}</div>
      <div class="shop-row-desc">${done ? 'Delivered.' : `${priceLine({ items: c.items })}<br>Pays 🪙 ${fmt(c.gold)} and ${c.insignia} Insignia, once.`}</div></div>${done ? '<span class="pill">Done</span>' : `<button class="btn btn-sm ${ok ? 'btn-primary' : ''}" data-act="realm-contract" data-id="${c.id}" ${ok ? '' : 'disabled'}>Deliver</button>`}</div>`; }).join('')}</div>`
      : '<div class="muted">Nothing is pinned up. Ister says it will be, once the stairs are clear.</div>'}`;
}

function foundry(site) {
  const plan = shiftPlan(REALM), open = id => siteOpen(getSite(id));
  return `${scene(site, `${open('halls') ? hotspot('halls', 'Smelting Halls', [.02, .22, .3, .25]) : ''}${hotspot('survey', 'Basalt Survey', [.42, .22, .22, .22])}${questDone('pr_q012') ? hotspot('outpost', 'Outpost', [.72, .22, .27, .25]) : ''}${open('depths') ? hotspot('depths', 'Stairs down', [.38, .6, .24, .16]) : ''}`)}
    <div class="rb-npc-grid">${Object.values(EMBERFORGE_PEOPLE).map(person).join('')}</div>
    <div class="rb-service-row">
      <button class="btn" data-act="realm-travel" data-realm="${HOME}">Return to Hearthwick</button>
      ${cargoOpen() ? '<button class="btn" data-act="nav" data-view="cargo">Loading dock</button>' : ''}
      ${plan ? `<button class="btn" data-act="realm-site" data-site="outpost">Outpost: ${STATUS_TEXT[plan.status]}</button>` : ''}
      <button class="btn" data-act="nav" data-view="journal">Quest journal</button></div>
    ${quests()}${traderBlock()}`;
}
function quests() {
  const list = questsAt('foundry', 'halls', 'depths', 'sanctum', 'outpost', 'cargo');
  return `<div class="section-title">What wants doing</div>${list.length ? `<div class="rb-quest-grid">${list.map(q => realmQuestCard(q)).join('')}</div>` : '<div class="muted">Everything anybody has thought to ask for is done. The kettle is on.</div>'}`;
}

// ---------------- Survey and Halls ----------------

function workCards(list) {
  const seen = list.filter(({ a }) => a.level <= levelCap());
  const open = seen.filter(({ a }) => actionOpen(a)), shut = seen.filter(({ a }) => !actionOpen(a));
  return `<div class="card-grid">${open.map(({ skill, a }) => actionCard(skill, a)).join('')}</div>
    ${shut.length ? `<details class="rb-completed-quests"><summary>Not shown to you yet · ${shut.length}</summary>${shut.map(({ a }) => `<div class="rb-completed-quest"><strong>${a.name}</strong> · level ${a.level} · after “${questName(a.quest)}”</div>`).join('')}</details>` : ''}`;
}
const questName = id => REALM_QUESTS.find(q => q.id === id)?.name || 'another quest';
const realmWork = (skill, test) => SKILLS[skill].actions.filter(a => (a.realm === REALM || a.id.startsWith('pr_')) && test(a)).map(a => ({ skill, a }));

function survey(site) {
  const on = working('mining');
  return `${scene(site, on ? fxLoop('mining_impact', 46, 58, 190) + fxLoop('mining_impact', 62, 48, 130, 260) : '')}
    ${questsAt('survey', 'foundry').map(q => realmQuestCard(q, { link: false })).join('')}
    <div class="section-title">Mining · level ${skillLevel('mining')}</div>${workCards(realmWork('mining', () => true))}`;
}

const PARTS = ['pr_flux', 'pr_ember_steel', 'pr_banked_steel', 'pr_double_pour', 'pr_furnace_glass', 'pr_brass_cog', 'pr_caravan_frame', 'pr_ashglass'];
function halls(site) {
  const on = working() && !working('mining');
  const stock = ['pr_emberforge_cinder_iron', 'pr_emberforge_smelter_flux', 'coal', 'pr_emberforge_ember_steel'];
  return `${scene(site, on ? fxLoop('forge_sparks', 38, 56, 200) + fxLoop('quench_steam', 68, 50, 200, 200) : '')}
    ${questsAt('halls').map(q => realmQuestCard(q, { link: false })).join('')}
    <p class="rb-known"><b>To hand:</b> ${stock.map(id => `<span class="rb-good">${itemIcon(getItem(id))} ${fmt(state.inventory[id] || 0)} ${getItem(id).name}</span>`).join(' ')}</p>
    ${questDone('pr_q013') ? '' : '<p class="muted">A full furnace burns three coal a bar. Odell says a banked one burns one, and that it is not a secret.</p>'}
    <div class="section-title">Metal and parts · smithing ${skillLevel('smithing')}</div>${workCards(realmWork('smithing', a => PARTS.includes(a.id)))}
    <div class="section-title">Gear</div>${workCards(realmWork('smithing', a => !PARTS.includes(a.id)))}
    <div class="section-title">Coolant, tonic and dinner</div>${workCards([...realmWork('alchemy', () => true), ...realmWork('cooking', () => true)])}`;
}

// ---------------- Depths and Sanctum ----------------

export function heatCard() {
  const w = heatWard(), pc = n => Math.round(n * 100) + '%';
  return `<section class="card rb-heat"><div class="card-title">🌡️ Against the heat <span class="pill">${pc(w.total)}</span></div>
    <div class="xp-bar-outer"><div class="xp-bar-inner" style="width:${w.total / WARD_CAP * 100}%"></div></div>
    <div class="card-sub">Gear ${pc(w.gear)} · drink and food ${pc(w.drink)} · learned ${pc(w.learned)}. The most you can turn aside is ${pc(WARD_CAP)}.</div>
    <div class="card-sub muted">Heat attacks are the ones they wind up for. Anything not turned aside lands in full, then your armour takes its share.</div>
    ${drinks()}</section>`;
}
function drinks() {
  const list = Object.keys(state.inventory).map(getItem).filter(i => i?.effects?.heat && state.inventory[i.id] > 0);
  return list.length ? `<div class="rb-row-buttons">${list.map(i => `<button class="btn btn-sm" data-act="realm-drink" data-item="${i.id}">${itemIcon(i)} ${i.type === 'food' ? 'Eat' : 'Drink'} ${i.name} (${fmt(state.inventory[i.id])})</button>`).join('')}</div>` : '';
}

/** One line under the arena saying what the creature is doing. The stage shows it; this says it. */
export function foeLine() {
  const m = fightingHere() ? currentMonster() : null;
  if (!m?.habit) return '';
  const h = habitNow(m), s = foeStance(m);
  const text = s === 'shut' ? 'Shut tight. Your blows land softly until it opens.' : s === 'open' ? 'Cooling. It cannot strike, and takes 40% more.'
    : s === 'tell' ? `${h.name} is next.` : m.id === WARDEN ? `Phase ${h.phase} of 3. A ${h.name.toLowerCase()} every ${h.every} swings.` : `${h.name} every ${h.every} swings.`;
  return `<span class="${s || ''}">${text}</span>`;
}

function depths(site, boss) {
  const list = EMBERFORGE_ZONE.monsters.filter(m => boss ? m.id === WARDEN : m.id !== WARDEN);
  const mine = fightingHere() && (state.combat.monsterId === WARDEN) === boss, won = firstClear(WARDEN);
  return `${mine ? `${arenaBlock()}<div class="rb-foe-line" id="rb-foe-line">${foeLine()}</div>` : scene(site)}
    ${fightControls()}
    ${boss ? questsAt('sanctum').map(q => realmQuestCard(q, { link: false })).join('') : ''}
    ${heatCard()}
    ${boss ? `<section class="card"><div class="card-title">Before you go in</div><ul class="rb-steps">
      ${check(state.equipment?.ring === 'pr_emberforge_riveted_gloves' || heatWard().gear >= .12, 'Something heat-proof on: gloves, coat or helm')}
      ${check(heatWard().drink > 0, 'Coolant or tonic already drunk')}
      ${check(!!state.combat.foodItem && (state.inventory[state.combat.foodItem] || 0) >= 50, 'Fifty or more meals set to eat')}</ul>
      <div class="card-sub">${won ? `You put it out on ${new Date(won).toLocaleDateString()}. It gets back up. It pays like any other fight now.` : 'It opens its chest before each heat pulse and has to stand and cool afterwards. That is when to be hitting it.'}</div></section>` : ''}
    <div class="zone-monster-list">${list.map(m => monsterCard(m, REALM)).join('')}</div>
    ${boss ? '' : questsAt('depths').map(q => realmQuestCard(q, { link: false })).join('')}
    <div class="section-title" style="margin:14px 0 6px">🎁 Recent drops</div><div class="drop-feed" id="drop-feed"></div>`;
}
const check = (ok, text) => `<li class="${ok ? 'done' : ''}"><span aria-hidden="true">${ok ? '✓' : '○'}</span> ${text}${ok ? '<span class="rb-sr"> (ready)</span>' : ''}</li>`;

export function emberforgePanel() {
  let site = getSite(realmUI.site);
  if (realmUI.site === 'outpost') return `${tabs('outpost')}${outpostBody()}`;
  if (!site || !siteOpen(site)) site = getSite(realmUI.site = 'foundry');
  if (here() === HOME) return `<div class="panel-header"><div class="panel-title">Emberforge</div><div class="panel-subtitle">You are in Hearthwick</div></div>${tabs(site.id)}${scene(site)}
    <div class="card"><div class="card-title">You are on the other side of the door</div><div class="card-sub">Going through is free. It stops whatever you are doing here first.</div>
    <button class="btn btn-primary" data-act="realm-travel" data-realm="${REALM}">Travel to Emberforge</button></div>`;
  const body = { foundry, survey, halls, depths: s => depths(s, false), sanctum: s => depths(s, true) }[site.id];
  return `${tabs(site.id)}${body(site)}`;
}

// ---------------- The outpost ----------------

const FX_AT = { survey: [58, 70], flux: [40, 45], smelt: [50, 60], cogs: [50, 60] };

function improveCard(def, o) {
  const next = nextLevel(REALM);
  if (!next) return '<div class="muted">The outpost is as large as the license allows.</div>';
  const price = priceOf(next), ok = affordable(price), why = o ? null : licenseBlocked(REALM);
  return `<div class="card"><div class="card-title">${o ? `Improve to ${next.name}` : 'License the plot'}</div>
    <div class="card-sub">Room for ${next.crew} worker${next.crew > 1 ? 's' : ''} and ${fmtInt(next.shed)} goods${o ? ', at higher wages' : ''}.</div>
    <div class="card-sub">${priceLine(price)}</div>${why ? `<div class="lock-req">${why}</div>` : ''}
    <button class="btn ${ok && !why ? 'btn-primary' : ''}" data-act="outpost-improve" ${ok && !why ? '' : 'disabled'}>${o ? 'Build it' : 'Sign for it'}</button></div>`;
}

const worker = (w, button) => { const t = STAFF_TRAITS[w.trait]; return `<div class="shop-row"><div style="font-size:22px">${w.icon}</div><div class="shop-row-info"><div class="shop-row-title">${escapeHtml(w.name)} <span class="pill">${t?.icon || ''} ${t?.name || ''}</span></div>
  <div class="shop-row-desc">${t?.desc || ''} · skill ${w.skill}/5</div></div>${button}</div>`; };

function outpostBody() {
  const def = getOutpost(REALM), o = outpost(REALM), quest = questsAt('outpost').map(q => realmQuestCard(q, { link: false })).join('');
  if (!o) return `<div class="panel-header"><div class="panel-title">${def.name}</div><div class="panel-subtitle">Unlicensed</div></div>
    <figure class="rb-outpost idle"><img src="${ART_ROOT}realms/outpost_camp.png" alt="" decoding="async"></figure>
    <div class="panel-desc">A flat place behind the Foundry with a good view of the volcano. One license, one crew, one shed. They make goods, never gold, and only while they are fed, supplied and paid.</div>${quest}${improveCard(def, null)}`;
  const p = shiftPlan(REALM), on = p.status === 'working', stock = Object.entries(depot(REALM).stock).filter(([, n]) => n > 0), hour = 3600_000 / p.shiftMs;
  const fix = { hungry: 'Send any food from the loading dock.', short: `Send ${p.short.map(id => getItem(id).name).join(' and ')}.`, full: 'Send some of it home.', unpaid: `A shift costs ${fmt(p.wages)} gold.`, unstaffed: 'Hire somebody below.', paused: '' }[p.status];
  return `<div class="panel-header"><div class="panel-title">${def.name}</div><div class="panel-subtitle">${p.level.name} · ${fmtInt(o.shifts || 0)} shifts worked</div></div>
    <figure class="rb-outpost ${on ? 'working' : 'idle'}"><img src="${ART_ROOT}realms/outpost_${p.level.art}.png" alt="" decoding="async">${on ? fxLoop(p.job.fx, ...FX_AT[p.job.id], 170) : ''}</figure>
    <section class="card rb-outpost-status ${on ? '' : 'stopped'}" role="status"><div class="card-title">${on ? p.job.name : STATUS_TEXT[p.status]} <span class="pill">${p.crew.length} / ${p.level.crew} crew</span></div>
      ${on ? `<div class="xp-bar-outer"><div class="xp-bar-inner" id="outpost-bar" style="width:${o.progress / p.shiftMs * 100}%"></div></div>` : `<div class="card-sub">${fix} Nobody is paid and nothing is used until then.</div>`}
      ${p.crew.length ? `<div class="card-sub"><b>Each shift</b> (${minutes(p.shiftMs)}): uses ${Object.keys(p.inputs).length ? goodsLine(p.inputs) + ' and' : ''} one meal and 🪙 ${fmt(p.wages)}, makes ${goodsLine(p.makes)}.</div>
      <div class="card-sub muted">An hour of that is ${goodsLine(Object.fromEntries(Object.entries(p.makes).map(([k, n]) => [k, Math.round(n * hour)])))} for 🪙 ${fmt(Math.round(p.wages * hour))}.</div>` : ''}
      <div class="rb-row-buttons"><button class="btn btn-sm" data-act="outpost-pause" data-on="${o.paused ? '' : '1'}">${o.paused ? 'Start work again' : 'Pause work'}</button>
      ${cargoOpen() ? '<button class="btn btn-sm btn-primary" data-act="nav" data-view="cargo">Loading dock</button>' : ''}</div></section>
    ${quest}
    <div class="section-title">What they are making</div><div class="rb-trade-grid">${def.jobs.map(j => { const open = !j.quest || questDone(j.quest), is = o.job === j.id; return `<button class="btn rb-job ${is ? 'btn-primary' : ''}" data-act="outpost-job" data-job="${j.id}" ${open ? '' : 'disabled'} aria-pressed="${is}"><b>${j.icon} ${j.name}</b><small>${open ? j.text : `After “${questName(j.quest)}”.`}</small></button>`; }).join('')}</div>
    <div class="section-title">The shed · ${fmtInt(p.use.stored)} of ${fmtInt(p.use.size)}</div>
    ${stock.length ? `<p class="rb-known">${goodsLine(Object.fromEntries(stock))}</p>` : '<div class="muted">Empty. Provisions and materials come from Hearthwick by cargo.</div>'}
    <div class="section-title">Crew</div>${o.crew.map(w => worker(w, `<button class="btn btn-sm btn-danger" data-act="outpost-dismiss" data-worker="${w.id}">Dismiss</button>`)).join('') || '<div class="muted">Nobody works here yet.</div>'}
    ${o.crew.length < p.level.crew ? `<div class="section-title">Looking for work</div>${(o.applicants || []).map(w => { const fee = buyPrice(w.wage * 5); return worker(w, `<button class="btn btn-sm ${state.gold >= fee ? 'btn-primary' : ''}" data-act="outpost-hire" data-worker="${w.id}" ${state.gold >= fee ? '' : 'disabled'}>Hire, 🪙 ${fmt(fee)}</button>`); }).join('')}
    <button class="btn btn-sm" data-act="outpost-reroll" ${state.gold >= buyPrice(REROLL_COST) ? '' : 'disabled'}>Ask around again (🪙 ${fmt(buyPrice(REROLL_COST))})</button>` : ''}
    <div class="section-title">Improvements</div>${improveCard(def, o)}`;
}
