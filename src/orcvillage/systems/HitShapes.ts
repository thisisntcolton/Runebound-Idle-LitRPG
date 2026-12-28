import {targetsInArc,type Point} from './CombatResolver';

/**
 * Which enemies one blow reaches. Abilities name a shape; the weapon supplies reach and width where they do not.
 * Every enemy appears at most once in the result, so one blow can never count twice against it.
 */
export type HitShape='single'|'cone'|'sweep'|'circle'|'line';
export interface HitArea {
 shape:HitShape; range:number;
 /** Width in degrees of a cone or sweep, and in pixels of a line. */
 arc?:number; width?:number;
 targets:number;
}
export function enemiesHit<T extends Point>(origin:Point,facing:Point,targets:readonly T[],area:HitArea,first?:T):T[]{
 const unique=[...new Set(targets)],limit=area.shape==='single'?1:Math.max(1,Math.floor(area.targets));
 let within:T[];
 if(area.shape==='line'){
  const length=Math.hypot(facing.x,facing.y)||1,x=facing.x/length,y=facing.y/length,half=(area.width??16)/2;
  within=unique.map(target=>{const dx=target.x-origin.x,dy=target.y-origin.y;return {target,along:dx*x+dy*y,aside:Math.abs(dx*y-dy*x)};})
   .filter(({along,aside})=>along>=0&&along<=area.range&&aside<=half).sort((a,b)=>a.along-b.along).map(({target})=>target);
 }else within=targetsInArc(origin,facing,unique,area.range,area.shape==='circle'?360:area.arc??90,32);
 // The blow belongs to the enemy being fought. Anyone else is only caught by what is left of it.
 return [...within.filter(target=>target===first),...within.filter(target=>target!==first)].slice(0,limit);
}
