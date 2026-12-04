/** A transaction is committed by writing the complete candidate save in one storage operation. */
export type NarrativeResource = 'wood' | 'stone' | 'iron' | 'food';
export type TransactionEffect =
 | {kind:'flag'; id:string; value:boolean}
 | {kind:'resource'; resource:NarrativeResource; amount:number}
 | {kind:'currency'; amount:number}
 | {kind:'experience'; skill:string; amount:number}
 | {kind:'relationship'; npc:number; amount:number}
 | {kind:'quest'; id:string; objective:string; amount:number};

export interface TransactionState {
 flags:Record<string,boolean>;
 receipts:Record<string,boolean>;
 gold?:number;
 xp?:Record<string,number>;
 resources:Record<NarrativeResource,number>;
 relationships:Record<string,number>;
 objectives:Record<string,Record<string,number>>;
}

/** Returns the committed snapshot, or null without changing the input on any failure.
 * The caller must persist this snapshot together with all affected game state in one write.
 */
export function commitNarrativeTransaction(current:TransactionState,id:string,effects:TransactionEffect[],persist:(candidate:TransactionState)=>boolean):TransactionState|null {
 if(!/^[a-zA-Z0-9._:-]{1,100}$/.test(id)||current.receipts[id]||!Array.isArray(effects))return null;
 const next:TransactionState={flags:{...current.flags},receipts:{...current.receipts},resources:{...current.resources},gold:current.gold,xp:{...current.xp},relationships:{...current.relationships},objectives:Object.fromEntries(Object.entries(current.objectives).map(([k,v])=>[k,{...v}]))};
 const validId=(v:string)=>typeof v==='string'&&/^[a-zA-Z0-9._:-]{1,100}$/.test(v);
 for(const e of effects){
  if(!e||typeof e!=='object')return null;
  if(e.kind==='flag'){if(!validId(e.id)||typeof e.value!=='boolean')return null;next.flags[e.id]=e.value;}
  else if(e.kind==='resource'){if(!['wood','stone','iron','food'].includes(e.resource)||!Number.isSafeInteger(e.amount)||!Number.isSafeInteger(next.resources[e.resource]))return null;const value=next.resources[e.resource]+e.amount;if(!Number.isSafeInteger(value)||value<0)return null;next.resources[e.resource]=value;}
  else if(e.kind==='currency'){if(!Number.isSafeInteger(e.amount)||!Number.isSafeInteger(next.gold))return null;const value=next.gold!+e.amount;if(!Number.isSafeInteger(value)||value<0)return null;next.gold=value;}
  else if(e.kind==='experience'){if(!next.xp||!Object.hasOwn(next.xp,e.skill)||!Number.isSafeInteger(e.amount)||e.amount<0||!Number.isSafeInteger(next.xp[e.skill]))return null;const value=next.xp[e.skill]+e.amount;if(!Number.isSafeInteger(value)||value>10000000)return null;next.xp[e.skill]=value;}
  else if(e.kind==='relationship'){if(!Number.isSafeInteger(e.npc)||e.npc<1||e.npc>100||!Number.isSafeInteger(e.amount))return null;const value=(next.relationships[String(e.npc)]??0)+e.amount;if(!Number.isSafeInteger(value)||value<0||value>100)return null;next.relationships[String(e.npc)]=value;}
  else if(e.kind==='quest'){if(!validId(e.id)||!validId(e.objective)||!Number.isSafeInteger(e.amount)||e.amount<1||!next.objectives[e.id]||!Object.hasOwn(next.objectives[e.id],e.objective))return null;const value=next.objectives[e.id][e.objective]+e.amount;if(!Number.isSafeInteger(value))return null;next.objectives[e.id][e.objective]=value;}
  else return null;
 }
 next.receipts[id]=true;
 try{return persist(next)?next:null;}catch{return null;}
}


import type {SaveData} from './SaveSystem';
import {skills} from './Progression';
/** Persist a full candidate before exposing it to gameplay. Quest effects remain disabled until a registry is connected. */
export function commitSaveTransaction(current:SaveData,id:string,effects:TransactionEffect[],persist:(candidate:SaveData)=>boolean):SaveData|null {
 try {
  if(!current.wild || !Array.isArray(effects) || effects.some(e=>e.kind==='quest'))return null;
  const candidate:SaveData=JSON.parse(JSON.stringify(current));
  const wild=candidate.wild!;
  const receipts=wild.narrativeReceipts && typeof wild.narrativeReceipts==='object' && !Array.isArray(wild.narrativeReceipts)?wild.narrativeReceipts:{};
  const narrative=wild.narrative;
  if(!narrative || !wild.progression)return null;
  const relationships:Record<string,number>={};
  for(const [npc,record] of Object.entries(wild.npcState?.met??{}))relationships[npc]=record.relationship;
  for(const e of effects)if(e.kind==='relationship' && !Object.hasOwn(relationships,String(e.npc)))return null;
  const xp:Record<string,number>=Object.fromEntries(skills.map(skill=>[skill,wild.progression!.xp[skill]??0]));
  const state:TransactionState={flags:narrative.flags,receipts,resources:candidate.inventory,gold:wild.gold??0,xp,relationships,objectives:{}};
  const result=commitNarrativeTransaction(state,id,effects,()=>true);
  if(!result)return null;
  candidate.inventory=result.resources;wild.gold=result.gold;wild.narrativeReceipts=result.receipts;narrative.flags=result.flags;
  for(const skill of skills)wild.progression.xp[skill]=result.xp![skill];
  for(const [npc,value] of Object.entries(result.relationships))wild.npcState!.met[npc].relationship=value;
  return persist(candidate)?candidate:null;
 } catch{return null;}
}
