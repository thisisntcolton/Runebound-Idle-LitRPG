import { desktopPreferences, saveDesktopPreferences } from './DesktopPreferences';
import { setTooltip } from './DesktopTooltip';

export interface InventoryItem {
  name: string;
  category: 'Supplies' | 'Fish' | 'Gear' | 'Loot' | 'Tools';
  description: string;
  count?: number;
  rarity?: string;
  art?: string;
  fish?: {x: number; y: number; w: number; h: number};
  view?: () => void;
}

export function desktopInventory(items: InventoryItem[], openJournal: () => void) {
  const root = document.createElement('div');
  root.className = 'orc-inventory-browser';
  const controls = document.createElement('div');
  controls.className = 'orc-inventory-controls';
  const select = (caption: string, choices: string[]) => {
    const label = document.createElement('label');
    label.textContent = caption + ' ';
    const field = document.createElement('select');
    for (const choice of choices) field.add(new Option(choice));
    label.append(field);
    controls.append(label);
    return field;
  };
  const search = document.createElement('input');
  search.type='search';
  search.placeholder='Search items';
  search.setAttribute('aria-label','Search items');
  controls.append(search);
  const category = select('Show', ['All items', 'Supplies', 'Gear', 'Fish', 'Loot', 'Tools']);
  const sort = select('Sort', ['Type', 'Name', 'Quantity']);
  const rarities = [...new Set(items.flatMap(item=>item.rarity?[item.rarity]:[]))];
  const rarity = rarities.length ? select('Rarity',['Any rarity',...rarities]) : undefined;
  category.value = desktopPreferences.inventoryCategory;
  sort.value = desktopPreferences.inventorySort;
  if(category.selectedIndex<0)category.selectedIndex=0;
  if(sort.selectedIndex<0)sort.selectedIndex=0;
  const journal = document.createElement('button');
  journal.type = 'button';
  journal.textContent = 'Angler’s Journal';
  journal.onclick = openJournal;
  controls.append(journal);

  const grid = document.createElement('div');
  grid.className = 'orc-item-grid';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Carried items');
  const detail = document.createElement('aside');
  detail.className = 'orc-item-detail';
  detail.setAttribute('aria-label', 'Selected item');
  root.append(controls, grid, detail);
  let selected: InventoryItem | undefined;

  const renderDetails = () => {
    const heading = document.createElement('h3');
    heading.textContent = selected?.name ?? 'No items';
    const summary = document.createElement('p');
    summary.textContent = selected ? [selected.rarity, selected.category, selected.count === undefined ? '' : `Carried ×${selected.count}`].filter(Boolean).join(' · ') : 'No items match the current filters.';
    const description = document.createElement('p');
    description.textContent = selected?.description ?? '';
    detail.replaceChildren(heading, summary, description);
    if (selected?.view) {
      const view = document.createElement('button');
      view.type = 'button';
      view.textContent = 'View equipment';
      view.onclick = selected.view;
      detail.append(view);
    }
  };

  const render = () => {
    const terms = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const visible = items.filter(item => {
      const haystack=[item.name,item.category,item.description,item.rarity].join(' ').toLocaleLowerCase();
      return (category.selectedIndex===0||item.category===category.value) &&
        (!rarity||rarity.selectedIndex===0||item.rarity===rarity.value) && terms.every(term=>haystack.includes(term));
    });
    if (sort.value === 'Name') visible.sort((a, b) => a.name.localeCompare(b.name));
    if (sort.value === 'Quantity') visible.sort((a, b) => (b.count ?? 1) - (a.count ?? 1) || a.name.localeCompare(b.name));
    if (!selected || !visible.includes(selected)) selected = visible[0];
    const slots = visible.map(item => {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'orc-item-slot';
      slot.dataset.rarity = item.rarity?.toLowerCase() ?? '';
      slot.setAttribute('aria-pressed', String(item === selected));
      setTooltip(slot,item.name,item.description,item.rarity);
      const icon = document.createElement('span');
      icon.className = 'orc-item-art';
      icon.setAttribute('aria-hidden', 'true');
      if (item.fish) {
        const {x, y, w, h} = item.fish;
        const scale = .52;
        icon.style.width = `${w * scale}px`;
        icon.style.height = `${h * scale}px`;
        icon.style.backgroundSize = `${1024 * scale}px ${640 * scale}px`;
        icon.style.backgroundPosition = `${-x * scale}px ${-y * scale}px`;
        icon.style.backgroundImage = `url(${import.meta.env.BASE_URL}assets/orcvillage/fish/fish-atlas.png)`;
      } else if (item.art) {
        icon.style.backgroundImage = `url("${item.art}")`;
      }
      const name = document.createElement('span');
      name.textContent = item.name;
      slot.append(icon, name);
      if (item.count !== undefined) {
        const quantity = document.createElement('strong');
        quantity.textContent = `×${item.count}`;
        slot.append(quantity);
      }
      slot.onclick = () => {
        selected = item;
        for (const el of slots) el.setAttribute('aria-pressed', String(el === slot));
        renderDetails();
      };
      return slot;
    });
    grid.replaceChildren(...slots);
    renderDetails();
  };
  category.onchange = sort.onchange = () => {
    desktopPreferences.inventoryCategory=category.value;
    desktopPreferences.inventorySort=sort.value;
    saveDesktopPreferences();
    render();
  };
  search.oninput=render;
  if(rarity)rarity.onchange=render;
  render();
  return root;
}
