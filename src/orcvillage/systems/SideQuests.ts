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
