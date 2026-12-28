import type {Point} from './CombatResolver';

/** Anything thrown or shot, by either side. Weapons differ only in these numbers and in the payload. */
export interface Projectile<T> {
 x:number;y:number;dx:number;dy:number;speed:number;range:number;radius:number;
 /** Further targets it passes through after the first. */
 pierce:number;
 travelled:number;struck:Set<unknown>;payload:T;
}
export type Shot<T>=Pick<Projectile<T>,'speed'|'range'|'radius'|'pierce'|'payload'>;

export function launch<T>(origin:Point,towards:Point,shot:Shot<T>):Projectile<T>{
 const length=Math.hypot(towards.x,towards.y)||1;
 return {...shot,x:origin.x,y:origin.y,dx:towards.x/length,dy:towards.y/length,travelled:0,struck:new Set()};
}

const stride=5;
/** Moves a projectile in short steps so neither a wall nor a target can be skipped at a low frame rate. */
export function fly<T,Target extends Point>(shot:Projectile<T>,ms:number,targets:readonly Target[],
 blocked:(x:number,y:number)=>boolean):{hits:Target[];done:boolean}{
 const hits:Target[]=[];
 let left=Math.min(Math.max(0,ms)/1000*shot.speed,shot.range-shot.travelled);
 while(left>0){
  const step=Math.min(stride,left);
  left-=step;shot.travelled+=step;
  shot.x+=shot.dx*step;shot.y+=shot.dy*step;
  if(blocked(shot.x,shot.y))return {hits,done:true};
  for(const target of targets){
   if(shot.struck.has(target)||Math.hypot(target.x-shot.x,target.y-shot.y)>shot.radius)continue;
   shot.struck.add(target);hits.push(target);
   if(shot.struck.size>shot.pierce)return {hits,done:true};
  }
 }
 return {hits,done:shot.travelled>=shot.range};
}
