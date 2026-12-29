// ============================================================
// THE WORKFORCE — everybody in town who works for you, on one page
// ============================================================
import { state, hirelingRate } from '../core/state.js';
import { SKILLS, TRAINABLE_SKILLS, getAction } from '../data/skills.js';
import { SPECIALISTS, WORKFORCE } from '../data/dominion.js';
import { STATUS_TEXT, assign, canDo, feeFor, hirelingOf, hourly, onStaff, progressOf, rateOf, requirements, statusOf, wageFor } from '../systems/workforce.js';
import { hirelingTask, hirelingProgress } from '../systems/skills.js';
import { fmt, fmtInt } from '../core/format.js';
import { art } from './realm-art.js';
import { heroFigure } from './living-hero.js';
import { bar, button, goods, header, questsFor, tile } from './dominion-parts.js';

const figure = (who, working) => heroFigure({ look: who.look, classId: who.classId, equipment: who.equipment }, { close: 'near', attrs: `data-live ${working ? `data-work="${who.clip}"` : ''}`, label: `${who.name}, ${who.title}` });

function specialistCard(who) {
  const { skill } = who, s = onStaff(skill), fee = feeFor(skill), needs = requirements(skill), ready = needs.every(r => r.met);
  if (!s) return `<article class="card dom-worker unsigned"><div class="dom-portrait">${figure(who, false)}</div><div>
    <div class="card-title">${art('skills', skill)} ${who.title}</div><div class="card-sub"><b>${who.name}.</b> ${who.line}</div>
    <ul class="rb-steps">${needs.map(r => `<li class="${r.met ? 'done' : ''}"><span aria-hidden="true">${r.met ? '✓' : '○'}</span> ${r.text}</li>`).join('')}</ul>
    ${button('spec-sign', `Sign · 🪙 ${fmt(fee)}`, { skill }, { off: !ready || state.gold < fee, main: ready })}</div></article>`;
  const status = statusOf(skill), action = getAction(skill, s.action), h = hourly(skill), share = Math.round(rateOf(skill) * 100);
  return `<article class="card dom-worker ${status === 'working' ? 'working' : 'stopped'}"><div class="dom-portrait">${figure(who, status === 'working')}</div><div>
    <div class="card-title">${art('skills', skill)} ${who.title} <span class="pill">Rank ${s.rank}</span></div>
    <div class="card-sub"><b>${who.name}</b> · works at ${share}% of your own pace</div>
    <div class="dom-status ${status}">${STATUS_TEXT[status]}</div>
    <label class="dom-field">Work <select data-change="spec-assign" data-skill="${skill}">${SKILLS[skill].actions.filter(a => canDo(skill, a) || a.id === s.action).map(a => `<option value="${a.id}" ${a.id === s.action ? 'selected' : ''}>${a.name} (level ${a.level})</option>`).join('')}</select></label>
    ${bar(progressOf(skill), `${action?.name || 'Work'} progress`, `data-spec="${skill}"`)}
    <dl class="dom-lines"><div><dt>Makes an hour</dt><dd>${goods(h?.makes) || 'Nothing'}</dd></div>
      ${h && Object.keys(h.uses).length ? `<div><dt>Uses an hour</dt><dd>${goods(h.uses)}</dd></div>` : ''}
      <div><dt>Wages an hour</dt><dd>🪙 ${fmt(Math.round(h?.wages || 0))} <small>(${fmtInt(action ? wageFor(action) : 0)} a piece)</small></dd></div>
      <div><dt>So far</dt><dd>${fmt(s.worked)} pieces · 🪙 ${fmt(s.paid)} paid</dd></div></dl>
    <label class="dom-field">Spending limit <select data-change="spec-limit" data-skill="${skill}">${WORKFORCE.LIMITS.map(n => `<option value="${n}" ${n === s.limit ? 'selected' : ''}>${n ? `🪙 ${fmtInt(n)}` : 'No limit'}</option>`).join('')}</select></label>
    ${s.limit ? `<div class="card-sub">🪙 ${fmt(s.spent)} of ${fmt(s.limit)} spent. ${button('spec-renew', 'Start the limit again', { skill }, { off: !s.spent })}</div>` : ''}
    <div class="rb-row-buttons">${button('spec-pause', s.paused ? 'Start work' : 'Pause', { skill, on: s.paused ? '' : '1' }, { main: s.paused })}
      ${fee === null ? '<span class="pill">Top rank</span>' : button('spec-sign', `Rank ${s.rank + 1} · 🪙 ${fmt(fee)}`, { skill }, { off: !ready || state.gold < fee })}</div></div></article>`;
}

function hirelingRow(skill) {
  const h = hirelingOf(skill), rank = state.hirelings[h.id] || 0, action = getAction(skill, hirelingTask(skill)), p = rank ? hirelingProgress(skill) : null;
  return `<div class="shop-row dom-hireling"><span class="rb-line-icon">${art('skills', skill)}</span><div class="shop-row-info"><div class="shop-row-title">${h.name} <span class="pill">${rank ? `Rank ${rank}` : 'Not hired'}</span></div>
    <div class="shop-row-desc">${rank ? `${SKILLS[skill].name} at ${Math.round(hirelingRate(skill) * 100)}% of your pace · no wages` : `${SKILLS[skill].name} · hired from the skill's own page`}</div>
    ${rank ? `<label class="dom-field">Work <select class="hireling-task" data-skill="${skill}">${SKILLS[skill].actions.filter(a => canDo(skill, a)).map(a => `<option value="${a.id}" ${a.id === action?.id ? 'selected' : ''}>${a.name}</option>`).join('')}</select></label>
      ${p ? `<div class="action-bar-outer"><div class="action-bar-inner hireling-bar" data-skill="${skill}" style="width:${p.pct * 100}%"></div></div>` : ''}` : ''}</div>
    ${button('nav', rank ? 'Open' : 'Hire', { view: 'skill:' + skill })}</div>`;
}

export function workforcePanel() {
  const staff = TRAINABLE_SKILLS.filter(onStaff), working = staff.filter(s => statusOf(s) === 'working'), wages = working.reduce((n, s) => n + hourly(s).wages, 0);
  return `${header('The Workforce', 'Your first hirelings, and the specialists who work beside them.', art('rewards', 'guild-laurel'))}
    <dl class="dom-tiles">${tile('Specialists signed', `${staff.length} of ${SPECIALISTS.length}`)}${tile('Working now', working.length)}${tile('Specialist wages an hour', `🪙 ${fmt(Math.round(wages))}`)}${tile('Your gold', `🪙 ${fmt(Math.floor(state.gold))}`)}</dl>
    ${questsFor('workforce')}
    <div class="section-title">Specialists</div>
    <div class="panel-desc">Each one is paid by the piece and uses your real materials. They keep working while you are away, up to your offline limit. They earn goods, not experience. Specialists leave when you ascend.</div>
    <div class="dom-workers">${SPECIALISTS.map(specialistCard).join('')}</div>
    <div class="section-title">Your first hirelings</div>${TRAINABLE_SKILLS.map(hirelingRow).join('')}`;
}
export { assign };
