export type RaidPhase='inactive'|'eligible'|'warning'|'active'|'resolved'|'cooldown';
export type RaidOutcome='victory'|'defeat'|'retreat';
export type RaidPoint={x:number;y:number};
export type Raider=RaidPoint & {id:number;hp:number;strikeMs:number;winding?:boolean};

export const raidRules={
 preparationMs:60_000,lookoutMs:30_000,activeMs:165_000,cooldownMs:30*60_000,
 maxAttackers:3,hall:1,rewardWood:20,defeatWood:10,
 rally:{x:360,y:228},
 approaches:[
  {x:360,y:96},{x:343,y:96},{x:377,y:96}
 ]
} as const;

export type RaidState={
 version:1;phase:RaidPhase;serial:number;wins:number;tier:1|2;remaining:number;
 attackers:Raider[];outcome?:RaidOutcome;
};

const phases:readonly RaidPhase[]=['inactive','eligible','warning','active','resolved','cooldown'];
const outcomes:readonly RaidOutcome[]=['victory','defeat','retreat'];
function bounded(value:unknown,max:number){
 return typeof value==='number'&&Number.isFinite(value)?Math.min(max,Math.max(0,value)):0;
}

export function restoreRaid(value:unknown):RaidState{
 const saved=value as Partial<RaidState>|undefined;
 const base:RaidState={version:1,phase:'inactive',serial:0,wins:0,tier:1,remaining:0,attackers:[]};
 if(saved?.version!==1||!saved.phase||!phases.includes(saved.phase))return base;
 const tier=saved.tier===2?2:1;
 const serial=Math.floor(bounded(saved.serial,Number.MAX_SAFE_INTEGER-1));
 const wins=Math.floor(bounded(saved.wins,serial));
 const outcome=saved.outcome&&outcomes.includes(saved.outcome)?saved.outcome:undefined;
 const phase=saved.phase;
 const maxTime=phase==='active'?raidRules.activeMs:phase==='warning'?raidRules.preparationMs+raidRules.lookoutMs:phase==='cooldown'?raidRules.cooldownMs:0;
 const expected=tier+1;
 const attackers=Array.isArray(saved.attackers)?raidRules.approaches.slice(0,expected).flatMap((_,id)=>{
  const entry=saved.attackers!.find(a=>a?.id===id);
  return entry&&entry.x>=16&&entry.x<=704&&entry.y>=96&&entry.y<=938?
   [{id,x:entry.x,y:entry.y,hp:bounded(entry.hp,raidHitPoints(tier)),strikeMs:bounded(entry.strikeMs,3000),winding:entry.winding===true}]:[];
 }):[];
 if((phase==='warning'||phase==='active')&&(!serial||attackers.length!==expected))return {...base,serial,wins};
 if((phase==='resolved'||phase==='cooldown')&&(!serial||!outcome))return {...base,serial,wins};
 return {version:1,phase,serial,wins,tier,remaining:bounded(saved.remaining,maxTime),attackers,outcome};
}

export function raidHitPoints(tier:1|2){return tier===1?42:58;}

export function raidEligible(hated:boolean,hall:number,urga:boolean){
 return hated&&hall>=raidRules.hall&&urga;
}

export function resolveRaid(state:RaidState,outcome:RaidOutcome){
 if(state.phase!=='active')return;
 state.phase='resolved';state.outcome=outcome;state.remaining=0;
}

export function settleRaid(state:RaidState):RaidState|undefined{
 if(state.phase!=='resolved'||!state.outcome)return;
 return {...state,phase:'cooldown',remaining:raidRules.cooldownMs,attackers:[],
  wins:state.wins+Number(state.outcome==='victory')};
}

export function tickRaid(state:RaidState,delta:number,eligible:boolean,atVillage:boolean,
 approaches:readonly RaidPoint[],lookout:boolean){
 const elapsed=bounded(delta,1000);
 if(!elapsed)return;
 switch(state.phase){
  case 'inactive':
   if(eligible)state.phase='eligible';
   break;
  case 'eligible':{
   if(!eligible){state.phase='inactive';break;}
   const tier=state.wins>=2?2:1;
   if(approaches.length<tier+1)break;
   state.phase='warning';state.serial++;state.tier=tier;state.outcome=undefined;
   state.remaining=raidRules.preparationMs+(lookout?raidRules.lookoutMs:0);
   state.attackers=approaches.slice(0,tier+1).map(({x,y},id)=>({id,x,y,hp:raidHitPoints(tier),strikeMs:0}));
   break;
  }
  case 'warning':
   state.remaining=Math.max(0,state.remaining-elapsed);
   if(!state.remaining&&atVillage){state.phase='active';state.remaining=raidRules.activeMs;}
   break;
  case 'active':
   if(state.attackers.every(a=>!a.hp))resolveRaid(state,'victory');
   else if(atVillage){
    state.remaining=Math.max(0,state.remaining-elapsed);
    if(!state.remaining)resolveRaid(state,'retreat');
   }
   break;
  case 'cooldown':
   state.remaining=Math.max(0,state.remaining-elapsed);
   if(!state.remaining)state.phase='inactive';
 }
}
