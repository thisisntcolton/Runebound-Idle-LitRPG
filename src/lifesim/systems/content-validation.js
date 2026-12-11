import { EVENT_EFFECTS, STAGES, STAGE_AGES, TRIGGERS } from './events.js';
import { COMMITMENTS } from './commitments.js';
import { SEASONS } from '../core/calendar.js';
import { COURSES, JOBS } from '../data/life.js';
import { CAREERS } from '../data/specialties.js';
import { TRAITS, BACKGROUNDS } from '../data/traits.js';

const validId = value => typeof value === 'string' && /^[a-z][a-z0-9_.:-]*$/.test(value);
const roles = new Set(['Parent', 'Sibling', 'Child', 'Friend', 'Partner', 'Spouse', 'Ex-spouse', 'Story contact']);
const jobs = new Set([...JOBS.map(job => job.id), ...Object.keys(CAREERS).map(id => 'path-' + id)]);
const credentials = new Set(['highschool', ...COURSES.map(course => course[0])]);
const traits = new Set(TRAITS.map(trait => trait.id));
const backgrounds = new Set(BACKGROUNDS.map(background => background.id));
const allowedRequirements = new Set(['job', 'credential', 'npcRole', 'traits', 'flags', 'minMoney', 'maxMoney', 'minHealth', 'maxHealth']);

export function validateEvents(events) {
  const failures = [];
  const definitions = new Map();
  const incoming = new Set();
  const chains = new Map();

  for (const event of events) {
    if (!event || typeof event !== 'object') {
      failures.push('Invalid event definition');
      continue;
    }
    if (!validId(event.id)) failures.push('Invalid event ID: ' + event.id);
    if (definitions.has(event.id)) failures.push('Duplicate event ID: ' + event.id);
    definitions.set(event.id, event);
  }

  for (const [id, event] of definitions) {
    const error = message => failures.push(id + ': ' + message);
    const r = event.requirements || {};
    const stages = Array.isArray(event.stages) ? event.stages : STAGES;
    const min = event.minAge ?? 0;
    const max = event.maxAge ?? Infinity;
    const trigger = event.trigger || 'random';
    for (const [key, values] of [['stages', STAGES], ['seasons', SEASONS]]) {
      if (event[key] !== undefined && (!Array.isArray(event[key]) || !event[key].length || event[key].some(value => !values.includes(value)))) {
        error('Invalid ' + key);
      }
    }
    if (!Number.isInteger(min) || min < 0 || (event.maxAge !== undefined && !Number.isInteger(max)) || max < min
        || !stages.some(stage => {
          const range = STAGE_AGES[STAGES.indexOf(stage)];
          return range && max >= range[0] && min <= range[1];
        })) error('Impossible age and stage requirements');
    if (!TRIGGERS.includes(trigger)) error('Unknown trigger ' + trigger);
    if (trigger === 'player' && (typeof event.actionLabel !== 'string' || !event.actionLabel.trim())) error('Player events need an action label');
    if (event.pointCost !== undefined && (trigger !== 'player' || ![0, 1, 2].includes(event.pointCost))) error('Invalid opportunity cost');
    if (event.bgId && !backgrounds.has(event.bgId)) error('Unknown background ' + event.bgId);
    if (event.reqFlag && event.reqFlag === event.notFlag) error('Conflicting flags');
    if ([event.reqFlag, event.notFlag].some(flag => flag !== undefined && !validId(flag))) error('Invalid flag ID');
    if (event.once !== undefined && typeof event.once !== 'boolean') error('Invalid once value');
    if (event.reqGeneration !== undefined && (!Number.isInteger(event.reqGeneration) || event.reqGeneration < 1)) error('Invalid generation');
    if (event.weight !== undefined && (!Number.isFinite(event.weight) || event.weight <= 0)) error('Invalid weight');
    if (event.cooldown !== undefined && (!Number.isInteger(event.cooldown) || event.cooldown < 0)) error('Invalid cooldown');
    if (typeof event.title !== 'string' || !event.title.trim() || typeof event.prompt !== 'string' || !event.prompt.trim()) error('Title and prompt required');
    if (Object.keys(r).some(key => !allowedRequirements.has(key))) error('Unsupported requirement');
    for (const [key, options] of [['job', jobs], ['credential', credentials], ['npcRole', roles]]) {
      if (r[key] !== undefined && !options.has(r[key])) error('Unknown ' + key + ' ' + r[key]);
    }
    if (r.traits && (!Array.isArray(r.traits) || r.traits.some(trait => !traits.has(trait)))) error('Unknown trait');
    if (r.flags && (!Array.isArray(r.flags) || r.flags.some(flag => !validId(flag) || flag === event.notFlag))) error('Invalid or conflicting flags');
    for (const [low, high, minValue, maxValue] of [
      ['minHealth', 'maxHealth', 0, 100], ['minMoney', 'maxMoney', -Infinity, Infinity],
    ]) {
      if ([r[low], r[high]].some(value => value !== undefined && (!Number.isFinite(value) || value < minValue || value > maxValue))
          || (r[low] ?? minValue) > (r[high] ?? maxValue)) error('Impossible ' + low + '/' + high);
    }

    if (!Array.isArray(event.choices) || !event.choices.length) {
      error('Choices required');
      continue;
    }
    for (const choice of event.choices) {
      if (!choice || typeof choice.label !== 'string' || !choice.label.trim()) {
        error('Choice label required');
        continue;
      }
      if (choice.risk && (!Number.isFinite(choice.risk.chance) || choice.risk.chance < 0 || choice.risk.chance > 1
          || !choice.risk.pass || !choice.risk.fail)) error('Risk requires a probability and both outcomes');
      for (const outcome of [choice, choice.risk?.pass, choice.risk?.fail].filter(Boolean)) {
        for (const [key, value] of Object.entries(outcome.effects || {})) {
          if (!EVENT_EFFECTS.includes(key) || !Number.isFinite(value) || (key !== 'money' && Math.abs(value) > 100)) error('Invalid effect ' + key);
        }
        if (outcome.startCommitment !== undefined && !Object.hasOwn(COMMITMENTS, outcome.startCommitment)) error('Unknown commitment');
        if (outcome.setFlag !== undefined && !validId(outcome.setFlag)) error('Invalid choice flag');
        if (!outcome.schedule) continue;
        const { id: target, after, window } = outcome.schedule;
        if (definitions.get(target)?.trigger !== 'scheduled' || !Number.isInteger(after) || after < 1
            || (window !== undefined && (!Number.isInteger(window) || window < 0))) error('Broken chain to ' + target);
        else {
          incoming.add(target);
          if (!chains.has(id)) chains.set(id, new Set());
          chains.get(id).add(target);
        }
      }
    }
  }
  const indegree = new Map([...definitions.keys()].map(id => [id, 0]));
  for (const edges of chains.values()) {
    for (const target of edges) indegree.set(target, indegree.get(target) + 1);
  }
  const roots = [...indegree.keys()].filter(id => indegree.get(id) === 0);
  for (let i = 0; i < roots.length; i++) {
    for (const target of chains.get(roots[i]) || []) {
      indegree.set(target, indegree.get(target) - 1);
      if (!indegree.get(target)) roots.push(target);
    }
  }
  if (roots.length < definitions.size) failures.push('Cycle in event chains');
  for (const [id, event] of definitions) {
    if (event.trigger === 'scheduled' && !incoming.has(id)) failures.push(id + ': scheduled event has no predecessor');
  }
  return failures;
}

export function validateDefinitions({ activities, commitments, careers, skills }) {
  const failures = [];
  const ids = new Set();
  const validInteger = (value, min = 0) => Number.isSafeInteger(value) && value >= min;
  const skillNames = new Set(skills);
  for (const activity of activities) {
    if (!validId(activity.id) || ids.has(activity.id)) failures.push('Invalid or duplicate activity: ' + activity.id);
    ids.add(activity.id);
    if (!activity.name || ![0, 1, 2].includes(activity.cost) || !activity.stages?.length
        || activity.stages.some(stage => !STAGES.includes(stage))
        || activity.seasons?.some(season => !SEASONS.includes(season))) failures.push('Invalid activity requirements: ' + activity.id);
    for (const [effect, value] of Object.entries(activity.effects || {})) {
      if (!EVENT_EFFECTS.includes(effect) || !Number.isFinite(value)) failures.push('Invalid activity effect: ' + activity.id + '.' + effect);
    }
  }
  for (const [id, definition] of Object.entries(commitments)) {
    if (!validId(id) || !definition.label || !validInteger(definition.duration, 1)
        || !validInteger(definition.progress, 1) || !validInteger(definition.minAge)
        || (definition.seasonalCost != null && !validInteger(definition.seasonalCost))
        || (definition.seasonalDebt != null && !validInteger(definition.seasonalDebt))
        || (definition.requiresCredential && !credentials.has(definition.requiresCredential))
        || (definition.credential && !credentials.has(definition.credential))
        || (definition.investment != null && ![1, 2].includes(definition.investment))
        || (definition.rewardSkill && (!skillNames.has(definition.rewardSkill) || !validInteger(definition.rewardXP, 1)))) {
      failures.push('Invalid commitment: ' + id);
    }
  }
  for (const [id, career] of Object.entries(careers)) {
    if (!validInteger(Number(id), 1) || !career.field || !validInteger(career.min)
        || !validInteger(career.max, career.min) || !validInteger(career.experience)
        || (career.credential !== 'none' && !credentials.has(career.credential))
        || !skillNames.has(career.skill) || career.titles?.length !== 4
        || career.titles.some(title => !title)) failures.push('Invalid career: ' + id);
  }
  return failures;
}
