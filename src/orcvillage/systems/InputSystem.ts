import type { Shortcut } from '../ui/DesktopPreferences';

interface InputOptions {
 blocked: () => boolean;
 menu: () => boolean;
 act: () => void;
 release: () => void;
 close: () => void;
 open: () => void;
 eat: () => void;
 desktopShortcuts?: Record<Shortcut, string>;
 navigate?: (shortcut: Shortcut) => void;
}

const defaultKeys: Record<string, Shortcut> = {Space: 'interact', KeyE: 'camp', KeyF: 'eat'};

/** One owner for gameplay keyboard commands. */
export function installGameInput(options: InputOptions): () => void {
 let interactionKey: string | undefined;
 const release = () => { interactionKey = undefined; options.release(); };
 const down = (event: KeyboardEvent) => {
  if (document.documentElement.dataset.orcEditing === 'true' || document.querySelector('dialog[open]') || options.blocked()) return;
  const desktop = !document.body.classList.contains('orc-mobile');
  const settings = document.querySelector<HTMLDetailsElement>('.orc-settings[open]');
  const target = event.target instanceof HTMLElement ? event.target : undefined;
  if (event.code === 'Escape') {
   event.preventDefault();
   event.stopImmediatePropagation();
   if (event.repeat) return;
   release();
   if (options.menu()) options.close();
   else if (desktop && settings) settings.open = false;
   else if (!desktop) document.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(details => details.open = false);
   return;
  }
  if (settings && desktop || target?.matches('input,textarea,select') || target?.isContentEditable ||
      event.altKey || event.ctrlKey || event.metaKey) return;
  if (options.menu() || desktop && event.code === 'Space' && target?.closest('button, a, summary')) return;
  const shortcut = desktop && options.desktopShortcuts
   ? (Object.keys(options.desktopShortcuts) as Shortcut[]).find(id => options.desktopShortcuts![id] === event.code)
   : defaultKeys[event.code];
  if (!shortcut) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.repeat) return;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  if (shortcut === 'interact') {
   interactionKey = event.code;
   options.act();
  } else if (shortcut === 'camp') options.open();
  else if (shortcut === 'eat') options.eat();
  else options.navigate?.(shortcut);
 };
 const up = (event: KeyboardEvent) => {
  if (event.code === interactionKey || event.code === 'Space' && !interactionKey) release();
 };
 window.addEventListener('keydown', down, true);
 window.addEventListener('keyup', up, true);
 window.addEventListener('blur', release);
 return () => {
  window.removeEventListener('keydown', down, true);
  window.removeEventListener('keyup', up, true);
  window.removeEventListener('blur', release);
 };
}
