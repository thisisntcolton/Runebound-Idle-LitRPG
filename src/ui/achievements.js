import { art } from './realm-art.js';
// ============================================================
// ACHIEVEMENTS PANEL — grid of deeds, done and undone
// ============================================================
import { state } from '../core/state.js';
import { achievementProgress, shownAchievements } from '../systems/achievements.js';

export function achievementsPanel() {
  const { done, total } = achievementProgress();

  const cards = shownAchievements().map(a => {
    const unlocked = !!state.achievements[a.id];
    const when = unlocked ? new Date(state.achievements[a.id]).toLocaleDateString() : null;
    return `
      <div class="card ${unlocked ? '' : 'locked'}">
        <div class="card-title"><span class="card-icon">${art('rewards', /^pr_a0(0[6-9]|10)$/.test(a.id) ? a.id : a.id.startsWith('kills_') || a.id.startsWith('boss_') ? 'sword-champion' : a.id.startsWith('level_') || a.id.startsWith('total_') ? 'master-craftsman' : 'guild-laurel')}</span> ${a.name}</div>
        <div class="card-sub">${a.desc}</div>
        <div class="card-yield">
          <span>${unlocked ? `✅ ${when}` : '🔒 Locked'}</span>
          ${a.title ? `<span class="${unlocked ? 'rarity-legendary' : 'muted'}">Title: "${a.title}"</span>` : ''}
        </div>
      </div>`;
  }).join('');

  return `
    <div class="panel-header">
      <div class="panel-title">${art('navigation', 'achievements')} Ledger of Achievements</div>
      <div class="panel-subtitle">${done} / ${total} · titles equip on the Character Sheet</div>
    </div>
    <div class="panel-desc">The System keeps a ledger of everything you've done. It always did — these are just the entries it's willing to show you.</div>
    <div class="card-grid">${cards}</div>
  `;
}
