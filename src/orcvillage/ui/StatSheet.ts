import type {CombatKit} from '../systems/CombatLoadout';
import {combatBalance} from '../systems/CombatResolver';
import {statIds,statRules,statText,type StatId} from '../data-stats';
import {make} from './GearCard';

/** Every statistic with its present value. Opening one shows its formula and where each part comes from. */
export function statSheet(kit:CombatKit,always:readonly StatId[]=['power','haste','critical','criticalDamage','penetration','armor','guard','stability','maxHealth','maxStamina']){
 const root=make('div','orc-stat-sheet');
 for(const group of ['Offence','Defence','Resources','Utility'] as const){
  const ids=statIds.filter(id=>statRules[id].group===group&&(kit.stats[id]||always.includes(id)));
  if(!ids.length)continue;
  const column=make('section');column.append(make('h4','',group));
  for(const id of ids){
   const rule=statRules[id],value=kit.stats[id]??0,box=make('details'),line=make('summary');box.dataset.stat=id;
   line.append(make('span','',rule.name),make('b','',id==='criticalDamage'?'×'+(combatBalance.critMultiplier+value).toFixed(2):id==='critical'?Math.round((combatBalance.crit+value)*1000)/10+'%':statText(id,value)));
   box.append(line,make('p','',rule.text));
   const list=make('ul');
   for(const {stat,value:part,source} of kit.sources)if(stat===id&&part)list.append(make('li','',`${statText(id,part)} ${source}`));
   if(!list.children.length)list.append(make('li','','Nothing adds to this yet.'));
   if(kit.sources.reduce((sum,row)=>row.stat===id?sum+row.value:sum,0)>rule.cap+1e-9)list.append(make('li','','Held at its limit of '+statText(id,rule.cap)));
   box.append(list);column.append(box);
  }
  root.append(column);
 }
 return root;
}
