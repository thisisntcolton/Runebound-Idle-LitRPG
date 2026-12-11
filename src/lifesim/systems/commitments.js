import { projectTypes } from '../data/expanded-projects.js';
import { COURSES } from '../data/life.js';
import { train } from './ambition.js';

export const COMMITMENTS = Object.fromEntries([
  ...Object.entries(projectTypes).map(([id, [label, duration, rewardSkill, rewardXP]]) => ['pilot:' + id, {
    label, duration, rewardSkill, rewardXP, minAge: 5, progress: 1, investment: 1, project: id,
  }]),
  ...COURSES.map(([id, label, years, tuition]) => [`degree:${id}`, {
    label, duration: years * 4, seasonalDebt: tuition / 4, credential: id,
    minAge: 18, requiresCredential: 'highschool', progress: 1,
  }]),
  ['writing-workshop', {
    label: 'Writing workshop', duration: 4, seasonalCost: 50, minAge: 13,
    progress: 1, investment: 1, rewardSkill: 'Writing', rewardXP: 300,
  }],
]);

export function commitmentIssue(c, id) {
  const definition = COMMITMENTS[id];
  if (!definition) return 'This commitment is unavailable.';
  if (definition.project && c.life.conditions.bone) return 'Paused during injury recovery.';
  if (c.paths?.sentence && definition.project !== 'reintegration') return 'Unavailable while incarcerated.';
  if (c.age < definition.minAge) return 'Age requirement unmet.';
  if (definition.requiresCredential && !c.life.education.credentials.includes(definition.requiresCredential)) return 'Qualification required.';
  return '';
}

export function canStartCommitment(c, id) {
  const definition = COMMITMENTS[id];
  if (commitmentIssue(c, id) || c.commitments.some(item => item.id === id)) return false;
  const education = c.life.education;
  if (definition.credential) {
    return !education.course && !education.credentials.includes(definition.credential)
      && c.life.loan + definition.duration * definition.seasonalDebt <= 150000;
  }
  return c.money >= (definition.seasonalCost || 0);
}

export function startCommitment(c, id) {
  if (!canStartCommitment(c, id)) return false;
  c.commitments.push({ id, started: c.seasonTick, progress: 0 });
  const credential = COMMITMENTS[id].credential;
  if (credential) Object.assign(c.life.education, { course: credential, years: 0 });
  return true;
}

export function cancelCommitment(c, id) {
  const item = c.commitments.find(entry => entry.id === id);
  if (!item) return false;
  c.commitments = c.commitments.filter(entry => entry !== item);
  if (COMMITMENTS[id]?.credential === c.life.education.course) {
    Object.assign(c.life.education, { course: null, years: 0 });
  }
  return true;
}

export function investInCommitment(c, id) {
  const item = c.commitments.find(entry => entry.id === id);
  const cost = COMMITMENTS[id]?.investment;
  if (!item || !cost || commitmentIssue(c, id) || c.activityPoints < cost || item.invested === c.seasonTick) return false;
  c.activityPoints -= cost;
  item.invested = c.seasonTick;
  return true;
}

export function progressCommitments(c, summary) {
  let spending = 0;
  for (const item of [...c.commitments]) {
    const definition = COMMITMENTS[item.id];
    const cost = definition?.seasonalCost || 0;
    const debt = definition?.seasonalDebt || 0;
    if (commitmentIssue(c, item.id) || (cost && c.money < cost)) {
      item.status = commitmentIssue(c, item.id) || 'Seasonal payment unaffordable.';
      continue;
    }
    if (debt && c.life.loan + debt > 150000) {
      cancelCommitment(c, item.id);
      summary.push(`${definition.label} ended after reaching the student debt limit.`);
      continue;
    }
    item.status = '';
    c.money -= cost;
    spending += cost;
    c.life.loan += debt;
    item.progress += definition.progress + Number(item.invested === c.seasonTick);
    if (definition.credential) c.life.education.years = item.progress / 4;
    if (item.progress < definition.duration) continue;
    cancelCommitment(c, item.id);
    if (definition.credential) c.life.education.credentials.push(definition.credential);
    if (definition.rewardSkill) train(c, definition.rewardSkill, definition.rewardXP);
    if (definition.project && c.expansion) {
      c.expansion.projects[definition.project] = { done: true, completed: c.seasonTick };
      if (definition.project === 'renovation') c.expansion.damage = 0;
    }
    summary.push(`Completed ${definition.label}.`);
  }
  return spending;
}

export function migrateCommitments(c) {
  const education = c.life.education;
  const id = `degree:${education.course}`;
  if (COMMITMENTS[id] && !c.commitments.some(item => item.id === id)) {
    const progress = (education.years || 0) * 4;
    c.commitments.push({ id, started: c.seasonTick - progress, progress });
  }
}
