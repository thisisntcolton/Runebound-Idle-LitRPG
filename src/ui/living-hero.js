// ============================================================
// THE LIVING HERO — one body, drawn the same way everywhere
//
// The hero sheet, the battle stage, the specialists and the adventurers
// all come through here. It draws who a person is (their saved look and
// class) wearing what they really have on. Presentation only: it is told
// a clip and how far through it is, and never decides anything.
//
// An item with no worn art is never swapped for something that has some.
// unworn() lists those, so the caller can show the item's own icon.
//
// The markup is built once and then only its bones are moved, so a frame
// costs a dozen transforms rather than a new picture.
// ============================================================
import { state } from '../core/state.js';
import { getItem } from '../data/items.js';
import { normalizeLook, CLOTH_COLOR, BUILDS } from '../data/appearance.js';
import { HERO_SHEETS, HERO_PIECES, HERO_ARMOR } from '../data/hero-art.js';
import { heroHead } from './heroart.js';
import { ART_ROOT, itemArtPath, escapeHtml } from './realm-art.js';

// ---------------- The moves ----------------
// Angles in degrees from each bone's own "down". `contact` is the moment a blow lands.
const REST = { root: 0, lean: 3, head: 0, nThigh: -10, nShin: 9, fThigh: 12, fShin: -9, nUpper: -24, nFore: -80, fUpper: 12, fFore: -52, weapon: -37, lift: 0, drop: 0 };
const k = (t, p = {}) => ({ t, ...REST, ...p });
const stride = { nThigh: -31, nShin: 17, fThigh: 25, fShin: -8, nUpper: 25, nFore: -25, fUpper: -36, fFore: -65, lean: 9 };
export const CLIPS = {
  idle: { ms: 950, loop: true, keys: [k(0), k(.25, { lean: 2, head: -2, nUpper: -26, nFore: -78 }), k(.5, { lean: 4, head: 1, nUpper: -22, nFore: -82 }), k(.75, { head: 1 }), k(1)] },
  approach: { ms: 600, loop: true, keys: [k(0, stride), k(.25, { nThigh: -4, nShin: 3, fThigh: 6, fShin: 25, nUpper: 0, fUpper: -5, lean: 7, lift: 1 }),
    k(.5, { nThigh: 25, nShin: -8, fThigh: -31, fShin: 17, nUpper: -40, nFore: -70, fUpper: 23, fFore: -30, lean: 9 }), k(.75, { nThigh: 6, nShin: 25, fThigh: -4, fShin: 3, nUpper: -7, fUpper: 0, lean: 7, lift: 1 }), k(1, stride)] },
  attack: { ms: 680, contact: .58, keys: [k(0), k(.22, { root: -2, lean: -13, head: -5, nUpper: 35, nFore: 112, weapon: -115, fUpper: -23, fFore: -85 }), k(.42, { lean: -9, nUpper: 55, nFore: -135, weapon: -145, nThigh: -18, fThigh: 20 }),
    k(.58, { root: 7, lean: 22, head: 7, nUpper: -80, nFore: -100, weapon: 0, nThigh: -26, nShin: 12, fThigh: 27 }), k(.74, { root: 5, lean: 15, nUpper: -50, nFore: -32, weapon: 45, nThigh: -22, fThigh: 24 }), k(1)] },
  ranged: { ms: 850, contact: .65, keys: [k(0), k(.2, { lean: 0, nUpper: -65, nFore: -80, fUpper: -46, fFore: -105, weapon: -90 }), k(.43, { root: -1, lean: -8, nUpper: -83, nFore: -91, fUpper: -58, fFore: 70, weapon: -90 }),
    k(.65, { root: 1, lean: 1, nUpper: -90, nFore: -90, fUpper: 40, fFore: -87, weapon: -90 }), k(.83, { nUpper: -44, nFore: -75, fUpper: 0, fFore: -42, weapon: -85 }), k(1)] },
  cast: { ms: 820, contact: .6, keys: [k(0), k(.2, { lean: -9, head: -6, nUpper: -40, nFore: -140, fUpper: -25, fFore: -120, weapon: -90 }), k(.42, { lean: -5, nUpper: -132, nFore: -164, fUpper: -45, fFore: -100, weapon: -75 }),
    k(.6, { root: 3, lean: 11, nUpper: -84, nFore: -105, fUpper: -18, fFore: -80, weapon: -45 }), k(.82, { lean: 5, nUpper: -42, nFore: -82, weapon: -45 }), k(1)] },
  hurt: { ms: 370, keys: [k(0), k(.2, { root: -4, lean: -23, head: -13, nUpper: 23, nFore: -22, fUpper: 28, fFore: -18, weapon: 10, nThigh: -15, nShin: 22, fThigh: 24 }), k(.55, { root: -2, lean: -10, head: -5, nUpper: 10, nFore: -47, weapon: -15 }), k(1)] },
  defeat: { ms: 1150, hold: true, unarmed: true, keys: [k(0), k(.2, { root: -4, lean: -27, head: -15, nUpper: 22, nFore: -26, fUpper: 30, fFore: -18, weapon: 35, nThigh: -19, nShin: 37, fThigh: 25, fShin: 18 }),
    k(.45, { root: -7, lean: 26, head: 12, nThigh: -63, nShin: 76, fThigh: -42, fShin: 70, nUpper: -18, nFore: -35, fUpper: -30, fFore: -35, weapon: 80, drop: 9 }),
    k(.72, { root: -9, lean: 79, head: 4, nThigh: -67, nShin: -3, fThigh: -55, fShin: 13, nUpper: -68, nFore: -68, fUpper: -32, fFore: -63, drop: 12 }),
    k(1, { root: -9, lean: 90, nThigh: -79, nShin: -35, fThigh: -65, fShin: -23, nUpper: -80, nFore: -96, fUpper: -45, fFore: -80, drop: 14 })] },
  victory: { ms: 750, unarmed: true, keys: [k(0), k(.26, { lean: -4, nUpper: -147, nFore: -167, fUpper: 146, fFore: 168, lift: 2 }), k(.5, { lean: 0, nUpper: -164, nFore: -174, fUpper: 155, fFore: 166, lift: 4 }), k(.78, { lean: 4, nUpper: -120, nFore: -140, fUpper: 90, fFore: 135 }), k(1)] },
};
/** How each class goes about hitting something. */
export const strikeClip = classId => classId === 'ranger' ? 'ranged' : ['mage', 'priest', 'necromancer', 'shaman', 'druid'].includes(classId) ? 'cast' : 'attack';

function sample(clip, phase) {
  const c = CLIPS[clip] || CLIPS.idle;
  let t = Number.isFinite(phase) ? phase : 0;
  t = c.loop ? t - Math.floor(t) : Math.min(1, Math.max(0, t));
  const j = c.keys.findIndex(key => key.t >= t);
  if (j < 1) return c.keys[Math.max(0, j)];
  const a = c.keys[j - 1], b = c.keys[j], f = (t - a.t) / (b.t - a.t), p = {};
  for (const key in REST) p[key] = a[key] + (b[key] - a[key]) * f;
  return p;
}

// ---------------- The skeleton ----------------
const rad = d => d * Math.PI / 180;
const turn = (x, y, a) => [x * Math.cos(rad(a)) - y * Math.sin(rad(a)), x * Math.sin(rad(a)) + y * Math.cos(rad(a))];
const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
const along = (p, length, a) => plus(p, turn(0, length, a));
const at = ([x, y], a = 0) => `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)})`;

/** Where every bone is for one moment, as transforms by name. */
function bones(clip, phase, build) {
  const p = sample(clip, phase), hip = [p.root, -40];
  const leg = (x, thigh, shin) => { const top = plus(hip, [x * build, 0]), knee = along(top, 17, thigh); return { top, knee, ankle: along(knee, 16, shin), thigh, shin }; };
  const arm = (x, upper, fore) => { const top = plus(hip, turn(x * build, -23, p.lean)), elbow = along(top, 13, upper); return { top, elbow, wrist: along(elbow, 12, fore), upper, fore }; };
  const near = leg(6, p.nThigh, p.nShin), far = leg(-6, p.fThigh, p.fShin), na = arm(9, p.nUpper, p.nFore), fa = arm(-8, p.fUpper, p.fFore);
  const neck = plus(hip, turn(2, -30, p.lean));
  const ground = Math.max(near.ankle[1] + 8, far.ankle[1] + 8, ...(clip === 'defeat' ? [neck[1] + 8, na.wrist[1] + 5] : []));
  return {
    body: `translate(80 ${(148 - ground - p.lift).toFixed(2)})`,
    fThigh: at(far.top, far.thigh), fShin: at(far.knee, far.shin), fBoot: at(far.ankle), fUpper: at(fa.top, fa.upper), fFore: at(fa.elbow, fa.fore), fHand: at(fa.wrist, fa.fore),
    nThigh: at(near.top, near.thigh), nShin: at(near.knee, near.shin), nBoot: at(near.ankle), pelvis: at(hip), torso: at(hip, p.lean), pauldron: at(fa.top, fa.upper),
    head: at(neck, p.head + p.lean * .38), nUpper: at(na.top, na.upper), nFore: at(na.elbow, na.fore), weapon: at(na.wrist, p.weapon), nHand: at(na.wrist, na.fore),
  };
}

// ---------------- The picture ----------------
const COVERS = { helmet: 'helmet', torso: 'chest', pelvis: 'chest', 'upper-arm': 'chest', forearm: 'chest', thigh: 'legs', shin: 'legs', boot: 'boots' };
const ARMOR_SLOTS = ['helmet', 'chest', 'legs', 'boots'];
/** Where a painted weapon is held, across and down its icon. Every one of them is drawn leaning right. */
const GRIPS = { bronze_weapon: [.23, .76], iron_weapon: [.23, .76], pr_emberforge_cindersteel_sword: [.21, .79], pr_emberforge_basalt_hammer: [.3, .74],
  pr_emberforge_brassbolt_bow: [.3, .42], pr_emberforge_forge_spark_wand: [.26, .76], pr_emberforge_furnace_staff: [.42, .58] };
const CLASSES_DRAWN = new Set(Object.keys(HERO_PIECES).filter(key => key.startsWith('wardrobes/')).map(key => key.slice(10)));

/** The person playing, as they are right now. */
export const myKit = () => ({ look: state.look, classId: state.classId, equipment: state.equipment, hideHelmet: !!state.settings?.hideHelmet, name: state.look?.name });
/** Worn things that have no worn art. Their own icons stand in for them. */
export function unworn(equipment = {}) {
  return [...ARMOR_SLOTS.filter(slot => equipment[slot] && HERO_ARMOR[equipment[slot]]?.slot !== slot), ...(equipment.weapon && !GRIPS[equipment.weapon] ? ['weapon'] : [])]
    .map(slot => ({ slot, item: getItem(equipment[slot]) })).filter(x => x.item);
}
/** Everything the picture depends on. The same key means the same picture. */
export const kitKey = kit => JSON.stringify([normalizeLook(kit.look), kit.classId, ARMOR_SLOTS.map(s => kit.equipment?.[s]), kit.equipment?.weapon, kit.hideHelmet]);

function piece(key, x, y, w, h, { tint = false, top = 1 } = {}) {
  const spec = HERO_PIECES[key];
  if (!spec) return '';
  const [sheet, cx, cy, cw, ch] = spec;
  const image = (name, extra = '') => { const [file, sw, sh] = HERO_SHEETS[name]; return `<image href="${ART_ROOT}${file}" width="${sw}" height="${sh}" ${extra}/>`; };
  const cloth = 'filter="url(#rb-cloth-CLOTH)"';
  return `<svg x="${x.toFixed(2)}" y="${y}" width="${w.toFixed(2)}" height="${h * top}" viewBox="${cx} ${cy} ${cw} ${ch * top}" preserveAspectRatio="none" overflow="hidden">${
    image(sheet, tint && sheet === 'body' ? cloth : '')}${tint && sheet === 'wardrobes' ? image('wardrobes-tint', cloth) : ''}</svg>`;
}

function inHand(weapon) {
  const grip = GRIPS[weapon.id];
  if (grip) { const size = weapon.id.includes('staff') || weapon.id.includes('bow') ? 56 : 46; return `<g transform="rotate(45)"><image href="${ART_ROOT}${itemArtPath(weapon)}.png" x="${-size * grip[0]}" y="${-size * grip[1]}" width="${size}" height="${size}"/></g>`; }
  // No held art yet: its own symbol, held up where the hand is.
  return `<text x="-3" y="-3" font-size="23">${escapeHtml(weapon.icon || '')}</text>`;
}

/**
 * The whole figure as an <svg>. It stands on (104,160) of a 208x184 cell and faces right.
  * @param close frame the person rather than the whole cell; 'near' for a small portrait
 * @param attrs extra attributes, e.g. data-live to have it breathe
 */
export function heroFigure(kit, { clip = 'idle', phase = 0, attrs = '', cls = '', label = null, close = false } = {}) {
  const look = normalizeLook(kit.look), build = BUILDS[look.build].shoulder, b = bones(clip, phase, build), gear = kit.equipment || {};
  const worn = part => { const armor = HERO_ARMOR[gear[COVERS[part]]]; return armor?.slot === COVERS[part] ? armor : null; };
  const bone = (name, inner) => inner ? `<g data-bone="${name}" transform="${b[name]}">${inner}</g>` : '';
  const limb = (part, w, h, { tint = false, y = -2 } = {}) => {
    const armor = worn(part), art = armor?.parts[part];
    if (!art) return piece('body/' + part, -w / 2, y, w, h, { tint });
    const wide = w * (['upper-arm', 'forearm', 'thigh', 'shin'].includes(part) ? (armor.mail ? 1.08 : 1.16) : 1);
    return piece(art, -wide / 2, y, wide, h);
  };
  const leg = side => bone(side + 'Thigh', limb('thigh', 10 * build, 21, { tint: true })) + bone(side + 'Shin', limb('shin', 9 * build, 20)) + bone(side + 'Boot', limb('boot', 14 * build, 10));
  const arm = side => bone(side + 'Upper', limb('upper-arm', 10 * build, 16, { tint: true })) + bone(side + 'Fore', limb('forearm', 9 * build, 16));
  const hand = side => bone(side + 'Hand', piece('body/hand', -4.5, -2, 9, 10));
  const chest = worn('torso'), clothes = CLASSES_DRAWN.has(kit.classId) ? kit.classId : 'default';
  const helm = !kit.hideHelmet && worn('helmet')?.parts.helmet, weapon = getItem(gear.weapon);
  const figure = `<g opacity=".73">${leg('f')}${arm('f')}${hand('f')}</g>${leg('n')}${bone('pelvis', limb('pelvis', 28 * build, 15, { y: -4 }))}
    ${bone('torso', chest ? piece(chest.parts.torso, -17 * build, -32, 34 * build, 34) : piece('wardrobes/' + clothes, -17 * build, -32, 34 * build, 34, { tint: true }))}
    ${chest ? `<g opacity=".92">${bone('pauldron', limb('upper-arm', 12 * build, 16))}</g>` : ''}
    ${bone('head', `${helm ? piece(helm, -14, -30, 28, 30) : ''}<g transform="scale(.335) translate(-70 -104)">${heroHead(look)}</g>${helm ? piece(helm, -14, -30, 28, 30, { top: .4 }) : ''}`)}
    ${arm('n')}${weapon ? bone('weapon', inHand(weapon)) : ''}${hand('n')}`;
  return `<svg class="rb-living ${cls}" viewBox="${close === 'near' ? '40 47 84 98' : close ? '16 36 128 126' : '-24 -12 208 184'}" data-build="${build}" ${label === null ? 'aria-hidden="true"' : `role="img" aria-label="${escapeHtml(label)}"`} ${attrs}>
    <g data-bone="body" transform="${b.body}">${figure}</g></svg>`.replaceAll('CLOTH', look.cloth % CLOTH_COLOR.length);
}

const joints = new WeakMap();
/** Move a figure that is already on the page. */
export function poseHero(svg, clip, phase) {
  let parts = joints.get(svg);
  if (!parts) joints.set(svg, parts = [...svg.querySelectorAll('[data-bone]')].map(el => [el.dataset.bone, el]));
  const b = bones(clip, phase, Number(svg.dataset.build) || 1), unarmed = CLIPS[clip]?.unarmed;
  for (const [name, el] of parts) {
    el.setAttribute('transform', b[name]);
    if (name === 'weapon') el.style.display = unarmed ? 'none' : '';
  }
}

// ---------------- Everybody on the page, breathing ----------------
//
// data-live figures are moved by one shared timer at a gentle rate. A figure
// with data-work swings every few seconds; one told to act() does it once.

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const BREATH = 2.6, WORK_EVERY = 2900, FRAME_MS = 50;
let timer = 0;
function step() {
  const all = document.querySelectorAll('.rb-living[data-live]');
  if (!all.length || calm()) { clearInterval(timer); timer = 0; return; }
  if (document.hidden) return;
  const now = performance.now();
  all.forEach((svg, i) => {
    const box = svg.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const own = now + i * 437;
    if (svg.dataset.act) {
      const spent = (now - Number(svg.dataset.from)) / CLIPS[svg.dataset.act].ms;
      if (spent < 1) return poseHero(svg, svg.dataset.act, spent);
      delete svg.dataset.act;
    }
    const swing = svg.dataset.work && (own % WORK_EVERY) / CLIPS[svg.dataset.work].ms;
    if (swing && swing < 1) return poseHero(svg, svg.dataset.work, swing);
    poseHero(svg, 'idle', own / (CLIPS.idle.ms * BREATH));
  });
}
/** Call after drawing any data-live figure. */
export function wakeHeroes() {
  if (!document.getElementById('rb-cloth-dyes')) {
    // One set of dyes for the whole page, so no picture needs its own.
    const dye = hex => { const c = [1, 3, 5].map(i => .55 + parseInt(hex.slice(i, i + 2), 16) / 255 * 1.8); return c.map(v => `${.2126 * v} ${.7152 * v} ${.0722 * v} 0 0`).join(' ') + ' 0 0 0 1 0'; };
    document.body.insertAdjacentHTML('beforeend', `<svg id="rb-cloth-dyes" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${CLOTH_COLOR.map((hex, i) =>
      `<filter id="rb-cloth-${i}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${dye(hex)}"/></filter>`).join('')}</defs></svg>`);
  }
  if (!timer && !calm() && document.querySelector('.rb-living[data-live]')) timer = setInterval(step, FRAME_MS);
}
/** Have one figure do something once: an attack to show the weapon, a cheer when a party comes home. */
export function act(svg, clip) {
  if (!svg || !CLIPS[clip]) return;
  if (calm()) return;
  svg.dataset.act = clip; svg.dataset.from = performance.now();
  wakeHeroes();
}
