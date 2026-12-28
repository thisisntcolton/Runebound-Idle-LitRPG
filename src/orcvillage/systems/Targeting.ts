import type {Point} from './CombatResolver';

export const angleBetween=(a:Point,b:Point)=>{
 const lengths=Math.hypot(a.x,a.y)*Math.hypot(b.x,b.y);
 return lengths?Math.acos(Math.min(1,Math.max(-1,(a.x*b.x+a.y*b.y)/lengths)))*180/Math.PI:0;
};
/** Whether something at `from` is within an arc centred on the facing. Touching counts as in front. */
export function inFront(origin:Point,facing:Point,from:Point,arc:number){
 const towards={x:from.x-origin.x,y:from.y-origin.y};
 return Math.hypot(towards.x,towards.y)<1||angleBetween(facing,towards)<=arc/2;
}
/**
 * The enemy a player most likely means: near and ahead. One behind is only taken when it is close, and
 * nothing outside the range is ever taken, so a press never turns Gruk towards a distant stranger.
 */
export function chooseTarget<T extends Point>(origin:Point,facing:Point,targets:readonly T[],range:number,preferred?:T):T|undefined{
 const distance=(target:T)=>Math.hypot(target.x-origin.x,target.y-origin.y);
 if(preferred&&targets.includes(preferred)&&distance(preferred)<=range)return preferred;
 let best:T|undefined,score=Infinity;
 for(const target of targets){
  const away=distance(target);
  if(away>range)continue;
  const turn=away<1?0:angleBetween(facing,{x:target.x-origin.x,y:target.y-origin.y});
  if(turn>100&&away>70)continue;
  const next=away*(1+turn/120);
  if(next<score){score=next;best=target;}
 }
 return best;
}
/** Turns a facing towards a direction by at most `degrees`. */
export function turnTowards(facing:Point,towards:Point,degrees:number):Point{
 const turn=angleBetween(facing,towards),length=Math.hypot(towards.x,towards.y);
 if(!length)return facing;
 if(turn<=degrees)return {x:towards.x/length,y:towards.y/length};
 const side=facing.x*towards.y-facing.y*towards.x<0?-1:1,angle=Math.atan2(facing.y,facing.x)+side*degrees*Math.PI/180;
 return {x:Math.cos(angle),y:Math.sin(angle)};
}
