import { expandedCatalogue } from '../src/lifesim/systems/expanded-actions.js';
import { pilotArcs } from '../src/lifesim/data/pilot-arcs.js';
import { projectTypes } from '../src/lifesim/data/expanded-projects.js';
import { knownExpansionRequirement } from '../src/lifesim/systems/expansion.js';
import { COMMITMENTS } from '../src/lifesim/systems/commitments.js';
import { SKILLS } from '../src/lifesim/systems/ambition.js';

const operations = new Set('option project advanceProject commitment contact save policy report claim repair arrears restoreHousing hire operate closeBusiness retire promote hireEntry skill member record friend relationship condition reportAny recordAid performance region donate beneficiary heat competition audition perform housingCharge recover marry parole view core'.split(' '));
const nonnegative = value => Number.isInteger(value) && value >= 0;

export function validateExpansion(events) {
  const errors = [];
  const ids = new Set();
  const checkOperations = (id, list) => {
    for (const [op, value, extra] of list) {
      if (!operations.has(op)) errors.push(id + ': unsupported operation ' + op);
      if (['project', 'advanceProject'].includes(op) && !Object.hasOwn(projectTypes, value)) errors.push(id + ': unknown project ' + value);
      if (op === 'commitment' && !Object.hasOwn(COMMITMENTS, value)) errors.push(id + ': unknown commitment ' + value);
      if (op === 'skill' && (!SKILLS.includes(value) || !nonnegative(extra))) errors.push(id + ': unknown skill or invalid training');
      if (op === 'option' && !/^(?:~?(?:date:|clinic:)|path-start:\d+$|recovery:(?:work|repay)$|lifestyle:\d+$|crime:(?:petty|leave|promote|org:[03]|join:Iron Circle)$|prison:[12]$|gym:cardio$)/.test(value)) errors.push(id + ': invalid action reference ' + value);
    }
  };
  const checkRequirements = (id, list) => list.forEach(key => {
    if (!knownExpansionRequirement(key)) errors.push(id + ': unknown eligibility ' + key);
  });

  if (expandedCatalogue.length !== 123 || pilotArcs.length !== 24) errors.push('Unexpected pilot catalogue size');
  for (const activity of expandedCatalogue) {
    if (ids.has(activity.id)) errors.push('Duplicate activity ' + activity.id);
    ids.add(activity.id);
    if (!nonnegative(activity.minAge) || !nonnegative(activity.cash) || ![0, 1, 2].includes(activity.cost)) errors.push(activity.id + ': invalid costs');
    if (!activity.operations.length) errors.push(activity.id + ': missing operation');
    checkOperations(activity.id, activity.operations);
    checkRequirements(activity.id, activity.requires);
  }
  for (const event of events.filter(event => event.pilot)) {
    checkRequirements(event.id, event.pilot.requires);
    for (const choice of event.choices.filter(choice => choice.pilot)) {
      checkRequirements(event.id, choice.pilot.requires);
      checkOperations(event.id, choice.pilot.operations);
      if (!nonnegative(choice.pilot.points) || choice.pilot.points > 2 || !nonnegative(choice.pilot.cash)) errors.push(event.id + ': invalid choice costs');
    }
  }
  return errors;
}
