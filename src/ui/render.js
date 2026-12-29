// ============================================================
// RENDERER — sidebar, view router, event delegation, tick updates
// ============================================================
import { cosmeticRandom } from './battle-model.js';
import { state, skillLevel, actionTime, charLevel, combatLevel, maxHp,
         attackInterval, levelCap } from '../core/state.js';
import { art, itemIcon } from './realm-art.js';
import { SKILLS, TRAINABLE_SKILLS, getAction } from '../data/skills.js';
import { HIRELINGS } from '../data/upgrades.js';
import { getMonster, ZONES } from '../data/monsters.js';
import { getItem } from '../data/items.js';
import { fmt } from '../core/format.js';
import { on, emit } from '../core/events.js';
import { masterSkillsPanel, skillPanel, combatPanel, inventoryPanel, equipmentPanel,
         characterPanel, ascensionPanel, settingsPanel } from './panels.js';
import { journalPanel } from './journal.js';
import { atlasPanel } from './atlas.js';
import { DOMINION_VIEWS, badges, dominionAction, dominionTick } from './dominion.js';
import { cargoPanel, suggestedLoad } from './cargo.js';
import { emberforgePanel, fightingHere, foeLine } from './emberforge.js';
import { awayBar, emblem, realmUI, showArrival } from './realm-parts.js';
import { travel, here, meet, visitSite, lookAtDoor, askAboutDoor, handOver, fulfil, trade, toggleTrophy } from '../systems/portals.js';
import { cargoOpen, draft as cargoDraft, setRoute as setCargoRoute, pack, clearDraft, reserve, cancel as cancelCargo, shipments } from '../systems/cargo.js';
import { improve as improveOutpost, hireCrew, dismissCrew, rerollCrew, setJob, setPaused, shiftPlan } from '../systems/outpost.js';
import { HOME } from '../data/realms.js';
import { ART_ROOT } from './realm-art.js';
import { realmSeen } from '../core/state.js';
import { effectText } from '../systems/potions.js';
import { riftsPanel } from './rifts.js';
import { abilitiesPanel } from './abilities.js';
import { townPanel, townUI, selectPlot, selectDistrict } from './town.js';
import { petsPanel, petsUI } from './pets.js';
import { casinoPanel, casinoUI } from './casino.js';
import { homePanel, squarePanel, tablePanel, gatePanel, visitPanel, placesUI } from './places.js';
import { place as placeFurniture, unplace, buyFurniture, extend as extendHouse } from '../systems/home.js';
import { talkTo, deliver as deliverRequest, gift as giveGift } from '../systems/lives.js';
import { assign as assignSelf } from '../systems/legacy.js';
import { send as sendExpedition, collect as collectExpedition } from '../systems/expeditions.js';
import { visit as visitTown, leaveGift, claimGifts, loadGifts, publish as publishTown,
         visiting } from '../systems/visiting.js';
import { codexPanel, codexUI } from './codex.js';
import { classPanel } from './classes.js';
import { appearancePanel } from './appearance.js';
import { wastesPanel } from './wastes.js';
import { adventurePanel } from './adventure.js';
import { setOut, comeHome, choose as adventureChoose, adventureView } from '../systems/adventure.js';
import { startDig, cancelDig, salvageView } from '../systems/salvage.js';
import { setDepth } from '../systems/deep.js';
import { bossView } from '../systems/worldboss.js';
import { DEEP } from '../data/deep.js';
import { contest, settle as repoSettle, pendingNotice as repoNotice, activeCamp } from '../systems/repo.js';
import { payOff as ledgerPayOff, isOpen as ledgerOpen } from '../systems/ledger.js';
import { heroStage, heroUI, openSlot, closeInspector, tryOn } from './hero-sheet.js';
import { act as heroAct, strikeClip, wakeHeroes } from './living-hero.js';
import { normalizeLook, randomLook, defaultLook } from '../data/appearance.js';
import { chooseClass, currentClass, classPending, classUnlocked,
         setClassUIHooks, buyTalent, talentPoints } from '../systems/classes.js';
import { setCodexUIHooks, markRead, codex as codexState, progress as codexProgress } from '../systems/codex.js';
import { startIncubation, hatch, feed, play, renamePet, setActive, release,
         breed, buyEgg, sendOnErrand, collectErrand } from '../systems/pets.js';
import { buyPlot, build, upgradeBuilding, demolish, hire, fire, assignStaff,
         stockBuilding, withdrawStock, refreshApplicants, setOrder, sendFromWarehouse } from '../systems/town.js';
import { contribute, contributeAll } from '../systems/projects.js';
import { deposit, withdraw, setKeep, setCollect, setRoute } from '../systems/warehouse.js';
import { achievementsPanel } from './achievements.js';
import { learnTome, equipAbility, manualTrigger, abilityStatus } from '../systems/abilities.js';
import { leaderboardPanel, loadLeaderboard, lbState } from './leaderboard.js';
import { startDungeon, currentMonster } from '../systems/combat.js';
import { initBattleStage, mountStage, stageShowing, toggleBattleView } from './battle-stage.js';
import { enchantItem } from '../systems/enchant.js';
import { drinkPotion, eat } from '../systems/potions.js';
import { setTitle } from '../systems/achievements.js';
import { activeBuffs } from '../core/state.js';
import { fmtDuration as fmtDur } from '../core/format.js';
import { setQuestUIHooks, chooseEnding, activeMainQuest, enterTheWastes,
         offerEndingNow } from '../systems/quests.js';
import { FRAGMENTS } from '../data/lore.js';
import { getEntry } from '../data/codex.js';
import { popup } from './notify.js';
import { cloud, setCloudUIHooks, signIn, signOut, syncNow, resolveConflict } from '../core/cloud.js';
import { townLevel } from '../systems/town.js';
import { getPlace } from '../data/places.js';
import { townView } from '../systems/lives.js';
import { deal, hit, stand, double, clearHand, hazardStart, hazardRoll,
         clearHazard, casinoOpen, legalBet } from '../systems/casino.js';
import { enterRift, failRun, pendingRift, activeRun, UNSTABLE } from '../systems/unstable.js';
import { resolveVisitor } from '../systems/npcs.js';
import { resolveEncounter, pendingEncounter, setEncounterUIHooks } from '../systems/encounters.js';
import { startSkillAction, stopActivity, setHirelingTask, hirelingProgress } from '../systems/skills.js';
import { startCombat, stopCombat, setCombatStyle, setFood, startDescent,
         startBossFight } from '../systems/combat.js';
import { sellItem, sellAllOfType, equipItem, unequipItem } from '../systems/inventory.js';
import { allocateStat } from '../systems/character.js';
import { buyUpgrade, buyHireling, buyPerk, ascend, canAscend } from '../systems/prestige.js';
import { exportSave, importSave } from '../core/save.js';
import { openResetDialog, confirmReset, downloadBackup, resetBusy } from './reset.js';
import { pendingShards } from '../core/state.js';
import { fmtDuration } from '../core/format.js';

export const ui = {
  // You start in the town. It is the front door now, not a panel.
  view: 'town',
  selectedZone: ZONES[0].id,
};

// Rolling record of what has dropped recently, newest first.
export const recentDrops = [];

export function renderDropFeed() {
  const el = document.getElementById('drop-feed');
  if (!el) return;
  if (!recentDrops.length) {
    el.innerHTML = '<span class="muted">Drops will appear here as they land.</span>';
    return;
  }
  el.innerHTML = recentDrops.map(d => `
    <span class="drop-chip border-${d.tier}" style="border-color:var(--r-${d.item.rarity})">
      <span>${d.item.icon}</span>
      <span class="rarity-${d.item.rarity}">${d.item.name}</span>
      ${d.qty > 1 ? `<b>×${d.qty}</b>` : ''}
    </span>`).join('');
}

// ---------------- Sidebar ----------------
function navItem(view, icon, label, { level = null, working = false } = {}) {
  const navArt = { town:'town-map',home:'house',square:'square-market',table:'long-table',gate:'gate',character:'hero-sheet',inventory:'inventory',equipment:'hero-sheet',achievements:'achievements',combat:'combat',journal:'journal',codex:'codex',skills:'codex',settings:'settings' };
  if (view.startsWith('skill:')) icon = art('skills', view.slice(6));
  else if (navArt[view]) icon = art('navigation', navArt[view]);
  else if (view === 'class' || view === 'pets') icon = art('skills', 'beastmaster-path');
  else if (view === 'ascension') icon = art('skills', 'ascension');
  else if (view === 'rifts') icon = art('rewards', 'rift-conqueror');
  else if (view === 'road') icon = art('rewards', 'realm-explorer');
  else if (view === 'abilities') icon = art('abilities', 'rune-burst');
  else if (view === 'atlas') icon = art('realms', 'portal_charged');
  else if (view === 'emberforge') icon = emblem(1);
  else if (view === 'cargo') icon = emblem(6);
  else if (DOMINION_ART[view]) icon = art(...DOMINION_ART[view]);
  return `
    <button class="nav-item ${ui.view === view ? 'active' : ''}" data-act="nav" data-view="${view}">
      <span class="nav-icon">${icon}</span>
      <span class="nav-label">${label}</span>
      ${level !== null ? `<span class="nav-level">${level}</span>` : ''}
      ${working ? '<span class="working-dot"></span>' : ''}
    </button>`;
}

const DOMINION_ART = { finance: ['resources', 'gold-coins'], workforce: ['rewards', 'guild-laurel'], works: ['rewards', 'master-craftsman'], orders: ['gear', 'quest-scroll'], greatworks: ['rewards', 'realm-explorer'], guild: ['rewards', 'sword-champion'] };
// Presentation-only grouping: game view IDs and their handlers remain unchanged.
const HUBS = [
  { id: 'town', label: 'Town Map', icon: 'town-map', defaultView: 'town', views: ['town','home','square','table','gate','visit','pets','casino'] },
  { id: 'hero', label: 'Hero Sheet', icon: 'hero-sheet', defaultView: 'character', views: ['character','equipment','inventory','look','achievements'] },
  { id: 'skills', label: 'Skills', icon: 'codex', defaultView: 'skills', views: ['skills','class','ascension'] },
  { id: 'combat', label: 'Combat', icon: 'combat', defaultView: 'combat', views: ['combat','rifts','road','abilities','wastes'] },
  { id: 'realms', label: 'Realms', era: 2, defaultView: 'atlas', views: ['atlas','emberforge','cargo'] },
  { id: 'dominion', label: 'Dominion', era: 2, art: 'buildings/pr_town_hall', defaultView: 'greatworks', views: Object.keys(DOMINION_VIEWS) },
  { id: 'journal', label: 'Journal', icon: 'journal', defaultView: 'journal', views: ['journal','codex','leaderboard','settings'] },
];
const hubFor = view => view.startsWith('skill:') ? HUBS[2] : HUBS.find(h => h.views.includes(view)) || HUBS[1];
function renderHubNav() {
  const el = document.getElementById('hub-nav');
  if (!el) return;
  const current = hubFor(ui.view);
  el.innerHTML = HUBS.filter(h => (state.era || 1) >= (h.era || 1)).map(h => `<button class="hub-tab ${h === current ? 'active' : ''}" data-act="nav" data-view="${h.defaultView}" ${h === current ? 'aria-current="page"' : ''}><img src="${ART_ROOT}${h.art || (h.icon ? 'navigation/' + h.icon : 'realms/portal_charged')}.png" alt="" loading="lazy"><span>${h.label}</span></button>`).join('');
}

/**
 * A locked row where the Wastes will be.
 *
 * Naming the place in Era I would spoil the entire reveal, so this
 * deliberately does not. It appears only once the player has met the
 * requirement to break the cycle, at which point the reveal is one boss
 * away and the real risk is no longer spoiling it — it is a player
 * concluding there is nothing more and stopping.
 */
/** How many residents are currently asking you for something. */
function askingCount() {
  try {
    const n = townView().filter(p => p.request).length;
    return n ? '❗' + n : null;
  } catch { return null; }
}

function sealedNavHint() {
  if ((state.ascensions || 0) < 4) return '';
  return `
    <button class="nav-item nav-sealed" data-act="nav" data-view="ascension"
            title="Four cycles done. Something opens now — the Ascension page says how.">
      <span class="nav-icon">🔒</span>
      <span class="nav-label">Sealed</span>
      <span class="nav-level">?</span>
    </button>`;
}

export function renderSidebar() {
  const act = state.activity;
  const el = document.getElementById('sidebar');
  const allNavigation = `
    <div class="nav-section-label">Hearthwick</div>
    ${navItem('town', '🏘️', 'The Town', {
      level: state.town?.unlocked ? 'Lv.' + townLevel() : null,
      working: !!pendingEncounter() })}
    ${navItem('home', '🏠', 'Your House')}
    ${navItem('square', '📋', 'The Square', { level: askingCount() || null })}
    ${navItem('table', '🪑', 'The Long Table')}
    ${navItem('gate', '⛩️', 'The Gate', { working: !!state.expedition?.active })}
    <div class="nav-section-label">Realms</div>
    ${navItem('atlas', '', 'World Atlas')}
    ${realmSeen('emberforge') ? navItem('emberforge', '', 'Emberforge', { working: here() !== HOME }) : ''}
    ${cargoOpen() ? navItem('cargo', '', 'Loading Dock', { level: shipments().length || null }) : ''}
    ${navItem('greatworks', '', 'Great Works')}
    ${navItem('guild', '', "Adventurers' Guild", { level: badges.guild(), working: Object.keys(state.dominion.guild.missions).length > 0 })}
    ${navItem('workforce', '', 'Workforce', { level: badges.workforce() })}
    ${navItem('works', '', 'Workshops', { level: badges.works() })}
    ${navItem('orders', '', 'Orders')}
    ${navItem('finance', '', 'Finances')}
    <div class="nav-section-label">Hero</div>
    ${navItem('character', '📜', 'Character', { level: 'Lv.' + charLevel() })}
    ${navItem('journal', '🗺️', 'Journal', { working: !!activeMainQuest() })}
    ${navItem('codex', '📖', 'Codex', { level: codexBadge(), working: (codexState().unread || 0) > 0 })}
    ${navItem('look', '🪞', 'Appearance')}
    ${navItem('class', currentClass()?.icon || '🎭', 'Path', {
      level: currentClass()?.name || (classUnlocked() ? 'Choose' : `Lv.${10}`),
      working: classPending() || (!!currentClass() && talentPoints().free > 0) })}
    ${navItem('achievements', '🏅', 'Achievements')}
    ${navItem('inventory', '🎒', 'Inventory')}
    ${navItem('equipment', '🛡️', 'Equipment')}
    <div class="nav-section-label">Combat</div>
    ${navItem('combat', '⚔️', 'Fight', { level: 'Lv.' + combatLevel(), working: act?.type === 'combat' && !state.combat.dungeonId })}
    ${navItem('rifts', '🌀', 'Rifts', { working: act?.type === 'combat' && !!state.combat.dungeonId })}
    ${navItem('road', '🧭', 'Adventure', {
      level: adventureView().open ? '❗' : null,
      working: act?.type === 'adventure' })}
    ${navItem('abilities', '✨', 'Abilities')}
    <div class="nav-section-label">Skills</div>${navItem('skills', '📖', 'Master Ledger')}
    ${TRAINABLE_SKILLS.map(id => navItem('skill:' + id, SKILLS[id].icon, SKILLS[id].name, {
      // Show the sandbox ceiling until you are past it; a bar reading
      // /199 from level one is a discouraging lie about the game you
      // are currently playing.
      level: skillLevel(id) + '/' + levelCap(),
      working: (act?.type === 'skill' && act.skillId === id) || hasWorkingHireling(id),
    })).join('')}
    <div class="nav-section-label">Beyond</div>
    ${(state.era || 1) >= 2
      ? navItem('wastes', '🕳️', 'The Wastes', {
          level: ledgerOpen() ? '📒' : null,
          working: !!repoNotice() || !!activeCamp() || !!salvageView().active
                   || !!state.combat?.deep || bossView().up })
      : sealedNavHint()}
    ${casinoOpen() ? navItem('casino', '🎲', 'The Gilded Snake', {
      working: !!state.casino?.hand || !!state.casino?.hazard }) : ''}
    ${navItem('pets', '🐾', 'Menagerie', { level: petsBadge(), working: eggsReady() })}
    ${navItem('ascension', '💠', 'Ascension', { level: canAscend() ? '💠' + pendingShards() : null })}
    ${navItem('leaderboard', '🏆', 'Leaderboard')}
    ${navItem('settings', '⚙️', 'Settings', { level: cloud.status === 'signed-in' ? '☁️' : null })}
  `;
  // Keep the existing conditional links and badges, but show only the active
  // hub's destinations. No game-state field or save schema is introduced.
  const context = document.createElement('div');
  context.innerHTML = allNavigation;
  const hub = hubFor(ui.view);
  for (const child of [...context.children]) {
    if (child.matches('.nav-section-label')) { child.remove(); continue; }
    const view = child.dataset.view;
    if (!view || !(hub.views.includes(view) || (hub.id === 'skills' && view.startsWith('skill:')))) child.remove();
  }
  el.innerHTML = `<div class="context-title">${hub.label}</div>${context.innerHTML}`;
  renderHubNav();
}

function codexBadge() {
  const p = codexProgress();
  return `${p.found}/${p.total}`;
}

function petsBadge() {
  const n = Object.keys(state.pets?.owned || {}).length;
  return n ? String(n) : null;
}

function eggsReady() {
  return (state.pets?.incubator || []).some(e => Date.now() >= e.readyAt);
}

function hasWorkingHireling(skillId) {
  // Derived from the hireling table rather than a second hand-kept map,
  // which is how a new skill ends up silently missing its working dot.
  const h = HIRELINGS.find(x => x.skill === skillId);
  return !!h && (state.hirelings[h.id] || 0) > 0;
}

// ---------------- Main panel ----------------
/** Which control the keyboard is on, so a repaint can put it back there. */
const signature = el => JSON.stringify(el.dataset);
function focusedControl(panel) {
  const el = document.activeElement;
  return el?.dataset?.act && panel.contains(el) ? signature(el) : null;
}

/** Screens a fight can be watched on. */
const watching = () => ui.view === 'combat' || (ui.view === 'emberforge' && fightingHere() && ['depths', 'sanctum'].includes(realmUI.site));

export function renderView() {
  const el = document.getElementById('main-panel');
  const v = ui.view;
  const held = focusedControl(el);
  if (v === 'skills') el.innerHTML = masterSkillsPanel();
  else if (v.startsWith('skill:')) el.innerHTML = skillPanel(v.slice(6));
  else if (v === 'journal') el.innerHTML = journalPanel();
  else if (v === 'atlas' || (v === 'emberforge' && !realmSeen('emberforge'))) el.innerHTML = atlasPanel();
  else if (v === 'emberforge') el.innerHTML = emberforgePanel();
  else if (v === 'cargo') el.innerHTML = cargoPanel();
  else if (DOMINION_VIEWS[v]) el.innerHTML = DOMINION_VIEWS[v]();
  else if (v === 'rifts') el.innerHTML = riftsPanel();
  else if (v === 'abilities') el.innerHTML = abilitiesPanel();
  else if (v === 'town') el.innerHTML = townPanel();
  else if (v === 'pets') el.innerHTML = petsPanel();
  else if (v === 'codex') el.innerHTML = codexPanel();
  else if (v === 'class') el.innerHTML = classPanel();
  else if (v === 'look') el.innerHTML = appearancePanel();
  else if (v === 'wastes') el.innerHTML = wastesPanel();
  else if (v === 'road') el.innerHTML = adventurePanel();
  else if (v === 'achievements') el.innerHTML = achievementsPanel();
  else if (v === 'combat') el.innerHTML = combatPanel(ui);
  else if (v === 'inventory') el.innerHTML = inventoryPanel();
  else if (v === 'equipment') el.innerHTML = heroStage() + equipmentPanel();
  else if (v === 'ascension') el.innerHTML = ascensionPanel();
  else if (v === 'casino') el.innerHTML = casinoPanel();
  else if (v === 'home') el.innerHTML = homePanel();
  else if (v === 'square') el.innerHTML = squarePanel();
  else if (v === 'table') el.innerHTML = tablePanel();
  else if (v === 'gate') el.innerHTML = gatePanel();
  else if (v === 'visit') el.innerHTML = visitPanel();
  else if (v === 'leaderboard') el.innerHTML = leaderboardPanel();
  else if (v === 'settings') el.innerHTML = settingsPanel();
  else if (v === 'character') el.innerHTML = `${heroStage()}<div class="rb-hero-workbench"><section class="rb-hero-stats" aria-label="Character statistics">${characterPanel()}</section><section class="rb-hero-loadout" aria-label="Equipment and enchanting">${equipmentPanel()}</section><section class="rb-hero-bag" aria-label="Inventory">${inventoryPanel()}</section></div>`;
  else el.innerHTML = characterPanel();
  el.dataset.realmView = v.split(':')[0];
  el.insertAdjacentHTML('afterbegin', awayBar());
  document.body.classList.toggle('in-emberforge', here() === 'emberforge');
  mountStage(document.getElementById('battle-slot'));
  wakeHeroes();
  // Preserve existing delegated actions while making legacy card controls
  // operable by keyboard as well as pointer/touch.
  for (const control of el.querySelectorAll('[data-act]:not(button):not(a):not(input):not(select)')) {
    control.tabIndex = 0;
    control.setAttribute('role', 'button');
  }
  if (held) [...el.querySelectorAll('[data-act]')].find(c => signature(c) === held)?.focus({ preventScroll: true });
  renderSidebar();

  renderDropFeed();
  const foodSel = document.getElementById('food-select');
  if (foodSel) foodSel.addEventListener('change', e => setFood(e.target.value || null));
  const titleSel = document.getElementById('title-select');
  if (titleSel) titleSel.addEventListener('change', e => setTitle(e.target.value || null));
  for (const sel of document.querySelectorAll('.hireling-task')) {
    sel.addEventListener('change', e => setHirelingTask(e.target.dataset.skill, e.target.value));
  }
  // A <select> never fires the delegated click handler with a useful value,
  // so the household's job picker is wired here instead.
  //
  // This loop used to sit INSIDE the hireling loop above, which meant two
  // things and both were wrong: on a panel with no hirelings — the Gate,
  // which is the only place the household is shown — the job picker was
  // never wired at all, and on a panel with several, every select got a
  // listener per hireling and one change fired the assignment N times.
  for (const sel of document.querySelectorAll('.legacy-job')) {
    sel.addEventListener('change', e => {
      const v = e.target.value;
      assignSelf(e.target.dataset.who, v === 'idle' ? 'idle' : 'skill', v === 'idle' ? null : v);
      renderView();
    });
  }
}

/**
 * Background events (a hireling finishing an action, town revenue) trigger
 * re-renders constantly. If the player is mid-interaction with a control —
 * a dropdown, a text field — blowing away the DOM under them is hostile.
 * Defer the refresh until they're done.
 */

/**
 * The stake the player has actually typed, preferred over the remembered
 * one. The input is live DOM rather than state, because re-rendering the
 * panel on every keystroke would fight the cursor.
 */
function currentBet() {
  const el = document.getElementById('casino-bet');
  const typed = el ? Number(el.value) : NaN;
  return legalBet(Number.isFinite(typed) && typed > 0 ? typed : (casinoUI.bet ?? state.casino?.lastBet ?? 500));
}

function isInteracting() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  if (tag !== 'SELECT' && tag !== 'INPUT' && tag !== 'TEXTAREA') return false;
  return document.getElementById('main-panel')?.contains(el) ?? false;
}

let deferredRender = false;
export function safeRenderView() {
  if (isInteracting()) { deferredRender = true; return; }
  renderView();
}

// Flush any render we skipped once focus leaves the control
document.addEventListener('focusout', () => {
  if (deferredRender) {
    deferredRender = false;
    setTimeout(() => { if (!isInteracting()) renderView(); }, 60);
  }
});

const validView = view => HUBS.some(h => h.views.includes(view) && (state.era || 1) >= (h.era || 1)) ||
  (view.startsWith('skill:') && TRAINABLE_SKILLS.includes(view.slice(6)));
export function setView(view, { historyEntry = true } = {}) {
  if (typeof view !== 'string' || !validView(view)) return;
  const changed = ui.view !== view;
  if (changed) closeInspector();
  ui.view = view;
  if (historyEntry && location.hash !== '#' + view) history.pushState(null, '', '#' + view);
  if (view === 'codex') markRead();
  renderView();
  if (changed) {
    const panel = document.getElementById('main-panel');
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
  }
  // Leaderboard data is fetched lazily whenever the panel is opened
  if (view === 'leaderboard' && cloud.status !== 'unavailable') {
    loadLeaderboard(lbState.board, renderView);
    renderView();
  }
}

// ---------------- Topbar + per-tick dynamic updates ----------------
function updateTopbar() {
  setText('player-name', state.look?.name || 'Adventurer');
  document.getElementById('gold-display').textContent = fmt(state.gold);
  document.getElementById('shards-display').textContent = fmt(state.shards);
  document.getElementById('charlevel-display').textContent = 'Lv. ' + charLevel();

  const disp = document.getElementById('active-action-display');
  const act = state.activity;
  if (act?.type === 'skill') {
    const action = getAction(act.skillId, act.actionId);
    disp.textContent = `${SKILLS[act.skillId].icon} ${action?.name || ''}`;
    disp.className = 'active-action working';
  } else if (act?.type === 'combat') {
    const m = currentMonster();
    disp.textContent = state.combat.dungeonId
      ? `🌀 Rift: ${m?.name || ''}`
      : `⚔️ Fighting ${m?.name || ''}`;
    disp.className = 'active-action fighting';
  } else {
    disp.textContent = '💤 Idle';
    disp.className = 'active-action';
  }
}

let lastBuffKey = '';
function updateBuffBar() {
  const el = document.getElementById('buff-bar');
  if (!el) return;
  const buffs = activeBuffs();
  const key = buffs.map(b => b.id + Math.floor(b.remaining / 10)).join(',');
  if (key === lastBuffKey) return;
  lastBuffKey = key;
  el.innerHTML = buffs.map(b =>
    `<span class="buff-chip">${b.icon} ${fmtDur(b.remaining)}</span>`).join('');
}

let lastAbilKey = '';
function updateAbilityBar() {
  if (!watching()) return;
  const chips = document.querySelectorAll('.ability-chip');
  if (!chips.length) return;
  const st = abilityStatus().filter(s => s.unlocked && s.ability);
  const key = st.map(s => s.primed ? 'p' : s.ready ? 'r' : Math.ceil(s.cooldown / 500)).join(',');
  if (key === lastAbilKey) return;
  lastAbilKey = key;
  st.forEach((s, i) => {
    const chip = chips[i];
    if (!chip) return;
    const fill = chip.querySelector('.ability-cd-fill');
    if (fill) fill.style.width = (s.ability.cooldown ? (1 - s.cooldown / s.ability.cooldown) * 100 : 100) + '%';
    chip.classList.toggle('ready', s.ready);
    chip.classList.toggle('primed', s.primed);
    if (s.slot.id === 'strike') {
      const label = chip.querySelector('.ability-state');
      if (label) label.textContent = s.primed ? 'primed' : s.ready ? 'click' : '';
      if (chip.hasAttribute('aria-pressed')) chip.setAttribute('aria-pressed', s.primed);
    }
  });
}

function updateDynamic() {
  updateTopbar();
  updateBuffBar();
  updateAbilityBar();
  if (DOMINION_VIEWS[ui.view]) dominionTick();
  const act = state.activity;

  // unstable rift countdown
  const utimer = document.getElementById('unstable-timer');
  if (utimer) {
    const run = activeRun();
    if (run) {
      utimer.style.width = Math.max(0, (run.remaining / UNSTABLE.DURATION_MS) * 100) + '%';
      setText('unstable-time-left', `${Math.max(0, Math.ceil(run.remaining / 1000))}s left`);
    }
  }

  // the outpost's shift, and what a creature of Emberforge is up to
  const shift = document.getElementById('outpost-bar');
  if (shift) { const p = shiftPlan('emberforge'); if (p) shift.style.width = Math.min(100, p.o.progress / p.shiftMs * 100) + '%'; }
  const line = document.getElementById('rb-foe-line');
  if (line) { const now = foeLine(); if (line.dataset.shown !== now) { line.dataset.shown = now; line.innerHTML = now; } }

  // the excavation bar
  const digBar = document.getElementById('dig-bar');
  if (digBar) {
    const a = salvageView().active;
    if (a) digBar.style.width = Math.min(100, (a.elapsed / a.total) * 100) + '%';
  }

  // hireling progress bars tick even while you do something else
  for (const bar of document.querySelectorAll('.hireling-bar')) {
    const p = hirelingProgress(bar.dataset.skill);
    if (p) bar.style.width = (p.pct * 100) + '%';
  }

  // active skill progress bar
  if (act?.type === 'skill') {
    const bar = document.getElementById('active-action-bar');
    if (bar) {
      const action = getAction(act.skillId, act.actionId);
      if (action) bar.style.width = Math.min(100, act.progress / actionTime(act.skillId, action) * 100) + '%';
    }
  }

  // combat bars
  if (act?.type === 'combat') {
    const c = state.combat;
    const monster = currentMonster();
    if (monster) {
      const cap = maxHp();
      setBar('player-hp-bar', Math.max(0, c.playerHp) / cap * 100);
      setText('player-hp-text', `${Math.ceil(Math.max(0, c.playerHp))} / ${cap}`);
      setBar('monster-hp-bar', Math.max(0, c.monsterHp) / monster.hp * 100);
      setText('monster-hp-text', `${Math.ceil(Math.max(0, c.monsterHp))} / ${monster.hp}`);
      setBar('player-atk-timer', Math.min(100, c.playerTimer / attackInterval() * 100));
      setBar('monster-atk-timer', Math.min(100, c.monsterTimer / monster.attackSpeed * 100));
    }
  }
}

function setBar(id, pct) { const el = document.getElementById(id); if (el) el.style.width = pct + '%'; }
function setText(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }

// ---------------- Hit splats ----------------
// Placement only, and never from Math.random: showing a number must not move the game's dice.
const scatter = cosmeticRandom();
function spawnSplat(targetId, text, color) {
  if (stageShowing()) return;   // the battle stage shows its own
  const box = document.getElementById(targetId);
  if (!box) return;
  const splat = document.createElement('div');
  splat.className = 'hit-splat';
  splat.textContent = text;
  splat.style.color = color;
  splat.style.left = 30 + scatter() * 40 + '%';
  splat.style.top = 35 + scatter() * 20 + '%';
  box.style.position = 'relative';
  box.appendChild(splat);
  setTimeout(() => splat.remove(), 850);
}

// ---------------- Modals (with a queue for story beats) ----------------
const modalQueue = [];

let modalReturnFocus = null;
export function showModal(html) {
  if (document.getElementById('modal-overlay').classList.contains('hidden')) modalReturnFocus = document.activeElement;
  const dialog = document.getElementById('modal-window');
  dialog.innerHTML = html;
  document.getElementById('modal-overlay').classList.remove('hidden');
  (dialog.querySelector('button:not(:disabled),input,select,textarea') || dialog).focus();
}

export function queueModal(html) {
  const overlay = document.getElementById('modal-overlay');
  if (overlay.classList.contains('hidden')) showModal(html);
  else modalQueue.push(html);
}

export function closeModal() {
  if (modalQueue.length > 0) {
    showModal(modalQueue.shift());
  } else {
    document.getElementById('modal-overlay').classList.add('hidden');
    if (modalReturnFocus?.isConnected) modalReturnFocus.focus({ preventScroll: true });
    else document.getElementById('main-panel').focus({ preventScroll: true });
    modalReturnFocus = null;
  }
}

export function showOfflineModal(summary) {
  const list = summary.gains.map(g => `<li>${g.icon} ${g.text}</li>`).join('');
  queueModal(`
    <div class="modal-tag">◈ SYSTEM NOTICE ◈</div>
    <div class="modal-title">While You Were Away</div>
    <div class="modal-body">
      <p>Time passed: <b>${fmtDuration(summary.seconds)}</b>${summary.capped ? ` (progress capped at ${fmtDuration(summary.cappedSeconds)})` : ''}</p>
      <ul>${list}</ul>
    </div>
    <div class="modal-actions"><button class="btn btn-primary" data-act="close-modal">Claim</button></div>
  `);
}

function showItemMenu(itemId) {
  const item = getItem(itemId);
  const qty = state.inventory[itemId] || 0;
  if (!item || qty <= 0) { closeModal(); return; }
  showModal(`
    <div class="modal-tag">◈ ITEM ◈</div>
    <div class="modal-title"><span class="rarity-${item.rarity}">${itemIcon(item)} ${item.name}</span></div>
    <div class="modal-body" style="text-align:center">
      <p>Owned: <b>${fmt(qty)}</b> · Sells for <span class="cost">🪙 ${fmt(item.sell)}</span> each</p>
      ${item.heal ? `<p>🍖 Heals <b>${item.heal}</b> HP when set as combat food.</p>` : ''}
      ${item.type === 'potion' ? `<p>🧪 ${effectText(item.effects)} for ${Math.round((item.duration || 600) / 60)} minutes</p>` : ''}
      ${item.ward ? `<p>🌡️ Turns aside <b>${Math.round(item.ward * 100)}%</b> of heat attacks</p>` : ''}
      ${item.use ? `<p class="muted">${item.use}</p>` : ''}
      ${item.stats ? `<p>${Object.entries(item.stats).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(' · ')}</p>` : ''}
      ${item.type === 'valuable' && !item.use ? `<p class="muted">Stolen goods. Nothing crafts with these and no business will touch them — they are worth exactly what a fence will pay.</p>` : ''}
    </div>
    <div class="modal-actions">
      <button class="btn btn-sm" data-act="sell-one" data-item="${itemId}">Sell 1</button>
      <button class="btn btn-sm btn-gold" data-act="sell-all-item" data-item="${itemId}">Sell all (🪙 ${fmt(item.sell * qty)})</button>
      ${item.type === 'equipment' ? `<button class="btn btn-sm btn-primary" data-act="equip-item" data-item="${itemId}">Equip</button>` : ''}
      ${item.type === 'food' ? `<button class="btn btn-sm btn-primary" data-act="set-food" data-item="${itemId}">Set as combat food</button>` : ''}
      ${item.type === 'potion' ? `<button class="btn btn-sm btn-primary" data-act="drink-potion" data-item="${itemId}">🧪 Drink (${Math.round((item.duration || 600) / 60)} min)</button>` : ''}
      ${item.type === 'tome' ? `<button class="btn btn-sm btn-primary" data-act="learn-tome" data-item="${itemId}">📖 Study tome</button>` : ''}
      <button class="btn btn-sm" data-act="close-modal">Close</button>
    </div>
  `);
}

function showAscendConfirm() {
  // The town warning has to track the era, or the confirmation is lying:
  // after the break Hearthwick does not fall, and telling the player it
  // will is exactly the kind of thing that makes a UI untrustworthy.
  const inWastes = (state.era || 1) >= 2;
  showModal(`
    <div class="modal-tag">${inWastes ? '◈ SYSTEM NOTICE ◈' : '◈ THE SYSTEM SPEAKS ◈'}</div>
    <div class="modal-title">Ascend?</div>
    <div class="modal-body">
      <p>You will gain <b style="color:var(--shard)">💠 ${pendingShards()} Fate Shards</b>.</p>
      <p>All skills, gold, items, gear, upgrades and hirelings will be <b style="color:var(--danger)">reset</b>.</p>
      ${inWastes
        ? `<p><b style="color:var(--gold)">Hearthwick stays.</b> Your land and every building are yours to keep.
             The loop does not get them back any more.</p>
           <p>It still takes a toll: <b style="color:var(--danger)">every worker leaves, every storeroom is
             emptied, and each business drops one level</b> (never below 1). Take back any stock you would
             rather sell first.</p>
           ${shipments().length || shiftPlan('emberforge') ? `<p><b style="color:var(--danger)">Beyond the door:</b> ${shipments().length ? `the ${shipments().length === 1 ? 'shipment' : `${shipments().length} shipments`} still on the road will be called back first, goods and fee, and then reset with the rest of what you carry and store. ` : ''}${shiftPlan('emberforge') ? 'The outpost drops a level (never below 1), its crew leave and its shed is emptied. ' : ''}Realms found, quests, first clears and the trophy stay.</p>` : ''}
           ${state.dominion.since ? `<p><b style="color:var(--danger)">Contracts end:</b> specialists leave, workshop batches and orders are dropped${Object.keys(state.dominion.guild.missions).length ? ', and the party still out comes home with nothing' : ''}. Adventurers go home but keep their rank. <b>Finished Great Works and districts, what you have given to the next ones, the Guild's charter and its discoveries all stay.</b></p>` : ''}
           <p style="color:var(--sys-blue)"><b>The Descent goes ${DEEP.CAP_PER_CYCLE} floors deeper
             after this.</b> That is what a cycle buys you now.</p>
           <p class="muted">[ SYSTEM ] Reset will be logged. Settlement will not be reclaimed. This continues to be noted.</p>`
        : `<p><b style="color:var(--danger)">Hearthwick falls with them</b> — every building, worker and crate of stock.
             The people you have met will still know you.</p>`}
      <p><b style="color:var(--danger)">Your class and every talent in it reset too.</b>
         What you keep from a class is its Mastery — earned by capping it, and
         stacking every time you cap it again.</p>
      <p><b style="color:var(--gold)">Your house, the people you used to be, and
         what the neighbours make of you all stay.</b> The loop has never been
         able to touch any of them.</p>
      <p>Shards, perks, your pets and your chronicle persist.</p>
    </div>
    <div class="modal-actions">
      <button class="btn btn-danger" data-act="confirm-ascend">☄️ Do it</button>
      <button class="btn" data-act="close-modal">Not yet</button>
    </div>
  `);
}

// ---------------- Event delegation ----------------
function goTo(view, top = false) { setView(view); if (top) document.getElementById('main-panel').scrollTop = 0; }
function handleAction(target) {
  const act = target.dataset.act;
  if (dominionAction(act, target.dataset, goTo)) { renderView(); return; }
  switch (act) {
    case 'nav':
      if (target.dataset.zone && ZONES.some(z => z.id === target.dataset.zone)) ui.selectedZone = target.dataset.zone;
      setView(target.dataset.view);
      break;
    case 'codex-link': {
      const entry = getEntry(target.dataset.entry);
      if (entry && codexState().seen[entry.id]) {
        codexUI.cat = entry.cat;
        codexUI.open = entry.id;
        setView('codex');
      }
      break;
    }
    // ---- the realms ----
    case 'realm-select': realmUI.realm = target.dataset.realm; renderView(); break;
    case 'realm-travel': {
      if (!travel(target.dataset.realm)) break;
      if (here() !== HOME) { realmUI.site = 'foundry'; setView('emberforge'); }
      else if (ui.view === 'emberforge') setView('town');
      else renderView();
      break;
    }
    case 'realm-site': case 'realm-place': {
      const to = target.dataset.site || target.dataset.place;
      if (to === 'atlas' || to === 'cargo') { setView(to); break; }
      realmUI.site = to; realmUI.said = null; visitSite(to);
      if (ui.view === 'emberforge') { renderView(); document.getElementById('main-panel').scrollTop = 0; } else setView('emberforge');
      break;
    }
    case 'realm-meet': { const line = meet(target.dataset.person); if (line) realmUI.said = { key: target.dataset.person, line }; renderView(); break; }
    case 'door-look': lookAtDoor(); realmUI.said = { key: 'door', line: 'It is only an arch. But the dust on the step has been trodden from the other side.' }; renderView(); break;
    case 'door-ask': askAboutDoor(); realmUI.said = { key: 'door', line: '“I have drawn that arch eleven times,” says Sable Quill, “and in nine of them it is shut. Feed it. Coal, and something with a rune in it. Then stand to one side.”' }; renderView(); break;
    case 'realm-give': handOver(target.dataset.quest); renderView(); break;
    case 'realm-trade': trade(target.dataset.id); break;
    case 'realm-contract': fulfil(target.dataset.id); break;
    case 'realm-drink': (getItem(target.dataset.item)?.type === 'food' ? eat : drinkPotion)(target.dataset.item); renderView(); break;
    case 'trophy': toggleTrophy(); break;
    case 'outpost-improve': improveOutpost('emberforge'); break;
    case 'outpost-job': setJob('emberforge', target.dataset.job); break;
    case 'outpost-pause': setPaused('emberforge', !!target.dataset.on); break;
    case 'outpost-hire': hireCrew('emberforge', target.dataset.worker); break;
    case 'outpost-dismiss': dismissCrew('emberforge', target.dataset.worker); break;
    case 'outpost-reroll': rerollCrew('emberforge'); break;
    case 'cargo-route': realmUI.more = false; setCargoRoute(target.dataset.from); break;
    case 'cargo-pack': pack(target.dataset.item, Number(target.dataset.qty)); break;
    case 'cargo-suggest': {
      const from = cargoDraft().from, load = suggestedLoad(from);
      setCargoRoute(from);
      for (const [id, n] of Object.entries(load)) pack(id, n);
      if (!Object.keys(load).length) emit('notify', { type: 'sys', text: '📦 There is nothing there it can use just now.' });
      break;
    }
    case 'cargo-clear': clearDraft(); break;
    case 'cargo-send': reserve(); break;
    case 'cargo-cancel': cancelCargo(target.dataset.id); break;
    case 'cargo-more': realmUI.more = !realmUI.more; renderView(); break;
    case 'start-action': startSkillAction(target.dataset.skill, target.dataset.action); break;
    case 'stop-activity': stopActivity(); break;
    case 'select-zone': ui.selectedZone = target.dataset.zone; renderView(); break;
    case 'fight': startCombat(target.dataset.zone, target.dataset.monster); break;
    case 'stop-combat': stopCombat(); break;
    case 'battle-view': toggleBattleView(); renderView(); document.querySelector('[data-act="battle-view"]')?.focus(); break;
    case 'set-style': setCombatStyle(target.dataset.style); break;
    case 'buy-upgrade': buyUpgrade(target.dataset.id); break;
    case 'buy-hireling': buyHireling(target.dataset.id); break;
    case 'buy-perk': buyPerk(target.dataset.id); break;
    case 'item-menu': showItemMenu(target.dataset.item); break;
    case 'sell-one': sellItem(target.dataset.item, 1); showItemMenu(target.dataset.item); break;
    case 'sell-all-item': sellItem(target.dataset.item, 'all'); closeModal(); break;
    case 'sell-resources': sellAllOfType('resources'); break;
    case 'equip-item': equipItem(target.dataset.item); closeModal(); break;
    case 'set-food': setFood(target.dataset.item); closeModal(); break;
    case 'unequip': unequipItem(target.dataset.slot); break;
    case 'hero-slot': heroUI.slot === target.dataset.slot ? closeInspector() : openSlot(target.dataset.slot); renderView();
      if (heroUI.slot && innerWidth < 1000) document.getElementById('hero-inspector')?.scrollIntoView({ block: 'nearest' }); break;
    case 'hero-close': closeInspector(); renderView(); break;
    case 'hero-try': tryOn(target.dataset.item); renderView(); break;
    case 'hero-equip': heroUI.trying = null; equipItem(target.dataset.item); break;
    case 'hero-unequip': heroUI.trying = null; unequipItem(target.dataset.slot); break;
    case 'hero-show': heroAct(document.getElementById('hero-figure'), strikeClip(state.classId)); break;
    case 'hero-helmet': state.settings.hideHelmet = !state.settings.hideHelmet; renderView(); break;
    case 'alloc-stat': allocateStat(target.dataset.stat); break;
    case 'ascend': showAscendConfirm(); break;
    case 'confirm-ascend': closeModal(); ascend(); setView('character'); break;
    case 'export-save': {
      const ta = document.getElementById('save-io');
      if (ta) { ta.value = exportSave(); ta.select(); }
      break;
    }
    case 'import-save': {
      const ta = document.getElementById('save-io');
      if (ta && ta.value.trim()) {
        if (importSave(ta.value)) { renderView(); }
        else emit('notify', { type: 'sys', text: 'Import failed: check the save string and browser storage. Your current save was preserved.' });
      }
      break;
    }
    case 'reset-open': openResetDialog(showModal); break;
    case 'reset-backup': downloadBackup(); break;
    case 'reset-confirm': confirmReset(); break;
    case 'close-modal': closeModal(); break;
    case 'ending-feed': closeModal(); chooseEnding('feed'); break;
    case 'ending-break': closeModal(); chooseEnding('break'); break;
    case 'enter-wastes': closeModal(); enterTheWastes(); break;
    case 'ending-offer': offerEndingNow(); break;
    case 'eat': eat(target.dataset.item); renderView(); break;
    case 'cloud-signin': signIn(target.dataset.provider); break;
    case 'cloud-signout': signOut().then(renderView); break;
    case 'cloud-sync': syncNow().then(renderView); break;
    case 'cloud-use-remote': closeModal(); resolveConflict('remote'); break;
    case 'cloud-use-local': closeModal(); resolveConflict('local'); break;
    case 'lb-board':
      loadLeaderboard(target.dataset.board, renderView);
      renderView();
      break;
    case 'enter-rift': startDungeon(target.dataset.dungeon); setView('combat'); break;
    case 'learn-tome': learnTome(target.dataset.item); break;
    case 'equip-ability': equipAbility(target.dataset.slot, target.dataset.ability || null); break;
    case 'fire-ability': manualTrigger(); break;
    // ---- Town ----
    case 'select-plot':
      selectPlot(Number(target.dataset.plot));
      renderView();
      break;
    case 'district-tab': selectDistrict(target.dataset.district); renderView(); break;
    case 'project-give': contribute(target.dataset.project, target.dataset.key); break;
    case 'project-give-all': contributeAll(target.dataset.project); break;
    case 'smithy-order': setOrder(Number(target.dataset.plot), target.dataset.order || null); break;
    case 'wh-deposit': deposit(target.dataset.item, target.dataset.qty === 'all' ? 'all' : Number(target.dataset.qty)); break;
    case 'wh-withdraw': withdraw(target.dataset.item); break;
    case 'wh-keep': setKeep(target.dataset.item, Number(target.dataset.qty)); break;
    case 'wh-collect': setCollect(!!target.dataset.on); break;
    case 'wh-route': setRoute(Number(target.dataset.plot), target.dataset.shifts ? { shifts: Number(target.dataset.shifts) } : { on: !!target.dataset.on }); break;
    case 'wh-send':
      if (!sendFromWarehouse(Number(target.dataset.plot))) emit('notify', { type: 'sys', text: 'Nothing to send: it is already full, or the Warehouse has nothing it can use.' });
      break;
    case 'town-tab': townUI.tab = target.dataset.tab; renderView(); break;
    case 'buy-plot':
      if (buyPlot(Number(target.dataset.plot))) selectPlot(Number(target.dataset.plot));
      break;
    case 'build': build(Number(target.dataset.plot), target.dataset.building); break;
    case 'upgrade-building': upgradeBuilding(Number(target.dataset.plot)); break;
    case 'demolish': demolish(Number(target.dataset.plot)); break;
    case 'hire': hire(target.dataset.applicant); break;
    case 'fire': fire(target.dataset.staff); break;
    case 'assign-staff': assignStaff(target.dataset.staff, Number(target.dataset.plot)); break;
    case 'unassign-staff': assignStaff(target.dataset.staff, null); break;
    case 'stock': {
      const qty = target.dataset.qty === 'all' ? 'all' : Number(target.dataset.qty);
      stockBuilding(Number(target.dataset.plot), target.dataset.item, qty);
      break;
    }
    case 'withdraw-stock': withdrawStock(Number(target.dataset.plot), target.dataset.item); break;
    case 'reroll-applicants': refreshApplicants(); break;
    case 'encounter-choose': resolveEncounter(target.dataset.option); renderView(); break;
    case 'visitor-accept': resolveVisitor('accept'); renderView(); break;
    case 'visitor-decline': resolveVisitor('decline'); renderView(); break;
    // ---- The Menagerie ----
    case 'pets-tab':
      petsUI.tab = target.dataset.tab;
      petsUI.selected = null;
      renderView();
      break;
    case 'select-pet': petsUI.selected = target.dataset.pet; renderView(); break;
    // ---- Codex ----
    // ---- Appearance ----
    case 'look-set': {
      const look = normalizeLook(state.look);
      look[target.dataset.key] = Number(target.dataset.index);
      state.look = look;
      renderView();
      break;
    }
    case 'look-random': {
      const name = state.look?.name || null;
      state.look = { ...randomLook(), name };
      renderView();
      break;
    }
    case 'look-reset': {
      const name = state.look?.name || null;
      state.look = { ...defaultLook(), name };
      renderView();
      break;
    }
    case 'look-name': {
      const input = document.getElementById('hero-name-input');
      if (input) {
        const look = normalizeLook(state.look);
        look.name = input.value.trim().slice(0, 20) || null;
        state.look = look;
      }
      renderView();
      break;
    }
    case 'buy-talent': buyTalent(target.dataset.node); renderView(); break;
    // ---- The Wastes ----
    case 'start-dig': startDig(target.dataset.uid); renderView(); break;
    case 'cancel-dig': cancelDig(); renderView(); break;
    case 'ledger-pay': ledgerPayOff(); renderView(); break;
    case 'repo-contest': contest(); renderView(); break;
    case 'repo-settle': repoSettle(); renderView(); break;
    case 'set-depth': setDepth(Number(target.dataset.depth)); renderView(); break;
    case 'start-descent': startDescent(); renderView(); break;
    // ---- The road ----
    case 'adventure-out': setOut(); setView('road'); break;
    case 'adventure-home': comeHome(); renderView(); break;
    case 'adventure-choose': adventureChoose(target.dataset.option); renderView(); break;
    case 'fight-boss': if (startBossFight()) setView('combat'); else renderView(); break;
    case 'raid-camp':
      ui.selectedZone = 'repo_camp';
      setView('combat');
      break;
    case 'choose-class':
      if (chooseClass(target.dataset.class)) { closeModal(); setView('class'); }
      break;
    case 'codex-cat': codexUI.cat = target.dataset.cat; codexUI.open = null; renderView(); break;
    case 'codex-open':
      codexUI.open = codexUI.open === target.dataset.entry ? null : target.dataset.entry;
      renderView();
      break;
    case 'incubate': startIncubation(target.dataset.item); break;
    case 'hatch-egg': hatch(target.dataset.egg); break;
    case 'pet-feed': feed(target.dataset.pet, target.dataset.item); break;
    case 'pet-play': play(target.dataset.pet); break;
    case 'pet-active': setActive(target.dataset.pet); break;
    case 'pet-errand': sendOnErrand(target.dataset.pet, target.dataset.errand); renderView(); break;
    case 'pet-errand-collect': collectErrand(target.dataset.pet); renderView(); break;
    // ---- Places ----
    case 'enter-place': {
      const p = getPlace(target.dataset.place);
      if (p) setView(p.view);
      break;
    }
    case 'home-room': placesUI.room = target.dataset.room; renderView(); break;
    case 'home-place': placeFurniture(target.dataset.furniture, target.dataset.room); renderView(); break;
    case 'home-unplace': unplace(target.dataset.room, Number(target.dataset.index)); renderView(); break;
    case 'home-buy': buyFurniture(target.dataset.furniture); renderView(); break;
    case 'home-extend': extendHouse(); renderView(); break;
    case 'square-tab': placesUI.shopTab = target.dataset.tab; renderView(); break;
    case 'visit-person': {
      const who = target.dataset.who;
      placesUI.person = placesUI.person === who ? null : who;
      talkTo(who);
      renderView();
      break;
    }
    case 'request-deliver': deliverRequest(target.dataset.who); renderView(); break;
    case 'give-gift': giveGift(target.dataset.who, target.dataset.item); renderView(); break;
    case 'legacy-assign': break;   // handled on change, below
    case 'exp-dest': placesUI.dest = target.dataset.dest; renderView(); break;
    case 'exp-risk': placesUI.risk = target.dataset.risk; renderView(); break;
    case 'exp-prov': placesUI.prov = target.dataset.prov; renderView(); break;
    case 'exp-party': {
      const id = target.dataset.member;
      const i = placesUI.party.indexOf(id);
      if (i >= 0) placesUI.party.splice(i, 1); else placesUI.party.push(id);
      renderView();
      break;
    }
    case 'exp-send':
      sendExpedition({ destinationId: placesUI.dest, party: placesUI.party,
                       riskId: placesUI.risk, provisionId: placesUI.prov });
      placesUI.party = [];
      renderView();
      break;
    case 'expedition-collect': collectExpedition(); renderView(); break;
    case 'visit-town':
      setView('visit');
      visitTown(target.dataset.who).then(renderView);
      break;
    case 'leave-gift': {
      const note = document.getElementById('gift-note')?.value || '';
      leaveGift(target.dataset.who, note).then(renderView);
      break;
    }
    case 'claim-gifts': claimGifts().then(renderView); break;
    case 'casino-table': casinoUI.table = target.dataset.table; renderView(); break;
    case 'casino-bet':
      casinoUI.bet = legalBet(target.dataset.bet);
      renderView();
      break;
    case 'casino-deal': deal(currentBet()); renderView(); break;
    case 'casino-hit': hit(); renderView(); break;
    case 'casino-stand': stand(); renderView(); break;
    case 'casino-double': double(); renderView(); break;
    case 'casino-clear': clearHand(); renderView(); break;
    case 'casino-hazard': hazardStart(currentBet()); renderView(); break;
    case 'casino-hazard-roll': hazardRoll(); renderView(); break;
    case 'casino-hazard-clear': clearHazard(); renderView(); break;
    case 'pet-rename': {
      const input = document.getElementById('pet-rename-input');
      if (input) renamePet(target.dataset.pet, input.value);
      renderView();
      break;
    }
    case 'pet-release': {
      const pet = state.pets.owned[target.dataset.pet];
      if (!pet) break;
      showModal(`
        <div class="modal-tag">◈ ARE YOU SURE ◈</div>
        <div class="modal-title">Release ${pet.name}?</div>
        <div class="modal-body" style="text-align:center">
          <p>It will wander off into the meadow and not come back. Its levels, its trait and its bond go with it.</p>
        </div>
        <div class="modal-actions">
          <button class="btn btn-danger" data-act="pet-release-confirm" data-pet="${pet.id}">Let it go</button>
          <button class="btn btn-primary" data-act="close-modal">Keep it</button>
        </div>`);
      break;
    }
    case 'pet-release-confirm':
      closeModal();
      release(target.dataset.pet);
      petsUI.selected = null;
      renderView();
      break;
    case 'breed-select': {
      const slot = target.dataset.slot;
      if (slot === 'a') petsUI.breedA = petsUI.breedA === target.dataset.pet ? null : target.dataset.pet;
      else petsUI.breedB = petsUI.breedB === target.dataset.pet ? null : target.dataset.pet;
      renderView();
      break;
    }
    case 'breed-go':
      if (breed(petsUI.breedA, petsUI.breedB)) { petsUI.breedA = null; petsUI.breedB = null; }
      renderView();
      break;
    case 'buy-egg': buyEgg(target.dataset.species); break;
    // ---- Unstable rifts ----
    case 'enter-unstable': if (enterRift()) setView('combat'); break;
    case 'flee-unstable': failRun('You fled the tear.'); renderView(); break;
    case 'enchant': enchantItem(target.dataset.item); break;
    case 'drink-potion': drinkPotion(target.dataset.item); closeModal(); break;
    case 'read-lore': {
      const frag = FRAGMENTS[target.dataset.id];
      if (frag) showModal(`
        <div class="modal-tag">◈ LORE ARCHIVE ◈</div>
        <div class="modal-title">${frag.title}</div>
        <div class="modal-body" style="line-height:1.7">${frag.text}</div>
        <div class="modal-actions"><button class="btn btn-primary" data-act="close-modal">Close</button></div>`);
      break;
    }
  }
}

// ---------------- Init ----------------
/**
 * The world's era, expressed as a class on <body>.
 *
 * Era 2 changes the game's own chrome — the sky in the town scrolls with
 * error traffic, the panel edges carry a dead-pixel band, the System's
 * blue goes slightly wrong. Doing it with one class rather than editing
 * every panel means the whole UI shifts at once and nothing can be missed.
 */
export function applyEra() {
  const era = state.era || 1;
  document.body.classList.toggle('era-wastes', era >= 2);
}

export function initRenderer() {
  setQuestUIHooks({ queueModal, popup });
  setCloudUIHooks({ queueModal, popup, renderView });
  setCodexUIHooks({ queueModal, popup });
  setEncounterUIHooks({ queueModal, popup });
  const fromLocation = () => {
    const view = location.hash.slice(1) || 'town';
    if (validView(view) && ui.view !== view) setView(view, { historyEntry: false });
  };
  window.addEventListener('popstate', fromLocation);
  window.addEventListener('hashchange', fromLocation);
  if (validView(location.hash.slice(1))) ui.view = location.hash.slice(1);

  document.addEventListener('keydown', e => {
    const modalOpen = !document.getElementById('modal-overlay').classList.contains('hidden');
    if (e.key === 'Tab' && modalOpen) {
      const controls = [...document.getElementById('modal-window').querySelectorAll('button:not(:disabled),input,select,textarea,a[href],[tabindex="0"]')];
      const first = controls[0], last = controls.at(-1);
      if (first && ((!e.shiftKey && (document.activeElement === last || !controls.includes(document.activeElement))) || (e.shiftKey && (document.activeElement === first || !controls.includes(document.activeElement))))) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    } else if (e.key === 'Escape' && modalOpen) {
      if (!resetBusy()) closeModal();
    } else if (e.key === 'Escape' && closeInspector()) {
      const slot = document.activeElement?.closest?.('.rb-slot'); renderView(); if (!slot) document.querySelector('.rb-slot')?.focus();
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-act]')) {
      e.preventDefault();
      e.target.click();
    }
  });

  document.addEventListener('click', e => {
    const target = e.target.closest('[data-act]');
    // Clicking away from the slot inspector closes it.
    if (heroUI.slot && !e.target.closest('.rb-inspector,.rb-slot,.rb-armory,.rb-armory-buttons,#modal-overlay')) { closeInspector(); if (!target) renderView(); }
    if (target) handleAction(target);
    // Clicking away cancels a reset. Story and choice dialogs stay put.
    else if (e.target.id === 'modal-overlay' && document.getElementById('reset-dialog') && !resetBusy()) closeModal();
  });

  // A choice from a list, on the Dominion pages.
  document.addEventListener('change', e => {
    const { change, ...data } = e.target.dataset || {};
    if (change && dominionAction(change, { ...data, value: e.target.value }, goTo)) renderView();
  });

  on('tick', updateDynamic);
  initBattleStage({ onEnded: () => { if (ui.view === 'combat' || ui.view === 'emberforge') safeRenderView(); } });
  on('realm-changed', ({ to }) => { showArrival(to); renderView(); });
  for (const ev of ['cargo-changed', 'outpost-shift', 'outpost-status']) on(ev, () => { if (hubFor(ui.view).id === 'realms') safeRenderView(); });
  on('realm-first-clear', () => queueModal(`<div class="modal-tag">◈ FIRST CLEAR ◈</div><div class="modal-title">The Crucible Warden</div>
    <div class="modal-body" style="text-align:center"><img class="rb-trophy-large" src="${ART_ROOT}realms/warden-trophy.png" alt="A trophy made from the Warden's faceplate">
    <p>The chest closes, the light behind it goes down, and for the first time in forty years somebody can hear the kettle.</p>
    <p>The trophy stands in Hearthwick, by the door. It is the first and only one. The Warden itself gets back up; it always has.</p></div>
    <div class="modal-actions"><button class="btn btn-primary" data-act="close-modal">Take it home</button></div>`));
  on('state-changed', safeRenderView);
  on('level-up', renderView);
  on('char-level', renderView);

  // Light-touch refresh of material counts / inventory while crafting
  // Throttled: hirelings can complete an action every couple of seconds,
  // and a full repaint that often is both wasteful and jumpy.
  let actionRefresh = 0;
  on('action-done', () => {
    const v = ui.view;
    if (v !== 'inventory' && v !== 'character' && v !== 'skills' && v !== 'emberforge' && !v.startsWith('skill:')) return;
    const now = performance.now();
    if (now - actionRefresh < 1500) return;
    actionRefresh = now;
    safeRenderView();
  });
  on('kill', () => { if (watching()) renderView(); });
  on('town-changed', () => { if (ui.view === 'town') safeRenderView(); });
  on('guild-changed', () => { if (ui.view === 'guild') safeRenderView(); else renderSidebar(); });
  on('pets-changed', () => { if (ui.view === 'pets') safeRenderView(); });
  on('codex-discovered', () => { if (ui.view === 'codex') safeRenderView(); else renderSidebar(); });
  on('class-chosen', renderView);
  on('class-level', () => { if (ui.view === 'class') safeRenderView(); else renderSidebar(); });
  on('encounter-offered', () => { if (ui.view === 'town') renderView(); else renderSidebar(); });
  on('salvage-changed', () => { if (ui.view === 'wastes') safeRenderView(); });
  on('salvage-collected', () => { if (ui.view === 'wastes') safeRenderView(); });
  // Caught mid-steal: throw the player into the fight and tell them why.
  on('theft-noticed', ({ guard }) => {
    popup('CAUGHT', `${guard.icon} <b>${guard.name}</b><br>` +
      `<span style="font-size:12px;color:var(--text-dim)">${guard.line}</span>`, { ttl: 7 });
    setView('combat');
  });
  on('theft-resume', ({ skillId, actionId }) => {
    startSkillAction(skillId, actionId);
    renderView();
  });
  on('theft-lost', () => renderView());
  // The road asking you something is the one interruption worth a popup:
  // it halts the activity until answered, so a player who misses it is
  // idling for nothing.
  on('adventure-offer', ({ chainId }) => {
    const c = adventureView().open?.chain;
    popup('THE ROAD', `${c?.icon || '🧭'} <b>${c?.title || 'Something happens'}</b><br>` +
      '<span style="font-size:12px;color:var(--text-dim)">It is waiting for an answer.</span>', { ttl: 8 });
    if (ui.view !== 'road') renderSidebar();
  });
  on('adventure-outcome', ({ chain, text, gained, ended, chosen }) => {
    queueModal(`
      <div class="modal-tag">◈ ${chosen ? 'THE ROAD' : 'THE ROAD DECIDED'} ◈</div>
      <div class="modal-title">${chain.icon} ${chain.title}</div>
      <div class="modal-body" style="line-height:1.75">
        ${chosen ? '' : '<p class="muted">You were not there to answer, so it took the quiet option.</p>'}
        <p>${text}</p>
        ${gained.length ? `<p style="color:var(--gold)">${gained.join(' · ')}</p>` : ''}
        ${ended ? '<p class="muted">That is the end of that one. The road goes on.</p>' : ''}
      </div>
      <div class="modal-actions"><button class="btn btn-primary" data-act="close-modal">${ended ? 'Walk on' : 'And then?'}</button></div>
    `);
  });
  for (const ev of ['repo-notice','repo-seized','repo-recovered','repo-resolved','ledger-opened','ledger-settled']) {
    on(ev, () => { if (ui.view === 'wastes') renderView(); else renderSidebar(); });
  }
  on('repo-progress', () => { if (ui.view === 'wastes') safeRenderView(); });
  on('encounter-resolved', () => { if (ui.view === 'town') renderView(); });
  on('combat-crit', ({ damage }) => {
    if (watching()) spawnSplat('monster-box', `CRIT ${damage}`, '#ff8a8e');
  });
  on('unstable-offer', o => {
    popup('UNSTABLE RIFT', `⚠️ ${o.name}<br><span style="font-size:12px;color:var(--text-dim)">Answer it from the Rifts tab — you have 10 minutes.</span>`, { ttl: 8 });
    renderView();
  });
  on('unstable-sealed', d => popup('RIFT SEALED', `✅ ${d.waves} waves held<br><span style="font-size:12px">${d.reward}</span>`, { gold: true, ttl: 7 }));
  on('unstable-failed', d => {
    const raid = d.raid ? `<br><span style="font-size:12px;color:var(--danger)">Hearthwick raided: ${d.raid.damaged.join(', ')} halted ${d.raid.haltMinutes}m</span>` : '';
    popup('THE RIFT FLOODED', `💥 ${d.reason}${raid}`, { ttl: 8 });
    renderView();
  });
  // Town revenue ticks constantly; refresh the view at a calm pace
  let cargoRefresh = 0, townRefresh = 0, riftRefresh = 0, petRefresh = 0, wastesRefresh = 0;
  on('tick', ({ dt }) => {
    if (ui.view === 'cargo' && shipments().length) {
      cargoRefresh += dt;
      if (cargoRefresh > 1000) { cargoRefresh = 0; safeRenderView(); }
    } else if (ui.view === 'town' || DOMINION_VIEWS[ui.view]) {
      townRefresh += dt;
      if (townRefresh > 3000) { townRefresh = 0; safeRenderView(); }
    } else if (ui.view === 'wastes') {
      wastesRefresh += dt;
      if (wastesRefresh > 2000) { wastesRefresh = 0; safeRenderView(); }
    } else if (ui.view === 'pets') {
      // egg timers and care bars both drift in real time
      petRefresh += dt;
      if (petRefresh > 2000) { petRefresh = 0; safeRenderView(); }
    } else if (ui.view === 'rifts' && (pendingRift() || activeRun())) {
      riftRefresh += dt;
      if (riftRefresh > 1000) { riftRefresh = 0; safeRenderView(); }
    }
  });

  // ---- Loot feedback ----
  // A floating chip over the monster, plus a running strip of recent drops
  // so you can see at a glance what the grind is actually producing.
  on('loot', ({ itemId, qty, source, tier }) => {
    const item = getItem(itemId);
    if (!item) return;
    recentDrops.unshift({ item, qty, tier: tier || item.rarity, t: Date.now() });
    if (recentDrops.length > 12) recentDrops.length = 12;

    if (source === 'combat' && watching() && !stageShowing()) {
      const box = document.getElementById('monster-box');
      if (box) {
        const el = document.createElement('div');
        el.className = 'loot-splat';
        el.style.color = `var(--r-${item.rarity})`;
        el.style.top = (40 + scatter() * 30) + '%';
        el.textContent = `${item.icon} ${item.name}${qty > 1 ? ' ×' + qty : ''}`;
        box.style.position = 'relative';
        box.appendChild(el);
        setTimeout(() => el.remove(), 2300);
      }
    }
    renderDropFeed();
  });

  on('combat-hit', ({ source, damage, missed }) => {
    if (!watching()) return;
    if (source === 'player') spawnSplat('monster-box', missed ? 'MISS' : '-' + damage, missed ? '#8fa0c4' : '#ffd166');
    else if (source === 'enemy') spawnSplat('player-box', missed ? 'MISS' : '-' + damage, missed ? '#8fa0c4' : '#ff6369');
    else if (source === 'burn') spawnSplat('monster-box', '🔥' + damage, '#ff9d4d');
    else if (source === 'heal') spawnSplat('player-box', '+' + damage, '#4ade80');
  });

  on('era-changed', () => { applyEra(); renderView(); });

  applyEra();
  renderView();
  updateTopbar();
}
