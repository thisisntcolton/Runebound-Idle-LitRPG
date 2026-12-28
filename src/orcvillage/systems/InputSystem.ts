import type { Shortcut } from '../ui/DesktopPreferences';

interface InputOptions {
 gameplayFocus: () => void;
 blocked: () => boolean;
 menu: () => boolean;
 menuSurface: () => HTMLElement | undefined;
 act: () => void;
 release: (completedPress?:boolean) => void;
 resetMovement: () => void;
 /** Presses and releases an ability slot, counted from 0. */
 combat?: (slot:number,held:boolean) => void;
 close: () => void;
 open: () => void;
 eat: () => void;
 desktopShortcuts?: Record<Shortcut, string>;
 navigate?: (shortcut: Shortcut) => void;
}

const defaultKeys: Record<string, Shortcut> = {Space: 'interact', KeyE: 'camp', KeyF: 'eat',
 Digit1: 'slot1', Digit2: 'slot2', Digit3: 'slot3', Digit4: 'slot4'};
const slotOf = (shortcut: Shortcut) => /^slot\d$/.test(shortcut) ? Number(shortcut.slice(4))-1 : -1;
const movementKeys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
const controlSelector = 'button, a, summary, [role="button"]';
type Surface = 'game' | 'menu' | 'settings' | 'modal' | 'mobile';

/** Routes desktop key strokes by surface and keeps them with their original owner until release. */
export function installGameInput(options: InputOptions) {
 let interactionKey: string | undefined;
 const slotKeys = new Map<string, number>();
 const releaseSlots = () => { for (const slot of slotKeys.values()) options.combat?.(slot, false); slotKeys.clear(); };
 let keyboardNavigation = false;
 let surface: Surface | undefined;
 let menuShell: HTMLElement | undefined;
 let opener: {shortcut: Shortcut; view: string | undefined} | undefined;
 const physicallyDown = new Set<string>();
 const suppressed = new Set<string>();
 const moving = new Set<string>();
 const release = (completedPress=false) => { interactionKey = undefined; options.release(completedPress); };
 const settings = () => document.querySelector<HTMLDetailsElement>('.orc-settings[open]');
 const modal = () => document.documentElement.dataset.orcEditing === 'true' || !!document.querySelector('dialog[open]') || options.blocked();
 const current = (): Surface => document.body.classList.contains('orc-mobile') ? 'mobile' :
  modal() ? 'modal' : options.menu() ? 'menu' : settings() ? 'settings' : 'game';
 const reset = () => { moving.clear(); release(); releaseSlots(); options.resetMovement(); };
 const sync = () => {
  const next = current();
  const shell = next === 'menu' ? options.menuSurface() : undefined;
  if (surface === next && shell === menuShell) return next;
  const previous=surface;
  if (previous !== undefined) {
   for (const code of physicallyDown) suppressed.add(code);
   reset();
  }
  keyboardNavigation = false;
  opener = undefined;
  surface = next;
  menuShell = shell;
  if(next==='game'&&previous&&previous!=='game')options.gameplayFocus();
  return next;
 };
 const consume = (event: KeyboardEvent) => { event.preventDefault(); event.stopImmediatePropagation(); };
 const runShortcut = (shortcut: Shortcut, code: string) => {
  if (shortcut === 'interact') { interactionKey = code; options.act(); }
  else if (shortcut === 'camp') options.open();
  else if (shortcut === 'eat') options.eat();
  else if (slotOf(shortcut) >= 0) { slotKeys.set(code, slotOf(shortcut)); options.combat?.(slotOf(shortcut), true); }
  else options.navigate?.(shortcut);
 };
 const down = (event: KeyboardEvent) => {
  const mode = sync();
  const code = event.code;
  const target = event.target instanceof HTMLElement ? event.target : undefined;
  const editing = target?.matches('input,textarea,select') || target?.isContentEditable;
  const modified = event.altKey || event.ctrlKey || event.metaKey;
  if (mode === 'mobile') {
   if (modal()) return;
   if (code === 'Escape') {
    consume(event);
    if (event.repeat) return;
    release();
    if (options.menu()) options.close();
    else document.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(details => details.open = false);
   } else if (!editing && !modified && !options.menu() && defaultKeys[code]) {
    consume(event);
    if (!event.repeat) {
     if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
     runShortcut(defaultKeys[code], code);
    }
   }
   return;
  }

  physicallyDown.add(code);
  if (suppressed.has(code)) { consume(event); return; }
  if (mode === 'modal') return;
  if (code === 'Tab') {
   if (mode === 'game' && !keyboardNavigation) {
    for (const held of physicallyDown) if (held !== 'Tab') suppressed.add(held);
    reset();
   }
   keyboardNavigation = true;
   return;
  }
  if (code === 'Escape') {
   consume(event);
   if (event.repeat) return;
   reset();
   keyboardNavigation = false;
   if (mode === 'menu') options.close();
   else if (mode === 'settings') settings()!.open = false;
   sync();
   return;
  }
  if (editing || modified) return;
  const shortcut = options.desktopShortcuts
   ? (Object.keys(options.desktopShortcuts) as Shortcut[]).find(id => options.desktopShortcuts![id] === code)
   : defaultKeys[code];
  if (mode !== 'game') {
   if (mode === 'menu' && shortcut && code !== 'Space') {
    const view = menuShell?.dataset.view;
    if (shortcut === view || shortcut === 'camp' && view === 'village' || opener?.shortcut === shortcut && opener.view === view) {
     consume(event);
     if (!event.repeat) { options.close(); sync(); }
    }
   }
   return;
  }
  if(target?.closest('.orc-management, .orc-tools')&&(code==='Space'||code==='Enter')){
   options.gameplayFocus();
   if(code==='Enter'){consume(event);return;}
  }
  if ((code === 'Space' || code === 'Enter') && keyboardNavigation && target?.closest(controlSelector)) return;
  if (code === 'Enter' && target?.closest(controlSelector)) { consume(event); return; }
  if (movementKeys.has(code)) {
   consume(event);
   keyboardNavigation = false;
   if (!event.repeat) moving.add(code);
   return;
  }
  if (!shortcut && code !== 'Space') return;
  consume(event);
  if (!shortcut || event.repeat) return;
  keyboardNavigation = false;
  runShortcut(shortcut, code);
  if (sync() === 'menu') opener = {shortcut, view: menuShell?.dataset.view};
 };
 const up = (event: KeyboardEvent) => {
  sync();
  physicallyDown.delete(event.code);
  moving.delete(event.code);
  const heldInteraction = event.code === interactionKey;
  const slot = slotKeys.get(event.code);
  if ((suppressed.delete(event.code) || heldInteraction || slot !== undefined) && surface !== 'mobile') consume(event);
  if (slot !== undefined) { slotKeys.delete(event.code); options.combat?.(slot, false); }
  if (heldInteraction)release(true);
  else if(surface==='mobile'&&event.code==='Space'&&!interactionKey)release();
 };
 const pointer = () => { keyboardNavigation = false; };
 const clear = () => { physicallyDown.clear(); suppressed.clear(); keyboardNavigation = false; reset(); };
 const visibility = () => { if (document.hidden) clear(); };
 const observe = new MutationObserver(sync);
 observe.observe(document.body, {childList: true});
 observe.observe(document.documentElement, {attributes: true, attributeFilter: ['open','data-orc-editing'], subtree: true});
 window.addEventListener('keydown', down, true);
 window.addEventListener('keyup', up, true);
 window.addEventListener('pointerdown', pointer, true);
 window.addEventListener('blur', clear);
 window.addEventListener('orientationchange', clear);
 window.addEventListener('orc-layout-change', sync);
 document.addEventListener('visibilitychange', visibility);
 const axis = (positive: string, arrow: string) => Number(moving.has(positive) || moving.has(arrow));
 return {
  movement: () => sync() === 'game'
   ? {x: axis('KeyD','ArrowRight')-axis('KeyA','ArrowLeft'), y: axis('KeyS','ArrowDown')-axis('KeyW','ArrowUp')}
   : {x: 0, y: 0},
  dispose: () => {
   observe.disconnect();
   window.removeEventListener('keydown', down, true);
   window.removeEventListener('keyup', up, true);
   window.removeEventListener('pointerdown', pointer, true);
   window.removeEventListener('blur', clear);
   window.removeEventListener('orientationchange', clear);
   window.removeEventListener('orc-layout-change', sync);
   document.removeEventListener('visibilitychange', visibility);
  },
 };
}
