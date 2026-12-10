import { illustration, isMobileLayout } from './DesktopHud';
import { itemIcon } from './ItemIcon';

export interface DesktopNotice {
  title: string;
  detail?: string;
  icon?: string;
  itemArt?: string;
  rarity?: string;
}

export class DesktopFeedback {
  private root = document.createElement('div');
  private timers = new Map<HTMLElement, number>();

  constructor() {
    this.root.className = 'orc-desktop-feedback';
    this.root.setAttribute('role', 'log');
    this.root.setAttribute('aria-label', 'Gameplay updates');
    document.body.append(this.root);
  }

  show({title, detail, icon = 'icon-story.png', itemArt, rarity}: DesktopNotice) {
    if (isMobileLayout()) return;
    if (this.root.lastElementChild?.querySelector('strong')?.textContent === title &&
       this.root.lastElementChild?.querySelector('p')?.textContent === (detail ?? '')) return;
    if (this.timers.size >= 3) this.dismiss(this.timers.keys().next().value!);
    const card = document.createElement('div');
    card.className = 'orc-desktop-toast orc-desktop-frame';
    if (rarity) card.dataset.rarity = rarity.toLowerCase();
    const text = document.createElement('div');
    const heading = document.createElement('strong');
    heading.textContent = title;
    const body = document.createElement('p');
    body.textContent = detail ?? '';
    text.append(heading, body);
    card.append(itemArt ? itemIcon(itemArt) : illustration(icon), text);
    this.root.append(card);
    this.timers.set(card, window.setTimeout(() => this.dismiss(card), 4400));
  }

  private dismiss(card: HTMLElement) {
    clearTimeout(this.timers.get(card));
    this.timers.delete(card);
    card.remove();
  }

  destroy() {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    this.root.remove();
  }
}
