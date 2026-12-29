// ============================================================
// JOURNAL PANEL — quests, bounties, lore archive
// ============================================================
import { state } from '../core/state.js';
import { MAIN_QUESTS, SIDE_QUESTS, REALM_QUESTS, BOUNTIES } from '../data/quests.js';
import { FRAGMENTS } from '../data/lore.js';
import { ZONES, getZone } from '../data/monsters.js';
import { getItem } from '../data/items.js';
import { realmQuestCard } from './realm-parts.js';
import { activeRealmQuests, activeMainQuest, activeSideQuests, questProgress, bountyState } from '../systems/quests.js';
import { fmt } from '../core/format.js';
import { combatLevel } from '../core/state.js';
import { art, itemIcon } from './realm-art.js';
import { SKILLS, TRAINABLE_SKILLS } from '../data/skills.js';
import { CODEX } from '../data/codex.js';

function questLinks(q) {
  const g = q.goal;
  const zone = g.zone || ZONES.find(z => z.monsters.some(m => m.id === g.monster))?.id;
  const skill = g.skill || (g.item ? TRAINABLE_SKILLS.find(id => SKILLS[id].actions.some(a => a.output[g.item])) : null);
  const entry = g.monster ? CODEX.find(e => e.when?.killsOf?.id === g.monster && state.codex.seen[e.id]) : null;
  return `<nav class="rb-quest-links" aria-label="Quest activities">${zone ? `<button class="btn btn-sm" data-act="nav" data-view="combat" data-zone="${zone}">Visit hunting grounds</button>` : skill ? `<button class="btn btn-sm" data-act="nav" data-view="skill:${skill}">Train ${SKILLS[skill].name}</button>` : g.kind === 'hire' ? '<button class="btn btn-sm" data-act="nav" data-view="skills">Find hirelings</button>' : ''}${entry ? `<button class="btn btn-sm" data-act="codex-link" data-entry="${entry.id}">Read Codex entry</button>` : ''}</nav>`;
}

function rewardLine(r) {
  if (!r) return '';
  const parts = [];
  if (r.gold) parts.push(`<span class="yield-gold">${art('resources', 'gold-coins')} ${fmt(r.gold)} gold</span>`);
  if (r.shards) parts.push(`<span>${art('rewards', 'rune-sigil')} ${r.shards} Fate Shards</span>`);
  if (r.items) for (const [id, qty] of Object.entries(r.items)) {
    const item = getItem(id);
    parts.push(`${itemIcon(item)} ${item?.name} ×${qty}`);
  }
  return parts.join(' · ');
}

function questCard(q, { spotlight = false } = {}) {
  const { cur, max } = questProgress(q);
  const pct = Math.min(100, cur / max * 100);
  return `
    <article class="card rb-quest-card ${spotlight ? 'main-quest' : ''}">
      <div class="card-title">${art('gear', 'quest-scroll')} ${q.name} ${spotlight ? '<span class="pill">MAIN</span>' : ''}</div>
      <div class="card-sub">${q.giver} — ${q.brief}</div>
      <div class="action-bar-outer"><div class="action-bar-inner" style="width:${pct}%"></div></div>
      <div class="card-yield">
        <span>${cur} / ${max}</span>
        <span>${rewardLine(q.reward)}</span>
      </div>
      ${questLinks(q)}
    </article>`;
}

export function journalPanel() {
  const main = activeMainQuest();
  const sides = activeSideQuests();
  const completedCount = Object.keys(state.quests.completed).length;
  const realmQuests = activeRealmQuests(), beyond = (state.era || 1) >= 2 ? REALM_QUESTS : [];
  const totalQuests = MAIN_QUESTS.length + SIDE_QUESTS.length + beyond.length;
  const cl = combatLevel();

  // Cycle banner
  const cycleNum = state.ascensions + 1;
  let cycleBanner;
  if (state.ending === 'broken') {
    cycleBanner = `<div class="stat-points-banner" style="border-color:var(--gold);color:var(--gold)">⛓️ CYCLEBREAKER — the loop is open. The grind is yours by choice now. All yields +10%.</div>`;
  } else if (state.ascensions > 0) {
    cycleBanner = `<div class="stat-points-banner">◈ CYCLE ${cycleNum} — the world has wound back ${state.ascensions} time${state.ascensions > 1 ? 's' : ''}. You remember. It doesn't know that yet.</div>`;
  } else {
    cycleBanner = `<div class="muted" style="margin-bottom:12px">The System calls this "your adventure." The word it uses internally is different.</div>`;
  }

  // Main quest block
  const mainBlock = main
    ? questCard(main, { spotlight: true })
    : `<div class="card" style="margin-bottom:12px"><div class="card-title">✅ The chain is complete… for this Cycle.</div>
       <div class="card-sub">${state.ascensions >= 4 ? 'The Spire remembers your choice.' : 'The Spire waits. Ascension is how the story continues.'}</div></div>`;

  // Side quests
  const sideBlock = sides.length
    ? sides.map(q => questCard(q)).join('')
    : `<div class="muted">Hire more hirelings — each of them is carrying a loose thread of this world.</div>`;

  // Bounties (only unlocked zones)
  const bountyRows = BOUNTIES.filter(b => {
    const zone = getZone(b.zone);
    return zone && cl >= zone.level;
  }).map(b => {
    const zone = getZone(b.zone);
    const bs = bountyState(b.zone);
    const pct = bs.kills / b.count * 100;
    return `
      <div class="shop-row">
        <div style="font-size:20px">${zone.icon}</div>
        <div class="shop-row-info">
          <div class="shop-row-title">Cull: ${zone.name} ${bs.claimed > 0 ? `<span class="pill">×${bs.claimed}</span>` : ''}</div>
          <div class="action-bar-outer" style="margin:6px 0 2px"><div class="action-bar-inner" style="width:${pct}%"></div></div>
          <div class="shop-row-desc">${bs.kills} / ${b.count} kills — repeatable</div>
        </div>
        <div class="cost">${art('resources', 'gold-coins')} ${fmt(b.gold)}</div>
        <button class="btn btn-sm" data-act="nav" data-view="combat" data-zone="${zone.id}">Hunt</button>
      </div>`;
  }).join('');

  // Lore archive
  const unlockedFrags = Object.keys(FRAGMENTS).filter(id => state.loreSeen[id]);
  const loreBlock = unlockedFrags.length
    ? unlockedFrags.map(id => `
        <div class="shop-row" style="cursor:pointer" data-act="read-lore" data-id="${id}">
          <div style="font-size:18px">◈</div>
          <div class="shop-row-info"><div class="shop-row-title" style="color:var(--sys-blue)">${FRAGMENTS[id].title}</div></div>
          <span class="muted">read</span>
        </div>`).join('')
    : `<div class="muted">No fragments recovered yet. The world is holding its secrets. Keep grinding — secrets erode.</div>`;

  return `
    <div class="panel-header">
      <div class="panel-title">${art('navigation', 'journal')} Journal</div>
      <div class="panel-subtitle">${completedCount} / ${totalQuests} quests · ${unlockedFrags.length} / ${Object.keys(FRAGMENTS).length} fragments</div>
    </div>
    ${cycleBanner}
    <div class="rb-journal-layout"><section aria-label="Active quests">
    ${[['🏛️ The Age of Dominion', realmQuests.filter(q => q.view)], ['⛩️ Beyond the Door', realmQuests.filter(q => !q.view)]].map(([title, list]) => list.length ? `<div class="section-title">${title}</div>${list.sort((a, b) => !!b.main - !!a.main).map(q => realmQuestCard(q)).join('')}` : '').join('')}
    <div class="section-title">◈ Main Quest</div>
    ${mainBlock}
    <div class="section-title">🧵 Side Quests</div>
    ${sideBlock}
    <details class="rb-completed-quests"><summary>Completed quests · ${completedCount}</summary>${[...MAIN_QUESTS, ...SIDE_QUESTS, ...beyond].filter(q => state.quests.completed[q.id]).map(q => `<div class="rb-completed-quest"><strong>✓ ${q.name}</strong><p>${q.brief}</p></div>`).join('') || '<p>No quests completed yet.</p>'}</details>
    </section><aside aria-label="Bounties and lore">
    <button class="btn btn-block" data-act="nav" data-view="codex">${art('navigation', 'codex')} Open the Codex</button>
    <div class="section-title">🎯 Bounties</div>
    ${bountyRows || '<div class="muted">Unlock more zones to post bounties.</div>'}
    <div class="section-title">📖 Lore Archive</div>
    ${loreBlock}
    </aside></div>
  `;
}
