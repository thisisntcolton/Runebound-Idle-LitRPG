import { die, sheet, skills5 } from './rules.js';

export const abilities = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
export const checkName = choice => choice.skill === 'lockpicking' ? 'sleight of hand'
  : choice.skill || abilities[choice.save ?? choice.ability];

export function checkModifiers(hero, choice) {
  const stats = sheet(hero);
  const skill = choice.skill === 'lockpicking' ? 'sleight of hand' : choice.skill;
  const ability = skill ? skills5[skill] : choice.save ?? choice.ability;
  const trained = skill ? stats.trained.includes(skill) : stats.saves.includes(choice.save);
  return { ability: stats.m[ability], proficiency: trained ? stats.p : 0 };
}

export function resolveCheck(hero, choice, rng) {
  const name = checkName(choice);
  rng.label = hero.name + ' — ' + name + (choice.save !== undefined ? ' save' : ' check');
  const dice = [die(20, rng)];
  if (choice.edge) dice.push(die(20, rng));
  const roll = choice.edge === 'advantage' ? Math.max(...dice) : Math.min(...dice);
  const modifiers = checkModifiers(hero, choice);
  const total = roll + modifiers.ability + modifiers.proficiency;
  const outcome = choice.outcomes.find(route => total >= route.min) ?? choice.outcomes.at(-1);
  return {
    dice, roll, ...modifiers, total, outcome, name, hero: hero.name,
    edge: choice.edge,
    thresholds: choice.outcomes.slice(0, -1).map(route => route.min),
    save: choice.save !== undefined,
  };
}
