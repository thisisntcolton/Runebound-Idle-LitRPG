// Mobile presentation of existing routes, current activity and log disclosure.
// No game simulation, game RNG, save fields or balance rules live here.
import { state, actionTime, maxHp } from '../core/state.js';
import { SKILLS, getAction } from '../data/skills.js';
import { currentMonster, stopCombat } from '../systems/combat.js';
import { stopActivity } from '../systems/skills.js';
import { adventureView, comeHome } from '../systems/adventure.js';

// Keep this query in sync with runebound-mobile.css.
export const MOBILE_SHELL_QUERY = '(max-width: 767px), (max-width: 1023px) and (max-height: 560px)';
const pct = (value, total) => total > 0 ? Math.max(0, Math.min(100, value / total * 100)) : 0;
const seconds = ms => (Math.max(0, ms) / 1000).toFixed(1) + 's';

export function describeActivity() {
  const act = state.activity;
  if (act?.type === 'skill') {
    const action = getAction(act.skillId, act.actionId);
    if (action) {
      const total = actionTime(act.skillId, action);
      return {
        name: action.name, detail: SKILLS[act.skillId].name + ' · ' + seconds(total - act.progress) + ' left',
        progress: pct(act.progress, total), progressLabel: 'Current skill action progress',
        view: 'skill:' + act.skillId, stop: 'skill', stopLabel: 'Stop',
      };
    }
  }
  if (act?.type === 'combat') {
    const c = state.combat;
    const monster = currentMonster();
    const cap = maxHp();
    const hp = Math.max(0, Math.min(cap, c.playerHp));
    // Special combats have their own retreat/abandon semantics. The shortcut
    // opens the relevant screen rather than skipping the existing controls.
    const special = c.unstable || c.dungeonId || c.deep || c.worldBoss || c.guard;
    return {
      name: (c.unstable ? 'Unstable rift' : monster?.name || 'Combat'),
      detail: 'HP ' + Math.ceil(hp) + ' / ' + cap,
      progress: pct(hp, cap), progressLabel: 'Your health',
      view: c.unstable ? 'rifts' : 'combat',
      stop: special ? null : 'combat', stopLabel: 'Retreat',
    };
  }
  if (act?.type === 'adventure') {
    const road = adventureView();
    return {
      name: road.open ? 'The road awaits an answer' : 'On the road',
      detail: road.open ? road.open.secondsLeft + 's to answer' : seconds(road.nextIn) + ' to next encounter',
      progress: road.open ? null : pct(road.progress, 1), progressLabel: 'Journey progress',
      view: 'road', stop: road.open ? null : 'adventure', stopLabel: 'Return',
    };
  }
  return { name: 'Idle', detail: 'Choose an activity', progress: null, progressLabel: 'Activity progress', view: 'skills', stop: null, stopLabel: 'Stop' };
}

export function stopMobileActivity(expectedKind) {
  const info = describeActivity();
  if (!info.stop || info.stop !== expectedKind) return false;
  if (info.stop === 'skill') stopActivity();
  else if (info.stop === 'combat') stopCombat();
  else if (info.stop === 'adventure') comeHome();
  else return false;
  return true;
}

function updateText(el, value) {
  if (el && el.textContent !== value) el.textContent = value;
}
function updateAttr(el, attr, value) {
  if (el && el.getAttribute(attr) !== value) el.setAttribute(attr, value);
}

export function syncActivityBar(doc = document) {
  const bar = doc.getElementById('mobile-activity');
  if (!bar) return;
  const info = describeActivity();
  const open = doc.getElementById('mobile-activity-open');
  updateText(doc.getElementById('mobile-activity-name'), info.name);
  updateText(doc.getElementById('mobile-activity-detail'), info.detail);
  // The accessible name stays stable as timers update, rather than announcing every tick.
  updateAttr(open, 'aria-label', info.name === 'Idle' ? 'Choose an activity' : 'Open current activity: ' + info.name);
  const progress = doc.getElementById('mobile-activity-progress');
  if (progress) {
    progress.hidden = info.progress === null;
    if (info.progress !== null && progress.value !== info.progress) progress.value = info.progress;
    updateAttr(progress, 'aria-label', info.progressLabel);
  }
  const stop = doc.getElementById('mobile-activity-stop');
  if (stop) {
    stop.hidden = !info.stop;
    stop.dataset.kind = info.stop || '';
    updateText(stop, info.stopLabel);
  }
  bar.dataset.activity = state.activity?.type || 'idle';
}

const navigationKeys = new WeakMap();
export function syncNavigationHTML(el, html) {
  if (navigationKeys.get(el) === html) return false;
  el.innerHTML = html;
  navigationKeys.set(el, html);
  return true;
}

// Build options from the actual conditional desktop destinations. No second
// route catalog; unlocked views, levels and working badges stay in sync.
const pickerKeys = new WeakMap();
export function syncDestinationPicker(select, sidebar, view) {
  if (!select || !sidebar) return;
  const options = [...sidebar.querySelectorAll('button[data-view]')].map(button => ({
    value: button.dataset.view,
    label: [
      button.querySelector('.nav-label')?.textContent.trim(),
      button.querySelector('.nav-level')?.textContent.trim(),
      button.querySelector('.working-dot') ? '• Active' : null,
    ].filter(Boolean).join(' · '),
  }));
  const key = JSON.stringify(options);
  // Do not replace the native list while iOS/Android is presenting it.
  if (pickerKeys.get(select) !== key && (select.ownerDocument.activeElement !== select || !select.options.length || !options.some(o => o.value === view))) {
    const nodes = options.map(({ value, label }) => {
      const option = select.ownerDocument.createElement('option');
      option.value = value;
      option.textContent = label;
      return option;
    });
    select.replaceChildren(...nodes);
    pickerKeys.set(select, key);
  }
  if (select.value !== view && [...select.options].some(o => o.value === view)) select.value = view;
}

// Mobile log preference is session-local, so resizing doesn't overwrite the
// player's existing persisted desktop preference (or change the save schema).
export function bindLogDisclosure(doc, media, settings) {
  const log = doc.getElementById('system-log');
  const toggle = doc.getElementById('log-toggle');
  const mobileToggle = doc.getElementById('mobile-log-toggle');
  let mobileOpen = false;
  function sync() {
    const desktopCollapsed = !!settings().logCollapsed;
    const open = media.matches ? mobileOpen : !desktopCollapsed;
    log.classList.toggle('collapsed', desktopCollapsed);
    log.classList.toggle('mobile-log-open', mobileOpen);
    toggle.textContent = open ? '—' : '+';
    toggle.setAttribute('aria-expanded', String(open));
    mobileToggle?.setAttribute('aria-expanded', String(mobileOpen));
  }
  toggle.addEventListener('click', () => {
    if (media.matches) {
      mobileOpen = !mobileOpen;
      if (!mobileOpen) mobileToggle?.focus();
    } else settings().logCollapsed = !settings().logCollapsed;
    sync();
  });
  mobileToggle?.addEventListener('click', () => {
    mobileOpen = !mobileOpen;
    sync();
  });
  media.addEventListener('change', sync);
  sync();
}

// Delay background panel replacements while someone is touching/scrolling
// the page, then flush the latest state. Explicit navigation still renders
// immediately and simulation continues at its normal pace.
export function createRefreshGate({ mobile, focused, render, now = () => performance.now(), schedule = setTimeout, cancel = clearTimeout, quietMs = 180 }) {
  const pointers = new Set();
  let pending = false, timer = null, quietUntil = 0;
  function clear() {
    if (timer !== null) cancel(timer);
    timer = null;
  }
  function flush() {
    clear();
    if (!pending || focused()) return;
    if (mobile()) {
      if (pointers.size) return;
      const wait = quietUntil - now();
      if (wait > 0) {
        timer = schedule(flush, wait);
        return;
      }
    }
    pending = false;
    render();
  }
  function quiet() { quietUntil = now() + quietMs; flush(); }
  return {
    request() { pending = true; flush(); },
    pointerDown(id) { if (mobile()) { pointers.add(id); clear(); } },
    pointerUp(id) { if (pointers.delete(id)) quiet(); },
    scroll() { if (mobile()) quiet(); },
    focusOut() { clear(); timer = schedule(flush, 60); },
    resize() { pointers.clear(); quietUntil = 0; flush(); },
    navigated() { pending = false; clear(); },
  };
}
