import {enemyEffects,type EffectId} from '../data-effects';

interface Running {stacks:number;until:number;power:number;next:number;owed:number}
/** The lasting effects on one enemy, on whatever clock its owner uses. */
export class EffectBoard {
 private readonly running=new Map<EffectId,Running>();
 /** `power` multiplies the effect's own magnitude; for bleeding it is the damage it is a share of. */
 apply(id:EffectId,now:number,{stacks=1,power=1,duration=enemyEffects[id].duration}:{stacks?:number;power?:number;duration?:number}={}){
  const rules=enemyEffects[id],old=this.active(id,now)?this.running.get(id):undefined;
  this.running.set(id,{stacks:Math.min(rules.maxStacks,(old?.stacks??0)+Math.max(1,Math.floor(stacks))),power:Math.max(old?.power??0,power),
   until:Math.max(old?.until??0,now+Math.min(duration,rules.duration)),next:old?.next??now+(rules.period??0),owed:old?.owed??0});
 }
 active(id:EffectId,now:number){return (this.running.get(id)?.until??0)>now;}
 stacks(id:EffectId,now:number){return this.active(id,now)?this.running.get(id)!.stacks:0;}
 /** Combined strength of all stacks, or nothing once it has run out. */
 magnitude(id:EffectId,now:number){const entry=this.running.get(id);return entry&&entry.until>now?enemyEffects[id].magnitude*entry.stacks*entry.power:0;}
 /** Extra damage everything it is under lets through. */
 exposed(now:number){let sum=0;for(const id of this.running.keys())sum+=(enemyEffects[id].exposes??0)*this.stacks(id,now);return sum;}
 list(now:number){return [...this.running.keys()].filter(id=>this.active(id,now)).map(id=>({id,stacks:this.stacks(id,now)}));}
 /** Whole points of damage due by now. Parts of a point wait for the next wound, so a weak bleed still counts. */
 due(now:number){
  let damage=0;
  for(const [id,entry] of this.running){
   const {period,magnitude}=enemyEffects[id];
   if(period)while(entry.next<=now&&entry.next<=entry.until){entry.owed+=magnitude*entry.stacks*entry.power*period/1000;entry.next+=period;}
   const whole=Math.floor(entry.owed+1e-9);entry.owed-=whole;damage+=whole;
   if(entry.until<=now)this.running.delete(id);
  }
  return damage;
 }
 clear(){this.running.clear();}
}
export const immuneTo=(id:EffectId,creature:string)=>!!enemyEffects[id].immune?.test(creature);
