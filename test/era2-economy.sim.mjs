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
const CURVES = {
  'A live, linear': LIVE,
  'B soft log after 50': s => 1 + 0.02 * Math.min(s, 50) + 0.25 * Math.log2(1 + Math.max(0, s - 50) / 25),
  'C square root after 50': s => s <= 50 ? LIVE(s) : 1 + Math.sqrt(s / 50),
  'D saturating at 5x': s => s <= 50 ? LIVE(s) : 2 + 3 * (1 - Math.exp(-(s - 50) / 150)),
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
  for (const a of SKILLS[id].actions) if (a.level <= level) {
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
if (JSON_OUT) console.log(JSON.stringify(report, null, 1));

