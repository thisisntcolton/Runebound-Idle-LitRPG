import {frontierTerrain,frontierRegion,type Footprint} from '../data-frontier';

type Point={x:number;y:number};
type Blocked=((x:number,y:number)=>boolean)&{segmentClear?:(a:Point,b:Point)=>boolean};
type PathBounds={left:number;right:number;top:number;bottom:number};
const limits={left:20,right:340,top:104,bottom:486};
const spacing=8;
const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]] as const;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(n,max));

function subtract(box:Footprint,opening:Footprint):Footprint[]{
 const [x,y,w,h]=box,[ox,oy,ow,oh]=opening;
 const left=Math.max(x,ox),right=Math.min(x+w,ox+ow);
 const top=Math.max(y,oy),bottom=Math.min(y+h,oy+oh);
 if(left>=right||top>=bottom)return [box];
 const pieces:Footprint[]=[[x,y,w,top-y],[x,bottom,w,y+h-bottom],
  [x,top,left-x,bottom-top],[right,top,x+w-right,bottom-top]];
 return pieces.filter(([, ,width,height])=>width>0&&height>0);
}

function buildTerrain(region:number,flies=false):Footprint[]{
 if(region===10&&!flies)return [[160,0,40,238],[160,282,40,340]];
 if(!frontierRegion(region))return [];
 const {walls,water,bridges}=frontierTerrain[region];
 const banks=flies?[]:bridges.reduce((pieces,opening)=>pieces.flatMap(box=>subtract(box,opening)),[...water]);
 return [...walls,...banks];
}

const groundTerrain=new Map([...Object.keys(frontierTerrain).map(Number),10].map(region=>[region,buildTerrain(region)]));
const noObstacles:readonly Footprint[]=[];

// Use the intersection of each axis's parametric interval so a grazing path
// cannot slip between collision samples at the corner of a bridge or wall.
function crosses(a:Point,b:Point,[x,y,w,h]:Footprint,radius:number){
 let start=0,end=1;
 for(const [from,to,min,max] of [[a.x,b.x,x-radius,x+w+radius],[a.y,b.y,y-radius,y+h+radius]]){
  if(from===to){if(from<min||from>max)return false;continue;}
  const first=(min-from)/(to-from),last=(max-from)/(to-from);
  start=Math.max(start,Math.min(first,last));end=Math.min(end,Math.max(first,last));
  if(start>end)return false;
 }
 return true;
}

export function meleeTerrainClear(region:number,a:Point,b:Point){
 return !(groundTerrain.get(region)??noObstacles).some(box=>crosses(a,b,box,0));
}

export function creatureFootprint(region:number,radius:number,flies:boolean,objects:Blocked):Blocked{
 const obstacles=flies?buildTerrain(region,true):groundTerrain.get(region)??noObstacles;
 const outside=(x:number,y:number)=>!Number.isFinite(x)||!Number.isFinite(y)||
  x<limits.left||x>limits.right||y<limits.top||y>limits.bottom;
 const blocked:Blocked=(x,y)=>outside(x,y)||obstacles.some(([left,top,w,h])=>
  x>=left-radius&&x<=left+w+radius&&y>=top-radius&&y<=top+h+radius)||objects(x,y);
 blocked.segmentClear=(a,b)=>!outside(b.x,b.y)&&
  !obstacles.some(box=>crosses(a,b,box,radius))&&sampleClear(a,b,objects);
 return blocked;
}

export function nearestCreatureTile(point:Point,blocked:Blocked,range=72,bounds:PathBounds=limits):Point|undefined{
 if(!Number.isFinite(point.x)||!Number.isFinite(point.y))return;
 const start={x:clamp(point.x,bounds.left,bounds.right),y:clamp(point.y,bounds.top,bounds.bottom)};
 if(!blocked(start.x,start.y))return start;
 // Search nearby ground deterministically so reloads cannot choose a different spawn.
 let best:Point|undefined,bestDistance=Infinity;
 const check=(x:number,y:number)=>{
  const d=Math.hypot(x,y);
  if(d>=bestDistance||blocked(start.x+x,start.y+y))return;
  best={x:start.x+x,y:start.y+y};bestDistance=d;
 };
 for(let radius=2;radius<=range&&radius<=bestDistance;radius+=2){
  for(let x=-radius;x<=radius;x+=2){check(x,-radius);check(x,radius);}
  for(let y=-radius+2;y<radius;y+=2){check(-radius,y);check(radius,y);}
 }
 return best;
}

function clear(a:Point,b:Point,blocked:Blocked){
 return blocked.segmentClear?.(a,b)??sampleClear(a,b,blocked);
}

function sampleClear(a:Point,b:Point,blocked:Blocked){
 const steps=Math.max(1,Math.ceil(distance(a,b)));
 for(let i=1;i<=steps;i++)if(blocked(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps))return false;
 return true;
}

export function creaturePath(start:Point,target:Point,blocked:Blocked,bounds:PathBounds=limits):Point[]|undefined{
 const columns=Math.floor((bounds.right-bounds.left)/spacing)+1;
 const rows=Math.floor((bounds.bottom-bounds.top)/spacing)+1;
 const gridPoint=(id:number)=>({x:bounds.left+(id%columns)*spacing,y:bounds.top+Math.floor(id/columns)*spacing});
 const goal=nearestCreatureTile(target,blocked,14,bounds);
 if(!goal||blocked(start.x,start.y))return;
 if(clear(start,goal,blocked))return [goal];

 const starts:number[]=[];
 const goals=new Set<number>();
 const localCells=(p:Point,visit:(id:number)=>void)=>{
  const column=Math.round((p.x-bounds.left)/spacing),row=Math.round((p.y-bounds.top)/spacing);
  for(let y=Math.max(0,row-2);y<=Math.min(rows-1,row+2);y++){
   for(let x=Math.max(0,column-2);x<=Math.min(columns-1,column+2);x++){
    const id=y*columns+x;
    if(clear(p,gridPoint(id),blocked))visit(id);
   }
  }
 };
 localCells(start,id=>starts.push(id));
 localCells(goal,id=>goals.add(id));
 if(!starts.length||!goals.size)return;
 const total=rows*columns,cost=new Float32Array(total).fill(Infinity);
 const parent=new Int16Array(total).fill(-1),closed=new Uint8Array(total);
 const open=new Set<number>();
 for(const id of starts){cost[id]=distance(start,gridPoint(id));open.add(id);}
 while(open.size){
  let current=-1,score=Infinity;
  for(const id of open){
   const rank=cost[id]+distance(gridPoint(id),goal);
   if(rank<score){score=rank;current=id;}
  }
  if(goals.has(current)){
   const trail=[goal];
   for(let id=current;id>=0;id=parent[id])trail.push(gridPoint(id));
   trail.reverse();
   // Use stable waypoints around corners instead of tracing every grid cell.
   const path:Point[]=[];
   let from=start;
   for(let i=0;i<trail.length;i++){
    while(i+1<trail.length&&clear(from,trail[i+1],blocked))i++;
    from=trail[i];path.push(from);
   }
   return path;
  }
  open.delete(current);closed[current]=1;
  const x=current%columns,y=Math.floor(current/columns),point=gridPoint(current);
  for(const [dx,dy] of offsets){
   const nx=x+dx,ny=y+dy;
   if(nx<0||ny<0||nx>=columns||ny>=rows)continue;
   const next=ny*columns+nx,newCost=cost[current]+Math.hypot(dx,dy)*spacing;
   if(closed[next]||newCost>=cost[next]||!clear(point,gridPoint(next),blocked))continue;
   parent[next]=current;cost[next]=newCost;open.add(next);
  }
 }
}

export class CreatureNavigation {
 private path?:Point[];
 private target?:Point;
 private nextPlan=0;
 private retreatUntil=0;
 private returningHome=false;
 private lastReturning=false;

 /** `mayPlan` lets a group share out route searches. A direct walk never needs one. */
 constructor(public home:Point,private blocked:Blocked,private mayPlan:()=>boolean=()=>true){}

 /** Whether a body can stand here. */
 open(point:Point){return !this.blocked(point.x,point.y);}
 /** Whether it can walk straight from one place to another. */
 clear(from:Point,to:Point){return clear(from,to,this.blocked);}
 /** Breaks off a chase. It will not give chase again until it has been home. */
 giveUp(){if(!this.returningHome){this.returningHome=true;this.path=undefined;this.target=undefined;this.nextPlan=0;}}
 get leaving(){return this.returningHome;}
 /** Ready to give chase at once, for an enemy whose encounter starts over. */
 settle(){this.returningHome=false;this.retreatUntil=0;this.path=undefined;this.target=undefined;}

 recover(position:Point){
  if(!this.blocked(position.x,position.y))return;
  this.path=undefined;this.target=undefined;this.nextPlan=0;
  return nearestCreatureTile(position,this.blocked)??nearestCreatureTile(this.home,this.blocked,400);
 }

 canPursue(position:Point,now:number){
  if(this.returningHome&&distance(position,this.home)<=4){
   this.returningHome=false;this.retreatUntil=now+1800;
  }
  return !this.returningHome&&now>=this.retreatUntil;
 }

 evade(position:Point,threat:Point,step:number){
  const angle=Math.atan2(position.y-threat.y,position.x-threat.x);
  for(const offset of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2]){
   const heading=angle+offset;
   const next={x:position.x+Math.cos(heading)*step,y:position.y+Math.sin(heading)*step};
   if(clear(position,next,this.blocked))return next;
  }
  return position;
 }

 move(position:Point,destination:Point,step:number,now:number,returning=false):Point|undefined{
  if(step<=0)return position;
  if(!returning&&!this.canPursue(position,now))return position;
  if(returning!==this.lastReturning){
   this.path=undefined;this.nextPlan=0;this.lastReturning=returning;
  }
  if(returning&&this.blocked(this.home.x,this.home.y)){
   const home=nearestCreatureTile(this.home,this.blocked);
   if(home){this.home=home;destination=home;}
  }
  if(distance(position,destination)<=step&&clear(position,destination,this.blocked))return destination;
  if((!this.target||distance(destination,this.target)>12)&&now>=this.nextPlan)this.path=undefined;
  const waypoint=this.path?.[0];
  if((!waypoint||!clear(position,pointAlong(position,waypoint,step),this.blocked))&&now>=this.nextPlan){
   if(!clear(position,destination,this.blocked)&&!this.mayPlan())return position;
   this.path=creaturePath(position,destination,this.blocked);
   this.target={...destination};this.nextPlan=now+420;
   if(!this.path||this.path.every(point=>distance(position,point)<.01)){
    if(!returning){this.returningHome=true;this.target=undefined;this.nextPlan=0;}
    this.path=undefined;
    return undefined;
   }
  }
  const next=this.path?.[0];
  if(!next)return position;
  const point=pointAlong(position,next,step);
  if(!clear(position,point,this.blocked))return position;
  if(distance(position,next)<=step)this.path?.shift();
  return point;
 }
}

function pointAlong(a:Point,b:Point,step:number){
 const d=distance(a,b);
 if(d<=step)return b;
 return {x:a.x+(b.x-a.x)*step/d,y:a.y+(b.y-a.y)*step/d};
}
