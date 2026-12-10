import {frontierContracts} from '../data-frontier';
export interface SideQuestDefinition {id:string; objectives:{id:string; event:string; target:number}[]}
export interface SideQuestProgress {status:'active'|'complete'|'claimed'; counts:Record<string,number>}
export type SideQuestState = Record<string,SideQuestProgress>;
const idOk=(v:string)=>typeof v==='string'&&/^[a-zA-Z0-9._:-]{1,100}$/.test(v);
export function validateSideQuests(defs:SideQuestDefinition[]):string[]{
 const errors:string[]=[],ids=new Set<string>();
 for(const d of defs){if(!idOk(d.id)||ids.has(d.id))errors.push(`Invalid quest ${d.id}`);ids.add(d.id);const objectives=new Set<string>();if(!Array.isArray(d.objectives)||!d.objectives.length){errors.push(`${d.id}: no objectives`);continue;}for(const o of d.objectives){if(!idOk(o.id)||objectives.has(o.id)||!idOk(o.event)||!Number.isSafeInteger(o.target)||o.target<1)errors.push(`${d.id}: invalid objective ${o.id}`);objectives.add(o.id);}}
 return errors;
}
export function acceptSideQuest(state:SideQuestState,def:SideQuestDefinition):boolean {if(state[def.id]||validateSideQuests([def]).length)return false;state[def.id]={status:'active',counts:Object.fromEntries(def.objectives.map(o=>[o.id,0]))};return true;}
export function recordSideQuestEvent(state:SideQuestState,defs:SideQuestDefinition[],event:string,amount=1){if(!Number.isSafeInteger(amount)||amount<1)return;for(const d of defs){const p=state[d.id];if(!p||p.status!=='active')continue;for(const o of d.objectives)if(o.event===event)p.counts[o.id]=Math.min(o.target,(p.counts[o.id]??0)+amount);if(d.objectives.every(o=>(p.counts[o.id]??0)>=o.target))p.status='complete';}}


/** Explicit mapping of a compatible library draft to existing region-entry gameplay. */
export const sideQuestRegistry:SideQuestDefinition[]=[{id:'quests.004',objectives:[{id:'riverbend',event:'region.5',target:1}]},{id:'quests.006',objectives:[{id:'wood',event:'delivery.wood',target:5}]},{id:'quests.009',objectives:[{id:'relic',event:'inspect.relic',target:1}]},{id:'quests.047',objectives:[{id:'food',event:'delivery.food',target:5}]},{id:'quests.010',objectives:[{id:'supplies',event:'discuss.supplies',target:1}]},{id:'quests.020',objectives:[{id:'invitation',event:'invite.grognar',target:1}]},{id:'quests.025',objectives:[{id:'news',event:'agree.news',target:1}]},{id:'quests.013',objectives:[{id:'species',event:'show.common.fish',target:1}]},{id:'quests.045',objectives:[{id:'memorial',event:'discuss.memorial.grognar',target:1}]},...frontierContracts.map(contract=>({id:contract.id,objectives:[{id:'task',event:contract.event,target:contract.target}]}))];
export function restoreSideQuests(raw:unknown):SideQuestState {
 const result:SideQuestState={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return result;
 for(const def of sideQuestRegistry){const p=(raw as Record<string,SideQuestProgress>)[def.id];if(!p||!['active','complete','claimed'].includes(p.status)||!p.counts||typeof p.counts!=='object')continue;const counts:Record<string,number>={};for(const o of def.objectives){const n=p.counts[o.id];counts[o.id]=Number.isSafeInteger(n)&&n>=0?Math.min(n,o.target):0;}const done=def.objectives.every(o=>counts[o.id]>=o.target);if(p.status!=='active'&&!done)continue;result[def.id]={status:p.status==='active'&&done?'complete':p.status,counts};}return result;
}
