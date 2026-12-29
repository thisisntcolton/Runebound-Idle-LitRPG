// ============================================================
// THE ADVENTURERS' GUILD
//
// Professionals, hired and paid. What happens to a party is decided and
// saved the moment they leave, with everything already paid for; coming
// back later, refreshing or closing the tab cannot change it. Collecting
// removes the mission and hands over the goods in one step, so it can only
// happen once. Nobody is lost for good, and the hero learns nothing here.
//
// The older parties at the Gate (pets and former selves) are their own
// thing and are not touched.
// ============================================================
import { state, buyPrice, combatLevel, projectDone, realmSeen } from '../core/state.js';
import { getItem } from '../data/items.js';
import { CATEGORIES, GUILD, GUILD_NAMES, MISSIONS, MISSION_FOOD, MISSION_FUNDING, MISSION_GEAR, MISSION_LINES, MISSION_ODDS as ODDS, MISSION_RISKS, RARE_FINDS, ROLES, getMission, getRole } from '../data/dominion.js';
import { randomLook } from '../data/appearance.js';
import { emit } from '../core/events.js';
import { addItem, itemCount, spendGold } from './inventory.js';
import { hasBuilding } from './projects.js';
import { canPay, pay, sum } from './stores.js';
import { note, tally } from './portals.js';

export const guild = () => state.dominion.guild;
export const guildOpen = () => (state.era || 1) >= 2 && hasBuilding('pr_expedition_hall');
export const guildLevel = () => GUILD.LEVELS[guild().level - 1];
export const rosterRoom = () => guildLevel().roster + (projectDone('gw_legends_1') ? 3 : 0);
export const people = () => Object.values(guild().people);
export const signed = () => people().filter(p => p.signed);
export const missions = () => Object.values(guild().missions);
export const rankOf = p => GUILD.RANK_XP.filter(xp => (p.xp || 0) >= xp).length;     // 1 to 5
export const powerOf = p => 10 * (1 + GUILD.RANK_POWER * (rankOf(p) - 1));
export const wageOf = p => Math.round(getRole(p.role).wage * (1 + .25 * (rankOf(p) - 1)));   // an hour
export const away = p => missions().find(m => m.party.includes(p.id)) || null;
export const hurt = (p, now = Date.now()) => (p.hurtUntil || 0) > now;
export const available = p => p.signed && !away(p) && !hurt(p);
const pick = list => list[Math.floor(Math.random() * list.length)];

// ---------------- Hiring ----------------
function newcomer(roleId) {
  const id = `a${++guild().seq}`, xp = Math.random() < .2 ? GUILD.RANK_XP[1] : 0, role = getRole(roleId);
  const known = [...people(), ...guild().board].map(p => p.name.split(' ')[0]), first = GUILD_NAMES[0].filter(n => !known.includes(n));
  return { id, role: roleId, name: `${pick(first.length ? first : GUILD_NAMES[0])} ${pick(GUILD_NAMES[1])}`, look: { ...randomLook(), hairCol: Math.floor(Math.random() * 8), mark: 0 }, xp, price: Math.round(role.price * (xp ? 1.6 : 1) * (.9 + Math.random() * .2)), signed: false, hurtUntil: 0, missions: 0 };
}
/** Who is asking for work. Changes twice a day by itself. */
export function refreshBoard(now = Date.now()) {
  const g = guild();
  if (!guildOpen() || (now < g.boardAt && g.board.length)) return;
  const short = ROLES.map(r => r.id).sort((a, b) => signed().filter(p => p.role === a).length - signed().filter(p => p.role === b).length || Math.random() - .5);
  g.board = [];
  for (const role of short.slice(0, GUILD.BOARD)) g.board.push(newcomer(role));
  g.boardAt = now + GUILD.BOARD_EVERY_MS;
}
export function rerollBoard() {
  if (!guildOpen() || !spendGold(buyPrice(GUILD.REROLL))) return false;
  guild().boardAt = 0; refreshBoard();
  emit('state-changed');
  return true;
}
export function recruit(id) {
  const g = guild(), at = g.board.findIndex(p => p.id === id), who = g.board[at];
  if (!guildOpen() || !who || signed().length >= rosterRoom() || !spendGold(buyPrice(who.price))) return false;
  g.board.splice(at, 1);
  g.people[who.id] = { ...who, signed: true };
  state.dominion.since ||= Date.now();
  state.dominion.books.parties += buyPrice(who.price);
  note('dom.recruited');
  emit('notify', { type: 'gold', text: `${who.name}, ${getRole(who.role).name}, has joined the Guild.` });
  emit('state-changed');
  return true;
}
export const resignPrice = p => buyPrice(p.price * GUILD.RESIGN);
export function resign(id) {
  const who = guild().people[id];
  if (!guildOpen() || !who || who.signed || signed().length >= rosterRoom() || !spendGold(resignPrice(who))) return false;
  who.signed = true;
  state.dominion.books.parties += resignPrice(who);
  emit('state-changed');
  return true;
}
export function release(id) {
  const who = guild().people[id];
  if (!who || away(who)) return false;
  delete guild().people[id];
  emit('notify', { type: 'sys', text: `${who.name} shakes your hand and goes.` });
  emit('state-changed');
  return true;
}
export function upgradeGuild() {
  const next = GUILD.LEVELS[guild().level];
  if (!guildOpen() || !next || !pay(next.cost)) return false;
  guild().level++;
  state.dominion.books.parties += next.cost.gold;
  emit('notify', { type: 'gold', text: `The Guild is now ${next.name}.` });
  emit('state-changed');
  return true;
}
export const trainPrice = p => ({ gold: buyPrice(GUILD.TRAIN.gold * rankOf(p)), items: GUILD.TRAIN.items });
/** At the Arcane Academy. */
export function train(id) {
  const who = guild().people[id];
  if (!who || !available(who) || !hasBuilding('pr_arcane_academy') || rankOf(who) >= GUILD.RANKS.length) return false;
  const price = trainPrice(who);
  if (!pay(price)) return false;
  state.dominion.books.parties += price.gold;
  learn(who, GUILD.TRAIN.xp);
  emit('state-changed');
  return true;
}
function learn(who, xp) {
  const before = rankOf(who);
  who.xp += Math.round(xp);
  const now = rankOf(who);
  if (now > before) emit('notify', { type: 'gold', text: `${who.name} is now a ${GUILD.RANKS[now - 1]}.` });
  if (now === GUILD.RANKS.length && before < now) note('dom.legend');
}

// ---------------- Planning ----------------
export const listed = m => combatLevel() >= m.level && (!m.realm || realmSeen(m.realm));
export const missionMs = m => m.hours * 3_600_000 * (projectDone('gw_caravans_2') ? .85 : 1) * (hasBuilding('pr_caravan_depot') ? .9 : 1);
const choice = (list, id) => list.find(x => x.id === id) || list[0];

/** Everything about a plan before anybody agrees to it. */
export function plan({ missionId, party = [], risk = 'steady', food = 'rations', gear = 'none', funding = 'full' }) {
  const m = getMission(missionId);
  if (!m) return null;
  const who = [...new Set(party)].map(id => guild().people[id]).filter(p => p && available(p)).slice(0, guildLevel().party);
  const r = choice(MISSION_RISKS, risk), f = choice(MISSION_FOOD, food), g = choice(MISSION_GEAR, gear), money = choice(MISSION_FUNDING, funding);
  const roles = who.map(p => p.role), wanted = m.wants.filter(id => roles.includes(id));
  const power = who.reduce((n, p, i) => n + powerOf(p) * (m.wants.includes(p.role) ? GUILD.WANTED : 1) * (roles.indexOf(p.role) < i ? .75 : 1), 0);
  const chance = who.length ? Math.max(ODDS.MIN, Math.min(ODDS.MAX, ODDS.BASE + ODDS.SCALE * Math.min(1.5, power / m.difficulty) + r.chance + f.chance + (m.dark && g.dark || g.chance) + money.chance)) : 0;
  const hurtChance = Math.min(.8, ODDS.HURT * r.hurt * (g.hurt || 1) * (roles.includes('healer') ? ODDS.HEALER : 1) * (1.6 - chance));
  const portions = who.length * Math.ceil(m.hours / 2);
  const wages = Math.round(who.reduce((n, p) => n + wageOf(p), 0) * m.hours), fee = buyPrice(m.fee * money.fee);
  const price = { gold: wages + fee, items: sum(m.needs, Object.fromEntries(Object.entries(f.items).map(([id, n]) => [id, n * portions])), g.item ? { [g.item]: 1 } : {}) };
  const why = !guildOpen() ? "Build the Adventurers' Guild first." : !listed(m) ? 'The Guild will not list this yet.' : missions().some(x => x.mission === m.id) ? 'A party is already on this one.'
    : missions().length >= guildLevel().parties ? 'Every party the Guild can field is out.' : !who.length ? 'Choose somebody to go.' : !canPay(price) ? 'You cannot cover all of this yet.' : null;
  return { m, who, risk: r, food: f, gear: g, funding: money, wanted, power, chance, hurtChance, wages, fee, price, ms: missionMs(m), why };
}

/** Decide it all now. */
function outcome(p) {
  const roll = Math.random(), tier = roll < p.chance * ODDS.TRIUMPH ? 'triumph' : roll < p.chance ? 'success' : roll < p.chance + (1 - p.chance) * ODDS.PARTIAL ? 'partial' : 'failure';
  const who = () => pick(p.who).name, line = (tone, list) => ({ tone, text: pick(list).replaceAll('{who}', who()) });
  const share = ODDS.HAUL[tier] * p.risk.haul, haul = {};
  for (const [id, n] of Object.entries(p.m.haul)) { const got = n * share * (.85 + Math.random() * .3), whole = Math.floor(got) + (Math.random() < got % 1 ? 1 : 0); if (whole) haul[id] = whole; }
  if (tier === 'triumph' && Math.random() < ODDS.RARE * p.risk.haul * 3) { const rare = pick(RARE_FINDS); haul[rare] = 1; }
  if (tier === 'failure' && projectDone('gw_library_3')) haul.dom_old_chart = (haul.dom_old_chart || 0) + 1;
  const seen = (ODDS.DISCOVERY + (p.who.some(x => x.role === 'scholar') ? ODDS.SCHOLAR : 0)) * (projectDone('gw_library_2') ? 1.5 : 1);
  const found = tier !== 'failure' && tier !== 'partial' && !guild().found[p.m.id] && Math.random() < seen * Math.max(1, p.m.hours / 2);
  const good = tier === 'triumph' || tier === 'success';
  const injured = Math.random() < p.hurtChance * (good ? .6 : 1.4) ? pick(p.who).id : null;
  return { tier, haul, found, injured, hurtMs: injured ? GUILD.HURT_MS[0] + Math.random() * (GUILD.HURT_MS[1] - GUILD.HURT_MS[0]) : 0,
    xp: Math.round(p.m.hours * ODDS.XP_HOUR * { triumph: 1.4, success: 1, partial: .6, failure: .35 }[tier] * (projectDone('gw_library_1') ? 1.25 : 1)),
    beats: [line('neutral', MISSION_LINES.setout), line(good ? 'good' : 'bad', good ? MISSION_LINES.good : MISSION_LINES.bad), ...(p.m.hours >= 2 ? [line(Math.random() < .5 ? 'good' : 'bad', Math.random() < .5 ? MISSION_LINES.good : MISSION_LINES.bad)] : []), line(tier === 'triumph' ? 'triumph' : good ? 'good' : 'bad', MISSION_LINES[tier])] };
}

export function dispatch(choices) {
  const p = plan(choices);
  if (!p || p.why || !pay(p.price)) return null;
  const now = Date.now(), id = `m${++guild().seq}`;
  guild().missions[id] = { id, mission: p.m.id, party: p.who.map(x => x.id), risk: p.risk.id, startedAt: now, readyAt: now + p.ms, cost: p.price, chance: p.chance, outcome: outcome(p), told: false };
  state.dominion.since ||= now;
  state.dominion.books.parties += p.price.gold;
  emit('notify', { type: 'sys', text: `${p.who.map(x => x.name).join(', ')} set out: ${p.m.name}.` });
  emit('guild-changed', {}); emit('save-now', {}); emit('state-changed');
  return guild().missions[id];
}

// ---------------- Coming home ----------------
export const ready = (m, now = Date.now()) => now >= m.readyAt;
export function collect(id) {
  const g = guild(), out = g.missions[id];
  if (!out || !ready(out)) return null;
  const o = out.outcome, m = getMission(out.mission);
  delete g.missions[id];
  for (const [item, n] of Object.entries(o.haul)) if (getItem(item)) { addItem(item, n); emit('loot', { itemId: item, qty: n, source: 'guild' }); }
  const party = out.party.map(pid => g.people[pid]).filter(Boolean);
  for (const p of party) { p.missions++; learn(p, o.xp); }
  const injured = g.people[o.injured];
  if (injured) injured.hurtUntil = Date.now() + o.hurtMs * (projectDone('gw_legends_2') ? .5 : 1);
  if (o.found && m && !g.found[m.id]) { g.found[m.id] = Date.now(); note('dom.found'); }
  const report = { at: Date.now(), mission: out.mission, party: party.map(p => p.name), tier: o.tier, haul: o.haul, beats: o.beats, xp: o.xp, injured: injured?.name || null, found: !!o.found, cost: out.cost.gold };
  g.reports = [report, ...g.reports].slice(0, GUILD.REPORTS);
  note('dom.missions');
  if (m && (o.tier === 'success' || o.tier === 'triumph') && !g.kinds[m.category]) { g.kinds[m.category] = Date.now(); note('dom.kinds'); }
  emit('guild-changed', {}); emit('save-now', {}); emit('state-changed');
  return report;
}
/** Say once that somebody is at the gate. */
export function watchGate(now = Date.now()) {
  for (const m of missions()) if (!m.told && ready(m, now)) {
    m.told = true;
    emit('notify', { type: 'gold', text: `A party is back: ${getMission(m.mission)?.name}. Their report is at the Guild.` });
    emit('guild-changed', {}); emit('state-changed');
  }
}
export { CATEGORIES, MISSIONS, itemCount, tally };
