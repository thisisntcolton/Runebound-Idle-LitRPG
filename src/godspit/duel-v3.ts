import { CLASSES, seeded, type Outcome, type Side } from './duel.ts';
import { bound, distance, separate, MAX_TICKS, MIN_GAP,
  type CombatStats, type DuelEvent, type Fighter, type Action } from './duel-v2.ts';
import { armors, weapons, type StrategicFighter } from './strategy.ts';

type Attack = Action & { heavy: boolean; counter: boolean };
type Stats = CombatStats & { staminaSpent: number; heavyAttacks: number; counters: number; bleedDamage: number };
type Strategist = Fighter & StrategicFighter & {
  action: Attack | null; counter: number; bleed: number; activity: string;
};
const sides = ['player', 'enemy'] as const;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const stats = (): Stats => ({
  attempts: 0, hits: 0, misses: 0, dodges: 0, blocks: 0, parries: 0, criticalHits: 0,
  skills: 0, damageDealt: 0, damageReceived: 0, damagePrevented: 0, staminaSpent: 0,
  heavyAttacks: 0, counters: 0, bleedDamage: 0,
});
const point = ({ x, z }: { x: number; z: number }) => ({ x, z });
const snapshotFighter = (f: Strategist) => ({
  ...f, kit: { ...f.kit, tactics: { ...f.kit.tactics } }, action: f.action && { ...f.action }
});

function make(spec: StrategicFighter, side: Side): Strategist {
  const style = CLASSES[spec.classId], weapon = weapons[spec.kit.weaponId];
  const maxHp = style.hp + (spec.level - 1) * 6 + spec.armor * 4;
  return {
    ...spec, kit: { ...spec.kit, tactics: { ...spec.kit.tactics } }, side, x: side === 'player' ? -3.25 : 3.25, z: 0,
    hp: maxHp, maxHp, damage: weapon.damage + (spec.level - 1) * 1.1 + spec.weapon * 2,
    defense: armors[spec.kit.armorId].protection + spec.armor * 3, energy: 100,
    cooldown: 0, skillCooldown: 0, attacks: 0, action: null, frenzy: false,
    guard: 0, stagger: 0, counter: 0, bleed: 0, motion: 'idle', activity: 'Ready',
    heading: side === 'player' ? Math.PI / 2 : -Math.PI / 2
  };
}

function preferredRange(f: Strategist) {
  const range = weapons[f.kit.weaponId].range;
  return f.kit.tactics.distance === 'close' ? Math.max(MIN_GAP + .04, range - .32) : range - .11;
}

function movement(f: Strategist, target: Strategist, turn: number) {
  const d = distance(f, target), weapon = weapons[f.kit.weaponId], armor = armors[f.kit.armorId];
  const t = f.kit.tactics, preferred = preferredRange(f);
  if (f.action || f.stagger) return { ...point(f), motion: (f.stagger ? 'stagger' : 'windup') as Fighter['motion'] };
  const forward = { x: (target.x - f.x) / d, z: (target.z - f.z) / d };
  const evadeWindup = !!target.action && d < target.action.range + .12 &&
    t.defense > .64 && (f.cooldown > 1 || f.energy < 28) && t.stance !== 'counter';
  let radial = 0, tangent = 0;
  let motion: Fighter['motion'] = 'idle';
  if (evadeWindup || (f.cooldown > 2 && d < preferred - .24 && t.distance === 'reach')) {
    radial = -.47; motion = 'retreat';
  } else if (d > preferred + .055 && (!target.action || d > weapon.range || t.aggression > .65)) {
    radial = Math.min(1, (d - preferred) * 8); motion = 'advance';
  } else if (f.cooldown > 2 && f.energy >= 16) {
    tangent = .50 * turn; motion = 'strafe';
  }
  const speed = .235 * armor.speed * (f.frenzy ? 1.08 : 1);
  return { ...bound({
    x: f.x + (forward.x * radial - forward.z * tangent) * speed,
    z: f.z + (forward.z * radial + forward.x * tangent) * speed,
  }), motion };
}

export class DuelV3 {
  private fighters: Record<Side, Strategist>;
  private rng: () => number;
  private tick = 0;
  private events: DuelEvent[] = [];
  private outcome: Outcome | null = null;
  private stats = { player: stats(), enemy: stats() };
  private direction: Record<Side, number>;

  constructor(player: StrategicFighter, enemy: StrategicFighter, seed: number) {
    this.fighters = { player: make(player, 'player'), enemy: make(enemy, 'enemy') };
    this.rng = seeded(seed);
    this.direction = { player: this.rng() < .5 ? -1 : 1, enemy: this.rng() < .5 ? -1 : 1 };
  }

  snapshot() {
    return { tick: this.tick, player: snapshotFighter(this.fighters.player), enemy: snapshotFighter(this.fighters.enemy),
      outcome: this.outcome, events: this.events.map(e => ({ ...e, ...(e.position && { position: { ...e.position } }) })),
      stats: { player: { ...this.stats.player }, enemy: { ...this.stats.enemy } } };
  }

  private emit(kind: DuelEvent['kind'], actor: Strategist, label: string, extras: Partial<DuelEvent> = {}) {
    this.events.push({ tick: this.tick, kind, side: actor.side, label, ...extras });
  }

  private spend(f: Strategist, amount: number) {
    f.energy -= amount;
    this.stats[f.side].staminaSpent += amount;
  }

  private chooseAttack(f: Strategist, target: Strategist) {
    const w = weapons[f.kit.weaponId], t = f.kit.tactics, armor = armors[f.kit.armorId];
    const gap = distance(f, target);
    if (f.action || f.stagger || f.cooldown || gap > w.range + .001) return;
    const facing = Math.atan2(target.x-f.x, target.z-f.z) - f.heading;
    if (Math.abs(Math.atan2(Math.sin(facing),Math.cos(facing))) > .7) return;
    const threatened = !!target.action && target.action.impactTick <= this.tick + 2;
    const opening = target.cooldown >= 3 || target.stagger > 0 || f.counter > 0;
    const majorThreat = target.action?.heavy || target.action?.kind === 'skill';
    if (threatened && !opening && f.energy >= 9 && (t.defense > .68 || (t.defense > .50 && majorThreat))) return;
    const counter = t.stance === 'counter' && opening;
    const reserve = 5 + t.conservation * 25;
    const skill = f.skillCooldown === 0 && t.ability !== 'hold' &&
      (t.ability === 'frequent' || opening || target.hp / target.maxHp < .32) &&
      f.energy > w.cost * 1.7 * armor.cost + reserve;
    const heavy = !skill && f.energy >= w.cost * 1.55 * armor.cost + reserve &&
      this.rng() < (counter ? .35 : .65 * t.aggression + (opening ? .18 : 0)) * (1 - .48 * t.conservation);
    const cost = Math.ceil(w.cost * (skill ? 1.7 : heavy ? 1.55 : 1) * armor.cost);
    if (f.energy < cost || (f.energy < cost + reserve && !opening && target.energy > 18 && this.tick % 4 !== 0)) return;
    const windup = Math.max(2, w.windup + Number(heavy || skill) - Number(counter));
    const action: Attack = {
      kind: skill ? 'skill' : 'attack', label: skill ? w.ability : counter ? 'Counterattack' : heavy ? 'Heavy attack' : 'Light attack',
      impactTick: this.tick + windup, startTick: this.tick, multiplier: (skill ? 1.64 : heavy ? 1.40 : 1) * (counter ? 1.24 : 1),
      range: w.range + (skill && f.kit.weaponId === 'spear' ? .15 : .04), heavy, counter,
    };
    return { cost, action };
  }

  private resolve(f: Strategist, t: Strategist, a: Attack, ownDefense: boolean) {
    const w = weapons[f.kit.weaponId], tactics = t.kit.tactics;
    const defense = weapons[t.kit.weaponId], armor = armors[t.kit.armorId];
    const fs = this.stats[f.side], ts = this.stats[t.side];
    fs.attempts++;
    if (a.heavy) fs.heavyAttacks++;
    if (a.kind === 'skill') fs.skills++;
    if (a.counter) fs.counters++;
    const target = { target: t.side, position: point(t), actionKind: a.kind };
    const gap = distance(f, t);
    if (gap > a.range + .001 || this.rng() < .035) {
      fs.misses++;
      this.emit('miss', f, gap > a.range ? 'Out of reach' : 'Miss', target);
      return { damage: 0, stagger: 0, bleed: false };
    }
    const critical = this.rng() < w.crit;
    const closePenalty = f.kit.weaponId === 'spear' && gap < 1.67 ? .92 : 1;
    const hardOpening = t.cooldown >= 4 && t.kit.tactics.stance === 'aggressive' ? 1.08 : 1;
    const raw = Math.max(1, Math.round(f.damage * a.multiplier * (critical ? 1.52 : 1) * closePenalty *
      (f.frenzy ? 1.06 : 1) * (1 + .30 * (f.kit.tactics.aggression - .5)) * hardOpening * 100 / (100 + t.defense * (1 - w.pierce))));
    let damage = raw;
    if (ownDefense && !t.stagger && t.energy >= Math.ceil(8 * armor.cost)) {
      const reaction = this.rng(), recover = t.cooldown > 1 ? .5 : 1;
      const defenseChance = (.04 + tactics.defense * .22 + (t.kit.armorId === 'light' ? .045 : 0)) * recover;
      const parry = defenseChance * (tactics.stance === 'counter' ? .58 : .22);
      const dodge = defenseChance * (t.kit.armorId === 'light' ? .55 : .24);
      const block = defenseChance * (.45 + defense.block);
      if (reaction < parry + dodge + block) {
        const kind = reaction < parry ? 'parry' : reaction < parry + dodge ? 'dodge' : 'block';
        this.spend(t, Math.ceil((kind === 'block' ? 6 : 8) * armor.cost));
        if (kind === 'parry') { ts.parries++; t.counter = 7; t.cooldown = Math.min(t.cooldown, 1); }
        else if (kind === 'dodge') ts.dodges++;
        else ts.blocks++;
        damage = kind === 'block' ? Math.max(1, Math.round(raw * (1 - defense.block))) : 0;
        ts.damagePrevented += raw - damage;
        t.activity = kind === 'block' ? 'Guard' : kind === 'parry' ? 'Parry' : 'Dodge';
        this.emit(kind, t, t.activity, { target: f.side, prevented: raw - damage, position: point(t) });
      }
    }
    if (damage) {
      damage = Math.min(damage, t.hp);
      fs.hits++;
      if (critical) fs.criticalHits++;
      fs.damageDealt += damage;
      ts.damageReceived += damage;
      this.emit(a.kind === 'skill' ? 'skill' : critical ? 'critical' : 'attack', f, a.label, { ...target, amount: damage, critical });
    }
    return { damage, stagger: damage === raw && (a.heavy || a.kind === 'skill') ? w.stagger : 0,
      bleed: damage > 0 && f.kit.weaponId === 'axe' && a.kind === 'skill' };
  }

  step() {
    if (this.outcome) return this.snapshot();
    this.tick++;
    this.events = [];
    const { player: p, enemy: e } = this.fighters;
    for (const side of sides) {
      const f = this.fighters[side], opponent = side === 'player' ? 'enemy' : 'player';
      const armor = armors[f.kit.armorId], tactics = f.kit.tactics;
      f.activity = f.action ? f.action.label : 'Recovering stamina';
      f.cooldown = Math.max(0, f.cooldown - 1);
      f.skillCooldown = Math.max(0, f.skillCooldown - 1);
      f.stagger = Math.max(0, f.stagger - 1);
      f.counter = Math.max(0, f.counter - 1);
      if (!f.action) f.energy = Math.min(100, f.energy + armor.regen * (.95 + tactics.conservation * .70));
      if (f.bleed && --f.bleed % 5 === 0) {
        const damage = Math.min(3, f.hp);
        f.hp -= damage;
        this.stats[side].damageReceived += damage;
        this.stats[opponent].damageDealt += damage;
        this.stats[opponent].bleedDamage += damage;
        this.emit('buff', this.fighters[opponent], 'Bleed damage', { amount: damage, target: side, position: point(f) });
      }
      if (!f.frenzy && f.classId === 'berserker' && f.hp <= f.maxHp / 2 && f.hp > 0) {
        f.frenzy = true;
        this.emit('buff', f, 'Frenzy', { position: point(f) });
      }
    }
    if (this.tick % 55 === 0) for (const side of sides) this.direction[side] *= -1;
    if (p.hp && e.hp) {
      const pm = movement(p, e, this.direction.player), em = movement(e, p, this.direction.enemy);
      const [pp, ep] = separate(pm, em, point(p), point(e));
      Object.assign(p, pp, { motion: pm.motion });
      Object.assign(e, ep, { motion: em.motion });
      for (const [f, target] of [[p,e],[e,p]] as const) {
        const angle = Math.atan2(target.x-f.x, target.z-f.z) - f.heading;
        f.heading += clamp(Math.atan2(Math.sin(angle),Math.cos(angle)), -.39, .39);
      }
      const committed = { player: p.action, enemy: e.action };
      const impacts = [];
      for (const side of sides) {
        const actor = this.fighters[side], other = side === 'player' ? 'enemy' : 'player';
        const target = this.fighters[other], a = committed[side];
        if (a?.impactTick !== this.tick) continue;
        actor.action = null;
        actor.attacks++;
        actor.activity = 'Recovering from ' + a.label.toLowerCase();
        actor.cooldown = weapons[actor.kit.weaponId].recovery + Number(a.heavy || a.kind === 'skill') * 2;
        impacts.push({ target, ...this.resolve(actor, target, a, !committed[other]) });
      }
      for (const hit of impacts) {
        hit.target.hp = Math.max(0, hit.target.hp - hit.damage);
        if (hit.bleed) hit.target.bleed = 16;
        if (hit.stagger && hit.target.hp) {
          hit.target.stagger = Math.max(hit.target.stagger, hit.stagger + 1);
          this.emit('stagger', hit.target, 'Staggered', { position: point(hit.target) });
        }
      }
    }
    if (!p.hp || !e.hp || this.tick >= MAX_TICKS) {
      for (const f of [p, e]) if (!f.hp) this.emit('death', f, f.name + ' falls', { position: point(f) });
      const score = p.hp * e.maxHp - e.hp * p.maxHp;
      this.outcome = score === 0 ? 'draw' : score > 0 ? 'player' : 'enemy';
      this.emit('finish', this.outcome === 'enemy' ? e : p, this.tick >= MAX_TICKS && p.hp && e.hp ? 'Time limit: remaining health decides' : this.outcome === 'draw' ? 'Draw' : 'Victory');
    } else {
      const planned = { player: this.chooseAttack(p, e), enemy: this.chooseAttack(e, p) };
      for (const side of sides) {
        const f = this.fighters[side], next = planned[side];
        if (next) {
          f.action = next.action;
          f.motion = 'windup';
          f.activity = next.action.label;
          if (next.action.kind === 'skill') f.skillCooldown = 32;
          if (next.action.counter) f.counter = 0;
          this.spend(f, next.cost);
          this.emit('windup', f, next.action.label, { target: side === 'player' ? 'enemy' : 'player',
            impactTick: next.action.impactTick, actionKind: next.action.kind });
        } else if (f.motion === 'advance') f.activity = 'Approach';
        else if (f.motion === 'retreat') f.activity = 'Retreat';
        else if (f.motion === 'strafe') f.activity = 'Circle';
        else if (!f.action && (side === 'player' ? e : p).action && f.kit.tactics.defense > .58 && !f.stagger) f.activity = 'Guard ready';
      }
    }
    return this.snapshot();
  }

  run() {
    while (!this.outcome) this.step();
    return this.snapshot();
  }
}
