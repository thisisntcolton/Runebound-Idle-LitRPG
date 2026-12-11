import { expansion } from '../systems/expansion.js';
import { initializeCalendar } from './calendar.js';
import { eventById } from '../systems/events.js';
import { migrateCommitments } from '../systems/commitments.js';
import { initLife } from '../systems/life.js';
// ============================================================
// LINEAGE — Isolated Local Save / Export / Import
// Uses 'lifesim-save-v1' so it never collides with Runebound
// ============================================================
import { state, replaceState, defaultState, SAVE_VERSION } from './state.js';

export const LS_SAVE_KEY = 'lifesim-save-v1';

let storedSnapshot;

export const LEGACY_BACKUP_KEY = 'lifesim-save-v1-before-v5';

function backUpLegacy(raw, parsed) {
  const version = parsed.version || 0;
  const backupKey = version < 5 ? LEGACY_BACKUP_KEY : LS_SAVE_KEY + "-before-v6";
  if (version < SAVE_VERSION && !localStorage.getItem(backupKey)) localStorage.setItem(backupKey, raw);
}

export function isSaveCurrent() {
  try {
    return storedSnapshot === undefined || localStorage.getItem(LS_SAVE_KEY) === storedSnapshot;
  } catch {
    return false;
  }
}

export function saveGame() {
  try {
    if (!isSaveCurrent()) return false;
    state.lastSeen = Date.now();
    const raw = JSON.stringify(state);
    localStorage.setItem(LS_SAVE_KEY, raw);
    storedSnapshot = raw;
    return true;
  } catch (err) {
    console.warn('[Lineage] save failed:', err);
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(LS_SAVE_KEY);
    storedSnapshot = raw;
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    backUpLegacy(raw, parsed);
    replaceState(migrateSave(parsed));
    if ((parsed.version || 0) < SAVE_VERSION) saveGame();
    return true;
  } catch (err) {
    console.warn('[Lineage] load failed, starting fresh:', err);
    return false;
  }
}

export function migrateSave(data) {
  if (!data || !['create', 'live', 'dead'].includes(data.mode)
      || (data.version || 0) > SAVE_VERSION) throw new Error('Unsupported Lineage save');
  data = structuredClone(data);
  const base = defaultState();
  const merged = {
    ...base,
    ...data,
    customRoutines: Array.isArray(data?.customRoutines) ? data.customRoutines : [],
    dynasty: { ...base.dynasty, ...(data?.dynasty || {}) },
    version: SAVE_VERSION,
  };
  if (merged.character) {
    const c = merged.character;
    c.strain = Number.isFinite(c.strain) ? c.strain : 0;
    initializeCalendar(c, (data.version || 0) < 5);
    for (const id of [...merged.recentEvents, ...Object.keys(merged.seenOnce)]) {
      c.eventHistory[id] ??= { count: 1, last: -100 };
    }
    c.yearActions = Array.isArray(c.yearActions) ? c.yearActions : [];
    c.lastRoutine = Array.isArray(c.lastRoutine) ? c.lastRoutine : [];
    c.progress = {
      career: 0,
      promotions: 0,
      school: 0,
      social: 0,
      hustle: 0,
      ...(c.progress || {}),
    };
  }
  if (merged.character) {
    initLife(merged.character, true);
    expansion(merged.character);
    merged.pendingEvents = merged.pendingEvents.filter(id => eventById(id));
    migrateCommitments(merged.character);
  }
  return merged;
}

export function exportSaveString() {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}

export function importSaveString(str) {
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(atob(str.trim()))));
    if (!parsed || typeof parsed !== 'object' || !parsed.mode) return false;
    const migrated = migrateSave(parsed);
    const current = localStorage.getItem(LS_SAVE_KEY);
    if (current) backUpLegacy(current, JSON.parse(current));
    backUpLegacy(JSON.stringify(parsed), parsed);
    if (!isSaveCurrent()) return false;
    const raw = JSON.stringify(migrated);
    localStorage.setItem(LS_SAVE_KEY, raw);
    storedSnapshot = raw;
    replaceState(migrated);
    return true;
  } catch {
    return false;
  }
}

export function resetAllData() {
  localStorage.removeItem(LS_SAVE_KEY);
  storedSnapshot = null;
  replaceState(defaultState());
}
