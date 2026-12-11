import { pilotEventDefinitions } from '../data/pilot-arcs.js';
import { pilotEligible, beginPilotEvent, closeInvalidPilot } from './pilot.js';
import { LIFE_EVENTS } from '../data/events.js';
import starterEvents from '../data/starter-events.json' with { type: 'json' };
import { SEASONS } from '../core/calendar.js';

export const STAGES = ['Baby', 'Child', 'Teen', 'Adult', 'Elder'];
export const STAGE_AGES = [[0, 4], [5, 12], [13, 17], [18, 64], [65, Infinity]];
export const EVENT_EFFECTS = ['money', 'health', 'happiness', 'smarts', 'looks', 'strain'];
export const TRIGGERS = ['random', 'scheduled', 'player', 'npc', 'world'];
export const eventCatalog = [...LIFE_EVENTS, ...starterEvents, ...pilotEventDefinitions()];

export function buildEventIndex(events) {
  const ids = new Map();
  const buckets = new Map();
  const opportunities = [];
  for (const event of events) {
    if (ids.has(event.id)) throw new Error('Duplicate event ID ' + event.id);
    ids.set(event.id, event);
    if (event.trigger === 'player') opportunities.push(event);
    if (event.trigger && event.trigger !== 'random') continue;
    for (const stage of event.stages || STAGES) {
      for (const season of event.seasons || SEASONS) {
        const key = stage + season;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(event);
      }
    }
  }
  return { ids, buckets, opportunities };
}

const index = buildEventIndex(eventCatalog);
export const eventById = id => index.ids.get(id);

export function eligibleEvent(event, state, c, npcId) {
  const { requirements: r = {} } = event;
  if (!event || !pilotEligible(c, event)) return false;
  const history = c.eventHistory[event.id];
  return (!event.once || !state.seenOnce[event.id] && !history?.count)
    && (!history || c.seasonTick - history.last >= (event.cooldown ?? 6))
    && (!event.stages || event.stages.includes(c.stage))
    && (!event.seasons || event.seasons.includes(SEASONS[c.season]))
    && c.age >= (event.minAge ?? 0) && c.age <= (event.maxAge ?? Infinity)
    && (!event.bgId || event.bgId === c.backgroundId)
    && (!event.reqFlag || c.flags[event.reqFlag])
    && (!event.notFlag || !c.flags[event.notFlag])
    && state.dynasty.generation >= (event.reqGeneration ?? 1)
    && (!r.job || c.life.job?.id === r.job)
    && (!r.credential || c.life.education.credentials.includes(r.credential))
    && c.money >= (r.minMoney ?? -Infinity) && c.money <= (r.maxMoney ?? Infinity)
    && c.stats.health >= (r.minHealth ?? 0) && c.stats.health <= (r.maxHealth ?? 100)
    && (!r.traits || r.traits.every(trait => c.traits.includes(trait)))
    && (!r.flags || r.flags.every(flag => c.flags[flag]))
    && (!r.npcRole && !npcId || c.life.people.some(person =>
      (!npcId || person.id === npcId) && (!r.npcRole || person.role === r.npcRole) && person.status === 'alive'));
}

function enqueue(state, c, event, npcId) {
  const prior = c.eventHistory[event.id];
  c.eventHistory[event.id] = { count: (prior?.count || 0) + 1, last: c.seasonTick };
  if (event.once) state.seenOnce[event.id] = true;
  state.recentEvents = [...state.recentEvents, event.id].slice(-6);
  c.eventNpcId = npcId ?? null;
  beginPilotEvent(c, event);
  state.pendingEvents.push(event.id);
}

export function playerOpportunities(state, c) {
  return index.opportunities.filter(event => eligibleEvent(event, state, c));
}

export function triggerEvent(state, c, id, trigger, npcId) {
  const event = eventById(id);
  if (!c.alive || c.encounter || state.pendingEvents.length || !event
      || event.trigger !== trigger || (trigger === 'npc' && !npcId)
      || !eligibleEvent(event, state, c, npcId)) return false;
  enqueue(state, c, event, npcId);
  return true;
}

export function drawSeasonEvent(state, c, random = Math.random) {
  c.scheduledEvents = c.scheduledEvents.filter(item => !closeInvalidPilot(c, eventById(item.id), item.expires < c.seasonTick));
  const due = c.scheduledEvents.find(item => item.due <= c.seasonTick &&
    triggerEvent(state, c, item.id, 'scheduled', item.npcId));
  if (due) {
    c.scheduledEvents = c.scheduledEvents.filter(item => item !== due);
    return;
  }
  const birthday = eventById('adult_crossroads_18');
  if (c.age === 18 && eligibleEvent(birthday, state, c)) {
    enqueue(state, c, birthday);
    return;
  }
  if (random() < 0.70) return;
  const picked = pickSeasonEvent(index, state, c, random);
  if (picked) enqueue(state, c, picked);
}

export function pickSeasonEvent(eventIndex, state, c, random = Math.random) {
  const candidates = eventIndex.buckets.get(c.stage + SEASONS[c.season]) || [];
  const eligible = candidates.filter(event => eligibleEvent(event, state, c));
  const unseen = eligible.filter(event => !c.eventHistory[event.id]);
  const pool = unseen.length ? unseen : eligible;
  const weight = event => (event.weight ?? 1) * (event.bgId ? 2 : 1);
  let roll = random() * pool.reduce((total, event) => total + weight(event), 0);
  return pool.find(event => (roll -= weight(event)) < 0);
}

export function scheduleEventConsequences(c, choice, outcome) {
  for (const schedule of new Set([choice.schedule, outcome.schedule])) {
    if (!schedule) continue;
    const due = c.seasonTick + schedule.after;
    c.scheduledEvents.push({ id: schedule.id, due, expires: due + (schedule.window ?? 8),
      npcId: c.eventNpcId ?? undefined });
  }
  c.eventNpcId = null;
}
