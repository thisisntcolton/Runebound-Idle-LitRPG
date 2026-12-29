// ============================================================
// THE AGE OF DOMINION — which page, which button
// ============================================================
import { state } from '../core/state.js';
import { DISTRICTS } from '../data/districts.js';
import { districtStatus } from '../systems/projects.js';
import { assign, onStaff, progressOf, renewLimit, setLimit, setPaused, sign, statusOf } from '../systems/workforce.js';
import { batchAt, deliver, startBatch } from '../systems/works.js';
import { collect, dispatch, guild, recruit, release, rerollBoard, resign, train, upgradeGuild } from '../systems/guild.js';
import { workforcePanel } from './workforce.js';
import { financePanel } from './finance.js';
import { greatWorksPanel, ordersPanel, workshopsPanel, worksUI } from './works.js';
import { guildPanel, guildUI, waiting } from './guild.js';
import { selectDistrict, selectPlot } from './town.js';
import { wait } from './dominion-parts.js';

export const DOMINION_VIEWS = { finance: financePanel, workforce: workforcePanel, works: workshopsPanel, orders: ordersPanel, greatworks: greatWorksPanel, guild: guildPanel };
/** What the side menu shows beside each page. */
export const badges = {
  workforce: () => { const all = Object.keys(state.dominion.specialists), idle = all.filter(s => !['working', 'paused'].includes(statusOf(s))).length; return idle ? `❗${idle}` : all.length || null; },
  guild: () => waiting() ? `❗${waiting()}` : Object.keys(guild().missions).length || null,
  works: () => Object.keys(state.dominion.batches).length || null,
};

/** Do what a button asks. True if it was one of these; `go` changes page. */
export function dominionAction(act, d, go) {
  switch (act) {
    case 'spec-sign': sign(d.skill); return true;
    case 'spec-assign': assign(d.skill, d.value); return true;
    case 'spec-limit': setLimit(d.skill, Number(d.value)); return true;
    case 'spec-renew': renewLimit(d.skill); return true;
    case 'spec-pause': setPaused(d.skill, !!d.on); return true;
    case 'works-shop': worksUI.shop = d.building; return true;
    case 'works-count': worksUI.count = Number(d.count); return true;
    case 'batch-start': startBatch(d.recipe, Number(d.count)); return true;
    case 'order-deliver': deliver(d.id); return true;
    case 'work-open': worksUI.work = d.work; go('greatworks'); return true;
    case 'dom-plot': selectPlot(Number(d.plot)); go('town'); return true;
    case 'dom-ground': {
      const home = { pr_town_hall: 'merchant_quarter', pr_warehouse: 'merchant_quarter' }[d.building] || DISTRICTS.find(x => x.reserved?.includes(d.building)).id;
      const place = DISTRICTS.find(x => x.id === home), at = place.reserved?.indexOf(d.building) ?? -1;
      selectDistrict(home);
      if (at >= 0 && districtStatus(place) === 'open') selectPlot(place.first + at);
      go('town'); return true;
    }
    case 'guild-tab': guildUI.tab = d.tab; return true;
    case 'guild-mission': guildUI.mission = d.id || null; go('guild', true); return true;
    case 'guild-pick': guildUI.party = guildUI.party.includes(d.id) ? guildUI.party.filter(x => x !== d.id) : [...guildUI.party, d.id]; return true;
    case 'guild-choose': if (['risk', 'food', 'gear', 'funding'].includes(d.key)) guildUI[d.key] = d.value; return true;
    case 'guild-send': if (dispatch({ ...guildUI, missionId: d.id })) { guildUI.mission = null; guildUI.party = []; go('guild', true); } return true;
    case 'guild-collect': if (collect(d.id)) { guildUI.tab = 'records'; go('guild', true); } return true;
    case 'guild-recruit': recruit(d.id); return true;
    case 'guild-resign': resign(d.id); return true;
    case 'guild-letting': guildUI.letting = d.id || null; return true;
    case 'guild-release': release(d.id); guildUI.letting = null; guildUI.party = guildUI.party.filter(x => x !== d.id); return true;
    case 'guild-train': train(d.id); return true;
    case 'guild-reroll': rerollBoard(); return true;
    case 'guild-upgrade': upgradeGuild(); return true;
    default: return false;
  }
}

/** Bars and countdowns, between redraws. */
export function dominionTick() {
  const now = Date.now(), each = (sel, fn) => document.querySelectorAll(sel).forEach(fn);
  each('[data-until]', el => { const t = wait(Number(el.dataset.until) - now); if (el.textContent !== t) el.textContent = t; });
  each('[data-spec]', el => { if (onStaff(el.dataset.spec)) el.style.width = progressOf(el.dataset.spec) * 100 + '%'; });
  each('[data-batch]', el => { const b = batchAt(el.dataset.batch); if (b) el.style.width = (1 - b.left / b.ms) * 100 + '%'; });
  each('[data-batch-left]', el => { const b = batchAt(el.dataset.batchLeft); if (b) el.textContent = wait(b.left); });
  each('[data-mission]', el => { const m = guild().missions[el.dataset.mission]; if (m) el.style.width = Math.min(1, (now - m.startedAt) / (m.readyAt - m.startedAt)) * 100 + '%'; });
}
