// ============================================================
// WHERE THE HERO IS
//
// One hero, one place. Every activity that belongs somewhere calls goTo()
// as it starts, after whatever was running has been stopped, so there is
// never a fight in one world and a shift in another. Kept apart from
// systems/portals.js because skills and combat both need it and portals
// needs both of them.
// ============================================================
import { state, realmOpen } from '../core/state.js';
import { HOME, getRealm } from '../data/realms.js';
import { SKILLS } from '../data/skills.js';
import { emit } from '../core/events.js';

export const here = () => state.portalRealms?.at || HOME;
export const away = () => here() !== HOME;

/** Where a piece of work happens, or null for bench work that travels with you. */
export const placeOfAction = action => action.realm || (action.input ? null : HOME);

/** Where whatever is running now is happening, or null. */
export function placeOfActivity() {
  const act = state.activity, c = state.combat;
  if (act?.type === 'skill') {
    const action = SKILLS[act.skillId]?.actions?.find(a => a.id === act.actionId);
    return action ? placeOfAction(action) : null;
  }
  if (act?.type === 'combat') return c.zoneId === 'emberforge' && !c.deep && !c.dungeonId && !c.unstable && !c.worldBoss && !c.guard ? 'emberforge' : HOME;
  return act ? HOME : null;
}

/**
 * Stand somewhere. The caller has already stopped what was running.
 * @returns false if the way there is not open; nothing has changed
 */
export function goTo(realmId) {
  if (!realmId || realmId === here()) return true;
  if (!realmOpen(realmId)) return false;
  const from = here();
  state.portalRealms.at = realmId;
  delete state.portalRealms.wasAt;
  emit('realm-changed', { from, to: realmId, name: getRealm(realmId).name });
  return true;
}
