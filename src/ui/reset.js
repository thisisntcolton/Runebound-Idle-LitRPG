// ============================================================
// RESET RUNEBOUND PROGRESS — the dialog in Settings
//
// Says exactly what goes and what stays, offers a backup, and will not
// arm until the phrase is typed. The work itself is core/cloud.js.
// ============================================================
import { exportSave } from '../core/save.js';
import { resetProgress, resetScope } from '../core/cloud.js';
import { RESET_PHRASE, phraseMatches } from '../core/reset.js';

// Carries "this is a new character" across the reload, so a reset player
// gets the same welcome as a new one.
const FLAG = 'runebound-just-reset';
export function cameFromReset() {
  try { const yes = sessionStorage.getItem(FLAG) === '1'; sessionStorage.removeItem(FLAG); return yes; }
  catch { return false; }
}

let busy = false;
export function resetBusy() { return busy; }

const SCOPE = {
  account: 'You are signed in, so this resets <b>your account</b>: every device you play on starts over, and your leaderboard entry and the town others can visit are removed.',
  device: 'This resets <b>this device only</b>. If you have an account with a saved character, that copy is not touched until you sign in and choose.',
  unknown: 'Still checking whether you are signed in. Close this and try again in a moment.',
};

export function openResetDialog(showModal) {
  const scope = resetScope();
  showModal(`
    <div id="reset-dialog" data-scope="${scope}">
      <div class="modal-tag">◈ WARNING ◈</div>
      <div class="modal-title">Reset Runebound progress</div>
      <div class="modal-body">
        <p>${SCOPE[scope]}</p>
        <p><b>Erased:</b> skills and class, gold, items and equipment, Fate Shards and perks, Ascensions,
        Era and Masteries, Hearthwick, your house, pets, quests, achievements and titles.</p>
        <p><b>Kept:</b> your account and sign-in, your other Idle Realms games, and your display settings.</p>
        <p><button class="btn btn-sm" data-act="reset-backup">📥 Download a backup first</button>
        <span class="muted" id="reset-backup-note">You can import it again from Settings.</span></p>
        <label for="reset-phrase">Type <b>${RESET_PHRASE}</b> to continue</label>
        <input id="reset-phrase" class="reset-phrase" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false">
        <p id="reset-error" role="alert" class="reset-error"></p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" data-act="close-modal">Cancel</button>
        <button class="btn btn-danger" id="reset-go" data-act="reset-confirm" disabled>Erase and start over</button>
      </div>
    </div>`);
  const input = document.getElementById('reset-phrase');
  const go = document.getElementById('reset-go');
  input.addEventListener('input', () => { go.disabled = busy || scope === 'unknown' || !phraseMatches(input.value); });
  input.focus();
}

export function downloadBackup() {
  const note = document.getElementById('reset-backup-note');
  try {
    const url = URL.createObjectURL(new Blob([exportSave()], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `runebound-backup-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    if (note) note.textContent = 'Backup sent to your downloads. Check it arrived before you continue.';
  } catch {
    if (note) note.textContent = 'Your browser blocked the download. Use Export save in Settings instead.';
  }
}

export async function confirmReset() {
  const dialog = document.getElementById('reset-dialog');
  if (busy || !dialog || !phraseMatches(document.getElementById('reset-phrase')?.value)) return;
  // Signed in or out since the dialog opened: what it promised is no longer true.
  const changed = resetScope() !== dialog.dataset.scope;
  const controls = [...dialog.querySelectorAll('button, input')];
  const error = document.getElementById('reset-error');
  if (changed) { error.textContent = 'Your sign-in changed while this was open. Close it and start again.'; return; }
  busy = true;
  controls.forEach(c => { c.disabled = true; });
  error.textContent = 'Resetting…';
  let result;
  try { result = await resetProgress(); }
  catch (e) { console.error('[reset]', e); result = { ok: false, error: 'Something went wrong. Reload and check your save before trying again.' }; }
  if (result.ok) {
    // Come back up from nothing, so no timer or half-finished fight from
    // the old character is still running.
    try { sessionStorage.setItem(FLAG, '1'); } catch { /* only costs the greeting */ }
    window.location.replace(window.location.pathname);
    return;
  }
  busy = false;
  controls.forEach(c => { c.disabled = false; });
  error.textContent = result.error;
}
