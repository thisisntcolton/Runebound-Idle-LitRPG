import {ability,abilityIds,damageShare,tacticNames,type AbilityId,type Tactic} from '../data-combat';
import {loadoutLevels} from '../data-armory';
import {enemyEffects} from '../data-effects';
import {weaponIssue,weaponsText} from '../systems/CombatDirector';
import {abilityUse,type CombatKit} from '../systems/CombatLoadout';
import {loadoutsOpen,lockReason,requirements,type CombatProgress,type UnlockFacts} from '../systems/CombatProgress';
import {averageDamage} from '../systems/GearInspection';
import type {Progression} from '../systems/Progression';
import {make} from './GearCard';

const iconFolder=import.meta.env.BASE_URL+'assets/blackroot/beyond/icons/';
function icon(id:AbilityId){
 const holder=make('span','orc-ability-icon'),art=ability(id).icon;holder.setAttribute('aria-hidden','true');
 if(art==='shield'){holder.classList.add('orc-combat-shield-icon');return holder;}
 const image=make('img');image.alt='';image.src=iconFolder+art+'.png';image.loading='lazy';holder.append(image);
 return holder;
}
export interface AbilityBookOptions {
 progress:Progression;state:CombatProgress;kit:CombatKit;facts:UnlockFacts;shield:boolean;
 /** Why nothing can be changed now, such as an enemy close by. */
 held():string|undefined;
 assign(slot:number,id:AbilityId):boolean;swap(index:number):boolean;
}
/** Remembered while the page is open, so closing the book does not lose the place. */
let shown:AbilityId='basic',filter:Tactic|'all'='all';

/** The four slots, the saved loadouts and every technique, known or not. */
export function abilityBook(options:AbilityBookOptions){
 const {progress,state,kit,facts,shield}=options,root=make('div','orc-ability-book');
 const issueOf=(id:AbilityId)=>weaponIssue(id,kit)??(ability(id).shield&&!shield?'Needs a shield.':undefined);
 const button=(label:string,run:()=>void,enabled=true,className='')=>{const element=make('button',className,label);element.type='button';element.disabled=!enabled;element.onclick=run;return element;};

 const loadouts=()=>{
  const bar=make('div','orc-loadout-bar'),open=loadoutsOpen(facts.level);bar.setAttribute('role','group');bar.setAttribute('aria-label','Loadouts');
  loadoutLevels.forEach((level,index)=>{
   const choice=button(index<open?'Loadout '+(index+1):`Loadout ${index+1} · Combat ${level}`,()=>{if(options.swap(index))draw();},index<open&&(index===state.set||!options.held()));
   choice.setAttribute('aria-pressed',String(index===state.set));bar.append(choice);
  });
  return bar;
 };
 const slots=()=>{
  const row=make('div','orc-ability-slots');row.setAttribute('role','group');row.setAttribute('aria-label','Equipped abilities');
  state.slots.forEach((id,index)=>{
   const issue=issueOf(id),slot=button('',()=>{shown=id;filter='all';draw();});
   slot.dataset.bookSlot=String(index+1);slot.classList.toggle('orc-ability-unfit',!!issue);
   slot.append(make('kbd','',String(index+1)),icon(id),make('strong','',ability(id).name),make('small','',issue??''));
   slot.setAttribute('aria-pressed',String(id===shown));row.append(slot);
  });
  return row;
 };
 const facets=(id:AbilityId)=>{
  const entry=ability(id),list:[string,string][]=[],use=abilityUse(progress,kit,id),strikes=entry.timing.strikes??1,fits=!issueOf(id);
  if(entry.projectile)list.push(['Damage',averageDamage(kit,id).toFixed(1)]);
  else if(entry.coefficient)list.push(['Damage',`${Math.round(damageShare(entry)*100)}% of weapon${strikes>1?` × ${strikes} blows`:''}${fits?` (about ${averageDamage(kit,id).toFixed(1)})`:''}`]);
  list.push(['Stamina',entry.kind==='guard'?'2 to raise, then by blow':String(Math.round(use.stamina*10)/10)]);
  if(entry.cooldown)list.push(['Recovery',entry.cooldown/1000+' s']);
  if(entry.timing.windup)list.push(['Windup',(use.timing.windup/1000).toFixed(2)+' s']);
  if(entry.projectile)list.push(['Range',String(entry.projectile.range)]);
  if(entry.targets||entry.arrow?.pierce)list.push(['Enemies',`up to ${kit.style.ranged?(entry.arrow?.pierce??0)+1:entry.targets}`]);
  if(entry.duration)list.push(['Lasts',entry.duration/1000+' s']);
  for(const effect of entry.effects??[]){const rule=enemyEffects[effect.id];list.push([rule.name,`${effect.stacks&&effect.stacks>1?effect.stacks+' stacks, ':''}${(effect.duration??rule.duration)/1000} s`]);}
  if(entry.penetration)list.push(['Armor ignored',String(entry.penetration)]);
  if(entry.arrow?.arrows)list.push(['Ammunition',entry.arrow.arrows+' arrows or bolts']);
  if(entry.projectile)list.push(['Uses',entry.projectile.ammo==='stone'?'1 carried stone':'1 carried wood']);
  list.push(['Weapon',entry.shield?'Any, with a shield':entry.weapons?weaponsText(id):'Any']);
  return list;
 };
 const detail=()=>{
  const id=shown,entry=ability(id),panel=make('section','orc-ability-detail'),head=make('div','orc-ability-head'),words=make('div'),lock=lockReason(id,facts),issue=issueOf(id),held=options.held();
  panel.setAttribute('aria-live','polite');panel.dataset.bookDetail=id;
  words.append(make('h3','',entry.name),make('small','',tacticNames[entry.tactic]));head.append(icon(id),words);
  const table=make('dl');for(const [name,value] of facets(id)){const cell=make('div');cell.append(make('dt','',name),make('dd','',value));table.append(cell);}
  panel.append(head);
  if(!lock){
   const row=make('div','orc-ability-assign');
   row.append(make('span','',held??'Put in slot'));
   if(!held)state.slots.forEach((now,index)=>{const put=button(String(index+1),()=>{if(options.assign(index,id))draw();},now!==id);put.setAttribute('aria-label',`Put ${entry.name} in slot ${index+1}, now ${ability(now).name}`);put.dataset.assign=String(index+1);row.append(put);});
   panel.append(row);
  }else panel.append(make('p','orc-ability-locked','Not learned yet'));
  panel.append(make('p','',entry.description),table);
  const needs=requirements(id,facts);
  if(needs.length){
   const list=make('ul','orc-ability-needs');
   for(const {text,met,done,needed} of needs)list.append(make('li',met?'orc-met':'orc-unmet',(met?'✓ ':'○ ')+text+(!met&&needed?` ${done}/${needed}`:'')));
   panel.append(list);
  }
  if(issue)panel.append(make('p','orc-gear-clash',issue+' It can be equipped, but not used with what you hold now.'));
  return panel;
 };
 const catalogue=()=>{
  const area=make('div','orc-ability-catalogue'),nav=make('div','orc-ability-filter'),known=abilityIds.filter(id=>!lockReason(id,facts));
  nav.setAttribute('role','group');nav.setAttribute('aria-label','Kinds of ability');
  for(const kind of ['all','light','heavy','ranged','defensive','battlecraft'] as const){const pick=button(kind==='all'?`All ${known.length}/${abilityIds.length}`:tacticNames[kind].replace(' combat',''),()=>{filter=kind;draw();});pick.setAttribute('aria-pressed',String(filter===kind));nav.append(pick);}
  const grid=make('div','orc-ability-grid');
  for(const id of abilityIds){
   if(filter!=='all'&&ability(id).tactic!==filter)continue;
   const locked=!known.includes(id),slot=state.slots.indexOf(id),tile=button('',()=>{shown=id;draw();});
   tile.dataset.ability=id;tile.dataset.state=locked?'locked':issueOf(id)?'unfit':'ready';
   tile.append(icon(id),make('span','',ability(id).name));
   if(slot>=0)tile.append(make('kbd','',String(slot+1)));
   tile.setAttribute('aria-pressed',String(id===shown));tile.setAttribute('aria-label',ability(id).name+(locked?', not learned':'')+(slot>=0?`, in slot ${slot+1}`:''));grid.append(tile);
  }
  area.append(nav,grid);
  return area;
 };
 const draw=()=>{
  // Rebuilding must not lose the keyboard's place or the scroll position.
  const focus=document.activeElement instanceof HTMLElement&&root.contains(document.activeElement)?document.activeElement:undefined;
  const mark=focus&&(['ability','assign','bookSlot'] as const).map(key=>focus.dataset[key]&&`[data-${key.replace(/[A-Z]/g,letter=>'-'+letter.toLowerCase())}="${focus.dataset[key]}"]`).find(Boolean);
  const scroller=root.closest('.orc-management-content'),top=scroller?.scrollTop??0;
  root.replaceChildren(loadouts(),slots(),catalogue(),detail());
  if(scroller)scroller.scrollTop=top;
  if(mark)root.querySelector<HTMLElement>(mark)?.focus({preventScroll:true});
 };
 draw();
 return root;
}
