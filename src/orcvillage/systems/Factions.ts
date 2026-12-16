export const factions={
 goblins:{name:'Goblin clans',maximum:1000,thresholds:[
  {min:0,label:'Neutral'},{min:100,label:'Unfriendly'},{min:250,label:'Hostile'},{min:500,label:'Hated'}
 ],actions:{
  scout:{weight:55,label:'Defeated a goblin scout'},
  warrior:{weight:75,label:'Defeated a goblin warrior'},
  berserker:{weight:90,label:'Defeated a goblin berserker'},
  king:{weight:175,label:'Defeated the Goblin King'},
  defense:{weight:25,label:'Repelled a goblin raid'}
 }}
} as const;

export type FactionId=keyof typeof factions;
type Action<F extends FactionId>=keyof (typeof factions)[F]['actions'] & string;
type RecordState={hostility:number;counts:Record<string,number>;recent:string[]};
export type FactionState={version:1;records:Partial<Record<FactionId,RecordState>>};

function readRecord(state:FactionState,id:FactionId):RecordState{
 return state.records[id]??{hostility:0,counts:{},recent:[]};
}

export function factionStanding(state:FactionState,id:FactionId){
 const definition=factions[id],record=readRecord(state,id);
 const current=definition.thresholds.filter(t=>t.min<=record.hostility).at(-1)!;
 return {...record,current,next:definition.thresholds.find(t=>t.min>record.hostility)};
}

export function addFactionAction<F extends FactionId>(state:FactionState,id:F,action:Action<F>){
 const definition=factions[id],rule=(definition.actions as Record<string,{weight:number;label:string}>)[action];
 if(!rule)return false;
 const previous=factionStanding(state,id);
 state.records[id]={
  hostility:Math.min(definition.maximum,previous.hostility+rule.weight),
  counts:{...previous.counts,[action]:Math.min(Number.MAX_SAFE_INTEGER,(previous.counts[action]??0)+1)},
  recent:[...previous.recent,action].slice(-6)
 };
 return factionStanding(state,id).current.min!==previous.current.min;
}

export function restoreFactions(value:unknown):FactionState{
 const result:FactionState={version:1,records:{}};
 const saved=value as FactionState|undefined;
 if(saved?.version!==1)return result;
 for(const id of Object.keys(factions) as FactionId[]){
  const record=saved.records?.[id],definition=factions[id];
  if(!record)continue;
  const counts:Record<string,number>={};
  for(const action of Object.keys(definition.actions)){
   const count=record.counts?.[action];
   if(Number.isSafeInteger(count)&&count>0)counts[action]=count;
  }
  result.records[id]={
   hostility:Number.isSafeInteger(record.hostility)?Math.min(definition.maximum,Math.max(0,record.hostility)):0,
   counts,
   recent:Array.isArray(record.recent)?record.recent.filter(action=>Object.hasOwn(definition.actions,action)).slice(-6):[]
  };
 }
 return result;
}

export function goblinAction(creature:string):Action<'goblins'>|undefined{
 switch(creature){
  case 'wilds.creature.goblin-scout':return 'scout';
  case 'wilds.creature.goblin-warrior':return 'warrior';
  case 'wilds.creature.goblin-berserker':return 'berserker';
  case 'wilds.creature.goblin-king':return 'king';
 }
}
