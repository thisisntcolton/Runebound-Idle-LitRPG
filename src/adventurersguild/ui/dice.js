import {dieArt, icon} from './art.js';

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
  const narration = document.createElement('div');
  result.textContent = 'Rolling…';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Skip animation';
  dialog.append(title, tray, result, narration, button);
  document.body.append(dialog);

  return new Promise(resolve => {
    let revealed = false;
    let timer;
    function reveal() {
      clearTimeout(timer);
      revealed = true;
      tray.classList.remove('is-rolling');
      for (const [index, face] of Array.from(tray.children).entries()) face.querySelector('b').textContent = rolls[index].value;
      result.textContent = rolls.map(({sides,value}) => {
        if (sides !== 100) return `d${sides}: ${value}`;
        const tens = String(Math.floor((value % 100) / 10) * 10).padStart(2, '0');
        return `d100: ${value} (percentile faces ${tens} and ${value % 10})`;
      }).join(' · ');
      for(const receipt of rolls.flatMap(roll=>roll.narration||[])){
        const line=document.createElement('p');
        line.textContent=receipt.text;
        narration.append(line);
      }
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
      const illustration = dieArt(sides);
      face.innerHTML = (illustration ? icon(illustration, 'illustrated-die') : '') + '<b>–</b><small>d'+sides+'</small>';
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
