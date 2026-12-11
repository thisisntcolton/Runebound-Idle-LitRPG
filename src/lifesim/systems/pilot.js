import { expansion, meetsExpansion, operationQuote, applyOperations, relatedPerson, openIncident } from './expansion.js';

export function pilotEligible(c, event) {
  const pilot = event.pilot;
  if (!pilot) return true;
  const tracker = expansion(c).arcs[pilot.arc];
  if (pilot.terminal || pilot.index && (!tracker || tracker.status !== 'active')) return false;
  if (pilot.index && tracker.npcId && pilot.arc !== 'a12' &&
      !c.life.people.some(person => person.id === tracker.npcId && person.status === 'alive')) return false;
  return meetsExpansion(c, pilot.requires);
}

export function beginPilotEvent(c, event) {
  const pilot = event.pilot;
  if (!pilot) return;
  const x = expansion(c);
  const tracker = x.arcs[pilot.arc] ??= { status: 'active', started: c.seasonTick,
    npcId: pilot.context ? relatedPerson(c, pilot.context)?.id : undefined, receipts: [] };
  tracker.beat = pilot.index;
  tracker.roll = Math.random();
  tracker.offered = c.seasonTick;
  if (pilot.incident) openIncident(c, pilot.incident);
}

export function pilotChoiceQuote(c, event, choice) {
  if (!choice.pilot) return { ok: true, points: 0, cash: 0 };
  const context = expansion(c).arcs[event.pilot.arc];
  const requirements = choice.pilot.requires;
  if (!meetsExpansion(c, requirements)) return { ok: false, reason: 'Requirements unmet' };
  const costs = operationQuote(c, choice.pilot.operations, context);
  const points = choice.pilot.points + (costs.points || 0);
  const cash = choice.pilot.cash + (costs.cash || 0);
  const reason = costs.reason || (c.activityPoints < points ? 'Insufficient activity points'
    : cash && c.money < cash ? 'Insufficient cash' : '');
  return { ok: !reason, points, cash, reason };
}

export function applyPilotChoice(c, event, choice, index) {
  const pilot = event.pilot;
  if (!pilot) return;
  const x = expansion(c);
  const tracker = x.arcs[pilot.arc];
  if (!choice.pilot) return;
  c.activityPoints -= choice.pilot.points;
  c.money -= choice.pilot.cash;
  applyOperations(c, choice.pilot.operations, tracker);
  tracker.status = choice.schedule || pilot.arc === 'a23' && pilot.index === 2 ? 'active' : 'resolved';
  const receipt = { event: event.id, choice: index, season: c.seasonTick, npcId: tracker.npcId,
    due: choice.schedule ? c.seasonTick + choice.schedule.after : null };
  tracker.receipts.push(receipt);
  x.history.push(receipt);
  if (pilot.arc === 'a16' && pilot.index === 0 && x.cases.assault?.reported) x.records.assaultReported = 1;
}

export function closeInvalidPilot(c, event, expired) {
  if (!event?.pilot) return expired;
  const x = expansion(c);
  const tracker = x.arcs[event.pilot.arc];
  const lostContact = tracker?.npcId && event.pilot.arc !== 'a12'
    && !c.life.people.some(person => person.id === tracker.npcId && person.status === 'alive');
  const schoolEnded = event.pilot.requires.includes('school') && c.age >= 18;
  if (!expired && !lostContact && !schoolEnded) return false;
  if (tracker) {
    tracker.status = 'ended';
    tracker.ended = c.seasonTick;
    tracker.reason = lostContact ? 'Contact unavailable' : schoolEnded ? 'School years ended' : 'Opportunity expired';
  }
  return true;
}
