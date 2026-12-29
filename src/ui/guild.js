// ============================================================
// THE ADVENTURERS' GUILD — people, missions and reports
// ============================================================
import { state, buyPrice } from '../core/state.js';
import { CATEGORIES, GUILD, MISSIONS, MISSION_FOOD, MISSION_FUNDING, MISSION_GEAR, MISSION_RISKS, getMission, getRole } from '../data/dominion.js';
import { getItem } from '../data/items.js';
import { available, away, guild, guildLevel, guildOpen, hurt, listed, missionMs, missions, people, plan, powerOf, rankOf, ready, resignPrice, rosterRoom, signed, trainPrice, wageOf } from '../systems/guild.js';
import { hasBuilding } from '../systems/projects.js';
import { canPay } from '../systems/stores.js';
import { fmt, fmtInt } from '../core/format.js';
import { ART_ROOT, art, escapeHtml } from './realm-art.js';
import { heroFigure } from './living-hero.js';
import { bar, button, goods, header, needsBuilding, price, questsFor, tile, until, wait } from './dominion-parts.js';

export const guildUI = { tab: 'missions', mission: null, party: [], risk: 'steady', food: 'rations', gear: 'none', funding: 'full', report: 0, letting: null };
const TIERS = { triumph: 'Triumph', success: 'Success', partial: 'Partial success', failure: 'Came back empty-handed' };
const kitOf = p => { const r = getRole(p.role), rank = rankOf(p); return { look: p.look, classId: r.classId, equipment: r.equipment[rank >= 5 ? 2 : rank >= 3 ? 1 : 0] }; };
const portrait = (p, { live = false, work = false } = {}) => heroFigure(kitOf(p), { close: 'near', attrs: live ? `data-live ${work ? `data-work="${getRole(p.role).clip}"` : ''}` : '', label: `${p.name}, ${getRole(p.role).name}` });
const pct = n => Math.round(n * 100) + '%';
export const waiting = () => missions().filter(m => ready(m)).length;

// ---------------- People ----------------
const standingOf = p => !p.signed ? 'Not signed' : away(p) ? `Away: ${getMission(away(p).mission)?.name}` : hurt(p) ? `Recovering, ${wait(p.hurtUntil - Date.now())}` : 'Ready';
function personCard(p) {
  const r = getRole(p.role), rank = rankOf(p), next = GUILD.RANK_XP[rank], before = GUILD.RANK_XP[rank - 1], tp = trainPrice(p);
  return `<article class="card dom-person"><div class="dom-portrait">${portrait(p, { live: true })}</div><div><div class="card-title">${escapeHtml(p.name)}</div>
    <div class="card-sub"><b>${r.name}</b> · ${GUILD.RANKS[rank - 1]}</div><div class="dom-status ${available(p) ? 'working' : 'paused'}">${standingOf(p)}</div>
    ${bar(next ? (p.xp - before) / (next - before) : 1, 'Experience')}<div class="card-sub">${next ? `${fmtInt(p.xp)} of ${fmtInt(next)} experience` : 'Highest rank'} · power ${Math.round(powerOf(p))} · ${p.missions} mission${p.missions === 1 ? '' : 's'}</div>
    <div class="card-sub">Good at: ${r.strengths}. Wages 🪙 ${fmt(wageOf(p))} an hour out.</div>
    <div class="rb-row-buttons">${p.signed ? '' : button('guild-resign', `Sign again · 🪙 ${fmt(resignPrice(p))}`, { id: p.id }, { main: true, off: state.gold < resignPrice(p) || signed().length >= rosterRoom() })}
      ${p.signed && hasBuilding('pr_arcane_academy') && next ? button('guild-train', `Train · 🪙 ${fmt(tp.gold)} + 2 relics`, { id: p.id }, { off: !available(p) || !canPay(tp) }) : ''}
      ${guildUI.letting === p.id ? `${button('guild-release', 'Yes, let them go', { id: p.id }, { cls: 'btn-danger' })}${button('guild-letting', 'Keep them', { id: '' })}` : button('guild-letting', 'Let go', { id: p.id }, { off: !!away(p) })}</div></div></article>`;
}
function recruitCard(p) {
  const r = getRole(p.role), cost = buyPrice(p.price), full = signed().length >= rosterRoom();
  return `<article class="card dom-person"><div class="dom-portrait">${portrait(p)}</div><div><div class="card-title">${escapeHtml(p.name)}</div><div class="card-sub"><b>${r.name}</b> · ${GUILD.RANKS[rankOf(p) - 1]}. ${r.does}</div>
    <div class="card-sub">Good at: ${r.strengths}. Wages 🪙 ${fmt(wageOf(p))} an hour out.</div>${button('guild-recruit', full ? 'No room' : `Recruit · 🪙 ${fmt(cost)}`, { id: p.id }, { main: true, off: full || state.gold < cost })}</div></article>`;
}
function peopleTab() {
  const g = guild(), next = GUILD.LEVELS[g.level], all = people().sort((a, b) => b.signed - a.signed || b.xp - a.xp);
  return `<div class="section-title">On the books · ${signed().length} of ${rosterRoom()}</div>
    ${all.length ? `<div class="dom-people">${all.map(personCard).join('')}</div>` : '<div class="muted">Nobody yet. Three is a party.</div>'}
    <div class="section-title">Looking for work</div><div class="panel-desc">New faces in ${until(g.boardAt)}. ${button('guild-reroll', `Ask around now · 🪙 ${fmt(buyPrice(GUILD.REROLL))}`, {}, { off: state.gold < buyPrice(GUILD.REROLL) })}</div>
    <div class="dom-people">${g.board.map(recruitCard).join('') || '<div class="muted">You have signed everybody who asked.</div>'}</div>
    <div class="section-title">The Guild's charter</div><div class="card"><div class="card-title">${guildLevel().name}</div><div class="card-sub">Up to ${rosterRoom()} adventurers, parties of ${guildLevel().party}, ${guildLevel().parties} out at a time.</div>
    ${next ? `<div class="card-sub"><b>Next: ${next.name}.</b> ${next.roster + rosterRoom() - guildLevel().roster} adventurers, parties of ${next.party}, ${next.parties} out at a time.</div><div class="dom-price">${price(next.cost)}</div>${button('guild-upgrade', `Become ${next.name}`, {}, { main: true, off: !canPay(next.cost) })}` : '<span class="pill">As high as it goes</span>'}</div>`;
}

// ---------------- Missions ----------------
function outCard(m) {
  const def = getMission(m.mission), done = ready(m), party = m.party.map(id => guild().people[id]).filter(Boolean);
  return `<section class="dom-out ${done ? 'back' : ''}" style="background-image:linear-gradient(#0000 40%,#120c06e6),url(${ART_ROOT}${def.scene})"><div class="dom-marching">${party.map(p => portrait(p, { live: true, work: !done })).join('')}</div>
    <div class="dom-out-text"><b>${def.name}</b><span>${done ? 'They are back at the gate.' : `Back in ${until(m.readyAt)} · ${pct(m.chance)} when they left`}</span>${bar(Math.min(1, (Date.now() - m.startedAt) / (m.readyAt - m.startedAt)), def.name, `data-mission="${m.id}"`)}
    ${done ? button('guild-collect', 'Hear their report', { id: m.id }, { main: true }) : ''}</div></section>`;
}
const chooser = (label, key, list, text) => `<fieldset class="dom-choice"><legend>${label}</legend>${list.map(x => `<button class="btn btn-sm ${guildUI[key] === x.id ? 'btn-primary' : ''}" data-act="guild-choose" data-key="${key}" data-value="${x.id}" aria-pressed="${guildUI[key] === x.id}">${x.name}</button>`).join('')}<small>${text(list.find(x => x.id === guildUI[key]) || list[0])}</small></fieldset>`;
const odds = n => n ? `${n > 0 ? '+' : '−'}${Math.round(Math.abs(n) * 100)} to the odds` : 'No change to the odds';

function planner(m) {
  const p = plan({ ...guildUI, missionId: m.id }), room = guildLevel().party;
  return `<section class="dom-plan card"><div class="dom-plan-scene" style="background-image:linear-gradient(#0000 45%,#120c06d9),url(${ART_ROOT}${m.scene})"><div class="dom-marching">${p.who.map(x => portrait(x, { live: true })).join('')}</div><b>${m.name}</b><small>${m.region} · ${CATEGORIES[m.category]}</small></div>
    <p class="card-sub">${m.blurb}</p>
    <div class="dom-choice-title">Party · ${p.who.length} of ${room} <small>Wanted: ${m.wants.map(id => getRole(id).name).join(', ')}</small></div>
    <div class="dom-pick">${signed().map(x => { const on = guildUI.party.includes(x.id), ok = available(x); return `<button data-act="guild-pick" data-id="${x.id}" aria-pressed="${on}" ${ok && (on || p.who.length < room) ? '' : 'disabled'} class="${on ? 'on' : ''} ${m.wants.includes(x.role) ? 'wanted' : ''}">${portrait(x)}<b>${escapeHtml(x.name.split(' ')[0])}</b><small>${ok ? `${getRole(x.role).name} ${rankOf(x)}` : hurt(x) ? 'Recovering' : 'Away'}</small></button>`; }).join('') || `<div class="muted">Nobody to send. ${button('guild-tab', 'Recruit somebody', { tab: 'people' })}</div>`}</div>
    ${chooser('How far to push', 'risk', MISSION_RISKS, x => x.desc)}
    ${chooser('Provisions', 'food', MISSION_FOOD, x => `${x.desc} ${odds(x.chance)}.`)}
    ${chooser('Extra gear', 'gear', MISSION_GEAR, x => x.item ? `Uses one ${getItem(x.item).name}. ${odds(m.dark && x.dark || x.chance)}${x.hurt ? ', and half the injuries' : ''}.` : 'Only what they own.')}
    ${chooser('Funding', 'funding', MISSION_FUNDING, x => `${Math.round(x.fee * 100)}% of the usual fee. ${odds(x.chance)}.`)}
    <dl class="dom-tiles">${tile('Chance of success', p.who.length ? pct(p.chance) : '—', p.chance >= .6 ? 'good' : p.chance < .4 ? 'bad' : '')}${tile('Chance somebody is hurt', p.who.length ? pct(p.hurtChance) : '—')}${tile('Time away', wait(p.ms))}${tile('Wages and fee', `🪙 ${fmt(p.price.gold)}`)}</dl>
    <div class="card-sub"><b>To pay now:</b></div><div class="dom-price">${price(p.price)}</div>
    <div class="card-sub"><b>If it goes to plan:</b></div><div class="dom-price">${goods(Object.fromEntries(Object.entries(m.haul).map(([id, n]) => [id, n * p.risk.haul])))}</div>
    <div class="card-sub">${guild().found[m.id] ? 'You already know what there is to find here.' : 'There is something to discover here.'} It is all paid as they leave, and how it goes is settled then too.</div>
    ${button('guild-send', p.why || 'Send them', { id: m.id }, { off: !!p.why, main: true, cls: 'btn-block' })}</section>`;
}
function missionsTab() {
  const out = missions(), m = getMission(guildUI.mission);
  return `${out.map(outCard).join('')}${m && listed(m) ? `${button('guild-mission', 'Back to all missions', { id: '' })}${planner(m)}` : `
    <div class="section-title">Missions</div><div class="dom-missions">${MISSIONS.map(x => { const ok = listed(x), busy = out.some(o => o.mission === x.id); return `<button class="dom-mission" data-act="guild-mission" data-id="${x.id}" ${ok && !busy ? '' : 'disabled'}>
      <span class="dom-mission-scene" style="background-image:url(${ART_ROOT}${x.scene})"></span><b>${x.name}</b><small>${x.region} · ${CATEGORIES[x.category]}</small>
      <small>${busy ? 'A party is on it' : ok ? `${wait(missionMs(x))} · fee 🪙 ${fmt(buyPrice(x.fee))}${guild().found[x.id] ? ' · discovered' : ''}` : x.realm ? `Combat level ${x.level}, and Emberforge visited` : `Combat level ${x.level}`}</small></button>`; }).join('')}</div>`}`;
}

// ---------------- Reports ----------------
function reportCard(r) {
  const m = getMission(r.mission);
  return `<article class="card dom-report ${r.tier}"><div class="dom-mission-scene" style="background-image:url(${ART_ROOT}${m?.scene})"></div><div class="card-title">${m?.name} <span class="pill">${TIERS[r.tier]}</span></div><div class="card-sub">${r.party.map(escapeHtml).join(', ')} · ${new Date(r.at).toLocaleString()}</div>
    ${r.beats.map(b => `<p class="dom-beat ${b.tone}">${escapeHtml(b.text)}</p>`).join('')}
    <div class="dom-price">${goods(r.haul) || 'Nothing brought back.'}</div>
    ${r.found && m ? `<blockquote class="rb-speech"><b>${m.found[0]}.</b> ${m.found[1]}</blockquote>` : ''}
    <div class="card-sub">Each learned ${r.xp}. It cost 🪙 ${fmt(r.cost)}.${r.injured ? ` <b class="bad">${escapeHtml(r.injured)} came home hurt and needs rest.</b>` : ''}</div></article>`;
}
function recordsTab() {
  const g = guild(), found = MISSIONS.filter(m => g.found[m.id]);
  return `<div class="section-title">Latest reports</div>${g.reports.length ? `<div class="dom-reports">${g.reports.map(reportCard).join('')}</div>` : '<div class="muted">Nobody has come home yet.</div>'}
    <div class="section-title">Discoveries · ${found.length} of ${MISSIONS.length}</div><div class="dom-reports">${found.map(m => `<div class="card"><div class="card-title">${m.found[0]}</div><div class="card-sub">${m.found[1]}</div><small>${m.region}</small></div>`).join('') || '<div class="muted">The shelf is empty. Scholars help.</div>'}</div>`;
}

export function guildPanel() {
  const top = header("The Adventurers' Guild", 'Professionals. They go so that you do not have to.', art('rewards', 'sword-champion'));
  if (!guildOpen()) return `${top}${questsFor('guild')}${needsBuilding('pr_expedition_hall', "The Guild needs a hall. Its ground is in the Craftsmen's Ward, past the Cinderworks Gate. The parties you send from the Gate, with your pets and former selves, go on as before.")}`;
  const tabs = { missions: `Missions${waiting() ? ' ❗' : ''}`, people: `Adventurers (${signed().length})`, records: 'Reports and discoveries' };
  return `${top}${questsFor('guild')}<div class="dom-tabs" role="group" aria-label="Guild">${Object.entries(tabs).map(([id, t]) => button('guild-tab', t, { tab: id }, { main: guildUI.tab === id, pressed: guildUI.tab === id })).join('')}</div>
    ${guildUI.tab === 'people' ? peopleTab() : guildUI.tab === 'records' ? recordsTab() : missionsTab()}`;
}
