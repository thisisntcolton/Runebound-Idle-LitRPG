/**
 * Small wanderings around a position owned by someone else (a schedule, a post, a market stall).
 * The result is a visual offset only. It never writes back to the simulation that owns the anchor.
 */
export interface Point {x:number;y:number}
export interface RoutineSpec {
 /** Half extents of the area the actor may wander over. Zero keeps the actor on its anchor. */
 range:readonly [number,number];
 /** Shortest and longest stay at one spot, in milliseconds. */
 pause:readonly [number,number];
 /** Centre of the wander relative to the anchor, for people who spread out once they arrive. */
 around?:Point;
 speed:number;
}
const origin:Point={x:0,y:0};
export const stayPut:RoutineSpec={range:[0,0],pause:[2000,4000],speed:46};

export class AmbientRoutine {
 readonly offset:Point={x:0,y:0};
 moving=false;
 private target:Point={x:0,y:0};
 private until=0;
 private seed:number;
 private spec?:RoutineSpec;

 constructor(seed:number){this.seed=(Math.imul(seed|0,2654435761)^0x5bd1e995)>>>0;}

 private random(){
  this.seed=(this.seed+0x6d2b79f5)>>>0;
  let t=this.seed;
  t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);
  return ((t^t>>>14)>>>0)/4294967296;
 }
 /** Drops the wander at once, for scene changes where nobody sees the actor move. */
 reset(){this.offset.x=0;this.offset.y=0;this.target={x:0,y:0};this.until=0;this.moving=false;}

 update(now:number,delta:number,anchor:Point,spec:RoutineSpec,hold:boolean,clear:(from:Point,to:Point)=>boolean){
  const [rangeX,rangeY]=spec.range,confined=rangeX===0&&rangeY===0;
  if(!this.until||spec!==this.spec){
   // New surroundings: drop the old wander and settle in soon after arriving.
   if(this.spec&&this.spec!==spec)this.target={x:0,y:0};
   this.spec=spec;this.until=now+this.random()*Math.min(2500,spec.pause[1]);}
  const centre=spec.around??origin;
  if(confined)this.target={x:0,y:0};
  else if(!hold&&!this.moving&&now>=this.until){
   const next={x:Math.round(centre.x+(this.random()*2-1)*rangeX),y:Math.round(centre.y+(this.random()*2-1)*rangeY)};
   const from={x:anchor.x+this.offset.x,y:anchor.y+this.offset.y};
   if(clear(from,{x:anchor.x+next.x,y:anchor.y+next.y}))this.target=next;
   this.until=now+spec.pause[0]+this.random()*(spec.pause[1]-spec.pause[0]);
  }
  const x=this.target.x-this.offset.x,y=this.target.y-this.offset.y,distance=Math.hypot(x,y);
  if(hold&&!confined||distance<.01){this.moving=false;return this.offset;}
  const step=Math.min(distance,spec.speed*Math.min(delta,100)/1000);
  this.offset.x+=x/distance*step;this.offset.y+=y/distance*step;
  this.moving=distance>step;
  if(!this.moving&&!confined)this.until=now+spec.pause[0]+this.random()*(spec.pause[1]-spec.pause[0]);
  return this.offset;
 }
}
