// ============================================================
// BATTLE MODEL — what the arena shows, worked out from what happened
//
// Reads the fight; never takes part in it. The engine owns every timer,
// roll, hit point, reward and death. This is told about them afterwards
// and decides which pose and which effect says so. It holds no reference
// to game state, and uses its own random numbers so that watching a fight
// cannot change the next roll.
// ============================================================
import { framePlace } from '../data/battle-art.js';

/** Longest a pose runs. Faster fighters get shorter poses, never later hits. */
const POSE_MS = { strike: 300, special: 420, hurt: 260, guard: 320, defeat: 620, enter: 320, victory: 900 };
const RANK = { idle: 0, enter: 1, hurt: 2, guard: 3, strike: 4, special: 4, victory: 5, defeat: 6 };
const HOLDS = new Set(['defeat']);
const WINDUP_MS = 420;
export const LINGER_MS = 1900;
/** Effects on screen at once. Past this the oldest gives way. */
export const MAX_EFFECTS = 14;
const EFFECT_MS = { text: 900, slash: 260, projectile: 200, burst: 380, burn: 420, pulse: 520, spit: 200, heal: 620, ward: 420, loot: 2100 };

/** Small seeded generator for placement only. */
export function cosmeticRandom(seed = 0x52554e45) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fighter = () => ({ clip: 'idle', at: 0, length: 0, age: 0, timer: 0, interval: 0 });
/** The kinds of heavy blow that burn. */
const HOT = new Set(['spit', 'cast', 'pulse']);
const HIT_NAMES = { 'your companion': 'pet', Thornmail: 'thorns' };

export class BattleModel {
  constructor(random = cosmeticRandom()) {
    this.random = random;
    this.effects = [];
    this.serial = 0;
    this.reset();
  }

  reset() {
    this.key = null;
    this.live = false;
    this.outcome = null;
    this.outcomeAt = 0;
    this.down = false;
    this.warded = false;
    this.stance = null;
    this.stanceAge = 0;
    this.petAt = Infinity;
    this.hero = fighter();
    this.foe = fighter();
    this.effects.length = 0;
  }

  // ---------------- what the engine reports ----------------

  /** Takes one engine event. `utility` names the equipped utility ability, whose hits are thrown rather than swung. */
  note(name, data = {}, utility = null) {
    if (name === 'death' || name === 'theft-lost') { this.finish('defeat'); return; }
    if (!this.live) return;
    if (name === 'dungeon-complete' || name === 'unstable-sealed') { this.pose(this.hero, 'victory'); return; }
    if (name === 'combat-crit') {
      this.effect('burst', 'foe', { tone: 'crit' });
      this.text('foe', `CRIT ${data.damage}`, 'crit');
      return;
    }
    if (name === 'loot') { this.effect('loot', 'foe', { itemId: data.itemId, qty: data.qty }); return; }
    if (name !== 'combat-hit') return;

    const { source, damage, missed, ability, special } = data;
    if (source === 'heal') { this.effect('heal', 'hero'); this.text('hero', `+${damage}`, 'heal'); return; }
    if (source === 'burn') { this.effect('burn', 'foe'); this.text('foe', `-${damage}`, 'burn', damage); return; }
    if (source === 'parry') {
      this.pose(this.foe, 'strike', this.foe.interval);
      this.pose(this.hero, 'guard');
      this.effect('ward', 'hero');
      this.text('hero', 'PARRY', 'ward');
      return;
    }
    if (source === 'enemy') {
      // A parry has already shown the swing it turned aside.
      this.pose(this.foe, special ? 'special' : 'strike', this.foe.interval);
      if (special === 'pulse') this.effect('pulse', 'foe');
      if (special === 'spit' || special === 'cast') this.effect('spit', 'hero');
      if (missed) { this.text('hero', 'MISS', 'miss'); return; }
      if (this.warded) { this.pose(this.hero, 'guard'); this.effect('ward', 'hero'); }
      else { this.pose(this.hero, 'hurt', this.hero.interval); this.effect('slash', 'hero'); }
      if (HOT.has(special)) this.effect('burst', 'hero', { tone: 'fire', delay: special === 'pulse' ? 0 : EFFECT_MS.spit });
      this.text('hero', `-${damage}`, 'harm', damage);
      return;
    }
    if (source !== 'player') return;
    const kind = HIT_NAMES[ability] || (ability && ability === utility ? 'thrown' : 'swing');
    if (kind === 'swing') this.pose(this.hero, 'strike', this.hero.interval);
    if (kind === 'pet') this.petAt = 0;
    if (missed) { this.text('foe', 'MISS', 'miss'); return; }
    // A shut shell does not flinch, and shows why the number was small.
    if (this.stance === 'shut') this.effect('ward', 'foe');
    else this.pose(this.foe, 'hurt', this.foe.interval);
    if (kind === 'thrown') { this.effect('projectile', 'foe'); this.effect('burst', 'foe', { tone: 'fire', delay: EFFECT_MS.projectile }); }
    else if (kind === 'thorns') this.effect('ward', 'foe');
    else this.effect('slash', 'foe', { tone: ability && kind === 'swing' ? 'ability' : '' });
    this.text('foe', `-${damage}`, 'dealt', damage);
  }

  /**
   * Takes the state of the fight, once per engine tick. `fight` is null
   * when there is none. `key` changes whenever the opponent does.
   */
  sync(fight) {
    if (!fight) {
      if (this.live) { this.live = false; if (!this.outcome) this.reset(); }
      return;
    }
    const fresh = !this.live;
    if (fresh) { this.reset(); this.live = true; }
    // A rift names its next wave the moment the last one drops. The fallen
    // enemy stays on the stage until the engine's own pause is over.
    if (fight.down) { if (!this.down && !fresh) this.pose(this.foe, 'defeat'); }
    else if (this.down || fight.key !== this.key) {
      this.key = fight.key;
      this.foe = fighter();
      // Arriving on the page mid-fight should not replay an entrance.
      if (!fresh || fight.opening) this.pose(this.foe, 'enter');
    }
    this.down = !!fight.down;
    this.warded = !!fight.warded;
    if ((fight.stance || null) !== this.stance) { this.stance = fight.stance || null; this.stanceAge = 0; }
    Object.assign(this.hero, { timer: fight.heroTimer, interval: fight.heroInterval });
    Object.assign(this.foe, { timer: fight.foeTimer, interval: fight.foeInterval });
  }

  finish(outcome) {
    if (!this.live && this.outcome) return;
    if (!this.live) return;
    this.outcome = outcome;
    this.outcomeAt = 0;
    this.pose(this.hero, outcome);
  }

  /** The fight is over but its ending is still being shown. */
  get lingering() { return !this.live && !!this.outcome; }

  // ---------------- poses and effects ----------------

  pose(who, clip, interval = 0) {
    const running = who.clip !== 'idle' && who.at < who.length;
    if (HOLDS.has(who.clip)) return;
    if (running && RANK[clip] < RANK[who.clip] && who.at < who.length * .6) return;
    who.clip = clip;
    who.at = 0;
    who.length = interval ? Math.min(POSE_MS[clip], Math.max(90, interval * .6)) : POSE_MS[clip];
  }

  effect(kind, target, extra = {}) {
    if (this.effects.length >= MAX_EFFECTS) this.effects.shift();
    const e = { id: ++this.serial, kind, target, at: 0, delay: 0, life: EFFECT_MS[kind],
      x: this.random() - .5, y: this.random() - .5, ...extra };
    this.effects.push(e);
    return e;
  }

  /** Numbers that would pile up are added together, so the total stays true. */
  text(target, text, tone, amount = null) {
    const recent = this.effects.filter(e => e.kind === 'text' && e.target === target && e.at < 260);
    const same = amount === null ? null : recent.findLast(e => e.tone === tone && e.amount !== null);
    if (same && recent.length >= 3) { same.amount += amount; same.text = `-${same.amount}`; same.merged = true; return; }
    this.effect('text', target, { text, tone, amount });
  }

  /** Moves the presentation on. Never asks the engine for anything. */
  step(dt) {
    for (const who of [this.hero, this.foe]) {
      who.age += dt;
      // The engine ticks ten times a second. Fill in between, but never run past a swing it has not made.
      if (this.live && !this.down) who.timer = Math.min(who.timer + dt, who.interval);
      if (who.clip === 'idle') continue;
      who.at += dt;
      if (who.at >= who.length && !HOLDS.has(who.clip)) { who.clip = 'idle'; who.at = 0; who.length = 0; }
    }
    this.petAt += dt;
    this.stanceAge += dt;
    for (const e of this.effects) e.at += dt;
    this.effects = this.effects.filter(e => e.at < e.delay + e.life);
    if (this.outcome) {
      this.outcomeAt += dt;
      if (this.outcomeAt >= LINGER_MS) { this.outcome = null; if (!this.live) this.reset(); return true; }
    }
    return false;
  }

  /** Pose and progress for one fighter. A windup is read from the engine's own attack timer. */
  view(name) {
    const who = this[name];
    if (who.clip !== 'idle') return { clip: who.clip, progress: Math.min(1, who.at / who.length), age: who.age };
    const stance = name === 'foe' && this.live && !this.down ? this.stance : null;
    if (stance === 'shut' || stance === 'open') return { clip: stance, progress: Math.min(1, this.stanceAge / 640), age: who.age };
    if (this.live && !this.down && who.interval > 0) {
      const wait = Math.min(WINDUP_MS, who.interval * .45), left = who.interval - who.timer;
      if (left < wait) return { clip: stance === 'tell' ? 'telegraph' : 'windup', progress: 1 - Math.max(0, left) / wait, age: who.age };
    }
    return { clip: 'idle', progress: 0, age: who.age };
  }
}

/**
 * Frame of a drawn sheet for a pose. The windup ends just before the
 * contact frame and the strike begins on it, so the drawn blow lands when
 * the engine says it did, however fast the fighter is.
 */
export function sheetFrame(art, { clip, progress, age }) {
  const own = art.clips[{ shut: 'guard', open: 'cooldown', enter: 'approach' }[clip] || clip];
  const pick = (source, from, to, share) => {
    const times = source.durations.slice(from, to), total = times.reduce((a, b) => a + b, 0);
    let left = Math.min(.9999, share) * total;
    for (let i = 0; i < times.length; i++) { left -= times[i]; if (left < 0) return framePlace(art, source, from + i); }
    return framePlace(art, source, to - 1);
  };
  const { idle, attack, hurt, defeat } = art.clips;
  if (clip === 'telegraph' && own) return pick(own, 0, own.durations.length, progress);
  if (clip === 'special' && own) return pick(own, own.contact, own.durations.length, progress);
  if (clip === 'windup' || clip === 'telegraph') return pick(attack, 0, attack.contact, progress);
  if (clip === 'strike' || clip === 'special') return pick(attack, attack.contact, attack.durations.length, progress);
  if (clip === 'hurt') return pick(hurt, 0, hurt.durations.length, progress);
  if (clip === 'defeat') return pick(defeat, 0, defeat.durations.length, progress);
  if (clip !== 'idle' && own) return pick(own, 0, own.durations.length, progress);
  const loop = idle.durations.reduce((a, b) => a + b, 0);
  return pick(idle, 0, idle.durations.length, (age % loop) / loop);
}

/**
 * Stand-in movement for a fighter with no drawn sheet: the existing
 * portrait leans, lunges and topples. `forward` is towards the opponent.
 */
export function standIn({ clip, progress: p, age }) {
  const still = { forward: 0, lift: 0, turn: 0, wide: 1, tall: 1, fade: 1 };
  const arc = Math.sin(Math.PI * p);
  switch (clip) {
    case 'telegraph':
    case 'windup': return { ...still, forward: -9 * p, turn: -5 * p, tall: 1 - .03 * p };
    case 'special':
    case 'strike': {
      const reach = p < .3 ? p / .3 : 1 - (p - .3) / .7;
      return { ...still, forward: -9 * (1 - Math.min(1, p / .15)) + 34 * reach, turn: 9 * reach, wide: 1 + .04 * reach };
    }
    case 'hurt': return { ...still, forward: -11 * arc, turn: -6 * arc, wide: 1 - .03 * arc };
    case 'guard': return { ...still, forward: -4 * arc, tall: 1 - .06 * arc, wide: 1 + .04 * arc };
    case 'shut': return { ...still, forward: -6, tall: .88, wide: 1.05 };
    case 'open': return { ...still, forward: -5, turn: -4, tall: .96 };
    case 'defeat': return { ...still, forward: -16 * p, turn: -82 * p * p, fade: 1 - .55 * p };
    case 'enter': return { ...still, forward: -26 * (1 - p), fade: p };
    case 'victory': return { ...still, lift: 14 * Math.abs(Math.sin(Math.PI * 2 * p)) * (1 - p * .5) };
    default: return { ...still, tall: 1 + .012 * Math.sin(age / 420) };
  }
}
