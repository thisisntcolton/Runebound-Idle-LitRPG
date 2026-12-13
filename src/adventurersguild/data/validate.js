import { campaigns } from './campaigns.js';
import { scenes } from './adventure.js';
import { items, classes } from './content.js';
import { skills5 } from '../core/rules.js';
import { mobs } from '../systems/turns.js';

const choiceFields = new Set(['text', 'next', 'time', 'skill', 'ability', 'save', 'edge',
  'outcomes', 'foes', 'flag', 'requires', 'requiresItem', 'requiresClass', 'requiresTool', 'heal', 'unless']);

export function validateContent(registry = campaigns, library = scenes) {
  const errors = [];
  const flags = new Set(Object.values(library).flatMap(scene => [scene.visitFlag, ...scene.choices.map(choice => choice.flag)]).filter(Boolean));
  const destinations = choice => [...(choice.next ? [choice.next] : []),
    ...(choice.outcomes || []).map(result => result.next)];
  for (const [id, scene] of Object.entries(library)) {
    if (!scene.title || !scene.body || (scene.ending ? scene.choices.length : !scene.choices.length)) {
      errors.push(id + ': expected narrative and either choices or an ending');
    }
    for (const flag of [...(scene.requiresAll || []), ...(scene.bodyVariants || []).map(variant => variant.requires)]) {
      if (!flags.has(flag)) errors.push(id + ': unknown scene flag ' + flag);
    }
    for (const choice of scene.choices) {
      const invalidFields = Object.keys(choice).filter(key => !choiceFields.has(key));
      if (invalidFields.length) errors.push(id + ': unsupported fields ' + invalidFields.join(', '));
      if (!choice.text || !destinations(choice).length) errors.push(id + ': choice needs text and a destination');
      for (const next of destinations(choice)) {
        if (!Object.hasOwn(library, next)) errors.push(id + ': missing scene ' + next);
      }
      for (const flag of [choice.requires, choice.unless].filter(Boolean)) {
        if (!flags.has(flag)) errors.push(id + ': unknown flag ' + flag);
      }
      if (choice.requiresItem !== undefined && !items[choice.requiresItem]) errors.push(id + ': unknown item ' + choice.requiresItem);
      if (choice.requiresClass && !Object.hasOwn(classes, choice.requiresClass)) errors.push(id + ': unknown class ' + choice.requiresClass);
      for (const foe of choice.foes || []) {
        if (!Object.hasOwn(mobs, foe)) errors.push(id + ': unknown enemy ' + foe);
      }
      const checks = ['skill', 'save', 'ability'].filter(key => choice[key] !== undefined);
      if (choice.skill && choice.skill !== 'lockpicking' && !Object.hasOwn(skills5, choice.skill)) errors.push(id + ': unknown skill ' + choice.skill);
      if ([choice.save, choice.ability].some(value => value !== undefined &&
        (!Number.isInteger(value) || value < 0 || value > 5))) errors.push(id + ': invalid ability index');
      if (choice.edge && !['advantage', 'disadvantage'].includes(choice.edge)) errors.push(id + ': invalid roll mode');
      if (checks.length > 1 || Boolean(checks.length) !== Boolean(choice.outcomes?.length) ||
        (checks.length && choice.foes) || choice.outcomes?.some((route, index, routes) =>
          !Number.isFinite(route.min) || (index > 0 && routes[index - 1].min <= route.min))) {
        errors.push(id + ': check requires one kind and descending outcome thresholds, without simultaneous combat');
      }
    }
  }
  for (const [id, campaign] of Object.entries(registry)) {
    for (const flag of Object.keys(campaign.timeExtensions || {})) {
      if (!flags.has(flag)) errors.push(id + ': time extension references unknown flag ' + flag);
    }
    const seen = new Set();
    const pending = [campaign.start, campaign.introduction].filter(Boolean);
    while (pending.length) {
      const next = pending.pop();
      if (seen.has(next) || !Object.hasOwn(library, next)) continue;
      seen.add(next);
      pending.push(...library[next].choices.flatMap(destinations));
    }
    if (!seen.has(campaign.start) || (campaign.introduction && !library[campaign.introduction]) ||
      (campaign.hours && !library[campaign.timeout]?.ending) ||
      (campaign.retreat && !library[campaign.retreat]?.ending) ||
      ![...seen].some(key => {const ending = library[key].ending; return campaign.rewards ? ending && campaign.rewards[ending] && !campaign.rewards[ending].failed : ending === 'success';})) {
      errors.push(id + ': missing start, timeout ending, or reachable successful completion');
    }
    for (const required of campaign.requiredScenes || []) {
      if (!seen.has(required)) errors.push(id + ': unreachable required scene ' + required);
    }
  }
  return errors;
}
