/** Village barriers are authored separately from their appearance. Gaps at the cardinal roads remain open. */
export interface Rect {x:number;y:number;width:number;height:number}
export const palisade:Rect[]=[
 {x:19,y:102,width:9,height:370},{x:19,y:548,width:9,height:386},
 {x:692,y:102,width:9,height:370},{x:692,y:548,width:9,height:386},
 {x:19,y:102,width:303,height:9},{x:398,y:102,width:303,height:9},
 {x:19,y:925,width:303,height:9},{x:398,y:925,width:303,height:9}
];
export function inRect(x:number,y:number,r:Rect){return x>=r.x&&x<=r.x+r.width&&y>=r.y&&y<=r.y+r.height;}
export function villageBarrierBlocked(x:number,y:number,fortified:boolean){return fortified&&palisade.some(r=>inRect(x,y,r));}
/** Deterministic nearest available point for old saves and changed construction. */
export function safeVillagePosition(x:number,y:number,blocked:(x:number,y:number)=>boolean){
 x=Math.max(17,Math.min(703,x));y=Math.max(101,Math.min(936,y));
 if(!blocked(x,y))return {x,y};
 const available=(dx:number,dy:number)=>{const nx=x+dx,ny=y+dy;return nx>=17&&nx<=703&&ny>=101&&ny<=936&&!blocked(nx,ny)?{x:nx,y:ny}:undefined;};
 for(let r=2;r<=840;r+=2){
  for(let d=-r;d<=r;d+=2){
   const found=available(-r,d)??available(r,d)??available(d,-r)??available(d,r);
   if(found)return found;
  }
 }
 return {x:360,y:450};
}
export type GateId='north'|'south'|'west'|'east';
export const gates:Record<GateId,Rect>={north:{x:322,y:102,width:76,height:9},south:{x:322,y:925,width:76,height:9},west:{x:19,y:472,width:9,height:76},east:{x:692,y:472,width:9,height:76}};
export function nearbyGate(x:number,y:number):GateId|undefined {
 return (Object.keys(gates) as GateId[]).find(id=>{const r=gates[id];return Math.hypot(x-(r.x+r.width/2),y-(r.y+r.height/2))<32;});
}
export function gateBlocked(x:number,y:number,closed:Partial<Record<GateId,boolean>>){return (Object.keys(gates) as GateId[]).some(id=>closed[id]&&inRect(x,y,gates[id]));}

export type GateState=Partial<Record<GateId,boolean>>;
export function restoreVillageGates(value:unknown):GateState{
 if(!value||typeof value!=='object')return {};
 const saved=value as Record<string,unknown>;
 return Object.fromEntries(Object.keys(gates).filter(id=>saved[id]===true).map(id=>[id,true]));
}
