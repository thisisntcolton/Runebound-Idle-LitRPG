import { desktopPreferences, keyLabel, saveDesktopPreferences, type Shortcut } from './DesktopPreferences';
import { setTooltip } from './DesktopTooltip';

const artwork = import.meta.env.BASE_URL + 'assets/blackroot/ui/';

export function uiArt(filename: string) {
  return artwork + filename;
}

export const isMobileLayout = () => document.body.classList.contains('orc-mobile');

export function illustration(filename: string) {
  const image = document.createElement('img');
  image.src = uiArt(filename);
  image.alt = '';
  image.draggable = false;
  return image;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}

const resources = [
  ['Wood', 'icon-wood.png'], ['Stone', 'icon-stone.png'], ['Iron', 'icon-iron.png'],
  ['Food', 'icon-food.png'], ['Gold', 'icon-coin.png'],
] as const;

const meters = [['Health', 'health'], ['Stamina', 'stamina'], ['Hunger', 'hunger'], ['Thirst', 'thirst']] as const;

const destinations = [
  ['inventory', 'Inventory', 'icon-bag.png'],
  ['character', 'Character', 'gruk-portrait.png'],
  ['skills', 'Skills', 'menus/skill-combat.png'],
  ['crafting', 'Crafting', 'icon-craft.png'],
  ['construction', 'Construction', 'icon-build.png'],
  ['village', 'Village', 'icon-tribe.png'],
  ['quests', 'Quests', 'icon-story.png'],
  ['chronicle', 'Chronicle', 'menus/skill-farming.png'],
] as const;

export type DesktopDestination = typeof destinations[number][0];
export type DesktopActions = Record<DesktopDestination | 'eat' | 'drink' | 'rest', () => void>;

export interface DesktopHudState {
  quest: string;
  goals: string;
  food: number;
  water: number;
  gold: number;
  carried: readonly number[];
  stored: readonly number[];
  vitals: readonly number[];
  caps?:readonly number[];
  day: number;
  time: string;
  night: boolean;
  combat: boolean;
  effect: string;
  home: boolean;
  inventoryUnlocked: boolean;
  rest: boolean;
  context: string;
  contextDetail?: string;
  interior?: boolean;
  contextIcon: string;
  fishing: string;
  notice: string;
}

const actionIcons: Record<string, string> = {
  attack: 'icon-attack.png', fish: 'icon-fish.png', mine: 'icon-mine.png',
  chop: 'icon-chop.png', build: 'icon-build.png', harvest: 'icon-food.png',
};

function setText(el: HTMLElement, text: string) {
  if (el.textContent !== text) el.textContent = text;
}

function control(label: string, icon: string, action: () => void, shortcut?: string) {
  const button = element('button', 'orc-desktop-button');
  button.type = 'button';
  button.append(illustration(icon), element('span', '', label));
  if (shortcut) button.append(element('kbd', '', shortcut));
  button.onclick = action;
  return button;
}

export class DesktopHud {
  private root = element('div', 'orc-desktop-hud');
  private amount = resources.map(([label, icon]) => {
    const entry = element('div', 'orc-desktop-resource');
    const count = element('strong', '', '0');
    const delta = element('small', 'orc-resource-change');
    delta.setAttribute('aria-hidden','true');
    entry.tabIndex=0;
    entry.append(illustration(icon), element('span', '', label), count, delta);
    return {entry, count, delta, previous: undefined as number | undefined, animation:undefined as Animation|undefined};
  });
  private vitals = meters.map(([label, id]) => {
    const meter = element('div', 'orc-desktop-meter');
    meter.dataset.vital = id;
    const bar = document.createElement('progress');
    bar.max = 100;
    bar.setAttribute('aria-label', label);
    const value = element('span', '', '0');
    meter.append(element('span', '', label), bar, value);
    return {meter, bar, value};
  });
  private quest = element('details', 'orc-desktop-quest orc-desktop-frame');
  private questTitle = element('strong', '');
  private questGoals = element('p', '');
  private questProgress = element('div', 'orc-desktop-quest-progress');
  private clock = element('span', 'orc-desktop-clock');
  private effects = element('div', 'orc-desktop-effects');
  private prompt = element('div', 'orc-desktop-prompt orc-desktop-frame');
  private promptText = element('span', '');
  private promptDetail = element('small','orc-desktop-prompt-detail');
  private promptKey = element('kbd', '', 'Space');
  private promptIcon = illustration('icon-interact.png');
  private notice = element('div', 'orc-desktop-notice orc-desktop-frame');
  private dock = element('nav', 'orc-desktop-dock orc-desktop-frame');
  private player = element('section', 'orc-desktop-player orc-desktop-frame');
  private supplies: HTMLButtonElement[];
  private buttons: Map<DesktopDestination, HTMLButtonElement>;
  private lastQuest = '';
  private lastNotice = '';

  constructor(actions: DesktopActions) {
    const portrait = control('Gruk', 'gruk-portrait.png', actions.character);
    portrait.classList.add('orc-desktop-portrait');
    setTooltip(portrait,'Gruk','Open character sheet');
    this.player.setAttribute('aria-label', 'Gruk and survival');
    const grid = element('div', 'orc-desktop-vitals');
    grid.append(...this.vitals.map(({meter}) => meter));
    const supplies = element('div', 'orc-desktop-supplies');
    this.supplies = [
      control('Eat', 'icon-eat.png', actions.eat, 'F'),
      control('Drink', 'icon-drink.png', actions.drink),
      control('Rest', 'icon-interact.png', actions.rest),
    ];
    supplies.append(...this.supplies);
    const toggle = element('button', 'orc-survival-toggle');
    toggle.type='button';
    const showSurvival=()=>{
      this.player.classList.toggle('is-collapsed',!desktopPreferences.survivalOpen);
      toggle.textContent=desktopPreferences.survivalOpen?'▴':'▾';
      toggle.setAttribute('aria-label',desktopPreferences.survivalOpen?'Collapse survival panel':'Expand survival panel');
      toggle.setAttribute('aria-expanded',String(desktopPreferences.survivalOpen));
    };
    toggle.onclick=()=>{desktopPreferences.survivalOpen=!desktopPreferences.survivalOpen;saveDesktopPreferences();showSurvival();};
    grid.id='orc-desktop-vitals';
    toggle.setAttribute('aria-controls',grid.id);
    showSurvival();
    this.player.append(portrait, grid, this.effects, supplies, toggle);

    const stock = element('section', 'orc-desktop-stock orc-desktop-frame');
    stock.setAttribute('aria-label', 'Carried resources and gold');
    stock.append(...this.amount.map(({entry}) => entry));

    const summary = element('summary', '');
    summary.append(element('span', '', 'Active quest'), this.questTitle);
    const journal = control('Open journal', 'icon-story.png', actions.quests);
    this.quest.open = desktopPreferences.questOpen;
    this.quest.ontoggle=()=>{desktopPreferences.questOpen=this.quest.open;saveDesktopPreferences();};
    this.quest.append(summary, this.questGoals, this.questProgress, journal);
    const promptCopy=element('div','orc-desktop-prompt-copy');
    promptCopy.append(this.promptText,this.promptDetail);
    this.prompt.append(this.promptIcon, promptCopy, this.promptKey);
    this.notice.setAttribute('role', 'status');
    this.notice.hidden = true;
    this.dock.setAttribute('aria-label', 'Game navigation');
    this.buttons = new Map(destinations.map(([id, label, icon]) => {
      const button = control(label, icon, () => {
        if(button.getAttribute('aria-pressed')==='true'){
          window.dispatchEvent(new Event('orc-dismiss-window'));
          return;
        }
        actions[id]();
      }, ' ');
      button.dataset.destination = id;
      setTooltip(button,label);
      this.dock.append(button);
      return [id, button];
    }));
    this.root.append(this.player, stock, this.quest, this.notice, this.prompt, this.dock);
    document.getElementById('orc-region')?.after(this.clock);
    document.body.append(this.root);
    window.addEventListener('orc-desktop-preferences',this.updateShortcuts);
    this.updateShortcuts();
  }

  private updateShortcuts=()=>{
    const setKey=(key:HTMLElement,shortcut:Shortcut)=>{
      const code=desktopPreferences.shortcuts[shortcut];
      key.hidden=!code;
      key.textContent=code?keyLabel(code):'';
    };
    setKey(this.promptKey,'interact');
    setKey(this.supplies[0].querySelector('kbd')!,'eat');
    for(const [id,button] of this.buttons)setKey(button.querySelector('kbd')!,id==='village'?'camp':id);
  };

  destroy() {
    window.removeEventListener('orc-desktop-preferences',this.updateShortcuts);
    this.root.remove();
    this.clock.remove();
  }

  setDialog(destination?: DesktopDestination | 'other') {
    const opened = destination !== undefined;
    this.root.classList.toggle('has-dialog', opened);
    for(const child of Array.from(this.root.children))if(child instanceof HTMLElement&&child!==this.dock)child.inert=opened;
    for (const [id, button] of this.buttons) {
      button.setAttribute('aria-pressed',String(id===destination));
      button.inert=opened&&id!==destination;
    }
  }

  update(state: DesktopHudState) {
    for (const [i, resource] of this.amount.entries()) {
      const {entry,count,delta}=resource;
      const label = resources[i][0];
      const value = i === 4 ? state.gold : state.carried[i];
      setText(count, value.toLocaleString());
      setTooltip(entry,label,i===4?`Purse: ${value.toLocaleString()} gold`:`Carried ${value.toLocaleString()} · Village stores ${state.stored[i].toLocaleString()}`);
      if(resource.previous!==undefined&&resource.previous!==value&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const change=value-resource.previous;
        resource.animation?.cancel();
        delta.textContent=(change>0?'+':'−')+Math.abs(change).toLocaleString();
        delta.classList.toggle('is-loss',change<0);
        resource.animation=delta.animate([{opacity:1,translate:'0 -3px'},{opacity:1,offset:.55},{opacity:0,translate:'0 4px'}],{duration:1050});
      }
      resource.previous=value;
    }
    for (const [i, {meter, bar, value}] of this.vitals.entries()) {
      const current = Math.ceil(state.vitals[i]);
      const max=state.caps?.[i]??100;
      if(bar.max!==max)bar.max=max;
      if (bar.value !== current) bar.value = current;
      meter.classList.toggle('is-low', current < max*.25);
      setText(value, String(current));
    }
    setText(this.clock, `${state.night ? '☾' : '☀'}  Day ${state.day} · ${state.time}`);
    setText(this.effects, [state.combat && 'In combat', state.effect].filter(Boolean).join(' · '));
    this.effects.hidden = !this.effects.textContent;
    for (const [i, amount] of [state.food, state.water].entries()) {
      setText(this.supplies[i].querySelector('span')!, `${i ? 'Drink' : 'Eat'} ${amount}`);
      this.supplies[i].disabled = !amount || state.combat;
      setTooltip(this.supplies[i],i?'Drink':'Eat',state.combat?'Unavailable during combat':amount?i?'Restore thirst':'Restore hunger and stamina':i?'No carried water':'No carried food');
    }
    this.supplies[2].hidden = !state.rest;
    this.supplies[2].disabled = state.combat;
    for (const id of ['crafting', 'construction', 'village', 'chronicle'] as const) {
      const button = this.buttons.get(id)!;
      button.disabled = !state.home;
      setTooltip(button,button.querySelector('span')!.textContent!,state.home?'Village management':'Available in Blackroot');
    }
    const bag = this.buttons.get('inventory')!;
    bag.disabled = !state.inventoryUnlocked;
    setTooltip(bag,'Inventory',bag.disabled?'Build the wooden chest to unlock inventory':'Browse carried supplies, gear and loot');

    setText(this.questTitle, state.quest);
    if (this.lastQuest !== state.goals) {
      this.lastQuest = state.goals;
      this.questGoals.textContent = state.goals;
      this.questProgress.replaceChildren();
      for (const match of state.goals.matchAll(/(\d+)\s*\/\s*([1-9]\d*)/g)) {
        const bar = document.createElement('progress');
        bar.max = Number(match[2]);
        bar.value = Number(match[1]);
        bar.setAttribute('aria-label', `Objective progress ${match[0]}`);
        this.questProgress.append(bar);
      }
    }
    this.prompt.hidden = !state.fishing && state.context === '—';
    this.prompt.toggleAttribute('data-interior',!!state.interior);
    this.prompt.toggleAttribute('data-combat-action',!state.fishing && state.context === 'ATTACK');
    this.promptKey.hidden = !!state.fishing || !desktopPreferences.shortcuts.interact;
    const icon = uiArt(actionIcons[state.contextIcon] ?? 'icon-interact.png');
    if (this.promptIcon.getAttribute('src') !== icon) this.promptIcon.src = icon;
    setText(this.promptText, state.fishing || state.context);
    const detail=state.fishing?'':state.contextDetail??'';
    setText(this.promptDetail,detail);
    this.promptDetail.hidden=!detail;
    if (state.notice !== this.lastNotice) {
      this.lastNotice = state.notice;
      this.notice.hidden = !state.notice;
      this.notice.textContent = state.notice;
    }
  }
}
