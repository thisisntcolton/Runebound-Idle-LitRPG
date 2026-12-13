import {diceFaces, icon} from './art.js';

export function animateDice(rolls) {
  if (!rolls.length) return Promise.resolve();
  const dialog = document.createElement('dialog');
  dialog.className = 'ag-dice-overlay ornament';
  const title = document.createElement('h2');
  title.textContent = rolls[0].label || 'Dice roll';
  title.id = 'ag-roll-title';
  dialog.setAttribute('aria-labelledby', title.id);

  const tray = document.createElement('div');
  tray.className = 'ag-roll-tray';
  tray.setAttribute('aria-hidden', 'true');
  const result = document.createElement('p');
  result.setAttribute('aria-live', 'polite');
  result.textContent = 'Rolling…';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Skip animation';
  dialog.append(title, tray, result, button);
  document.body.append(dialog);

  return new Promise(resolve => {
    let revealed = false;
    let timer;
    function reveal() {
      clearTimeout(timer);
      revealed = true;
      tray.classList.remove('is-rolling');
      for (const [index, face] of Array.from(tray.children).entries()) face.querySelector('b').textContent = rolls[index].value;
      result.textContent = rolls.map(roll => `d${roll.sides}: ${roll.value}`).join(' · ');
      button.textContent = 'Continue';
    }
    button.onclick = () => revealed ? dialog.close() : reveal();
    dialog.addEventListener('cancel', event => {
      if (revealed) return;
      event.preventDefault();
      reveal();
    });
    dialog.addEventListener('close', () => {
      clearTimeout(timer);
      dialog.remove();
      resolve();
    }, {once: true});
    for (const {sides} of rolls) {
      const face = document.createElement('span');
      face.className = 'ag-roll-die';
      face.innerHTML = (diceFaces.includes(sides) ? icon('dice/d'+sides) : '') + '<b>–</b><small>d'+sides+'</small>';
      tray.append(face);
    }
    dialog.showModal();
    button.focus();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) reveal();
    else {
      tray.classList.add('is-rolling');
      timer = setTimeout(reveal, 640);
    }
  });
}
