import { illustration, uiArt } from './DesktopHud';
import { desktopPreferences, saveDesktopPreferences } from './DesktopPreferences';
import { setTooltip } from './DesktopTooltip';
import { itemIcon } from './ItemIcon';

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
  query: string,
  rememberQuery: (query: string) => void,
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
    const icon = row.querySelector<HTMLImageElement>('.orc-row-art')?.src ?? recipeArt(kind, title);
    const button = document.createElement('button');
    button.type = 'button';
    if (row.dataset.rarity) button.dataset.rarity = row.dataset.rarity;
    const image = itemIcon(icon);
    const text = document.createElement('span');
    text.textContent = title;
    const state = document.createElement('small');
    const label = action.textContent!;
    state.textContent = action.disabled && label !== 'Built' && label !== 'Owned' ? label + ' · Unavailable' : label;
    const requirements = row.querySelector('p')?.textContent ?? '';
    setTooltip(button,title,requirements,row.dataset.tipRarity);
    const searchable = [title,requirements,label].join(' ').toLocaleLowerCase();
    button.append(image, text, state);
    return {button, row, title, icon, searchable};
  });
  let selected = options.find(option => option.title === previous);
  function select(option?: typeof options[number]) {
    selected=option;
    if(option)remember(option.title);
    for (const choice of options) {
      choice.button.setAttribute('aria-pressed', String(choice === option));
      choice.row.hidden = choice !== option;
    }
    selectedArt.hidden=!option;
    if(option)selectedArt.src=option.icon;
  }
  for (const option of options) option.button.onclick = () => select(option);
  list.append(...options.map(({button}) => button));
  rows[0].before(catalog);
  for (const note of Array.from(content.querySelectorAll(':scope > p'))) {
    if (catalog.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING) catalog.before(note);
  }
  detail.append(selectedArt, ...rows);
  const search = document.createElement('input');
  search.className='orc-catalog-search';
  search.type='search';
  search.placeholder=kind==='crafting'?'Search recipes':'Search building plans';
  search.setAttribute('aria-label',search.placeholder);
  search.value=query;
  const empty=document.createElement('p');
  empty.className='orc-catalog-empty';
  empty.textContent='No entries match your search.';
  const filter=()=>{
    rememberQuery(search.value);
    const terms=search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const status=content.querySelector<HTMLSelectElement>('.orc-building-filter')?.value??'all';
    for(const option of options)option.button.hidden=!terms.every(term=>option.searchable.includes(term))||
      (status!=='all'&&!option.row.dataset.buildingStatus?.split(' ').includes(status));
    const first=options.find(option=>!option.button.hidden);
    empty.hidden=!!first;
    select(selected&&!selected.button.hidden?selected:first);
  };
  search.oninput=filter;
  content.querySelector('.orc-building-filter')?.addEventListener('change',filter);
  catalog.append(search,list,detail,empty);
  filter();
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
      const art = action.querySelector<HTMLElement>('.orc-row-art')?.cloneNode() as HTMLElement | undefined;
      art?.classList.remove('orc-row-art');
      if (action.dataset.rarity) card.dataset.rarity = action.dataset.rarity;
      heading.append(art ?? illustration(icon), document.createTextNode(name));
      card.append(heading);
      action.before(card);
      cards.set(name, card);
    }
    const button = action.querySelector('button');
    if (button) button.setAttribute('aria-label', button.textContent + ' · ' + name);
    card.append(action);
  }
}

export function desktopChronicle(content: HTMLElement) {
  const sections = Array.from(content.querySelectorAll<HTMLElement>('[data-layout=chronicle]')).filter(section => {
    section.hidden = !section.querySelector('p');
    return !section.hidden;
  });
  if (!sections.length) return;
  const controls = document.createElement('div');
  controls.className = 'orc-chronicle-controls';
  const tabs = document.createElement('nav');
  tabs.setAttribute('aria-label','Chronicle collections');
  const search = document.createElement('input');
  search.type='search';
  search.placeholder='Search records';
  search.setAttribute('aria-label','Search records');
  const empty = document.createElement('p');
  empty.className='orc-chronicle-empty';
  empty.textContent='No records match your search.';
  const labels = sections.map(section=>section.querySelector('h3')!.textContent!);
  if (!labels.includes(desktopPreferences.chronicleSection)) desktopPreferences.chronicleSection='';
  const buttons = ['',...labels].map(label=>{
    const tab=document.createElement('button');
    tab.type='button';
    tab.textContent=label||'All records';
    tab.onclick=()=>{
      desktopPreferences.chronicleSection=label;
      saveDesktopPreferences();
      filter();
    };
    return {tab,label};
  });
  function filter() {
    const terms=search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    let count=0;
    for (const [i,section] of sections.entries()) {
      const category=labels[i];
      const active=!desktopPreferences.chronicleSection||desktopPreferences.chronicleSection===category;
      let matches=0;
      for(const entry of Array.from(section.querySelectorAll('p'))){
        const text=(category+' '+entry.textContent).toLocaleLowerCase();
        entry.hidden=!terms.every(term=>text.includes(term));
        if(!entry.hidden)matches++;
      }
      section.hidden=!active||!matches;
      if(!section.hidden)count+=matches;
    }
    empty.hidden=count>0;
    for(const {tab,label} of buttons)tab.setAttribute('aria-pressed',String(label===desktopPreferences.chronicleSection));
  }
  search.oninput=filter;
  tabs.append(...buttons.map(({tab})=>tab));
  controls.append(tabs, search, empty);
  sections[0].before(controls);
  filter();
}

export function desktopConfirm(parent: HTMLElement, title: string, message: string, action: string, confirmed: () => void) {
  const dialog = document.createElement('dialog');
  dialog.className = 'orc-dialog';
  dialog.setAttribute('aria-label', title);
  const heading = document.createElement('h2');
  heading.textContent=title;
  const text = document.createElement('p');
  text.textContent=message;
  const controls = document.createElement('form');
  controls.method='dialog';
  controls.className='orc-dialog-controls';
  const cancel = document.createElement('button');
  cancel.value='cancel';
  cancel.textContent='Cancel';
  cancel.autofocus=true;
  const proceed = document.createElement('button');
  proceed.value='confirm';
  proceed.textContent=action;
  controls.append(cancel,proceed);
  dialog.append(heading,text,controls);
  parent.append(dialog);
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(dialog.returnValue==='confirm')confirmed();
  },{once:true});
  dialog.showModal();
}
