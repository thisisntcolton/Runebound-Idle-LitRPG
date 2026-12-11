import { calendarLabel } from '../core/calendar.js';
import { state } from '../core/state.js';
import { saveGame } from '../core/save.js';
import { addLog, configureRoutine, routineChoices, startPlayerEvent } from '../systems/lifecycle.js';
import { COMMITMENTS, canStartCommitment, startCommitment, cancelCommitment, investInCommitment } from '../systems/commitments.js';

import { playerOpportunities } from "../systems/events.js";

export function opportunitiesPanel(c, esc) {
  const opportunities = c.paths?.sentence ? [] : playerOpportunities(state, c);
  if (!opportunities.length) return "";
  return "<section class=\"life-panel\"><h3>Opportunities</h3>" + opportunities.map(event =>
    `<button class="ls-btn ls-btn-ghost" data-act="player-event" data-id="${esc(event.id)}" ${c.activityPoints < (event.pointCost ?? 0) ? "disabled" : ""}>${esc(event.actionLabel)} · ${event.pointCost ? event.pointCost + " AP" : "Free"}</button>`).join("") + "</section>";
}

export function seasonalOverview(c, esc, money) {
  const life = c.life;
  const occupation = life.job?.name || COMMITMENTS['degree:' + life.education.course]?.label
    || (c.age >= 5 && c.age < 18 ? 'Student' : life.retired ? 'Retired' : c.age >= 18 ? 'Between jobs' : 'Early childhood');
  const statement = life.lastFinancePeriod && life.lastFinance;
  return `
    <section class="life-panel season-overview">
      <h2>${calendarLabel(c)}</h2>
      <p>${esc(occupation)}</p>
      ${c.commitments.length ? '<p>In progress: ' + c.commitments.map(item => esc(COMMITMENTS[item.id]?.label || item.id)).join(', ') + '</p>' : ''}
      ${state.log[0] ? `<p class="season-memory">${esc(state.log[0].text)}</p>` : ""}
      <div class="district-grid">
        <button class="ls-btn ls-btn-ghost" data-act="life-tab" data-id="activities">Activities &amp; plans</button>
        ${c.age >= 5 ? '<button class="ls-btn ls-btn-ghost" data-act="life-tab" data-id="school">Education</button>' : ''}
        ${c.age >= 18 ? '<button class="ls-btn ls-btn-ghost" data-act="life-tab" data-id="career">Career</button>' : ''}
        ${Object.keys(life.conditions).length ? '<button class="ls-btn ls-btn-ghost" data-act="life-tab" data-id="clinic">Health</button>' : ''}
        <button class="ls-btn ls-btn-ghost" data-act="open-tree">Family &amp; legacy</button>
      </div>
      ${statement ? `<details class="season-statement"><summary>${calendarLabel(life.lastFinancePeriod)} finances · ${money(statement.net)}</summary>
        <dl>${Object.entries(statement).filter(([key]) => key !== 'net').map(([key,value]) =>
          '<div><dt>' + esc(key) + '</dt><dd>' + money(value) + '</dd></div>').join('')}</dl>
      </details>` : ''}
    </section>`;
}

export function seasonalPlans(c, esc, open = false) {
  const choices = routineChoices(c);
  const labels = new Map(choices.map(option => [option.id, option.label]));
  const remaining = choices.filter(option => !c.routines.some(routine => routine.id === option.id));
  const button = (act, id, label) => `<button class="ls-btn ls-btn-ghost" data-act="${act}" data-id="${esc(id)}">${label}</button>`;
  const workshop = 'writing-workshop';
  return `<details class="life-panel season-plans" ${open ? "open" : ""}>
    <summary>Commitments &amp; routines</summary>
    <h3>Commitments</h3>
    ${c.commitments.map(item => {
      const definition = COMMITMENTS[item.id];
      return `<article><strong>${esc(definition?.label || item.id)}</strong>
        <p>${item.progress}/${definition?.duration || '?'} progress ${item.status ? '· ' + esc(item.status) : ''}</p>
        ${definition?.investment && c.activityPoints >= definition.investment && item.invested !== c.seasonTick ? button('commitment-invest', item.id, 'Invest 1 AP') : ''}
        ${button('commitment-cancel', item.id, 'Cancel commitment')}</article>`;
    }).join('')}
    ${canStartCommitment(c, workshop) ? button('commitment-start', workshop, 'Start writing workshop · $50/season') : ''}
    ${c.age >= 18 ? button('life-tab', 'school', 'Browse qualifications') : ''}
    <h3>Seasonal routines</h3>
    ${c.routines.map((routine, index) => `<article><strong>${esc(labels.get(routine.id) || routine.id)}</strong>
      <p>${esc(routine.paused ? 'Paused' : routine.status || 'Starts next season')}</p>
      ${button('routine-pause', routine.id, routine.paused ? 'Resume' : 'Pause')}
      ${index ? button('routine-priority', routine.id, 'Run first') : ''}
      ${button('routine-cancel', routine.id, 'Cancel routine')}</article>`).join('')}
    ${remaining.length ? `<label for="ls-routine-choice">Activity to repeat each season</label>
      <select id="ls-routine-choice">${remaining.map(option => `<option value="${esc(option.id)}">${esc(option.label)}</option>`).join('')}</select>
      ${button('routine-add', '', 'Add routine')}` : ''}
  </details>`;
}

export function handleSeasonPlan(action, id) {
  const c = state.character;
  if (!c?.alive || c.encounter || state.pendingEvents.length) return;
  if (action === 'player-event') {
    startPlayerEvent(id);
    return;
  }
  if (action.startsWith('routine-')) {
    configureRoutine(id, action.slice(8));
    return;
  }
  const operations = { start: startCommitment, cancel: cancelCommitment, invest: investInCommitment };
  const operation = action.slice(11);
  if (!operations[operation]?.(c, id)) return;
  if (operation !== 'invest') addLog((operation === 'start' ? 'Started ' : 'Cancelled ') + COMMITMENTS[id].label + '.');
  saveGame();
}
