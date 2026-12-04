export function setTooltip(anchor: HTMLElement, title: string, detail = '', rarity = '') {
  if (anchor.dataset.tip !== title) anchor.dataset.tip = title;
  if (anchor.dataset.tipDetail !== detail) anchor.dataset.tipDetail = detail;
  if (anchor.dataset.tipRarity !== rarity) anchor.dataset.tipRarity = rarity;
}

export function installDesktopTooltip() {
  const tip = document.createElement('div');
  tip.id = 'orc-desktop-tooltip';
  tip.className = 'orc-desktop-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  const heading = document.createElement('strong');
  const rarity = document.createElement('small');
  const text = document.createElement('p');
  tip.append(heading, rarity, text);
  document.body.append(tip);

  let anchor: HTMLElement | null = null;
  let timer = 0;
  let frame = 0;
  let previousDescription: string | null = null;
  const hide = () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    timer = frame = 0;
    if (anchor?.getAttribute('aria-describedby') === tip.id) {
      if (previousDescription) anchor.setAttribute('aria-describedby', previousDescription);
      else anchor.removeAttribute('aria-describedby');
    }
    anchor = null;
    tip.hidden = true;
  };
  const position = () => {
    if (!anchor?.isConnected || !anchor.getClientRects().length || anchor.closest('[inert]') || document.body.classList.contains('orc-mobile')) {
      hide();
      return;
    }
    const view = window.visualViewport;
    const left = (view?.offsetLeft ?? 0) + 8;
    const top = (view?.offsetTop ?? 0) + 8;
    const right = left + (view?.width ?? innerWidth) - 16;
    const bottom = top + (view?.height ?? innerHeight) - 16;
    const rect = anchor.getBoundingClientRect();
    if (rect.bottom < top || rect.top > bottom || rect.right < left || rect.left > right) {
      hide();
      return;
    }
    tip.style.maxWidth = `min(33ch, ${Math.max(1,right-left)}px)`;
    tip.style.maxHeight = `min(50dvh, ${Math.max(1,bottom-top)}px)`;
    const {width, height} = tip.getBoundingClientRect();
    tip.style.left = Math.max(left, Math.min(right - width, rect.left + (rect.width - width) / 2)) + 'px';
    const y = rect.bottom + 9 + height <= bottom ? rect.bottom + 9 : rect.top - 9 - height;
    tip.style.top = Math.max(top, Math.min(bottom - height, y)) + 'px';
    frame = requestAnimationFrame(position);
  };
  const show = (delay: number) => (event: Event) => {
    if (document.body.classList.contains('orc-mobile') || !(event.target instanceof Element)) return;
    if (event instanceof PointerEvent && event.pointerType === 'touch') return;
    const next = event.target.closest<HTMLElement>('[data-tip]');
    if (next === anchor) return;
    hide();
    if (!next) return;
    anchor = next;
    timer = window.setTimeout(() => {
      heading.textContent = next.dataset.tip!;
      text.textContent = next.dataset.tipDetail ?? '';
      rarity.textContent = next.dataset.tipRarity ?? '';
      tip.dataset.rarity = rarity.textContent.toLowerCase();
      text.hidden = !text.textContent;
      rarity.hidden = !rarity.textContent;
      tip.hidden = false;
      if (event.type === 'focusin') {
        previousDescription = next.getAttribute('aria-describedby');
        next.setAttribute('aria-describedby', tip.id);
      }
      position();
    }, delay);
  };
  const leave = (event: FocusEvent | PointerEvent) => {
    if (event.type === 'pointerout' && anchor === document.activeElement) return;
    if (!(event.relatedTarget instanceof Node) || !anchor?.contains(event.relatedTarget)) hide();
  };
  const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') hide(); };
  const pointer = show(260);
  const focus = show(100);
  document.addEventListener('pointerover', pointer);
  document.addEventListener('pointerout', leave);
  document.addEventListener('focusin', focus);
  document.addEventListener('focusout', leave);
  document.addEventListener('pointerdown', hide, true);
  window.addEventListener('keydown', escape, true);
  window.addEventListener('orc-layout-change', hide);
  return () => {
    hide();
    tip.remove();
    document.removeEventListener('pointerover', pointer);
    document.removeEventListener('pointerout', leave);
    document.removeEventListener('focusin', focus);
    document.removeEventListener('focusout', leave);
    document.removeEventListener('pointerdown', hide, true);
    window.removeEventListener('keydown', escape, true);
    window.removeEventListener('orc-layout-change', hide);
  };
}
