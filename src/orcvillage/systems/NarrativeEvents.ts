export type NarrativeEvent = 'campfire'|'hut'|'fish-caught'|'riverhaven-arrival'|'merchant-transaction'|'urga-recruited'|'hall-built'|'population'|'rabbit-king-victory'|'rabbit-king-defeat';
export interface Reaction {id:string; event:NarrativeEvent; text:string; priority:number; once:boolean; cooldownMs:number}
export interface ReactionState {occurrences:Record<string,number>; lastShown:Record<string,number>}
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
