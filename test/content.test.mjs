// CONTENT VALIDATION — every unlockable must be reachable.
//
// A Codex entry whose condition can never be satisfied, or an encounter
// option nobody can afford, is invisible content: it costs the same to
// write and delivers nothing. This checks both by construction.
import { CODEX, CATEGORIES } from '../src/data/codex.js';
import { ITEMS } from '../src/data/items.js';
import { ZONES } from '../src/data/monsters.js';
import { SKILLS, SKILL_IDS } from '../src/data/skills.js';
import { BUILDINGS } from '../src/data/town.js';
import { ENCOUNTERS } from '../src/data/encounters.js';
import { CHAINS } from '../src/data/adventure.js';
import { KEPT, LOST } from '../src/data/persistence.js';
import { DUNGEONS } from '../src/data/dungeons.js';
import { RARITY_TIERS, RARITY_PROFILES } from '../src/data/loot.js';
import { readFileSync } from 'node:fs';
import { TIDBITS } from '../src/data/codex.js';
import { TRAINABLE_SKILLS } from '../src/data/skills.js';

const monsterIds = new Set();
for (const z of ZONES) for (const m of z.monsters) monsterIds.add(m.id);
const statKeys = new Set(['kills','deaths','actions','itemsSold','bossKills','highestDamage',
  'offlineEarnings','aurelionKills','flamesFed','dungeonRuns','potionsDrunk','enchants','riftsSealed']);
const FLAGS = new Set(['first_hireling','town_razed','descended','vigil_seen','vigil_felled']);

let bad = 0, ok = 0;
const seenIds = new Set();
for (const e of CODEX) {
  const fail = m => { console.log(`  ✗ ${e.id}: ${m}`); bad++; };
  if (seenIds.has(e.id)) fail('duplicate id');
  seenIds.add(e.id);
  if (!CATEGORIES[e.cat]) fail(`unknown category "${e.cat}"`);
  if (!e.title || !e.text) fail('missing title or text');
  const w = e.when;
  if (!w) { fail('no unlock condition'); continue; }
  const keys = Object.keys(w);
  if (keys.length !== 1) fail(`expected exactly one condition, got ${keys.join(',')}`);
  if (w.skill) {
    if (!SKILLS[w.skill.id]) fail(`unknown skill "${w.skill.id}"`);
    else if (w.skill.level > 99) fail(`skill level ${w.skill.level} above the cap`);
  }
  if (w.killsOf && !monsterIds.has(w.killsOf.id)) fail(`unknown monster "${w.killsOf.id}"`);
  if (w.stat && !statKeys.has(w.stat.key)) fail(`unknown stat "${w.stat.key}"`);
  if (w.item && !ITEMS[w.item]) fail(`unknown item "${w.item}"`);
  if (w.flag && !FLAGS.has(w.flag)) fail(`flag "${w.flag}" is never set by any system`);
  if (w.townBuilding && !BUILDINGS[w.townBuilding]) fail(`unknown building "${w.townBuilding}"`);
  if (w.cycle !== undefined && w.cycle > 8) fail(`cycle ${w.cycle} is unreachable`);
  if (w.era !== undefined && (w.era < 1 || w.era > 2)) fail(`era ${w.era} does not exist yet`);
  // deeper passes must be in ascending cycle order and reachable
  let prev = -1;
  for (const d of e.deeper || []) {
    if (d.cycle <= prev) fail(`deeper passes out of order at cycle ${d.cycle}`);
    if (d.cycle > 8) fail(`deeper pass at cycle ${d.cycle} is unreachable`);
    if (!d.text) fail('deeper pass with no text');
    prev = d.cycle;
  }
  ok++;
}

// coverage report
console.log('\nEntries per category:');
for (const c of Object.values(CATEGORIES)) {
  const n = CODEX.filter(e => e.cat === c.id).length;
  console.log(`  ${c.icon} ${c.name.padEnd(11)} ${n}`);
}
const withDepth = CODEX.filter(e => e.deeper?.length).length;
const totalPasses = CODEX.reduce((s,e)=>s+(e.deeper?.length||0),0);
console.log(`\n${CODEX.length} entries, ${withDepth} of which deepen across cycles (${totalPasses} extra passes)`);
console.log(`${ok} valid, ${bad} problems`);



// Every trainable skill needs an ambient tidbit pool, or the system log
// goes silent the moment a player trains it.
console.log('\n=== TIDBIT COVERAGE ===');
for (const id of TRAINABLE_SKILLS) {
  const pool = TIDBITS[id];
  if (!pool || pool.length < 3) { console.log(`  \u2717 ${id}: ${pool ? pool.length : 0} tidbits (need 3+)`); bad++; }
}
for (const ctx of ['combat', 'town', 'wastes', 'descent', 'vigil']) {
  if (!TIDBITS[ctx] || TIDBITS[ctx].length < 3) { console.log(`  \u2717 ${ctx}: too few tidbits`); bad++; }
}
console.log(`  ${TRAINABLE_SKILLS.length} skills + combat, town, wastes, descent and vigil all covered`);

// ============================================================
// ADVENTURE
//
// A chain is a small state machine written by hand, which means the two
// ways it breaks are a `next` that names a beat nobody wrote and a reward
// that names an item nobody defined. Both are silent at runtime — the
// player just gets a dead end or nothing — so both are checked here.
// ============================================================
// ============================================================
// WHAT SURVIVES ASCENSION
//
// The list the game SHOWS the player is data (data/persistence.js). The
// list the game ACTUALLY honours is the `keep` object in
// systems/prestige.js. Those two drifting apart is not a cosmetic bug —
// it is the game lying to somebody about whether forty hours of talents
// are about to be deleted. So they are diffed, by parsing the real keep
// object out of the source.
// ============================================================
console.log('\n=== ASCENSION PERSISTENCE ===');
{
  const src = readFileSync(new URL('../src/systems/prestige.js', import.meta.url), 'utf8');
  const block = src.slice(src.indexOf('const keep = {'), src.indexOf('};', src.indexOf('const keep = {')));
  const actually = new Set([...block.matchAll(/^\s{4}(\w+):/gm)].map(m => m[1]));
  // Some fields are not kept wholesale — they are rebuilt after the
  // literal, so that (for example) the road keeps its flags and drops its
  // mileage. Reading only the object literal missed those entirely and
  // reported the game as lying when it was telling the truth.
  for (const m of src.matchAll(/^\s*keep\.(\w+)\s*=/gm)) actually.add(m[1]);
  const claimed = new Set(KEPT.map(e => e.key));

  for (const k of claimed) {
    if (!actually.has(k)) { console.log(`  \u2717 the game TELLS the player it keeps "${k}", and prestige.js does not`); bad++; }
  }
  // A few keep-list entries are plumbing nobody needs told about.
  const PLUMBING = new Set(['ascensions', 'settings', 'createdAt', 'log', 'perks',
                            'cycleSeen', 'ending', 'endingOfferedCycle', 'activeTitle', 'eraEnteredAt', 'eraSeen', 'resetEpoch']);
  for (const k of actually) {
    if (!claimed.has(k) && !PLUMBING.has(k)) {
      console.log(`  \u2717 prestige.js keeps "${k}" and nothing tells the player so`); bad++;
    }
  }
  console.log(`  ${claimed.size} things the player is told survive, ${actually.size} kept in fact, ${LOST.length} losses named`);
}

console.log('\n=== ADVENTURE ===');
{
  const advFail = (c, m) => { console.log(`  \u2717 ${c}: ${m}`); bad++; };
  const settable = new Set();
  for (const c of CHAINS) for (const b of Object.values(c.beats))
    for (const o of b.options) {
      if (o.effects?.flag) settable.add(o.effects.flag);
      if (o.flag) settable.add(o.flag);
    }

  let beats = 0, outcomes = 0, endings = 0, paths = 0, risky = 0;
  const ids = new Set();
  for (const c of CHAINS) {
    if (ids.has(c.id)) advFail(c.id, 'duplicate chain id');
    ids.add(c.id);
    if (!c.beats?.start) advFail(c.id, 'no `start` beat');
    if (!c.title || !c.icon) advFail(c.id, 'missing title or icon');
    if (c.when?.flag && !settable.has(c.when.flag)) {
      advFail(c.id, `gated on flag "${c.when.flag}" which nothing ever sets`);
    }
    for (const [bid, b] of Object.entries(c.beats)) {
      beats++;
      if (!b.text) advFail(c.id, `beat ${bid} has no text`);
      if (!b.options || b.options.length < 2) advFail(c.id, `beat ${bid} needs two real choices`);
      const oids = (b.options || []).map(o => o.id);
      if (new Set(oids).size !== oids.length) advFail(c.id, `beat ${bid} has duplicate option ids`);
      for (const o of b.options || []) {
        outcomes++;
        if (!o.label) advFail(c.id, `option ${bid}/${o.id} has no label`);
        if (!o.outcome && !o.risky) advFail(c.id, `option ${bid}/${o.id} has no outcome`);
        if (o.risky) {
          risky++;
          if (!o.risky.good?.text || !o.risky.bad?.text) advFail(c.id, `risky ${bid}/${o.id} missing a branch`);
          if (!(o.risky.chance > 0 && o.risky.chance < 1)) advFail(c.id, `risky ${bid}/${o.id} chance out of range`);
        }
        if (o.next && !c.beats[o.next]) advFail(c.id, `option ${bid}/${o.id} leads to "${o.next}", which does not exist`);
        if (!o.next) endings++;
        const fxs = o.risky ? [o.risky.good.effects, o.risky.bad.effects] : [o.effects];
        for (const fx of fxs) {
          for (const id of Object.keys(fx?.items || {})) if (!ITEMS[id]) advFail(c.id, `unknown item "${id}"`);
          for (const sk of Object.keys(fx?.xp || {})) if (!SKILLS[sk]) advFail(c.id, `unknown skill "${sk}"`);
        }
      }
    }
    // Unreachable beats are written prose nobody will ever read.
    const reached = new Set(['start']);
    const walk = id => {
      const b = c.beats[id];
      if (!b) return 1;
      return b.options.reduce((s, o) => s + (o.next ? (reached.add(o.next), walk(o.next)) : 1), 0);
    };
    paths += walk('start');
    for (const bid of Object.keys(c.beats)) if (!reached.has(bid)) advFail(c.id, `beat "${bid}" is unreachable`);
  }
  console.log(`  ${CHAINS.length} chains, ${beats} beats, ${outcomes} written outcomes`);
  console.log(`  ${endings} distinct endings, ${paths} distinct paths through, ${risky} coin-flips`);
  const gated = CHAINS.filter(c => c.when).length;
  console.log(`  ${gated} chains only find you once you have earned them`);
}

console.log('\n=== ENCOUNTERS ===');
const encFail = (e,m)=>{ console.log(`  \u2717 ${e.id}: ${m}`); bad++; };
const BUFF_KEYS = new Set(['xp','gold','dropRate','speed','damage','reduction']);

for (const e of ENCOUNTERS) {
  if (!e.options?.length) encFail(e,'no options');
  if (e.options.length < 2) encFail(e,'needs at least two real choices');
  const ids = e.options.map(o=>o.id);
  if (new Set(ids).size !== ids.length) encFail(e,'duplicate option ids');
  if (!ids.includes(e.timeout)) encFail(e,`timeout "${e.timeout}" is not one of its options`);
  const free = e.options.filter(o=>!o.cost);
  if (!free.length) encFail(e,'every option costs gold — a broke player is stuck');
  for (const o of e.options) {
    if (!o.label || !o.desc) encFail(e,`option ${o.id} missing label/desc`);
    if (!o.outcome && !o.effects?.chase) encFail(e,`option ${o.id} has no outcome text`);
    const fx = o.effects || {};
    for (const [id,q] of Object.entries(fx.items||{})) if (!ITEMS[id]) encFail(e,`unknown item "${id}"`);
    for (const sk of Object.keys(fx.xp||{})) if (!SKILLS[sk]) encFail(e,`unknown skill "${sk}"`);
    if (fx.buff) {
      for (const k of Object.keys(fx.buff.effects||{}))
        if (!BUFF_KEYS.has(k)) encFail(e,`buff key "${k}" is not read by any multiplier`);
      if (!fx.buff.minutes) encFail(e,'buff with no duration');
    }
    if (fx.hp && (fx.hp <= 0 || fx.hp >= 1)) encFail(e,`hp fraction ${fx.hp} out of range`);
  }
}

// Cost curve: is the "pay" option ever absurd relative to town income?
console.log('\nCost of the paid option by town level:');
console.log('  lvl ' + [1,5,10,20,35].map(n=>String(n).padStart(9)).join(''));
for (const e of ENCOUNTERS) {
  const paid = e.options.find(o=>o.cost);
  if (!paid) continue;
  const row = [1,5,10,20,35].map(lvl =>
    Math.floor((paid.cost.gold||0) + (paid.cost.goldPerLevel||0)*lvl).toLocaleString().padStart(9));
  console.log(`  ${e.icon} ${e.name.slice(0,18).padEnd(19)}` + row.join(''));
}
console.log(`\n${ENCOUNTERS.length} encounters, ${ENCOUNTERS.reduce((s,e)=>s+e.options.length,0)} options, ${bad} problems`);

// ── The build stamp has to be true ──────────────────────────────────────
// /api/version is a Function and cannot import package.json at runtime on
// every Vercel runtime, so it carries a literal. A literal that drifts is
// worse than no version at all: it would confidently report the wrong
// answer to the exact question it exists to answer.
console.log('\nBuild stamp:');
{
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const src = readFileSync(new URL('../api/version.js', import.meta.url), 'utf8');
  const lit = (src.match(/const VERSION = '([^']+)'/) || [])[1];
  if (lit !== pkg.version) {
    console.log(`  ✗ api/version.js says ${lit}, package.json says ${pkg.version}`); bad++;
  } else console.log(`  ✓ api/version.js and package.json agree on ${pkg.version}`);

  const vite = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
  if (!/__APP_VERSION__/.test(vite)) { console.log('  ✗ vite.config.js no longer defines __APP_VERSION__'); bad++; }
  else console.log('  ✓ the client bundle gets its version at build time');

  const html = readFileSync(new URL('../runebound.html', import.meta.url), 'utf8');
  if (!/id="build-stamp"/.test(html)) { console.log('  ✗ runebound.html has nowhere to print the build'); bad++; }
  else console.log('  ✓ the page has somewhere to print it');
}

// ---------------- Everything you can fight can fight ----------------
//
// The Syndicate camp shipped with no maxHit and a loot list in a shape the
// roller ignores: three enemies that dealt NaN and dropped nothing.
{
  console.log('\n[enemies]');
  const before = bad;
  const number = (m, key, min = 1) => {
    if (!(Number.isFinite(m[key]) && m[key] >= min)) { console.log(`  ✗ ${m.id || m.name}: ${key} is ${m[key]}`); bad++; }
  };
  const fighter = m => {
    for (const key of ['hp', 'attack', 'maxHit', 'attackSpeed']) number(m, key);
    number(m, 'defense', 0);
    if (!Array.isArray(m.gold) || m.gold.length !== 2 || !(m.gold[0] >= 0) || !(m.gold[1] >= m.gold[0])) {
      console.log(`  ✗ ${m.id || m.name}: gold should be [low, high]`); bad++;
    }
  };
  let fighters = 0;
  for (const z of ZONES) for (const m of z.monsters) {
    fighter(m); fighters++;
    const fail = why => { console.log(`  ✗ ${m.id}: ${why}`); bad++; };
    if (!RARITY_PROFILES[m.lootProfile]) fail(`loot profile is ${m.lootProfile}`);
    if (!m.loot || Array.isArray(m.loot) || !Object.keys(m.loot).length) { fail('loot is not a table of tiers'); continue; }
    for (const [tier, pool] of Object.entries(m.loot)) {
      if (!RARITY_TIERS.includes(tier)) fail(`unknown loot tier ${tier}`);
      if (!Array.isArray(pool) || !pool.length) { fail(`${tier} is empty`); continue; }
      for (const drop of pool) {
        if (!ITEMS[drop.item]) fail(`drops unknown item ${drop.item}`);
        const [low, high] = Array.isArray(drop.qty) ? drop.qty : [drop.qty ?? 1, drop.qty ?? 1];
        if (!(low >= 1 && high >= low)) fail(`drops ${drop.item} in a quantity of ${drop.qty}`);
      }
    }
    // A roll with nothing at its tier falls down the ladder; the bottom must hold.
    if (!m.loot.common?.length) fail('has nothing at common to fall back on');
  }
  for (const d of DUNGEONS) for (const m of [...d.waves, d.boss]) { fighter(m); fighters++; }
  if (bad === before) console.log(`  ✓ ${fighters} enemies have real numbers and loot that resolves`);
}

console.log(`\n${bad} problems`);

process.exit(bad ? 1 : 0);
