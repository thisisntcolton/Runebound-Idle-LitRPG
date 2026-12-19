import type {TransactionEffect} from './NarrativeTransaction';
export type NarrativeEvent = 'campfire'|'hut'|'fish-caught'|'riverhaven-arrival'|'merchant-transaction'|'urga-recruited'|'hall-built'|'population'|'rabbit-king-victory'|'rabbit-king-defeat'|'gather-wood'|'gather-stone'|'gather-iron'|'skill-level'|'region-entered'|'combat-victory'|'building-built'|'recruit'|'day'|'night'|'narrative-progress'|'first-tree'|'gather-food'|'scout-found'|'relic-found'|`milestone.${string}`;
export interface ReactionChoice {id:string; label:string; effects:TransactionEffect[]}
export interface Reaction {choices?:ReactionChoice[]; id:string; event:NarrativeEvent; text:string; priority:number; once:boolean; cooldownMs:number; weight?:number; region?:number; requiresUrga?:boolean; minHuts?:number}
export interface ReactionState {occurrences:Record<string,number>; lastShown:Record<string,number>; pending?:string[]}
const ambientIds=new Set(['gruk.001','gruk.002','gruk.003','gruk.004','gruk.005','gruk.020','gruk.032','gruk.033','gruk.034','gruk.035','gruk.036','gruk.041','gruk.042',
 'factions.discovered','factions.standing','factions.commander','factions.defeat','factions.victory','factions.warning','factions.reinforcements']);
export const isAmbientReaction=(id:string)=>ambientIds.has(id);
const ambientRecentlyShown=(state:ReactionState,now:number)=>
 [...ambientIds].some(candidate=>state.lastShown[candidate]!==undefined&&now-state.lastShown[candidate]<300000);
export function takeAmbientReaction(state:ReactionState,now:number,enabled:boolean){
 const pending=state.pending??=[];
 const id=pending.find(isAmbientReaction);
 if(!id)return;
 state.pending=pending.filter(candidate=>!isAmbientReaction(candidate));
 if(!enabled||ambientRecentlyShown(state,now)||
  (state.lastShown[id]!==undefined&&now-state.lastShown[id]<1800000))return;
 state.occurrences[id]=(state.occurrences[id]??0)+1;
 state.lastShown[id]=now;
 return authoredReactions.find(reaction=>reaction.id===id);
}
/** The queue is transient: only displayed messages receive persistent occurrence records. */
export class NarrativeEventDispatcher {
 private queue:Reaction[]=[];
 constructor(private definitions:Reaction[],private state:ReactionState){}
 dispatch(event:NarrativeEvent,now:number){
  for(const d of this.definitions){
   if(d.event!==event||!d.id||!d.text||!Number.isFinite(d.priority)||!Number.isFinite(d.cooldownMs)||d.cooldownMs<0)continue;
   if((d.once&&(this.state.occurrences[d.id]??0)>0)||this.queue.some(x=>x.id===d.id))continue;
   if(this.state.lastShown[d.id]!==undefined&&now-this.state.lastShown[d.id]<d.cooldownMs)continue;
   this.queue.push(d);
  }
  this.queue.sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
 }
 next(now:number,canShow:boolean):Reaction|undefined{
  if(!canShow)return undefined;
  const next=this.queue.shift();if(!next)return undefined;
  this.state.occurrences[next.id]=(this.state.occurrences[next.id]??0)+1;this.state.lastShown[next.id]=now;return next;
 }
}


/** First-gather reactions use authored text; progress is kept with the game save. */
export const authoredReactions:Reaction[]=[
 {id:'factions.discovered',event:'milestone.faction-discovery',text:'A new banner. Best remember whose colors those are.',priority:1,once:false,cooldownMs:300000},
 {id:'factions.standing',event:'milestone.faction-standing',text:'Word travels faster than I do.',priority:1,once:false,cooldownMs:300000},
 {id:'factions.commander',event:'milestone.faction-commander',text:'That one gives the orders.',priority:1,once:false,cooldownMs:300000},
 {id:'factions.defeat',event:'milestone.faction-commander-defeat',text:'Their commander is down. Some of the garrison may still be standing.',priority:1,once:false,cooldownMs:300000},
 {id:'factions.victory',event:'milestone.faction-victory',text:'The garrison is beaten. Check the stores before leaving.',priority:1,once:false,cooldownMs:300000},
 {id:'factions.warning',event:'milestone.faction-warning',text:'People at Blackroot ought to know I have been making enemies.',priority:1,once:false,cooldownMs:300000},
 {id:'factions.reinforcements',event:'milestone.faction-recovery',text:'Fresh tracks by the banner. The garrison has called in replacements.',priority:1,once:false,cooldownMs:300000},
 {id:"gruk.021",event:"milestone.rare-fish",text:"Agatha will want to see this.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.032",event:"milestone.low-health",text:"Perhaps standing farther away would help.",priority:1,once:false,cooldownMs:300000},
 {id:"gruk.033",event:"milestone.low-hunger",text:"My stomach has called a meeting.",priority:1,once:false,cooldownMs:300000},
 {id:"gruk.034",event:"milestone.low-thirst",text:"Water. Before the next clever idea.",priority:1,once:false,cooldownMs:300000},
 {id:"gruk.035",event:"milestone.low-stamina",text:"Even an axe needs setting down.",priority:1,once:false,cooldownMs:300000},

 {id:"gruk.020",event:"milestone.first-fish",text:"At last, supper that doesn't have legs.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.022",event:"milestone.legendary-fish",text:"I should have brought a witness.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.023",event:"milestone.mythic-fish",text:"Nobody will believe me. Fair enough.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.031",event:"milestone.bandit-victory",text:"There are easier ways to earn a living.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.036",event:"milestone.rest",text:"The village can survive a short nap.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.041",event:"milestone.sale",text:"Honest coin. A familiar feeling.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.042",event:"milestone.purchase",text:"Money is lighter than timber, at least.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.044",event:"milestone.meet-1",text:"The smell alone is unfair.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.045",event:"milestone.meet-3",text:"A smith who cares about edges. Good.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.046",event:"milestone.meet-18",text:"I suspect the fish are afraid of her.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.047",event:"milestone.meet-68",text:"An Orc with flowers. Sensible fellow.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.048",event:"milestone.meet-8",text:"I shall keep the axe off the furniture.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.049",event:"milestone.meet-70",text:"He has perfected the art of not moving.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.061",event:"milestone.relic-inspection",text:"The mark is ours. The rest is a puzzle.",priority:1,once:true,cooldownMs:0},

 {id:"gruk.006",event:"milestone.fire",text:"First light in Blackroot.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.009",event:"milestone.hall",text:"Leave room for everyone.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.010",event:"milestone.chest",text:"A place for things that matter.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.011",event:"milestone.pickaxe",text:"The rocks have had a comfortable life until now.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.012",event:"milestone.farm",text:"Growing supper seems more sensible than chasing it.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.013",event:"milestone.mill",text:"An axe that works while I do something else. Excellent.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.014",event:"milestone.quarry",text:"Someone has finally found a use for all these stones.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.015",event:"milestone.well",text:"Water without a walk. Luxury.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.017",event:"milestone.granary",text:"Tomorrow looks a little less hungry.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.018",event:"milestone.irrigation",text:"Even the plants have a road now.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.019",event:"milestone.pole",text:"A stick with ambitions.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.025",event:"milestone.net",text:"Several fish, one argument.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.026",event:"milestone.rabbit",text:"Small opponent. Large opinion of itself.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.027",event:"milestone.rabbit-king",text:"Let us agree it was a particularly large rabbit.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.028",event:"milestone.rabbit-defeat",text:"This stays between me and the rabbit.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.029",event:"milestone.goblin",text:"Questions first, if they'll allow it.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.030",event:"milestone.goblin-king",text:"A victory is not an explanation.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.037",event:"milestone.death",text:"That was a lesson I would rather not repeat.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.038",event:"milestone.weapon",text:"A tool for an unpleasant sort of work.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.039",event:"milestone.armor",text:"It fits. Breathing remains possible.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.040",event:"milestone.full-leather",text:"I look almost respectable.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.058",event:"milestone.all-regions",text:"A bigger world than I remembered.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.062",event:"milestone.population-5",text:"Five mouths. Five pairs of hands.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.063",event:"milestone.population-10",text:"The yard sounds different now.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.064",event:"milestone.population-15",text:"We need a longer table.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.065",event:"milestone.population-25",text:"I no longer know everyone's favorite soup.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.066",event:"milestone.population-50",text:"Half a hundred reasons to keep the gates sound.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.067",event:"milestone.population-75",text:"Someone has started arguing about street names.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.068",event:"milestone.population-100",text:"A hundred. And room for one more.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.069",event:"milestone.hall-2",text:"The benches are filling.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.070",event:"milestone.hall-3",text:"A hall should be useful before it is impressive.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.071",event:"milestone.hall-4",text:"The beams have stopped looking lonely.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.072",event:"milestone.hall-5",text:"I wish the old builders could see this.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.073",event:"milestone.fortress",text:"Good walls. Better neighbors, I hope.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.075",event:"milestone.campaign-complete",text:"Right. What needs fixing next?",priority:1,once:true,cooldownMs:0},

 {id:"gruk.001",event:"first-tree",text:"Still swings straight. Mostly.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.005",event:"gather-food",text:"Urga would insist I wash it first.",priority:1,once:true,cooldownMs:0,requiresUrga:true},
 {id:"gruk.043",event:"region-entered",text:"Hands, not headbutts. Remember that.",priority:1,once:true,cooldownMs:0,region:9},
 {id:"gruk.059",event:"scout-found",text:"One of ours. Keep looking.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.060",event:"relic-found",text:"Home, at last. Now tell me why you left.",priority:1,once:true,cooldownMs:0},
 {id:"gruk.074",event:"region-entered",text:"There it is. Still standing.",priority:1,once:true,cooldownMs:0,region:4},

 {id:'gruk.002',event:'gather-wood',text:'A pile of possibilities.',priority:1,once:true,cooldownMs:0},
 {id:'gruk.003',event:'gather-stone',text:'Heavy. Reliable. I approve.',priority:1,once:true,cooldownMs:0},
 {id:'gruk.004',event:'gather-iron',text:'Now that is worth carrying.',priority:1,once:true,cooldownMs:0},
 {id:'gruk.007',event:'building-built',text:'The roof is up. The rain may lodge a complaint.',priority:1,once:true,cooldownMs:0,minHuts:1},
 {id:'gruk.008',event:'recruit',text:"Two cups. I'd forgotten to make two.",priority:1,once:true,cooldownMs:0,requiresUrga:true},
 {id:'gruk.054',event:'region-entered',text:'A river is a road that refuses to stay still.',priority:1,once:true,cooldownMs:0,region:5},
 {id:"gruk.050",event:'region-entered',text:"The wind up here has sharp elbows.",priority:1,once:true,cooldownMs:0,region:0},
 {id:"gruk.051",event:'region-entered',text:"These trees were old before our hall was built.",priority:1,once:true,cooldownMs:0,region:1},
 {id:"gruk.052",event:'region-entered',text:"Keep eyes open and conclusions to oneself.",priority:1,once:true,cooldownMs:0,region:2},
 {id:"gruk.053",event:'region-entered',text:"I have learned to distrust peaceful grass.",priority:1,once:true,cooldownMs:0,region:3},
 {id:"gruk.055",event:'region-entered',text:"Listen before stepping.",priority:1,once:true,cooldownMs:0,region:6},
 {id:"gruk.056",event:'region-entered',text:"Someone could live here unseen for weeks.",priority:1,once:true,cooldownMs:0,region:7},
 {id:"gruk.057",event:'region-entered',text:"A poor choice of neighbors.",priority:1,once:true,cooldownMs:0,region:8}
];
export function restoreReactionState(raw:unknown):ReactionState {
 const x=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw as Partial<ReactionState>:{};
 const nums=(v:unknown)=>Object.fromEntries(v&&typeof v==='object'&&!Array.isArray(v)?Object.entries(v).filter(([k,n])=>authoredReactions.some(d=>d.id===k)&&typeof n==='number'&&Number.isSafeInteger(n)&&n>=0):[]);
 const occurrences=nums(x.occurrences),lastShown=nums(x.lastShown);
 const pending=Array.isArray(x.pending)?[...new Set(x.pending.filter((id):id is string=>typeof id==='string'&&authoredReactions.some(d=>d.id===id)&&!(authoredReactions.find(d=>d.id===id)?.once&&occurrences[id])))]:[];
 return {occurrences,lastShown,pending};
}
export interface ReactionContext {region?:number;urga?:boolean;huts?:number}
export function queueReaction(state:ReactionState,event:NarrativeEvent,now:number,context:ReactionContext={},random:()=>number=Math.random){
 const pending=state.pending??=[];
 const eligible=authoredReactions.filter(d=>d.event===event&&!pending.includes(d.id)&&
  !(isAmbientReaction(d.id)&&ambientRecentlyShown(state,now))&&!(d.once&&state.occurrences[d.id])&&
  !(state.lastShown[d.id]!==undefined&&now-state.lastShown[d.id]<Math.max(d.cooldownMs,isAmbientReaction(d.id)?1800000:0))&&
  (d.region===undefined||d.region===context.region)&&(!d.requiresUrga||context.urga===true)&&(d.minHuts===undefined||(context.huts??0)>=d.minHuts)&&Number.isFinite(d.weight??1)&&(d.weight??1)>0);
 if(!eligible.length)return;
 const priority=Math.max(...eligible.map(d=>d.priority));const choices=eligible.filter(d=>d.priority===priority);const total=choices.reduce((n,d)=>n+(d.weight??1),0);let pick=Math.max(0,Math.min(.999999999,random()))*total;for(const d of choices){pick-=d.weight??1;if(pick<0){pending.push(d.id);return;}}
}
