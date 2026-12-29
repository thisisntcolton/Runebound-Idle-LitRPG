// ============================================================
// RB-PR-000 — ERA II PROGRESSION AND ECONOMY, MEASURED
//
// Runs the production modules: the XP table, the multiplier chain, action
// times, the town tick, the combat tick, offline settlement and Ascension
// payouts all come from src/. The only invented numbers are the CANDIDATE
// shard curves, which exist here and nowhere else. Nothing here changes
// the game.
//
//   npm run sim:era2            tables
//   npm run sim:era2 -- --json  the same as JSON
//
// Assumptions, stated once: crafting is supplied with materials; a player
// always works their best unlocked action; hirelings never run dry;
// Thieving is never interrupted. All of these flatter the player.
// ============================================================
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const core = await import('../src/core/state.js');
const { xpForLevel, levelForXp } = await import('../src/core/xp.js');
const { SKILLS, TRAINABLE_SKILLS, SKILL_IDS } = await import('../src/data/skills.js');
const { getItem } = await import('../src/data/items.js');
const { UPGRADES, HIRELINGS } = await import('../src/data/upgrades.js');
const { MASTERIES } = await import('../src/data/talents.js');
const { BUILDINGS, plotCost, upgradeCostFor } = await import('../src/data/town.js');
const { ZONES } = await import('../src/data/monsters.js');
const town = await import('../src/systems/town.js');
const classes = await import('../src/systems/classes.js');
const combat = await import('../src/systems/combat.js');
const skills = await import('../src/systems/skills.js');
const { processOffline } = await import('../src/systems/offline.js');
core.registerClassBonus(classes.classBonus);
core.registerTownBuff(town.townBuff);

const JSON_OUT = process.argv.includes('--json');
const report = {};
const out = (...a) => { if (!JSON_OUT) console.log(...a); };
const pad = (v, n = 9) => String(v).padStart(n);
const big = n => !Number.isFinite(n) ? '—' : Math.abs(n) >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : Math.abs(n) >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : n.toFixed(0);
const hrs = h => h >= 48 ? `${(h / 24).toFixed(1)}d` : `${h.toFixed(1)}h`;
const quantile = (xs, q) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(q * xs.length))];

/** mulberry32: every run of this file prints the same numbers. */
function seed(n) { Math.random = () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- Shard curves ----------
const LIVE = s => 1 + 0.02 * s;
/** Today's 2% a shard up to 50, then the same slope easing towards a ceiling of `c`. */
const ceiling = c => s => s <= 50 ? LIVE(s) : 2 + (c - 2) * (1 - Math.exp(-(s - 50) * 0.02 / (c - 2)));
const CURVES = {
  'A live, linear': LIVE,
  'B soft log after 50': s => 1 + 0.02 * Math.min(s, 50) + 0.25 * Math.log2(1 + Math.max(0, s - 50) / 25),
  'C square root after 50': s => s <= 50 ? LIVE(s) : 1 + Math.sqrt(s / 50),
  'D ceiling 5x': ceiling(5),
  'E ceiling 7.5x': ceiling(7.5),
  'F ceiling 10x': ceiling(10),
};
const SHARDS = [0, 50, 100, 250, 500, 1000];

out('\n=== 1. WHAT UNSPENT SHARDS MULTIPLY XP AND GOLD BY ===');
out('  ' + 'curve'.padEnd(26) + SHARDS.map(s => pad(s, 8)).join(''));
report.curves = {};
for (const [name, f] of Object.entries(CURVES)) {
  report.curves[name] = SHARDS.map(f);
  out('  ' + name.padEnd(26) + SHARDS.map(s => pad(`${f(s).toFixed(2)}x`, 8)).join(''));
}

// ---------- Representative players ----------
const PROFILES = {
  'Fresh, Era I': { era: 1, ascensions: 0, shards: 0, level: 1, ranks: 0, hire: 0, perks: {}, classId: null },
  'Third life, Era I': { era: 1, ascensions: 2, shards: 15, level: 45, ranks: 3, hire: 2, perks: { swift_learner: 1 }, classId: 'priest' },
  'New to Era II': { era: 2, ascensions: 4, shards: 60, level: 99, ranks: 6, hire: 3, perks: { swift_learner: 3, haste: 1 }, classId: 'priest', masteries: { priest: 1 } },
  'Established Era II': { era: 2, ascensions: 9, shards: 300, level: 99, ranks: 8, hire: 5, perks: { swift_learner: 10, golden_touch: 10, haste: 5 }, classId: 'priest', masteries: { priest: 2, artisan: 2, wanderer: 1 } },
  'Shard hoarder': { era: 2, ascensions: 18, shards: 1000, level: 99, ranks: 8, hire: 6, perks: { swift_learner: 10, golden_touch: 10, haste: 5, compound_interest: 5, second_shadow: 4 }, classId: 'priest', masteries: { priest: 5, artisan: 5, wanderer: 3 } },
};
function player(p) {
  const s = core.defaultState();
  Object.assign(s, { era: p.era, ascensions: p.ascensions, shards: p.shards, perks: { ...p.perks }, masteries: { ...p.masteries }, classId: p.classId });
  for (const id of SKILL_IDS) s.skills[id].xp = Math.max(s.skills[id].xp, xpForLevel(p.level));
  for (const u of UPGRADES) s.upgrades[u.id] = Math.min(u.maxLevel, p.ranks);
  for (const h of HIRELINGS) s.hirelings[h.id] = p.hire;
  core.replaceState(s);
  town.initTown();
  return s;
}
const setLevel = (id, l) => { core.state.skills[id].xp = xpForLevel(l); };
function bestAction(id, level) {
  let best = null, rate = 0;
  for (const a of SKILLS[id].actions) if (a.level <= level && core.actionOpen(a)) {
    const r = a.xp / core.actionTime(id, a); if (r > rate) { rate = r; best = a; }
  }
  return best;
}
/** XP an hour from working the best unlocked action, with the real chain. */
const xpHour = (id, level) => { const a = bestAction(id, level); return a.xp * core.xpMultiplier() * 3.6e6 / core.actionTime(id, a); };
function hoursBetween(id, from, to, scale = 1) {
  let h = 0;
  for (let l = from; l < to; l++) h += (xpForLevel(l + 1) - xpForLevel(l)) / (xpHour(id, l) * scale);
  return h;
}

out('\n=== 2. XP AN HOUR, ONE SKILL, ACTIVE (range over the nine trainable skills) ===');
report.profiles = {};
for (const [name, p] of Object.entries(PROFILES)) {
  player(p);
  const rates = TRAINABLE_SKILLS.map(id => xpHour(id, p.level));
  report.profiles[name] = { xpMult: core.xpMultiplier(), goldMult: core.goldMultiplier(), low: Math.min(...rates), median: quantile(rates, .5), high: Math.max(...rates) };
  const r = report.profiles[name];
  out(`  ${name.padEnd(20)} XP x${r.xpMult.toFixed(2).padStart(6)}  gold x${r.goldMult.toFixed(2).padStart(6)}   ${pad(big(r.low))} ${pad(big(r.median))} ${pad(big(r.high))}`);
}

out('\n=== 3. HOURS OF ACTIVE PLAY PER SKILL PAST 99 (median skill; range) ===');
const GOALS = [105, 120, 130, 165, 182, 199];
out('  ' + 'from 99 to…'.padEnd(20) + GOALS.map(g => pad(g, 16)).join(''));
report.past99 = {};
for (const name of ['New to Era II', 'Established Era II', 'Shard hoarder']) {
  player(PROFILES[name]);
  const row = GOALS.map(g => { const h = TRAINABLE_SKILLS.map(id => hoursBetween(id, 99, g)); return [quantile(h, .5), Math.min(...h), Math.max(...h)]; });
  report.past99[name] = row;
  out('  ' + name.padEnd(20) + row.map(([m, a, b]) => pad(`${m.toFixed(1)} (${a.toFixed(0)}-${b.toFixed(0)})`, 16)).join(''));
}

out('\n=== 4. WHERE NOTHING NEW UNLOCKS (gaps past 99, in active hours for a player new to Era II) ===');
player(PROFILES['New to Era II']);
report.gaps = {};
for (const id of TRAINABLE_SKILLS) {
  const marks = [99, ...new Set(SKILLS[id].actions.map(a => a.level).filter(l => l > 99).sort((a, b) => a - b)), 199];
  const gaps = marks.slice(1).map((m, i) => [marks[i], m, hoursBetween(id, marks[i], m)]);
  report.gaps[id] = gaps;
  out(`  ${id.padEnd(13)} ` + gaps.map(([a, b, h]) => `${a}→${b} ${h.toFixed(0)}h`).join('   '));
}

// ---------- Ascension loop ----------
//
// A player who does nothing but qualify again: works whichever skill gains
// a level soonest while hirelings work the rest, sells what they make for
// the lifetime-gold half of the payout, never touches combat, and keeps
// every shard unspent because that is what the live curve rewards.
function cycle(ascensions, shards, curve) {
  const s = player({ ...PROFILES['New to Era II'], ascensions, shards, level: 1, ranks: 5, hire: 3, classId: null, masteries: {} });
  const swap = curve(shards) / LIVE(shards), goal = core.ascendThreshold(ascensions);
  const level = Object.fromEntries(TRAINABLE_SKILLS.map(id => [id, 1]));
  const xp = Object.fromEntries(TRAINABLE_SKILLS.map(id => [id, 0]));
  const rate = {}, value = {};
  const price = id => {
    const a = bestAction(id, level[id]);
    rate[id] = xpHour(id, level[id]) * swap;
    value[id] = Object.entries(a.output).reduce((n, [i, q]) => n + (getItem(i)?.sell || 0) * q, 0) * 3.6e6 / core.actionTime(id, a);
  };
  const helper = Object.fromEntries(TRAINABLE_SKILLS.map(id => [id, core.hirelingRate(id)]));
  TRAINABLE_SKILLS.forEach(price);
  const goldMult = core.goldMultiplier() * swap;
  let hours = 0, gold = 0; const fixed = 10 + 3;             // Hitpoints 10, three combat skills at 1
  const total = () => fixed + TRAINABLE_SKILLS.reduce((n, id) => n + level[id], 0);
  while (total() < goal && hours < 5000) {
    let pick = null, soonest = Infinity;
    for (const id of TRAINABLE_SKILLS) if (level[id] < 199) {
      const t = (xpForLevel(level[id] + 1) - xp[id]) / rate[id]; if (t < soonest) { soonest = t; pick = id; }
    }
    const dt = Math.max(soonest, 1 / 3600);
    for (const id of TRAINABLE_SKILLS) {
      const work = (id === pick ? 1 : 0) + helper[id];
      xp[id] += rate[id] * work * dt; gold += value[id] * work * dt * goldMult;
      const now = Math.min(199, levelForXp(xp[id])); if (now !== level[id]) { level[id] = now; price(id); }
    }
    hours += dt;
  }
  for (const id of TRAINABLE_SKILLS) s.skills[id].xp = xpForLevel(level[id]);
  s.lifetimeGold = gold;
  return { hours, shards: core.pendingShards(), gold };
}
out('\n=== 5. ASCENDING ON REPEAT, NEVER SPENDING A SHARD ===');
out('  hours for that cycle / unspent shards afterwards');
const SHOW = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30];
out('  ' + 'cycle'.padEnd(26) + SHOW.map(c => pad(c, 11)).join(''));
report.ascension = {};
for (const [name, f] of Object.entries(CURVES)) {
  let shards = 0, sum = 0; const rows = [];
  for (let n = 0; n < 30; n++) { const c = cycle(n, shards, f); shards += c.shards; sum += c.hours; rows.push({ cycle: n + 1, hours: c.hours, shards, per: c.shards / c.hours, total: sum }); }
  report.ascension[name] = rows;
  out('  ' + name.padEnd(26) + SHOW.map(c => pad(`${rows[c - 1].hours.toFixed(1)}/${rows[c - 1].shards}`, 11)).join(''));
  out('  ' + '  shards an hour'.padEnd(26) + SHOW.map(c => pad(rows[c - 1].per.toFixed(1), 11)).join(''));
}

// ---------- Town ----------
const STAFF = i => ({ id: `s${i}`, name: 'W', icon: '', trait: 'diligent', skill: 4, wage: 58, assigned: null });
const BINS = { any_resource: 'iron_ore', any_food: 'salmon', any_herb: 'herb_mooncap', any_bar: 'steel_bar' };
function townOf(list, level) {
  core.state.town.unlocked = true; core.state.town.staff = {};
  let n = 0;
  core.state.town.plots.forEach((plot, i) => {
    const id = list[i % list.length];
    if (!list.length || i >= 9) return;
    const def = BUILDINGS[id];
    Object.assign(plot, { owned: true, building: id, level, progress: 0, stock: Object.fromEntries(Object.keys(def.inputs).map(c => [BINS[c], 1e9])) });
    for (let k = 0; k < town.staffSlotsFor(def); k++) core.state.town.staff[`s${n}`] = { ...STAFF(n++), assigned: i };
  });
}
const BUILDS = {
  'One of each': Object.keys(BUILDINGS), '9 Gilded Beans': ['cafe'], '9 Market Stalls': ['market_stall'], '9 Smithies': ['smithy'],
  '9 Inns': ['inn'], '9 Quarries': ['quarry'], '3 Beans, 3 Inns, 3 Smithies': ['cafe', 'inn', 'smithy'],
};
out('\n=== 6. A NINE-PLOT TOWN AT LEVEL 5, ONE HOUR OF THE REAL TICK (ordinary mid-tier stock) ===');
out('  ' + 'build'.padEnd(30) + pad('net/h, 0 sh', 13) + pad('60 shards', 12) + pad('300', 12) + pad('1000', 12) + '   town-wide bonuses, even while out of stock');
report.town = {};
for (const [name, list] of Object.entries(BUILDS)) {
  const row = [];
  for (const shards of [0, 60, 300, 1000]) {
    const nets = [];
    for (let k = 0; k < 5; k++) {
      seed(100 + k); player({ ...PROFILES['New to Era II'], shards }); townOf(list, 5);
      core.state.gold = 1e12; const before = core.state.gold;
      for (let t = 0; t < 3600; t++) town.tickTown(1000);
      nets.push(core.state.gold - before);
    }
    row.push([quantile(nets, .5), Math.min(...nets), Math.max(...nets)]);
  }
  const buffs = town.activeTownBuffs().map(b => `${b.key} ${b.key === 'offline_hours' ? `+${b.total}h` : `+${Math.round(b.total * 100)}%`}`).join(', ');
  report.town[name] = { net: row, buffs };
  out('  ' + name.padEnd(30) + row.map(([m], i) => pad(big(m), i ? 12 : 13)).join('') + `   ${buffs}`);
}
{ // Does a dry building keep its bonus?
  player(PROFILES['New to Era II']); townOf(['cafe'], 5);
  for (const p of core.state.town.plots) p.stock = {};
  report.dryBuff = town.townBuff('xp');
  out(`  Nine Beans with EMPTY storerooms still give +${Math.round(report.dryBuff * 100)}% XP (one gives +15%).`);
}

out('\n=== 7. WHAT MORE LAND WOULD COST ON TODAY\'S FORMULA ===');
report.land = [];
const mixed = report.town['One of each'].net.map(([m]) => m);
for (const [a, b] of [[9, 12], [12, 15], [15, 18]]) {
  let g = 0; for (let i = a; i < b; i++) g += plotCost(i).gold;
  report.land.push({ from: a, to: b, gold: g, hours: mixed.map(m => g / m) });
  out(`  plots ${a + 1}-${b}: ${pad(big(g))} gold = ${mixed.map((m, i) => `${hrs(g / m)} at ${[0, 60, 300, 1000][i]} shards`).join(', ')}`);
}
{ let g = 0; for (let i = 0; i < 9; i++) g += plotCost(i).gold; let up = 0; for (const b of Object.values(BUILDINGS)) { up += b.cost.gold; for (let l = 1; l < 5; l++) up += upgradeCostFor(b, l).gold; }
  report.existingTown = { land: g, buildings: up }; out(`  (for scale: the first nine plots cost ${big(g)}; one of each building to level 5 costs ${big(up)})`); }

// ---------- Offline against active ----------
out('\n=== 8. EIGHT HOURS AWAY AGAINST EIGHT HOURS PRESENT ===');
report.offline = {};
for (const name of ['Third life, Era I', 'New to Era II', 'Established Era II']) {
  const run = away => {
    seed(7); const s = player(PROFILES[name]); s.town.unlocked = false;
    s.activity = { type: 'skill', skillId: 'mining', actionId: bestAction('mining', core.skillLevel('mining')).id, progress: 0 };
    for (const id of TRAINABLE_SKILLS) s.hirelings[HIRELINGS.find(h => h.skill === id).id] = id === 'woodcutting' ? PROFILES[name].hire : 0;
    s.hirelingTask = { woodcutting: bestAction('woodcutting', core.skillLevel('woodcutting')).id };
    const b = [s.skills.mining.xp, s.skills.woodcutting.xp];
    if (away) processOffline(8 * 3600); else for (let t = 0; t < 8 * 3600; t++) { skills.tickActiveSkill(1000); skills.tickHirelings(1000); }
    return [s.skills.mining.xp - b[0], s.skills.woodcutting.xp - b[1]];
  };
  const a = run(false), b = run(true);
  report.offline[name] = { active: a, offline: b };
  out(`  ${name.padEnd(20)} your skill: ${big(a[0])} present, ${big(b[0])} away (${(100 * b[0] / a[0]).toFixed(0)}%)   hireling: ${big(a[1])} / ${big(b[1])} (${(100 * b[1] / a[1]).toFixed(0)}%)`);
}
out('  Combat earns nothing while away, by design.');

// ---------- Combat by class ----------
out('\n=== 9. AN HOUR IN THE DRAGONSPIRE, EVERY CLASS (all skills 99, Runite, new to Era II; median of 5, p10-p90) ===');
report.classes = {};
const TIME = 3600, foods = ['leviathan_steak', 'lobster'].find(id => getItem(id));
for (const id of Object.keys(MASTERIES)) {
  const xpRuns = [], goldRuns = [], deaths = [];
  for (let k = 0; k < 5; k++) {
    seed(31 * k + 5); const s = player({ ...PROFILES['New to Era II'], classId: id });
    for (const slot of ['weapon', 'helmet', 'chest', 'legs', 'boots']) if (getItem(`runite_${slot}`)) s.equipment[slot] = `runite_${slot}`;
    s.inventory[foods] = 1e6;
    if (id === 'beastmaster') { s.pets.owned.p = { id: 'p', species: 'dog', name: 'B', trait: 'greedy', xp: 6000, stage: 'adult', hunger: 100, happy: 100, careAt: Date.now(), bornAt: Date.now() }; s.pets.active = 'p'; }
    const zone = ZONES.find(z => z.id === 'dragonspire') || ZONES.filter(z => z.level <= 70).at(-1), m = zone.monsters[0];
    const b = SKILL_IDS.reduce((n, i) => n + s.skills[i].xp, 0);
    let fell = 0;
    for (let t = 0; t < TIME * 10; t++) { if (s.activity?.type !== 'combat') { if (t) fell++; combat.startCombat(zone.id, m.id); } combat.tickCombat(100); }
    xpRuns.push(SKILL_IDS.reduce((n, i) => n + s.skills[i].xp, 0) - b); goldRuns.push(s.lifetimeGold); deaths.push(fell);
  }
  report.classes[id] = { xp: quantile(xpRuns, .5), xpLow: quantile(xpRuns, .1), xpHigh: quantile(xpRuns, .9), gold: quantile(goldRuns, .5), deaths: quantile(deaths, .5) };
  const r = report.classes[id];
  out(`  ${id.padEnd(12)} XP ${pad(big(r.xp))} (${big(r.xpLow)}-${big(r.xpHigh)})   gold ${pad(big(r.gold))}   deaths ${r.deaths}`);
}

// ---------- Ceilings ----------
//
// The shard bonus is one factor in the live XP and gold chains, so a curve is
// played on the real code by giving the player the number of shards that the
// LIVE formula turns into the same multiplier.
const CEILINGS = Object.fromEntries(Object.entries(CURVES).filter(([n]) => /live|ceiling/.test(n)));
const as = (f, shards) => (f(shards) - 1) / 0.02;
const HELD = [15, 60, 100, 150, 300, 500, 1000, 2000];
out('\n=== 10. WHAT A CEILING DOES TO A PLAYER ON THE DAY IT ARRIVES (multiplier, and change from live) ===');
out('  ' + 'shards held'.padEnd(20) + HELD.map(s => pad(s, 14)).join(''));
report.ceilings = { held: HELD, day: {}, next: {}, past99: {}, town: {} };
for (const [name, f] of Object.entries(CEILINGS)) {
  report.ceilings.day[name] = HELD.map(s => [f(s), f(s) / LIVE(s) - 1]);
  report.ceilings.next[name] = HELD.map(s => 100 * (f(s + 10) / f(s) - 1));
  out('  ' + name.padEnd(20) + report.ceilings.day[name].map(([m, d]) => pad(`${m.toFixed(2)}x ${d < -.0005 ? `${(100 * d).toFixed(0)}%` : '='}`, 14)).join(''));
  out('  ' + '  +10 shards adds'.padEnd(20) + report.ceilings.next[name].map(v => pad(`${v.toFixed(1)}%`, 14)).join(''));
}
out('\n=== 11. ONE SKILL, 99 TO 120 / 150 / 199, IN ACTIVE HOURS (median skill), BY SHARDS HELD ===');
for (const [who, balances] of [['New to Era II', [60, 150]], ['Established Era II', [300, 500]], ['Shard hoarder', [1000, 2000]]]) for (const held of balances) {
  const row = {};
  for (const [name, f] of Object.entries(CEILINGS)) { player({ ...PROFILES[who], shards: as(f, held) }); row[name] = [120, 150, 199].map(g => quantile(TRAINABLE_SKILLS.map(id => hoursBetween(id, 99, g)), .5)); }
  report.ceilings.past99[`${who}, ${held}`] = row;
  out('  ' + `${who}, ${held}`.padEnd(26) + Object.entries(row).map(([n, r]) => pad(`${n.replace(/^. (ceiling )?/, '').replace(', linear', '')}: ${r.map(h => h.toFixed(1)).join(' / ')}`, 27)).join(''));
}
out('\n=== 12. TOWN NET AN HOUR, ONE OF EACH AT LEVEL 5, BY SHARDS HELD ===');
out('  ' + 'shards held'.padEnd(20) + [60, 150, 300, 500, 1000, 2000].map(s => pad(s, 11)).join(''));
function netHour(setup, runs = 3, hours = 1) {
  const nets = [];
  for (let k = 0; k < runs; k++) { seed(100 + k); setup(); core.state.gold = 1e12; const b = core.state.gold; for (let t = 0; t < 3600 * hours; t++) town.tickTown(1000); nets.push((core.state.gold - b) / hours); }
  return quantile(nets, .5);
}
for (const [name, f] of Object.entries(CEILINGS)) {
  report.ceilings.town[name] = [60, 150, 300, 500, 1000, 2000].map(s => netHour(() => { player({ ...PROFILES['New to Era II'], shards: as(f, s) }); townOf(Object.keys(BUILDINGS), 5); }));
  out('  ' + name.padEnd(20) + report.ceilings.town[name].map(v => pad(big(v), 11)).join(''));
}

// ---------- Milestone 1 ----------
const { PROJECTS } = await import('../src/data/districts.js');
const { CIVIC_BUILDINGS, WORK_ORDERS } = await import('../src/data/town.js');
const wh = await import('../src/systems/warehouse.js');
const done = ids => Object.fromEntries(ids.map(id => [id, { given: {}, doneAt: 1 }]));
const ALL = PROJECTS.map(p => p.id);
out('\n=== 13. WHAT THE MERCHANT QUARTER COSTS, IN HOURS ===');
out('  Making hours: gathering and smelting every item yourself, one at a time, no hirelings.');
out('  Gold hours: earned only by a nine-business town (one of each, level 3), with nothing sold by hand.');
const makers = Object.entries(SKILLS).flatMap(([skill, d]) => (d.actions || []).map(a => ({ skill, a })));
const maker = id => makers.filter(m => m.a.output?.[id]).sort((x, y) => x.a.level - y.a.level)[0];
function makeMs(id) { // one unit, everything in it included
  const o = Object.values(WORK_ORDERS).find(w => w.makes === id);
  if (o) return Object.entries(o.inputs).reduce((n, [i, q]) => n + q * makeMs(i), 0);
  const m = maker(id); if (!m) return 0;
  return (core.actionTime(m.skill, m.a) + Object.entries(m.a.input || {}).reduce((n, [i, q]) => n + q * makeMs(i), 0)) / m.a.output[id];
}
const steps = [
  ['Charter (3 plots)', PROJECTS[0].needs], ['Town Hall', { gold: CIVIC_BUILDINGS.pr_town_hall.cost.gold, ...CIVIC_BUILDINGS.pr_town_hall.cost.items }],
  ['Cinderworks Gate', PROJECTS[1].needs], ['Warehouse', { gold: CIVIC_BUILDINGS.pr_warehouse.cost.gold, ...CIVIC_BUILDINGS.pr_warehouse.cost.items }], ['Great Warehouse', PROJECTS[2].needs]];
report.m1 = { steps: {} };
for (const [who, held] of [['New to Era II', 60], ['Established Era II', 300]]) {
  const income = netHour(() => { player(PROFILES[who]); townOf(Object.keys(BUILDINGS), 3); });
  player(PROFILES[who]); core.state.town.projects = done(ALL);
  let tg = 0, tm = 0; const rows = steps.map(([name, needs]) => {
    const g = needs.gold / income, m = Object.entries(needs).reduce((n, [id, q]) => id === 'gold' ? n : n + q * makeMs(id), 0) / 3.6e6; tg += g; tm += m;
    return [name, g, m];
  });
  report.m1.steps[who] = { income, rows, gold: tg, making: tm };
  out(`  ${who} (${held} shards, town earns ${big(income)}/h): ` + rows.map(([n, g, m]) => `${n} ${g.toFixed(1)}h gold + ${m.toFixed(1)}h making`).join('; ') + `; ALL ${tg.toFixed(1)}h + ${tm.toFixed(1)}h`);
}
out('  Not makeable by a skill (found or bought): ' + [...new Set(steps.flatMap(([, n]) => Object.keys(n)))].filter(id => id !== 'gold' && !maker(id) && !Object.values(WORK_ORDERS).some(o => o.makes === id)).join(', '));

out('\n=== 14. WHAT THE QUARTER DOES TO TOWN INCOME (60 shards, level 3, net gold an hour) ===');
const base = () => { player(PROFILES['New to Era II']); townOf(Object.keys(BUILDINGS), 3); };
const extra = (list, projects = ALL) => { base(); core.state.town.projects = done(projects); town.initTown(); let n = 500;
  list.forEach((id, k) => { const plot = core.state.town.plots[9 + k], def = BUILDINGS[id]; Object.assign(plot, { owned: true, building: id, level: def ? 3 : 1, stock: def ? Object.fromEntries(Object.keys(def.inputs).map(c => [BINS[c], 1e9])) : {} });
    if (def) for (let j = 0; j < town.staffSlotsFor(def); j++) core.state.town.staff['x' + n] = { ...STAFF(n++), assigned: 9 + k }; }); };
const cases = {
  'Nine plots, as live': base,
  '+ 3 businesses (now impossible)': () => extra(['smithy', 'inn', 'cafe']),
  '+ Hall, Warehouse, 1 business': () => extra(['pr_town_hall', 'pr_warehouse', 'smithy']),
  '  same, one smithy on frames': () => { extra(['pr_town_hall', 'pr_warehouse', 'smithy']); town.setOrder(11, 'caravan_frame'); core.state.town.plots[11].stock = { pr_emberforge_ember_steel: 1e9, elder_log: 1e9 }; },
};
report.m1.town = {};
for (const [name, f] of Object.entries(cases)) { const v = report.m1.town[name] = netHour(f, 5); out('  ' + name.padEnd(36) + pad(big(v), 10) + `  ${(100 * (v / report.m1.town['Nine plots, as live'] - 1)).toFixed(0)}%`); }
{ // The same finite goods, on four businesses: split by guesswork, or shared from the shelves.
  const goods = 4000, list = ['market_stall', 'market_stall', 'market_stall', 'market_stall'], levels = [1, 2, 4, 5];
  const set = () => { player(PROFILES['New to Era II']); core.state.town.projects = done(ALL); core.state.town.unlocked = true; town.initTown(); core.state.town.plots[10] = { owned: true, building: 'pr_warehouse', level: 1, stock: {}, progress: 0 };
    list.forEach((b, i) => { Object.assign(core.state.town.plots[i], { owned: true, building: b, level: levels[i], stock: {} }); core.state.town.staff['q' + i] = { ...STAFF(i), assigned: i }; }); };
  const row = [['split evenly by hand', () => { set(); list.forEach((_, i) => { core.state.town.plots[i].stock.iron_ore = goods / 4; }); }], ['shared from the Warehouse', () => { set(); core.state.inventory.iron_ore = goods; wh.deposit('iron_ore'); }]]
    .map(([n, f]) => [n, 8 * netHour(f, 3, 8)]);
  report.m1.sharing = row; out(`  ${goods} iron ore, four stalls of different levels, 8 hours: ` + row.map(([n, v]) => `${n} ${big(v)}`).join(', '));
}
{ const v = id => getItem(id).sell, ore = 'pr_emberforge_cinder_iron';
  player(PROFILES['New to Era II']); core.state.town.projects = done(ALL);
  const perHour = (id, skill) => v(id) * 3.6e6 / makeMs(id);
  report.m1.value = Object.fromEntries(['runite_ore', ore, 'runite_bar', 'pr_emberforge_ember_steel', 'pr_bridge_caravan_frame'].map(id => [id, perHour(id)]));
  out('  Vendor gold for an hour of making, before multipliers: ' + Object.entries(report.m1.value).map(([id, n]) => `${getItem(id).name} ${big(n)}`).join(', '));
  const xp = (skill, id) => { const a = SKILLS[skill].actions.find(x => x.id === id); return a.xp * 3.6e6 / core.actionTime(skill, a); };
  report.m1.xp = { runite: xp('mining', 'runite'), cinder: xp('mining', 'cinder_iron'), runite_bar: xp('smithing', 'runite_bar'), ember_steel: xp('smithing', 'ember_steel') };
  out('  Base XP an hour: ' + Object.entries(report.m1.xp).map(([n, x]) => `${n} ${big(x)}`).join(', ')); }

// ---------- Balance investigation: nothing below is in the game ----------
//
// One plot, fully staffed, from the panel's own report (which the tick is
// tested to match). `goods` is what its stock would have fetched if the
// player had sold it instead, at the same gold multiplier.
const KINDS = Object.keys(BUILDINGS);
function plotHour(kind, level = 5, shards = 60) {
  player({ ...PROFILES['New to Era II'], shards }); townOf([kind], level);
  // One plot only, so that nine Market Stalls do not raise their own prices here.
  core.state.town.plots.forEach((p, i) => { if (i) Object.assign(p, { building: null, level: 0 }); });
  const r = town.plotReport(0), per = 3.6e6 / r.cycleMs, def = BUILDINGS[kind];
  const units = Object.values(r.needs).reduce((n, q) => n + q, 0) * per;
  const made = Object.entries({ ...def.generates }).reduce((n, [id, q]) => n + getItem(id).sell * Math.round(q * level * r.mods.output), 0) * per * core.goldMultiplier();
  return { rev: r.revenuePerCycle * per, wage: r.wagePerCycle * per, units, goods: r.goodsValue * per * core.goldMultiplier(), made };
}
out('\n=== 15. WHY INNS WIN: ONE LEVEL 5 PLOT, AN HOUR, 60 SHARDS ===');
out('  ' + 'business'.padEnd(16) + ['takings', 'wages', 'net', 'goods used', 'their value', 'net less goods', 'raw goods made'].map(t => pad(t, 15)).join(''));
const UNIT = report.units = Object.fromEntries(KINDS.map(k => [k, plotHour(k)]));
for (const [k, u] of Object.entries(UNIT)) out('  ' + k.padEnd(16) + [u.rev, u.wage, u.rev - u.wage, u.units, u.goods, u.rev - u.wage - u.goods + u.made, u.made].map(v => pad(big(v), 15)).join(''));

// Every way to fill nine plots: 24,310 of them.
const FILLS = []; (function pick(i, left, now) { if (i === KINDS.length - 1) { FILLS.push([...now, left]); return; } for (let n = 0; n <= left; n++) pick(i + 1, left - n, [...now, n]); })(0, 9, []);
const show = f => f.map((n, i) => n ? `${n} ${KINDS[i]}` : '').filter(Boolean).join(', ');
const only = k => KINDS.map(x => x === k ? 9 : 0), EACH = KINDS.map(() => 1);
// Which goods a business makes that another uses. Real links: they exist in the live data.
const FEEDS = { hatchery: ['cafe', 'inn'], herb_garden: ['apothecary'], quarry: ['smithy', 'market_stall'], lumber_yard: ['market_stall', 'inn'], market_stall: ['inn'], cafe: ['inn'], apothecary: ['cafe'], smithy: ['quarry', 'lumber_yard'] };
/** The nth business of a kind takes this share of a full day's custom. */
const demand = (free, step, floor) => n => n <= free ? 1 : Math.max(floor, 1 - step * (n - free));
const flat = () => 1;
const MODELS = {
  'Live': { crowd: flat, bonus: () => 0 },
  'Demand, gentle: 3 full, then -15%, floor 40%': { crowd: demand(3, .15, .4), bonus: () => 0 },
  'Demand, firm: 2 full, then -20%, floor 25%': { crowd: demand(2, .2, .25), bonus: () => 0 },
  'Chains: +12% per supplier standing (max 2)': { crowd: flat, bonus: (f, i) => .12 * Math.min(2, KINDS.filter((k, j) => f[j] && FEEDS[k]?.includes(KINDS[i])).length) },
  'Variety: +4% per different business past 3': { crowd: flat, bonus: f => .04 * Math.max(0, f.filter(Boolean).length - 3) },
  'Specialised: +15% to the most common kind': { crowd: flat, bonus: (f, i) => f[i] === Math.max(...f) && f[i] >= 3 ? .15 : 0 },
  'Gentle demand + chains + variety': { crowd: demand(3, .15, .4), bonus: (f, i) => .12 * Math.min(2, KINDS.filter((k, j) => f[j] && FEEDS[k]?.includes(KINDS[i])).length) + .04 * Math.max(0, f.filter(Boolean).length - 3) },
};
/** Takings move; wages and goods do not. That is what custom means. */
function income(f, m, goods) {
  let sum = 0;
  f.forEach((n, i) => { const u = UNIT[KINDS[i]], b = 1 + m.bonus(f, i); for (let c = 1; c <= n; c++) sum += u.rev * m.crowd(c) * b - u.wage - (goods ? u.goods - u.made : 0); });
  return sum;
}
out('\n=== 16. WHAT WOULD MAKE A MIXED TOWN WORTH BUILDING (level 5, 60 shards; net gold an hour, goods free / goods at vendor value) ===');
out('  ' + 'rule'.padEnd(48) + pad('nine Inns', 18) + pad('one of each', 18) + '   Inns : mix   best of all 24,310 towns, goods free | goods counted');
report.models = {};
for (const [name, m] of Object.entries(MODELS)) {
  const best = goods => FILLS.reduce((b, f) => { const v = income(f, m, goods); return v > b[0] ? [v, f] : b; }, [-Infinity]);
  const [a, c] = [best(false), best(true)], inns = [income(only('inn'), m), income(only('inn'), m, true)], each = [income(EACH, m), income(EACH, m, true)];
  report.models[name] = { inns, each, best: [a[0], show(a[1])], bestCounted: [c[0], show(c[1])] };
  out('  ' + name.padEnd(48) + pad(inns.map(big).join(' / '), 18) + pad(each.map(big).join(' / '), 18) + `   ${(inns[0] / each[0]).toFixed(2)} / ${(inns[1] / each[1]).toFixed(2)}` + `   ${big(a[0])} ${show(a[1])} | ${big(c[0])} ${show(c[1])}`);
}
out('\n=== 17. TOWN-WIDE BONUSES FROM NINE OF A KIND: ADDED UP (LIVE), OR EACH FURTHER ONE WORTH HALF ===');
report.stack = {};
for (const k of KINDS) { const b = BUILDINGS[k].buff; if (!b) continue; const one = b.value * 5; let half = 0; for (let i = 0; i < 9; i++) half += one / 2 ** i;
  report.stack[k] = [one, one * 9, half]; const t = v => b.key === 'offline_hours' ? `+${v.toFixed(1)}h` : `+${Math.round(100 * v)}%`; out(`  ${k.padEnd(14)} ${b.key.padEnd(18)} one ${t(one).padStart(7)}   nine, live ${t(one * 9).padStart(7)}   nine, halving ${t(half).padStart(7)}`); }

out('\n=== 18. THE QUARTER\'S ONE OPEN PARCEL: INCOME ADDED BY EACH CHOICE (same level throughout) ===');
report.open = {};
const mixAt = (level, shards, extraKind) => () => { player({ ...PROFILES['New to Era II'], shards }); townOf(KINDS, level); if (!extraKind) return; core.state.town.projects = done(ALL); town.initTown();
  const def = BUILDINGS[extraKind]; Object.assign(core.state.town.plots[11], { owned: true, building: extraKind, level, stock: Object.fromEntries(Object.keys(def.inputs).map(c => [BINS[c], 1e9])) });
  for (let j = 0; j < town.staffSlotsFor(def); j++) core.state.town.staff['z' + j] = { ...STAFF(900 + j), assigned: 11 }; };
for (const [level, shards] of [[1, 60], [3, 60], [5, 60], [5, 300], [5, 1000]]) {
  const b = netHour(mixAt(level, shards)), row = report.open[`${level}/${shards}`] = Object.fromEntries(KINDS.map(k => [k, netHour(mixAt(level, shards, k)) / b - 1]));
  out(`  level ${level}, ${String(shards).padStart(4)} shards: ` + Object.entries(row).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} +${Math.round(100 * v)}%`).join(', '));
}

// ---------- Fate Shards: a 10x ceiling, XP and gold on their own curves ----------
/** 2% a shard to 50, as today, then towards 10x. `half` is how many more shards reach half way from 2x. */
const toTen = half => s => s <= 50 ? LIVE(s) : 2 + 8 * (s - 50) / (s - 50 + half);
const quick = CURVES['F ceiling 10x'];
const PAIRS = {
  'Live': [LIVE, LIVE], 'Fast (last review) for both': [quick, quick], 'Long tail for both (400)': [toTen(400), toTen(400)],
  'XP 400, gold 800': [toTen(400), toTen(800)], 'XP 400, gold 1,600': [toTen(400), toTen(1600)], 'XP 800, gold 400': [toTen(800), toTen(400)],
};
const STEPS = [50, 60, 100, 150, 300, 500, 1000, 2000, 5000];
out('\n=== 19. TOWARDS 10x, XP AND GOLD APART: XP / GOLD MULTIPLIER BY SHARDS HELD ===');
out('  ' + 'curves'.padEnd(30) + STEPS.map(s => pad(s, 13)).join(''));
report.pairs = {};
for (const [name, [x, g]] of Object.entries(PAIRS)) { report.pairs[name] = { mult: STEPS.map(s => [x(s), g(s)]) }; out('  ' + name.padEnd(30) + STEPS.map(s => pad(`${x(s).toFixed(2)}/${g(s).toFixed(2)}`, 13)).join('')); }
out('  What 10 more shards add at 100 / 300 / 1,000 / 2,000:');
for (const [n, f] of [['live', LIVE], ['fast', quick], ['400', toTen(400)], ['800', toTen(800)], ['1,600', toTen(1600)]]) out('    ' + n.padEnd(8) + [100, 300, 1000, 2000].map(s => pad(`+${(100 * (f(s + 10) / f(s) - 1)).toFixed(2)}%`, 9)).join(''));

/** Section 5's loop with the two halves of the bonus moved separately. */
function cycle2(n, shards, [x, g]) {
  const s = player({ ...PROFILES['New to Era II'], ascensions: n, shards, level: 1, ranks: 5, hire: 3, classId: null, masteries: {} });
  const sx = x(shards) / LIVE(shards), sg = g(shards) / LIVE(shards), goal = core.ascendThreshold(n), ids = TRAINABLE_SKILLS;
  const level = Object.fromEntries(ids.map(i => [i, 1])), xp = Object.fromEntries(ids.map(i => [i, 0])), rate = {}, value = {}, helper = Object.fromEntries(ids.map(i => [i, core.hirelingRate(i)]));
  const price = i => { const a = bestAction(i, level[i]); rate[i] = xpHour(i, level[i]) * sx; value[i] = Object.entries(a.output).reduce((v, [o, q]) => v + (getItem(o)?.sell || 0) * q, 0) * 3.6e6 / core.actionTime(i, a); };
  ids.forEach(price); const gm = core.goldMultiplier() * sg; let hours = 0, gold = 0;
  const total = () => 13 + ids.reduce((v, i) => v + level[i], 0);
  while (total() < goal && hours < 5000) {
    let pickd = null, soon = Infinity; for (const i of ids) if (level[i] < 199) { const t = (xpForLevel(level[i] + 1) - xp[i]) / rate[i]; if (t < soon) { soon = t; pickd = i; } }
    const dt = Math.max(soon, 1 / 3600);
    for (const i of ids) { const w = (i === pickd ? 1 : 0) + helper[i]; xp[i] += rate[i] * w * dt; gold += value[i] * w * dt * gm; const l = Math.min(199, levelForXp(xp[i])); if (l !== level[i]) { level[i] = l; price(i); } }
    hours += dt;
  }
  for (const i of ids) s.skills[i].xp = xpForLevel(level[i]); s.lifetimeGold = gold;
  return { hours, shards: core.pendingShards() };
}
out('\n=== 20. THE SAME PAIRS, ASCENDING ON REPEAT AND NEVER SPENDING (hours for that cycle / shards held after) ===');
const AT = [3, 5, 8, 10, 15, 20, 30]; out('  ' + 'curves'.padEnd(30) + AT.map(c => pad(c, 12)).join('') + pad('total hours', 13));
for (const [name, p] of Object.entries(PAIRS)) { let held = 0, sum = 0; const rows = []; for (let n = 0; n < 30; n++) { const c = cycle2(n, held, p); held += c.shards; sum += c.hours; rows.push([c.hours, held]); }
  report.pairs[name].loop = rows; out('  ' + name.padEnd(30) + AT.map(c => pad(`${rows[c - 1][0].toFixed(1)}/${rows[c - 1][1]}`, 12)).join('') + pad(sum.toFixed(0), 13)); }

out('\n=== 21. THE SAME PAIRS: HOURS FROM 99 TO 120 / 150 / 199 (median skill), AND MIXED TOWN NET AN HOUR ===');
for (const [name, [x, g]] of Object.entries(PAIRS)) {
  const row = [['New to Era II', 60], ['Established Era II', 300], ['Shard hoarder', 1000], ['Shard hoarder', 2000]].map(([who, held]) => {
    player({ ...PROFILES[who], shards: as(x, held) }); const h = [120, 150, 199].map(t => quantile(TRAINABLE_SKILLS.map(i => hoursBetween(i, 99, t)), .5));
    return [held, h, netHour(() => { player({ ...PROFILES['New to Era II'], shards: as(g, held) }); townOf(KINDS, 5); }, 1)]; });
  report.pairs[name].pace = row; out('  ' + name.padEnd(30) + row.map(([s, h, n]) => pad(`${s}: ${h.map(v => v.toFixed(1)).join('/')} ${big(n)}`, 30)).join(''));
}
out('\n=== 22. MOVING OVER WITHOUT A PERMANENT EXCEPTION: XP MULTIPLIER BY WEEK, EIGHT EQUAL STEPS (XP 400) ===');
report.ease = {};
for (const held of [100, 300, 1000, 2000]) { const from = LIVE(held), to = toTen(400)(held), step = (to / from) ** (1 / 8); report.ease[held] = { from, to, step }; out(`  ${String(held).padStart(5)} shards: ` + Array.from({ length: 9 }, (_, w) => `${(from * step ** w).toFixed(1)}x`).join(' → ') + `   (${(100 * (step - 1)).toFixed(0)}% a week)`); }
if (JSON_OUT) console.log(JSON.stringify(report, null, 1));

