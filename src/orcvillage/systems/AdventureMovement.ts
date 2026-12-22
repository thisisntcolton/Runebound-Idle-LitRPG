export type Point = {x:number;y:number};
export type MovementBounds = {left:number;right:number;top:number;bottom:number};
export type Facing = 0|1|2|3;
export const walkingSpeed = 112;
export const standardMovementBounds = {left:16,right:344,top:100,bottom:492};

const clamp = (value:number,min:number,max:number) => Math.max(min,Math.min(max,value));

export function movementIntent(x:number,y:number):Point {
 const length=Math.hypot(x,y);
 return length>1?{x:x/length,y:y/length}:{x,y};
}

/** Gruk has four drawn facings. Keep the previous relevant facing around a diagonal. */
export function movementFacing({x,y}:Point,previous:Facing):Facing {
 if(!x&&!y)return previous;
 const horizontal=x<0?1:2,vertical=y<0?3:0;
 if(x&&y&&Math.abs(Math.abs(x)-Math.abs(y))<.12&&(previous===horizontal||previous===vertical))return previous;
 return Math.abs(x)>Math.abs(y)?horizontal:vertical;
}

/** Point collision uses existing map predicates and bounded steps even at boosted speeds. */
export function walkPosition(
 {x,y}:Point, intent:Point, milliseconds:number, bounds:MovementBounds,
 blocked:(x:number,y:number)=>boolean, speedMultiplier=1,
):Point {
 const distance=clamp(milliseconds,0,50)*walkingSpeed*speedMultiplier/1000;
 if((!intent.x&&!intent.y)||distance<=0)return {x,y};
 const count=Math.max(1,Math.ceil(distance/3));
 const dx=intent.x*distance/count,dy=intent.y*distance/count;
 for(let i=0;i<count;i++){
  const nextX=clamp(x+dx,bounds.left,bounds.right);
  if(nextX!==x&&!blocked(nextX,y))x=nextX;
  const nextY=clamp(y+dy,bounds.top,bounds.bottom);
  if(nextY!==y&&!blocked(x,nextY))y=nextY;
 }
 return {x,y};
}

export function cameraResponse(milliseconds:number,response:number){
 return 1-Math.pow(1-response,clamp(milliseconds,0,50)/(1000/60));
}

export type CameraZoom = 'wide'|'standard'|'close';
export function adventureZoom(pane:Point,world:Point,interior:boolean,preference:CameraZoom){
 if(interior)return Math.min(pane.x/350,pane.y/360);
 const base=Math.max(pane.x/(world.x>360?540:360),pane.y/445);
 const factor=preference==='wide'?.85:preference==='close'?1.18:1;
 return Math.max(base*factor,pane.x/world.x,pane.y/world.y);
}

export function canopyCovers(player:Point,trunk:Point,width:number,height:number){
 const distance=trunk.y-player.y;
 return distance>7&&distance<height*.74&&Math.abs(trunk.x-player.x)<width*.33;
}

export function actorDepth(feetY:number,interior:boolean){
 return interior?2000+feetY/1000:feetY;
}
