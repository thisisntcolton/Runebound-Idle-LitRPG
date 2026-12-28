import {warGearById} from '../data-combat';
import {frontierGear,frontierItem} from '../data-frontier';
import type {CombatProgress} from './CombatProgress';
import {gear} from './Progression';
import type {Stock} from './Economy';

/** The gathering axe is not an inventory item, so its wear has a name of its own. */
export const AXE='tool.axe';
const byRarity:Readonly<Record<string,number>>={Common:60,Uncommon:75,Rare:90,Epic:110,Legendary:130,Mythical:150};
export const durabilityWarning=.25;
/** A makeshift repair away from a workshop only goes this far. */
export const makeshiftRepair=.5;

const rarityOf=(id:string)=>warGearById.get(id)?.rarity??frontierGear.find(item=>frontierItem(item.id)===id)?.rarity;
export const maxDurability=(id:string)=>id===AXE?40:byRarity[rarityOf(id)??'Common']??60;
/** Remaining share, from 1 for undamaged to 0 for broken. */
export const condition=(state:CombatProgress|undefined,id:string)=>1-(state?.wear[id]??0);
export const broken=(state:CombatProgress|undefined,id:string)=>condition(state,id)<=0;

/** Adds wear and reports the moment an item crosses a threshold, once per crossing. */
export function wearItem(state:CombatProgress,id:string,points:number):'worn'|'broken'|undefined{
 const before=condition(state,id);
 if(before<=0||!(points>0))return;
 const left=Math.max(0,before-points/maxDurability(id));
 // Rounding keeps the save short and stops a sliver from floating-point error surviving.
 state.wear[id]=Math.min(1,Math.round((1-left)*10000)/10000);
 if(state.wear[id]>=1)return 'broken';
 if(before>durabilityWarning&&left<=durabilityWarning)return 'worn';
}

export interface RepairOffer {cost:Partial<Stock>;to:number;full:boolean}
/**
 * What a repair costs now. With a workshop everything is restored. Without one, an item can only be patched
 * up to half with wood. The gathering axe can always be restored for nothing if the wood is not there, because
 * wood cannot be gathered without it.
 */
export function repairOffer(state:CombatProgress,id:string,workshop:boolean,wood:number):RepairOffer|undefined{
 const left=condition(state,id);
 if(left>=1)return;
 const item=gear.find(entry=>entry.id===id),iron=item?.iron??0;
 if(id===AXE){const price=Math.ceil((1-left)*5);return {cost:{wood:wood>=price?price:0},to:1,full:true};}
 const full=workshop||!iron&&!('dropOnly' in (item??{}));
 const to=full?1:makeshiftRepair;
 if(left>=to)return;
 const share=to-left;
 const cost:Partial<Stock>={wood:Math.max(1,Math.ceil(share*Math.max(4,(item?.wood??0)*.12)))};
 if(full&&iron)cost.iron=Math.max(1,Math.ceil(share*iron*.12));
 return {cost,to,full};
}
export function repairItem(state:CombatProgress,id:string,offer:RepairOffer){
 if(offer.to>=1)delete state.wear[id];else state.wear[id]=Math.min(state.wear[id]??0,1-offer.to);
}
