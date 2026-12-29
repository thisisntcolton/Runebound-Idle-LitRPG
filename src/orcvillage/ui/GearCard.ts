import type {Change,GearFacts} from '../systems/GearInspection';

const make=<K extends keyof HTMLElementTagNameMap>(tag:K,className='',text='')=>{const element=document.createElement(tag);if(className)element.className=className;if(text)element.textContent=text;return element;};
export {make};
/** The body of an item card: what it is, what it carries and what would change by putting it on. */
export function gearCard(facts:GearFacts,changes:readonly Change[]){
 const card=make('div','orc-gear-card');card.dataset.rarity=facts.rarity.toLowerCase();
 card.append(make('p','orc-gear-tags',[facts.rarity+(facts.rarity!==facts.made?` (made ${facts.made.toLowerCase()})`:''),...facts.tags].join(' · ')));
 for(const line of facts.lines)card.append(make('p','',line));
 if(facts.modifiers.length){
  const list=make('ul');
  for(const {text,worked} of facts.modifiers)list.append(make('li',worked?'orc-gear-worked':'',text));
  card.append(list);
 }
 if(facts.unique){const line=make('p','orc-gear-unique');line.append(make('b','',facts.unique.name+'. '),facts.unique.text);card.append(line);}
 if(facts.suits.length)card.append(make('p','','Suits '+facts.suits.join(', ')));
 if(facts.clashes.length)card.append(make('p','orc-gear-clash','Cannot perform '+facts.clashes.join(', ')+' from your loadout'));
 if(changes.length){
  const box=make('details'),table=make('table');
  const up=changes.filter(change=>change.better).length;
  box.append(make('summary','',`Compared with what you wear: ${up} better, ${changes.length-up} worse`));
  for(const {label,before,after,better} of changes){
   const row=make('tr',better?'orc-better':'orc-worse');
   row.append(make('td','',label),make('td','',before+' → '+after),make('td','',better?'better':'worse'));table.append(row);
  }
  box.append(table);card.append(box);
 }
 return card;
}
