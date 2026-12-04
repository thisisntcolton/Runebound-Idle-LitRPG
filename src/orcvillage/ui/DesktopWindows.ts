import { illustration, uiArt } from './DesktopHud';

const buildingSprites = import.meta.glob('../assets/sprites/{chest,farm,mill,quarry,smith,market,tower,hut3,hut5,stockpile}.png', {eager: true, query: '?url', import: 'default'}) as Record<string, string>;
const buildings: Record<string, string> = {
  'Lumber Yard': 'mill', 'Lumber Mill': 'mill', 'Wooden Chest': 'chest',
  Agriculture: 'farm', quarry: 'quarry', smith: 'smith', farm: 'farm', market: 'market',
  tower: 'tower', barracks: 'hut3', fortress: 'hut5', stockpile: 'stockpile',
};

function recipeArt(kind: 'crafting' | 'construction', title: string) {
  if (kind === 'construction') {
    const sprite = buildings[title] ?? buildings[title.split(' level ')[0]];
    return buildingSprites[`../assets/sprites/${sprite}.png`] ?? uiArt('icon-build.png');
  }
  if (/Fishing/.test(title)) return uiArt('icon-fish.png');
  if (/canteen|waterskin|Bucket/i.test(title)) return uiArt('icon-drink.png');
  if (/leather/i.test(title)) return uiArt('menus/skill-leatherworking.png');
  return uiArt('icon-craft.png');
}

export function desktopCatalog(
  content: HTMLElement,
  kind: 'crafting' | 'construction',
  previous: string | undefined,
  remember: (name: string) => void,
) {
  const rows = Array.from(content.querySelectorAll<HTMLElement>(':scope > article'));
  if (!rows.length) return;
  const catalog = document.createElement('div');
  catalog.className = 'orc-catalog';
  const list = document.createElement('div');
  list.className = 'orc-catalog-list';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', kind === 'crafting' ? 'Recipes' : 'Building plans');
  const detail = document.createElement('div');
  detail.className = 'orc-catalog-detail';
  detail.setAttribute('role', 'region');
  detail.setAttribute('aria-label', kind === 'crafting' ? 'Selected recipe' : 'Selected building');
  const selectedArt = document.createElement('img');
  selectedArt.alt = '';
  selectedArt.className = 'orc-catalog-preview';
  const options = rows.map(row => {
    const title = row.querySelector('strong')!.textContent!;
    const action = row.querySelector('button')!;
    const icon = recipeArt(kind, title);
    const button = document.createElement('button');
    button.type = 'button';
    const image = illustration('icon-craft.png');
    image.src = icon;
    const text = document.createElement('span');
    text.textContent = title;
    const state = document.createElement('small');
    const label = action.textContent!;
    state.textContent = action.disabled && label !== 'Built' && label !== 'Owned' ? label + ' · Unavailable' : label;
    button.title = row.querySelector('p')?.textContent ?? title;
    button.append(image, text, state);
    return {button, row, title, icon};
  });
  function select(option: typeof options[number]) {
    remember(option.title);
    for (const choice of options) {
      choice.button.setAttribute('aria-pressed', String(choice === option));
      choice.row.hidden = choice !== option;
    }
    selectedArt.src = option.icon;
  }
  for (const option of options) option.button.onclick = () => select(option);
  list.append(...options.map(({button}) => button));
  rows[0].before(catalog);
  for (const note of Array.from(content.querySelectorAll(':scope > p'))) {
    if (catalog.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING) catalog.before(note);
  }
  detail.append(selectedArt, ...rows);
  catalog.append(list, detail);
  select(options.find(option => option.title === previous) ?? options[0]);
}

export function desktopMerchant(content: HTMLElement) {
  const cards = new Map<string, HTMLElement>();
  for (const action of Array.from(content.querySelectorAll<HTMLElement>(':scope > article'))) {
    const name = action.querySelector('strong')?.textContent;
    if (!name) continue;
    let card = cards.get(name);
    if (!card) {
      card = document.createElement('section');
      card.className = 'orc-merchant-card';
      const heading = document.createElement('h3');
      const resource = name.toLowerCase();
      const icon = ['wood', 'stone', 'iron', 'food'].includes(resource) ? `icon-${resource}.png` : 'icon-bag.png';
      heading.append(illustration(icon), document.createTextNode(name));
      card.append(heading);
      action.before(card);
      cards.set(name, card);
    }
    const button = action.querySelector('button');
    if (button) button.setAttribute('aria-label', button.textContent + ' · ' + name);
    card.append(action);
  }
}
