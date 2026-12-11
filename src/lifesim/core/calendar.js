export const SEASONS = Object.freeze(['Spring', 'Summer', 'Autumn', 'Winter']);
export const ACTIVITY_POINTS = 3;

export function initializeCalendar(c, legacy = false) {
  c.season ??= 0;
  c.seasonTick ??= c.age * SEASONS.length + c.season;
  // Convert the remaining fraction of the annual allowance to Spring points.
  c.activityPoints ??= legacy && Number.isFinite(c.energy) && c.energyMax > 0
    ? Math.max(0, Math.min(ACTIVITY_POINTS, Math.ceil(ACTIVITY_POINTS * c.energy / c.energyMax)))
    : ACTIVITY_POINTS;
  c.seasonActions ??= [];
  c.commitments ??= [];
  c.routines ??= [];
  c.eventHistory ??= {};
  c.scheduledEvents ??= [];
  delete c.energy;
  delete c.energyMax;
  delete c.energyBreakdown;
  delete c.nextEnergyBonus;
}

export function calendarLabel(c) {
  return `${SEASONS[c.season]} ${c.year}`;
}

export function npcAge(c, person) {
  if (person.status === 'deceased' && person.deathAge != null) return person.deathAge;
  return Math.max(0, c.year - person.birthYear - Number(c.season < (person.birthSeason ?? 0)));
}
