// ============================================================
// BATTLE STAGE — draws the battle model
//
// One element that outlives panel re-renders: the combat panel is rebuilt
// on every kill, and the stage is moved into each new copy rather than
// being made again. It runs only while it is on the page and visible.
// ============================================================
import { state, attackInterval } from '../core/state.js';
import { on } from '../core/events.js';
import { getItem } from '../data/items.js';
import { getZone } from '../data/monsters.js';
import { getDungeon } from '../data/dungeons.js';
import { battleActors, battleHeroes, battleStages } from '../data/battle-art.js';
import { currentMonster } from '../systems/combat.js';
import { foeStance } from '../systems/heat.js';
import { WARDEN } from '../data/emberforge.js';
import { equippedAbility } from '../systems/abilities.js';
import { activePet, petFighting, mood } from '../systems/pets.js';
import { CLIPS, heroFigure, kitKey, myKit, poseHero, strikeClip, wakeHeroes } from './living-hero.js';
import { petPortrait } from './petart.js';
import { ART_ROOT, abilityIcon, escapeHtml, itemIcon, monsterIcon } from './realm-art.js';
import { BattleModel, sheetFrame, standIn } from './battle-model.js';

const VIEW_KEY = 'runebound-battle-view';   // this device only; not part of the save
const EVENTS = ['combat-hit', 'combat-crit', 'loot', 'death', 'theft-lost', 'dungeon-complete', 'unstable-sealed'];
const model = new BattleModel();
let root = null, parts = null, frameId = 0, last = 0, onEnded = () => {}, foeShown = null, started = false;
const drawn = new Map();   // effect id -> element

// ---------------- Which view ----------------

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function chosenView() { try { return localStorage.getItem(VIEW_KEY); } catch { return null; } }
/** The player's choice, or the simple cards for anyone who asked their device for less motion. */
export function stageOn() {
  const view = chosenView();
  return view === 'stage' || view === 'simple' ? view === 'stage' : !calm();
}
export function toggleBattleView() {
  try { localStorage.setItem(VIEW_KEY, stageOn() ? 'simple' : 'stage'); } catch { /* private browsing: stays on the default */ }
}
export function viewToggle() {
  return `<button class="btn btn-sm" data-act="battle-view" aria-pressed="${stageOn()}">${stageOn() ? 'Simple view' : 'Battle view'}</button>`;
}
/** Asked while the panel is being rebuilt, which can be before the stage has heard the fight is over. */
export function stageLingering() { update(); return model.lingering; }
/** True while the stage is on the page, so the plain cards leave the numbers to it. */
export const stageShowing = () => !!root?.isConnected;

// ---------------- Reading the fight ----------------

function place(c) {
  if (c.worldBoss) return { scene: 'vigil', label: 'The Vigil' };
  if (c.guard) return { scene: 'street', label: 'Caught in the act' };
  if (c.deep) return { scene: 'deep', label: `The Descent · Floor ${c.deepDepth || 1}` };
  if (c.unstable) return { scene: 'rift', label: 'Unstable Rift' };
  if (c.dungeonId) return { scene: 'rift', label: getDungeon(c.dungeonId)?.name || 'Rift' };
  if (c.monsterId === WARDEN) return { scene: 'sanctum', label: 'The Warden Sanctum' };
  return { scene: c.zoneId, label: getZone(c.zoneId)?.name || '' };
}

function readFight() {
  if (state.activity?.type !== 'combat') return null;
  const c = state.combat, monster = currentMonster();
  if (!monster) return null;
  const where = place(c);
  return {
    key: [where.scene, where.label, monster.id || monster.name, c.wave || 0, c.unstable ? state.unstable?.run?.waves : 0, c.deepVariant || 0].join('|'),
    monster, where,
    down: c.respawn > 0,
    opening: c.playerTimer <= 150 && c.monsterTimer <= 150,
    stance: foeStance(monster),
    warded: (c.drBurstUntil || 0) > Date.now(),
    heroTimer: c.playerTimer || 0, heroInterval: attackInterval(),
    foeTimer: c.monsterTimer || 0, foeInterval: monster.attackSpeed,
  };
}

function update() {
  if (!stageShowing()) return;
  const fight = readFight();
  model.sync(fight);
  if (fight && !fight.down && foeShown !== fight.key) { foeShown = fight.key; dress(fight); }
}

// ---------------- Dressing the stage ----------------

function build() {
  root = document.createElement('div');
  root.className = 'rb-stage';
  root.setAttribute('role', 'img');
  root.innerHTML = `<div class="rb-stage-scene"></div>
    <div class="rb-fighter rb-hero"><div class="rb-shade"></div><div class="rb-body"></div></div>
    <div class="rb-companion"></div>
    <div class="rb-fighter rb-foe"><div class="rb-shade"></div><div class="rb-body"></div></div>
    <div class="rb-stage-effects"></div><div class="rb-stage-label"></div>`;
  const find = name => root.querySelector(name);
  parts = { scene: find('.rb-stage-scene'), hero: find('.rb-hero .rb-body'), pet: find('.rb-companion'),
    foe: find('.rb-foe .rb-body'), foeBox: find('.rb-foe'), effects: find('.rb-stage-effects'), label: find('.rb-stage-label'), art: {} };
}

const set = (el, html) => { if (el.dataset.shown !== html) { el.dataset.shown = html; el.innerHTML = html; } };

/** Sheets already fetched and unpacked. Nothing is asked for until its owner steps up. */
const sheets = new Map();
function ready(url, then) {
  if (sheets.get(url) === 'ready') return true;
  if (!sheets.has(url)) {
    const img = new Image();
    img.src = url;
    sheets.set(url, img.decode().then(() => sheets.set(url, 'ready'), () => sheets.delete(url)));
  }
  if (sheets.get(url) !== 'ready') sheets.get(url)?.then?.(then);
  return false;
}

/** Puts a fighter's drawn sheet on, or the portrait the rest of the game uses. */
function wear(name, art, portrait) {
  const el = parts[name];
  // Until a sheet has arrived, and for good if it never does, the portrait fights in its place.
  if (art) {
    const sheet = art, url = ART_ROOT + art.sheet, wanted = foeShown;
    if (!ready(url, () => { if (foeShown === wanted && sheets.get(url) === 'ready') wear(name, sheet, portrait); })) art = null;
  }
  parts.art[name] = art || null;
  el.parentElement.classList.toggle('drawn', !!art);
  if (!art) { el.style.cssText = ''; set(el, portrait); return; }
  set(el, '');
  Object.assign(el.style, { width: art.cell[0] + 'px', height: art.cell[1] + 'px', backgroundImage: `url("${ART_ROOT + art.sheet}")`,
    marginLeft: -art.pivot[0] + 'px', marginTop: -art.pivot[1] + 'px', transformOrigin: `${art.pivot[0]}px ${art.pivot[1]}px` });
}

function dress(fight) {
  const { monster, where } = fight;
  const scene = battleStages[where.scene];
  root.dataset.scene = where.scene || '';
  parts.scene.style.backgroundImage = scene ? `url("${ART_ROOT + scene}")` : '';
  parts.label.textContent = where.label;
  parts.foeBox.classList.toggle('boss', !!monster.boss);
  wear('foe', battleActors[monster.id], monsterIcon(monster));
  dressHero();
  root.setAttribute('aria-label', `${state.look?.name || 'You'} fighting ${monster.name}${where.label ? ', ' + where.label : ''}`);
}

function dressHero() {
  const body = battleHeroes[state.classId] || battleHeroes.default, kit = myKit(), key = body ? '' : kitKey(kit);
  if (body) wear('hero', body, '');
  else if (parts.hero.dataset.kit !== key) {
    parts.art.hero = null;
    parts.hero.dataset.kit = key;
    parts.hero.innerHTML = heroFigure(kit);
    wakeHeroes();
  }
  const pet = activePet();
  set(parts.pet, pet && petFighting() ? petPortrait(pet, mood(pet).id, 66) : '');
}

// ---------------- Drawing ----------------

let fit = 1;   // large sheets are drawn smaller on a narrow stage
function drawFighter(name, side) {
  const el = parts[name], art = parts.art[name], view = model.view(name);
  if (art) {
    const { row, column } = sheetFrame(art, view);
    el.style.backgroundPosition = `${-column * art.cell[0]}px ${-row * art.cell[1]}px`;
    const mirrored = (art.faces === 'right') !== (side > 0);
    const size = art.scale * (art.cell[0] > 128 ? fit : 1);
    el.style.opacity = '1';
    el.style.transform = `scale(${mirrored ? -size : size},${size})`;
    return view;
  }
  if (name === 'hero') { poseLiving(el, view); return view; }
  const p = standIn(view);
  el.style.transform = `translate(${(p.forward * side).toFixed(1)}px,${(-p.lift).toFixed(1)}px) rotate(${(p.turn * side).toFixed(1)}deg) scale(${p.wide.toFixed(3)},${p.tall.toFixed(3)})`;
  el.style.opacity = p.fade.toFixed(2);
  return view;
}

/** The hero's own body, moved to match where the fight says they are in a swing. */
function poseLiving(el, { clip, progress, age }) {
  const svg = el.firstElementChild, blow = strikeClip(state.classId), contact = CLIPS[blow].contact;
  if (!svg) return;
  if (clip === 'windup' || clip === 'telegraph') poseHero(svg, blow, contact * .75 * progress);
  else if (clip === 'strike' || clip === 'special') poseHero(svg, blow, contact * .75 + (1 - contact * .75) * progress);
  else if (clip === 'hurt' || clip === 'defeat' || clip === 'victory') poseHero(svg, clip, progress);
  else if (clip === 'enter') poseHero(svg, 'approach', age / CLIPS.approach.ms);
  else poseHero(svg, 'idle', age / (CLIPS.idle.ms * 2));
}

function effectHtml(e) {
  if (e.kind === 'text') return escapeHtml(e.text);
  if (e.kind === 'projectile') { const a = equippedAbility('utility'); return a ? abilityIcon(a) : ''; }
  if (e.kind === 'loot') {
    const item = getItem(e.itemId);
    return item ? `${itemIcon(item)}<span>${escapeHtml(item.name)}${e.qty > 1 ? ' ×' + e.qty : ''}</span>` : '';
  }
  return '';
}

function drawEffects() {
  const alive = new Set();
  for (const e of model.effects) {
    if (e.at < e.delay) continue;
    alive.add(e.id);
    let el = drawn.get(e.id);
    if (!el) {
      el = document.createElement('div');
      el.className = `rb-fx rb-fx-${e.kind} on-${e.target}${e.tone ? ' ' + e.tone : ''}`;
      if (e.kind === 'loot') el.style.color = `var(--r-${getItem(e.itemId)?.rarity || 'common'})`;
      el.innerHTML = effectHtml(e);
      el.style.setProperty('--x', (e.x * 70).toFixed(0) + 'px');
      el.style.setProperty('--y', (e.y * 34).toFixed(0) + 'px');
      el.style.setProperty('--life', e.life + 'ms');
      parts.effects.append(el);
      drawn.set(e.id, el);
    } else if (e.merged) { e.merged = false; el.textContent = e.text; }
  }
  for (const [id, el] of drawn) if (!alive.has(id)) { el.remove(); drawn.delete(id); }
}

function frame(now) {
  frameId = 0;
  if (!stageShowing() || document.hidden) return;   // mounting or returning starts it again
  const dt = Math.min(100, Math.max(0, now - last));
  last = now;
  fit = root.clientWidth < 600 ? .78 : 1;
  const over = model.step(dt);
  drawFighter('hero', 1);
  drawFighter('foe', -1);
  const hop = model.petAt < 320 ? Math.sin(Math.PI * model.petAt / 320) : 0;
  parts.pet.style.transform = `translate(${(46 * hop).toFixed(1)}px,${(-18 * hop).toFixed(1)}px)`;
  drawEffects();
  if (over) { onEnded(); return; }
  frameId = requestAnimationFrame(frame);
}
function run() {
  if (frameId || !stageShowing() || document.hidden) return;
  last = performance.now();
  frameId = requestAnimationFrame(frame);
}

/** Moves the stage into the panel just rendered, or lets it rest when that panel has no fight. */
export function mountStage(slot) {
  if (!slot) {
    if (root) { root.remove(); model.reset(); foeShown = null; drawn.clear(); parts.effects.replaceChildren(); }
    return;
  }
  if (!root) build();
  slot.replaceWith(root);
  // Moving an element restarts its CSS animations; carry on from where each effect was.
  for (const e of model.effects) { const el = drawn.get(e.id); if (el) el.style.animationDelay = `${e.delay - e.at}ms`; }
  update();
  if (model.live) dressHero();
  run();
}

export function initBattleStage(options = {}) {
  onEnded = options.onEnded || onEnded;
  if (started) return;                       // one set of listeners, however often the renderer starts
  started = true;
  for (const name of EVENTS) on(name, data => {
    if (stageShowing()) model.note(name, data, equippedAbility('utility')?.name);
  });
  on('tick', update);
  document.addEventListener('visibilitychange', run);
}

/** For tests: what is on the stage now. */
export function stageReport() {
  return { on: stageShowing(), running: !!frameId, hero: model.view('hero').clip, foe: model.view('foe').clip, effects: model.effects.length,
    nodes: drawn.size, scene: root?.dataset.scene, foeKey: foeShown, lingering: model.lingering, model };
}
