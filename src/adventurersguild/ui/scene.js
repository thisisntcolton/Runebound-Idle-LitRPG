import {checkName} from '../core/checks.js';
import {art, icon, choiceArt, locationArt, npcPortrait} from './art.js';

export function storyIllustration(id) {
  const location = locationArt(id);
  if (!location) return '';
  const panorama = location === 'scenes/forest-road-large';
  return `<div class="ag-scene-art ${panorama ? 'wide-art' : 'vignette'}">
    <img src="${art(location)}" alt="" decoding="async" ${panorama ? 'width="666" height="279"' : ''}>
  </div>`;
}

export function storyText(id, text, escape, opening = false) {
  const portrait = npcPortrait(id);
  const paragraphs = text.split(/\n\s*\n/).map(part => `<p>${escape(part).replaceAll('\n','<br>')}</p>`).join('');
  return `<div class="ag-prose ${opening && !portrait ? 'drop-cap' : ''}">${portrait
    ? `<figure class="ag-npc"><img src="${art('npcs/'+portrait[0])}" width="88" height="107" loading="lazy" alt=""><figcaption>${escape(portrait[1])}</figcaption></figure>` : ''}${paragraphs}</div>`;
}

export function choiceView(choice, index, heroes, {escape, bonus, apprentice}) {
  const check = checkName(choice);
  const candidates = heroes.filter(hero=>hero.hp>0&&(!choice.requiresClass||choice.requiresClass===hero.type));
  if (apprentice && check) candidates.sort((a,b)=>bonus(b,choice)-bonus(a,choice));
  const label = check ? check + (choice.save !== undefined ? ' save' : ' check') : choice.foes ? 'Combat' : '';
  return `<div class="ag-decision">
    <button class="ag-choice" data-action="choice:${index}">${icon(choiceArt(choice))}
      <span>${escape(choice.text)}</span>${label?`<small>${escape(label)}</small>`:''}<span class="choice-arrow" aria-hidden="true">›</span>
    </button>
    ${check ? `<label class="check-picker"><span>Roll with</span><select id="check-${index}" aria-label="${escape(label)} adventurer">${candidates.map(hero=>{
      const modifier = bonus(hero,choice);
      return `<option value="${hero.id}">${escape(hero.name)} (${modifier<0?'':'+'}${modifier})</option>`;
    }).join('')}</select>${choice.edge ? `<span>${escape(choice.edge)}</span>` : ''}</label>` : ''}
  </div>`;
}
