/** Scale radial input smoothly from the dead zone to a maximum magnitude of one. */
export function joystickVector(x:number,y:number,deadZone:number):{x:number;y:number}{
 const distance=Math.hypot(x,y),dead=Math.max(0,Math.min(.4,Number.isFinite(deadZone)?deadZone:.12));
 const magnitude=distance<=dead?0:Math.min(1,(distance-dead)/(1-dead));
 return {x:distance?x/distance*magnitude:0,y:distance?y/distance*magnitude:0};
}
