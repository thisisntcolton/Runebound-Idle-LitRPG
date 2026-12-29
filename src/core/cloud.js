// ============================================================
// CLOUD SYNC — OAuth session, cloud saves, leaderboard client
//
// Degrades gracefully: with no backend (plain `vite dev`, or a
// static host with no functions) the game is fully playable and
// the account UI just says cloud sync is unavailable.
// ============================================================
import { state, defaultState } from './state.js';
import { restoreSave, exportSave, saveStatus, backupBeforeReset, replaceWithFresh } from './save.js';
import { nextResetEpoch, resetEpochOf, RESET_PHRASE } from './reset.js';
import { emit } from './events.js';
import { CLIENT_PROTOCOL, UPDATE_MESSAGE } from './compat.js';
import { xpForLevel } from './xp.js';
import { townFacts, townLine, onlyIn } from './town-summary.js';

// A fresh character is not at zero XP — Hitpoints starts at level 10.
// Progress is measured above that baseline so a new device is correctly
// recognised as blank instead of triggering a bogus save conflict.
const STARTING_XP = xpForLevel(10);

export const cloud = {
  status: 'unknown',   // 'unknown' | 'unavailable' | 'signed-out' | 'signed-in'
  user: null,
  providers: [],
  lastSync: null,
  lastError: null,
  syncing: false,
};

// Which cloud save this device's own save continues from. Without it every
// reload looked like two diverging characters, because play since the last
// sync always differs from the cloud copy.
const SYNCED_KEY = 'runebound-cloud-synced';
function rememberSync() {
  try { localStorage.setItem(SYNCED_KEY, JSON.stringify({ user: cloud.user?.id ?? null, revision })); } catch { /* asks again next time */ }
}
function lastSynced() {
  try {
    const seen = JSON.parse(localStorage.getItem(SYNCED_KEY));
    return seen && seen.user && seen.user === cloud.user?.id ? seen.revision : null;
  } catch { return null; }
}

let revision = null;
let ready = false;
let hooks = { queueModal: () => {}, popup: () => {}, renderView: () => {} };
export function setCloudUIHooks(h) { hooks = h; }

const SYNC_INTERVAL_MS = 60_000;

// ---------------- low-level fetch ----------------
async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    ...options,
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    // A static host serves index.html for unknown paths — that means no backend.
    throw Object.assign(new Error('no_backend'), { noBackend: true });
  }
  const data = await res.json();
  return { res, data };
}

// ---------------- session ----------------
export async function refreshMe() {
  try {
    const { data } = await api('/api/me');
    cloud.providers = data.providers || [];
    if (data.user) {
      cloud.user = data.user;
      cloud.status = 'signed-in';
    } else {
      cloud.user = null;
      // The backend answered, so it exists. Whether any OAuth provider is
      // configured is a separate question — leaderboards are readable either way.
      cloud.status = 'signed-out';
    }
    cloud.lastError = data.error || null;
  } catch (err) {
    cloud.status = 'unavailable';
    cloud.user = null;
    cloud.lastError = err.noBackend ? null : err.message;
  }
  return cloud.status;
}

export function signIn(provider) {
  window.location.href = `/api/auth/login?provider=${encodeURIComponent(provider)}`;
}

export async function signOut() {
  try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
  cloud.user = null;
  cloud.status = 'signed-out';
  emit('notify', { type: 'sys', text: '[ SYSTEM ] Signed out. Local progress is untouched.' });
  emit('state-changed');
}

// ---------------- save sync ----------------
export async function pullCloudSave() {
  const { res, data } = await api(`/api/save?client=${CLIENT_PROTOCOL}`);
  if (res.status === 401) { cloud.status = 'signed-out'; return null; }
  if (res.status === 426) throw new Error(UPDATE_MESSAGE);
  if (!res.ok) throw new Error(data.error || "cloud_load_failed");
  return data.save ? data : null;
}

export async function pushCloudSave({ force = false, silent = true } = {}) {
  if (cloud.status !== 'signed-in' || cloud.syncing || !ready || pendingRemote || saveStatus().blocked) return false;
  cloud.syncing = true;
  try {
    const { res, data } = await api('/api/save', {
      method: 'POST',
      body: JSON.stringify({ save: state, force, revision, client: CLIENT_PROTOCOL }),
    });
    if (res.status === 409) { ready = false; await reconcile(); return false; }
    if (res.status === 426) { ready = false; throw new Error(UPDATE_MESSAGE); }
    if (res.status === 429) return false;           // throttled — next tick will retry
    if (res.status === 401) { cloud.status = 'signed-out'; return false; }
    if (!res.ok) throw new Error(data.error || `push failed (${res.status})`);
    revision = data.revision;
    rememberSync();
    cloud.lastSync = Date.now();
    cloud.lastError = null;
    if (!silent) emit('notify', { type: 'sys', text: '[ SYSTEM ] Progress synced to the cloud.' });
    return true;
  } catch (err) {
    if (!err.noBackend) cloud.lastError = err.message;
    return false;
  } finally {
    cloud.syncing = false;
  }
}

function saveSummary(s) {
  const skills = s?.skills || {};
  const xp = Object.values(skills).reduce((sum, sk) => sum + (sk?.xp || 0), 0);
  const questsDone = s?.quests?.completed
    ? Object.values(s.quests.completed).filter(Boolean).length : 0;
  return {
    gold: Math.floor(s?.gold || 0),
    lifetimeGold: Math.floor(s?.lifetimeGold || 0),
    shards: Math.floor(s?.shards || 0),
    ascensions: Math.floor(s?.ascensions || 0),
    totalXp: Math.floor(xp),
    // XP earned beyond the free starting Hitpoints level
    progressXp: Math.max(0, Math.floor(xp - STARTING_XP)),
    questsDone,
    when: s?.lastSeen || 0,
  };
}

// True for a character that has effectively done nothing yet.
function isBlank(sum) {
  return sum.progressXp < 500
      && sum.lifetimeGold < 100
      && sum.ascensions === 0
      && sum.questsDone === 0;
}

function adoptCloudSave(cloudSave) {
  if (!restoreSave(cloudSave, 'before-cloud-restore')) {
    cloud.lastError = 'Could not restore the cloud save to browser storage. Your current save was preserved.';
    emit('notify', { type:'sys', text:cloud.lastError });
    return false;
  }
  cloud.lastError = null;
  emit('notify', { type: 'sys', text: '[ SYSTEM ] Cloud save restored.' });
  hooks.renderView();
  return true;
}

// Decide between local and cloud on sign-in / boot.
async function reconcile() {
  let remote;
  try {
    remote = await pullCloudSave();
  } catch (err) {
    if (!err.noBackend) cloud.lastError = err.message;
    return;
  }

  // Nothing in the cloud yet — upload what we have.
  const known = revision ?? lastSynced();
  revision = remote?.clientUpdatedAt ?? null;
  ready = true;
  if (!remote) { if (!cloud.syncing) await pushCloudSave({ force: true }); return; }

  const local = saveSummary(state);
  const cloudSum = saveSummary(remote.save);
  const localEpoch = resetEpochOf(state), cloudEpoch = resetEpochOf(remote.save);

  // The account was reset somewhere else. This device's save is from before
  // that, and it does not get to undo it on its own.
  if (cloudEpoch > localEpoch && !isBlank(local)) {
    pendingRemote = remote.save;
    hooks.queueModal(`
      <div class="modal-tag">◈ PROGRESS RESET ◈</div>
      <div class="modal-title">You started over</div>
      <div class="modal-body">
        <p>Runebound was reset on another device or tab. This one still holds the character from before.
        Syncing is paused here until you continue.</p>
        <p class="muted">If you might want the old character back, copy this backup first. It can be
        imported from Settings whenever you like.</p>
        <textarea class="save-io" readonly aria-label="Backup of this device's save">${exportSave()}</textarea>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" data-act="cloud-use-remote">Start fresh here too</button>
      </div>`);
    return;
  }

  // Reset on this device while signed out. The account's older character is
  // not quietly handed back; it is the player's call.
  if (localEpoch > cloudEpoch && !isBlank(cloudSum)) {
    pendingRemote = remote.save;
    hooks.queueModal(`
      <div class="modal-tag">◈ OLDER CHARACTER FOUND ◈</div>
      <div class="modal-title">Your account remembers</div>
      <div class="modal-body">
        <p>You reset Runebound on this device, but your account still holds an earlier character:
        ${cloudSum.totalXp.toLocaleString('en-US')} total XP, 🪙 ${cloudSum.gold.toLocaleString('en-US')},
        💠 ${cloudSum.shards}, ${cloudSum.ascensions} ascensions.</p>
        <p class="muted">Keeping your fresh start erases that character from your account, the
        leaderboard and town visits.</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" data-act="cloud-use-remote">Bring the old character back</button>
        <button class="btn" data-act="cloud-use-local">Keep my fresh start</button>
      </div>`);
    return;
  }

  // Two untouched characters: nothing to restore.
  if (isBlank(local) && isBlank(cloudSum) && localEpoch === cloudEpoch) return;

  // Fresh device with a blank character: just take the cloud one.
  if (!cloud.syncing && isBlank(local)) {
    if (adoptCloudSave(remote.save)) rememberSync(); else ready = false;
    return;
  }

  // The account still holds exactly what this device last synced, so what is
  // here is that same character, played on. Not a conflict; just carry on.
  if (localEpoch === cloudEpoch && known === revision && !saveStatus().blocked) { rememberSync(); return; }

  // Blank cloud save (signed in, never really played there): push local.
  if (isBlank(cloudSum) && !cloud.syncing) { await pushCloudSave({ force: true }); return; }

  if (!cloud.syncing && JSON.stringify(remote.save) === JSON.stringify(state)) return;

  // Genuine divergence — let the player choose.
  const fmtN = n => n.toLocaleString('en-US');
  const when = t => t ? new Date(t).toLocaleString() : 'unknown';
  const cloudTown = townFacts(remote.save), localTown = townFacts(state);
  const townRow = (mine, other) => { const extra = onlyIn(mine, other);
    return `🏘️ ${townLine(mine)}<br>${extra.length ? `<b>Only in this save:</b> ${extra.join(', ')}<br>` : ''}`; };
  hooks.queueModal(`
    <div class="modal-tag">◈ SAVE CONFLICT ◈</div>
    <div class="modal-title">Two Timelines</div>
    <div class="modal-body">
      <p>The System found a cloud save that differs from the one on this device. Choose which one is real.</p>
      <ul>
        <li><b>☁️ Cloud</b> — ${fmtN(cloudSum.totalXp)} total XP · 🪙 ${fmtN(cloudSum.gold)} · 💠 ${cloudSum.shards} · ${cloudSum.ascensions} ascensions · 📜 ${cloudSum.questsDone} quests<br>
            ${townRow(cloudTown, localTown)}
            <span class="muted">saved ${when(cloudSum.when)}</span></li>
        <li><b>💾 This device</b> — ${fmtN(local.totalXp)} total XP · 🪙 ${fmtN(local.gold)} · 💠 ${local.shards} · ${local.ascensions} ascensions · 📜 ${local.questsDone} quests<br>
            ${townRow(localTown, cloudTown)}
            <span class="muted">saved ${when(local.when)}</span></li>
      </ul>
      <p class="muted">Whichever you pick overwrites the other, town included. Export a backup in Settings first if you're unsure.</p>
    </div>
    <div class="modal-actions">
      <button class="btn btn-primary" data-act="cloud-use-remote">☁️ Use cloud save</button>
      <button class="btn" data-act="cloud-use-local">💾 Keep this device</button>
    </div>
  `);
  pendingRemote = remote.save;
}

let pendingRemote = null;

// ---------------- starting over ----------------

/** What a page load does to this module. For tests, which cannot reload. */
export function forgetForReload() { revision = null; ready = false; pendingRemote = null; cloud.syncing = false; }

/** What a reset would reach right now. The dialog and the act both ask this. */
export function resetScope() {
  if (cloud.status === 'signed-in') return 'account';
  return cloud.status === 'unknown' ? 'unknown' : 'device';
}

/**
 * Reset Runebound, and only Runebound.
 *
 * Signed in, the account goes first and this device follows only once the
 * server has confirmed it. If anything goes wrong before that, the current
 * character is still here and still saved, and the player is told so.
 *
 * @returns {Promise<{ok: true} | {ok: false, error: string}>}
 */
export async function resetProgress() {
  const kept = 'Nothing was reset and your progress is untouched.';
  const scope = resetScope();
  if (scope === 'unknown') return { ok: false, error: `Still checking your account. Try again in a moment. ${kept}` };

  if (scope === 'device') {
    if (!backupBeforeReset()) return { ok: false, error: `Your browser would not store a backup. ${kept}` };
    const fresh = defaultState();
    fresh.resetEpoch = nextResetEpoch(resetEpochOf(state));
    return replaceWithFresh(fresh) ? { ok: true } : { ok: false, error: `Your browser would not store the new save. ${kept}` };
  }

  if (!ready || pendingRemote || saveStatus().blocked) {
    return { ok: false, error: `This device and your account disagree about your save. Reload, settle that first, then reset. ${kept}` };
  }
  for (let i = 0; cloud.syncing && i < 100; i++) await new Promise(r => setTimeout(r, 100));
  if (cloud.syncing) return { ok: false, error: `A sync is still running. Try again in a moment. ${kept}` };

  cloud.syncing = true;          // no autosync until this is settled
  try {
    if (!backupBeforeReset()) return { ok: false, error: `Your browser would not store a backup. ${kept}` };
    let res, data;
    try {
      ({ res, data } = await api('/api/save', {
        method: 'POST',
        body: JSON.stringify({ action: 'reset', confirm: RESET_PHRASE, revision }),
      }));
    } catch {
      // No answer is not the same as no reset. Settle it with the server
      // before this device uploads anything again.
      ready = false;
      return { ok: false, error: 'No answer from the server. This device still has your progress. If the reset did go through, you will be told at the next sync.' };
    }
    if (res.status === 401) { cloud.status = 'signed-out'; return { ok: false, error: `You have been signed out. Sign in again to reset your account. ${kept}` }; }
    if (res.status === 409) { ready = false; return { ok: false, error: `Your account has newer progress from another device. Reload to see it first. ${kept}` }; }
    if (!res.ok || !data?.ok || !data.save) return { ok: false, error: `The server could not reset your account. ${kept}` };
    revision = data.revision;
    cloud.lastSync = Date.now();
    cloud.lastError = null;
    if (!replaceWithFresh(data.save)) {
      ready = false;
      return { ok: false, error: 'Your account was reset, but this browser would not store the new save. Free some space and reload.' };
    }
    rememberSync();
    return { ok: true };
  } finally {
    cloud.syncing = false;
  }
}

export function resolveConflict(choice) {
  const remote = pendingRemote;
  pendingRemote = null;
  if (choice === 'remote' && remote) {
    if (adoptCloudSave(remote)) rememberSync(); else ready = false;
  } else pushCloudSave({ force: true, silent: false });
}

export async function syncNow() {
  if (cloud.status !== 'signed-in') return;
  const ok = await pushCloudSave({ force: true, silent: false });
  if (!ok && cloud.lastError) {
    emit('notify', { type: 'sys', text: `[ SYSTEM ] Sync failed: ${cloud.lastError}` });
  }
  emit('state-changed');
}

// ---------------- leaderboard ----------------
export async function fetchLeaderboard(board = 'total_level') {
  const { res, data } = await api(`/api/leaderboard?board=${encodeURIComponent(board)}`);
  if (!res.ok) throw new Error(data.error || 'leaderboard_failed');
  return data;
}

// ---------------- boot ----------------
export async function initCloud() {
  // Surface OAuth results from the redirect, then clean the URL.
  const params = new URLSearchParams(window.location.search);
  const authError = params.get('auth_error');
  const signedIn = params.get('signed_in');
  if (authError || signedIn) {
    window.history.replaceState({}, '', window.location.pathname);
  }

  await refreshMe();

  if (authError) {
    emit('notify', { type: 'sys', text: `[ SYSTEM ] Sign-in failed (${authError}).` });
  }
  if (signedIn && cloud.user) {
    hooks.popup('LINKED', `☁️ Signed in as <b>${cloud.user.name}</b>`, { ttl: 4 });
    emit('notify', { type: 'sys', text: `[ SYSTEM ] Signed in as ${cloud.user.name}. Progress will sync.` });
  }

  if (cloud.status === 'signed-in') {
    await reconcile();
    setInterval(() => { if (document.visibilityState !== "hidden") { if (ready) pushCloudSave(); else if (!cloud.syncing) reconcile(); } }, SYNC_INTERVAL_MS);

  }

  emit('state-changed');
}

export { exportSave };
