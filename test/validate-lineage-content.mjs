import { validateExpansion } from './validate-lineage-expansion.mjs';
import { readFile } from 'node:fs/promises';
import { ACTIVITIES } from '../src/lifesim/data/actions.js';
import { CAREERS } from '../src/lifesim/data/specialties.js';
import { COMMITMENTS } from '../src/lifesim/systems/commitments.js';
import { eventCatalog } from '../src/lifesim/systems/events.js';
import { SKILLS } from '../src/lifesim/systems/ambition.js';
import { validateDefinitions, validateEvents } from '../src/lifesim/systems/content-validation.js';

const events = [...eventCatalog];
for (const filename of process.argv.slice(2)) {
  const entries = JSON.parse(await readFile(filename, 'utf8'));
  if (!Array.isArray(entries)) throw new Error(filename + ' must contain an array of events');
  events.push(...entries);
}
const failures = [
  ...validateEvents(events),
  ...validateExpansion(events),
  ...validateDefinitions({ activities: ACTIVITIES, commitments: COMMITMENTS, careers: CAREERS, skills: SKILLS }),
];
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Validated ${events.length} events, ${ACTIVITIES.length} activities, ${Object.keys(COMMITMENTS).length} commitments and ${Object.keys(CAREERS).length} career tracks.`);
}
