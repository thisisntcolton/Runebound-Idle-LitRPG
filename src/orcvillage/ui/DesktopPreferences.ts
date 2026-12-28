export const shortcutLabels = {
  interact: 'Interact', camp: 'Village menu', eat: 'Eat', inventory: 'Inventory',
  character: 'Character', skills: 'Skills', crafting: 'Crafting', construction: 'Construction',
  quests: 'Quests', chronicle: 'Chronicle',
  slot1: 'Ability slot 1', slot2: 'Ability slot 2', slot3: 'Ability slot 3', slot4: 'Ability slot 4',
  dodge: 'Dodge', target: 'Select target', clearTarget: 'Clear target',
};
export type Shortcut = keyof typeof shortcutLabels;
const defaults: Record<Shortcut, string> = {
  interact: 'Space', camp: 'KeyE', eat: 'KeyF', inventory: 'KeyI', character: 'KeyC',
  skills: 'KeyK', crafting: 'KeyR', construction: 'KeyB', quests: 'KeyJ', chronicle: 'KeyL',
  slot1: 'Digit1', slot2: 'Digit2', slot3: 'Digit3', slot4: 'Digit4', dodge: 'KeyV', target: 'KeyT', clearTarget: 'KeyY',
};
const choices = ['', 'Space', ...'1234567890'.split('').map(key => 'Digit' + key), ...'BCEFGHIJKLMNOPQRTUVXYZ'.split('').map(key => 'Key' + key)];
const scales = [85, 100, 115, 130];
const key = 'orc-desktop-preferences';

interface Preferences {
  scale: number;
  shortcuts: Record<Shortcut, string>;
  questOpen: boolean;
  survivalOpen: boolean;
  inventorySort: string;
  inventoryCategory: string;
  chronicleSection: string;
}

function restore(): Preferences {
  let raw: Partial<Preferences> = {};
  try { raw = JSON.parse(localStorage.getItem(key) ?? '{}') ?? {}; } catch {}
  const shortcuts = {...defaults};
  for (const id of Object.keys(shortcuts) as Shortcut[]) {
    const code = raw.shortcuts?.[id];
    if (typeof code === 'string' && choices.includes(code)) shortcuts[id] = code;
  }
  const assigned=new Set<string>();
  // Existing controls take precedence over new defaults on a migrated profile.
  for(const id of Object.keys(shortcuts) as Shortcut[]){
    const code=shortcuts[id];
    if(!code)continue;
    if(assigned.has(code))shortcuts[id]='';
    else assigned.add(code);
  }
  return {
    scale: scales.includes(raw.scale ?? 0) ? raw.scale! : 100,
    shortcuts, questOpen: raw.questOpen !== false, survivalOpen: raw.survivalOpen !== false,
    inventorySort: typeof raw.inventorySort === 'string' ? raw.inventorySort : 'Type',
    inventoryCategory: typeof raw.inventoryCategory === 'string' ? raw.inventoryCategory : 'All items',
    chronicleSection: typeof raw.chronicleSection === 'string' ? raw.chronicleSection : '',
  };
}

export const desktopPreferences = restore();

export function saveDesktopPreferences() {
  try { localStorage.setItem(key, JSON.stringify(desktopPreferences)); return true; } catch { return false; }
}

export const keyLabel = (code: string) => code.replace(/^(Key|Digit)/, '') || 'Unbound';

export function installDesktopPreferences() {
  const apply = () => {
    document.body.style.setProperty('--orc-user-scale', String(desktopPreferences.scale / 100));
    window.dispatchEvent(new Event('orc-desktop-preferences'));
  };
  const panel = document.createElement('fieldset');
  panel.className = 'orc-desktop-preferences';
  const heading = document.createElement('legend');
  heading.textContent = 'Desktop controls';
  const label = document.createElement('label');
  label.textContent = 'Interface scale';
  const scale = document.createElement('select');
  scale.append(...scales.map(value => new Option(value + '%', String(value))));
  scale.value = String(desktopPreferences.scale);
  label.append(scale);
  const shortcuts = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Keyboard shortcuts';
  const grid = document.createElement('div');
  grid.className = 'orc-shortcut-settings';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.className = 'orc-preference-status';
  const persist = () => {
    status.textContent = saveDesktopPreferences() ? '' : 'Preferences could not be saved.';
    apply();
  };
  const selects = new Map<Shortcut, HTMLSelectElement>();
  for (const id of Object.keys(shortcutLabels) as Shortcut[]) {
    const row = document.createElement('label');
    row.textContent = shortcutLabels[id];
    const input = document.createElement('select');
    input.append(...choices.map(code => new Option(keyLabel(code), code)));
    input.value = desktopPreferences.shortcuts[id];
    input.onchange = () => {
      const conflict = (Object.keys(shortcutLabels) as Shortcut[]).find(other => other !== id && input.value && desktopPreferences.shortcuts[other] === input.value);
      if (conflict) {
        status.textContent = keyLabel(input.value) + ' is assigned to ' + shortcutLabels[conflict] + '.';
        input.value = desktopPreferences.shortcuts[id];
        return;
      }
      desktopPreferences.shortcuts[id] = input.value;
      persist();
    };
    selects.set(id, input);
    row.append(input);
    grid.append(row);
  }
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = 'Restore default shortcuts';
  reset.onclick = () => {
    Object.assign(desktopPreferences.shortcuts, defaults);
    for (const [id, input] of selects) input.value = defaults[id];
    persist();
  };
  scale.onchange = () => { desktopPreferences.scale = Number(scale.value); persist(); };
  shortcuts.append(summary, grid, reset);
  panel.append(heading, label, shortcuts, status);
  document.querySelector('.orc-tools')?.prepend(panel);
  apply();
  return () => panel.remove();
}
