import { equippedChampion } from './road.ts';
import { DuelV3 } from './duel-v3.ts';
import { rivalIds, rivalOffer } from './rivals.ts';
import { armors, weapons, tacticsFor, restoreLoadout } from './strategy.ts';

export const tacticalFields = ['aggression', 'defense', 'conservation', 'distance', 'ability'];
export const preparationControls = ['stance', 'weaponProfile', 'armorProfile', 'rival', ...tacticalFields];

export function installProfiles(el) {
  for (const [id, choices] of [['weaponProfile', weapons], ['armorProfile', armors]]) {
    for (const [value, info] of Object.entries(choices)) el(id).add(new Option(info.name, value));
  }
  for (const value of rivalIds) el('rival').add(new Option('', value));
}

export function updateKit(el, champion, selected, previous) {
  const kit = restoreLoadout(champion, previous);
  if (selected === 'stance') kit.tactics = tacticsFor(el('stance').value);
  else if (selected === 'weaponProfile') kit.weaponId = el(selected).value;
  else if (selected === 'armorProfile') kit.armorId = el(selected).value;
  else kit.tactics[selected] = el(selected).type === 'range' ? Number(el(selected).value) : el(selected).value;
  return restoreLoadout(champion, kit);
}

export function makePreparation(el) {
  let forecastKey, forecastLabel;
  return function render(profile, kit, selected, locked) {
    const champion = equippedChampion(profile, kit);
    el('stance').value = kit.tactics.stance;
    el('weaponProfile').value = kit.weaponId;
    el('armorProfile').value = kit.armorId;
    for (const id of tacticalFields) el(id).value = kit.tactics[id];
    for (const id of preparationControls) el(id).disabled = locked;
    for (const option of el('rival').options) {
      const offer = rivalOffer(option.value, profile);
      option.textContent = offer.available ? offer.fighter.name : offer.fighter.name + ' (requires ' + offer.unlockText + ')';
      option.disabled = !offer.available;
    }
    const offer = rivalOffer(selected, profile);
    el('rival').value = selected;
    const w = weapons[kit.weaponId], a = armors[kit.armorId], opponent = offer.fighter.kit;
    el('equipmentDetails').textContent = `${w.name} | Reach ${w.range.toFixed(2)} | Base attack ${w.damage}` +
      ` | ${w.cost} base stamina | ${Math.round(w.pierce * 100)}% armor penetration. ${w.strength}. ${a.name}: ` +
      `${a.protection} protection, ${Math.round(a.speed * 100)}% movement, ${Math.round(a.cost * 100)}% stamina cost.`;
    el('rivalDetails').textContent = `${offer.race} Lv ${offer.fighter.level} | ${offer.role} | ${weapons[opponent.weaponId].name} | ` +
      `${armors[opponent.armorId].name}. Strength: ${offer.strength}. Weakness: ${offer.weakness}.`;
    const key = JSON.stringify([champion, kit, offer.fighter]);
    if (key !== forecastKey && !locked) {
      forecastKey = key;
      let score = 0;
      for (let i = 0; i < 12; i++) {
        const duel = new DuelV3({ ...champion, kit }, offer.fighter, Math.imul(i + 731, 2654435761) >>> 0);
        const { outcome } = duel.run();
        score += outcome === 'player' ? 1 : outcome === 'draw' ? .5 : 0;
      }
      forecastLabel = score >= 9 ? 'Favorable' : score <= 3 ? 'High risk' : 'Evenly matched';
    }
    el('rivalMatchup').textContent = forecastLabel ?
      `${forecastLabel} estimate for this loadout and tactics. Results vary by duel.` : '';
    const { player: victory, enemy: loss } = offer.rewards;
    const completed = profile.road?.completed.includes(selected);
    const loot = offer.championship && !completed ? 'First victory: 1 Divinity + unowned equipment (while available).' :
      victory.xp ? 'Victory: 25% equipment drop chance while unowned items remain. Completed championship XP/gold rewards are reduced.' : 'Overmatched: no XP, gold or equipment.';
    el('rivalRewards').textContent = `Victory: ${victory.xp} XP, ${victory.gold} gold | Defeat: ${loss.xp} XP, ${loss.gold} gold. ${loot}`;
  };
}
