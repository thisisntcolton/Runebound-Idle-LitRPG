import { expandedActivities } from '../data/expanded-activities.js';
import { expansion, meetsExpansion, applyOperations, operationQuote } from './expansion.js';
import { canPerformAction, getActionsForCharacter, performActivity, addLog } from './lifecycle.js';
import { isSaveCurrent, saveGame } from '../core/save.js';
import { state } from '../core/state.js';

const supportingActivities = [
  { id: 'policy', category: 'Finance', name: 'Buy household and vehicle coverage ($45/season)', cost: 0, minAge: 18, cash: 45, requires: [], operations: [['policy']] },
  { id: 'withdraw', category: 'Finance', name: 'Withdraw $100 from savings', cost: 0, minAge: 13, cash: 0, requires: [], operations: [['save', -100]] },
  { id: 'repay_housing', category: 'Housing and hardship', name: 'Pay up to $150 of housing arrears', cost: 0, minAge: 18, cash: 0, requires: ['arrears'], operations: [['arrears', 150]] },
];
export const expandedCatalogue = [...expandedActivities, ...supportingActivities];
const byId = new Map(expandedCatalogue.map(activity => [activity.id, activity]));
const variants = {
  study: ['child_study', 'teen_study', 'study'],
  exercise: ['child_sports', 'teen_exercise', 'exercise', 'elder_walk'],
  rest: ['baby_nap', 'rest'],
};

export function expandedActivityQuote(c, activity) {
  const x = expansion(c);
  const context = activity.operations[0];
  const informational = context[0] === 'view';
  const core = context[0] === 'core' && getActionsForCharacter(c)
    .find(action => (variants[context[1]] || [context[1]]).includes(action.id));
  const quote = informational || core ? {} : operationQuote(c, activity.operations);
  const points = Math.max(activity.cost, quote.points || 0);
  const cash = activity.cash + (quote.cash || 0);
  const social = activity.operations.some(([type]) => type === 'contact') && points === 0;
  const gate = social ? 'freeContact' : activity.id;
  const reason = c.age < activity.minAge || !meetsExpansion(c, activity.requires) ? 'Requirements unmet'
    : activity.category === 'Childhood' && c.age > 12 ? 'Childhood only'
    : context[0] === 'core' && !core ? 'Unavailable at this age'
    : core && !canPerformAction(c, core).ok ? canPerformAction(c, core).reason
    : !informational && x.completed[gate] === c.seasonTick ? 'Available next season'
    : c.activityPoints < points ? 'Insufficient activity points'
    : cash && c.money < cash ? 'Insufficient cash'
    : quote.reason;
  return { reason, points, cash, core, view: informational ? context[1] : null, gate, visible: c.age >= activity.minAge };
}

export function performExpandedActivity(id) {
  const c = state.character;
  const activity = byId.get(id);
  if (!c?.alive || !activity || !isSaveCurrent() || c.encounter || state.pendingEvents.length) return false;
  if (c.paths?.sentence && activity.category !== 'Justice and prison') return false;
  const quote = expandedActivityQuote(c, activity);
  if (quote.reason || quote.view) return false;
  if (quote.core) {
    if (!performActivity(quote.core.id, false)) return false;
  } else {
    c.activityPoints -= quote.points - (operationQuote(c, activity.operations).points || 0);
    c.money -= activity.cash;
    applyOperations(c, activity.operations);
  }
  expansion(c).completed[quote.gate] = c.seasonTick;
  if (activity.cost === 2 || activity.operations.some(([op]) => ['project', 'claim', 'restoreHousing', 'beneficiary'].includes(op))) addLog(activity.name + '.', 'milestone');
  saveGame();
  return true;
}
