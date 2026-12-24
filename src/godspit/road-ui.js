import { freshRoad, items, itemById, ranks, ascensionRequirements, ascend, equip } from './road.ts';

export function renderRoad(root, save, locked, commit) {
  // Keep open accordions and keyboard focus through ordinary control updates.
  const open = root.querySelector('details')?.open ?? false;
  const focused = root.contains(document.activeElement) ? document.activeElement.id : null;
  root.replaceChildren();
  const node = (tag, text, parent = root) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    parent.append(element);
    return element;
  };
  node('h2', 'Road to Divinity');
  if (!save) { node('p', 'Create a champion to earn equipment and enter championships.'); return; }
  const r = save.road ?? freshRoad();
  node('p', `${ranks[r.rank]} · ${r.divinity} Divinity · ${r.completed.length}/3 championships`);
  const req = ascensionRequirements(save);
  const list = node('ul');
  if (req.playable) {
    for (const check of req.checks) node('li', `${check.met ? '✓' : '○'} ${check.label}`, list);
    const button = node('button', `Ascend to ${req.next} · no reset`);
    button.id = 'ascend';
    button.disabled = locked || req.checks.some(check => !check.met);
    button.onclick = () => commit(ascend(save));
  } else node('li', 'Ascendant through Eternal God: planned content, not yet playable.', list);
  const detail = node('details');
  detail.open = open;
  node('summary', `Acquired equipment · ${r.owned.length}/${items.length}`, detail);
  node('p', 'All six melee and three armor profiles remain free loaners. Found gear adds +2 effective upgrade ranks to its matching profile, capped at +20. Weapon: +4 damage; armor: +8 HP and +6 protection before the cap. Your purchased upgrades are retained.', detail).className = 'hint';
  if (r.lastLoot) node('p', `Latest loot: ${itemById(r.lastLoot).name}`, detail);
  for (const slot of ['weapon', 'armor']) {
    const label = node('label', slot === 'weapon' ? 'Acquired weapon' : 'Acquired armor', detail);
    const select = node('select', '', label);
    select.id = `owned-${slot}`;
    select.add(new Option('Use loaner · no item bonus', ''));
    for (const id of r.owned) {
      const item = itemById(id);
      if (item.slot === slot) select.add(new Option(item.name + ' · +2 ranks', id));
    }
    select.value = r.equipped[slot] ?? '';
    select.disabled = locked;
    select.onchange = () => commit(equip(save, select.value || null, slot));
  }
  node('p', 'Selecting another weapon or armor profile suspends a non-matching item bonus. Championships award 1 Divinity once each. Ascension never spends it or resets progress.', detail).className = 'hint';
  if (focused) root.querySelector(`#${focused}`)?.focus({ preventScroll: true });
}
