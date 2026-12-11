// ============================================================
// LINEAGE — Entry Point
// ============================================================
import { loadGame, LS_SAVE_KEY } from './core/save.js';
import { ensureDraft } from './systems/lifecycle.js';
import { renderAll, bindEvents } from './ui/render.js';

loadGame();
ensureDraft();
bindEvents();
renderAll();

window.addEventListener('storage', event => {
  if (event.key === LS_SAVE_KEY && event.newValue && loadGame()) renderAll();
});
