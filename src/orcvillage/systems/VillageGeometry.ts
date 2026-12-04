/** Village barriers are authored separately from their appearance. Gaps at the cardinal roads remain open. */
export interface Rect {x:number;y:number;width:number;height:number}
export const palisade:Rect[] = [
 {x:19,y:115,width:5,height:105},{x:19,y:310,width:5,height:155},
 {x:336,y:115,width:5,height:105},{x:336,y:310,width:5,height:155},
 {x:25,y:102,width:105,height:5},{x:230,y:102,width:105,height:5},
 {x:25,y:482,width:105,height:5},{x:230,y:482,width:105,height:5}
];
export function inRect(x:number,y:number,r:Rect){return x>=r.x&&x<=r.x+r.width&&y>=r.y&&y<=r.y+r.height;}
export function villageBarrierBlocked(x:number,y:number,fortified:boolean){return fortified&&palisade.some(r=>inRect(x,y,r));}
/** Deterministic nearest available point for old saves and changed construction. */
export function safeVillagePosition(x:number,y:number,blocked:(x:number,y:number)=>boolean){
 x=Math.max(17,Math.min(343,x));y=Math.max(101,Math.min(491,y));
 if(!blocked(x,y))return {x,y};
 for(let r=2;r<=400;r+=2)for(let dy=-r;dy<=r;dy+=2)for(const dx of [-r,r]){const nx=x+dx,ny=y+dy;if(nx>=17&&nx<=343&&ny>=101&&ny<=491&&!blocked(nx,ny))return {x:nx,y:ny};}
 for(let r=2;r<=400;r+=2)for(let dx=-r+2;dx<r;dx+=2)for(const dy of [-r,r]){const nx=x+dx,ny=y+dy;if(nx>=17&&nx<=343&&ny>=101&&ny<=491&&!blocked(nx,ny))return {x:nx,y:ny};}
 return {x:180,y:230};
}
export type GateId='north'|'south'|'west'|'east';
export const gates:Record<GateId,Rect>={north:{x:159,y:100,width:42,height:9},south:{x:159,y:480,width:42,height:9},west:{x:17,y:239,width:9,height:42},east:{x:334,y:239,width:9,height:42}};
export function nearbyGate(x:number,y:number):GateId|undefined {
 return (Object.keys(gates) as GateId[]).find(id=>{const r=gates[id];return Math.hypot(x-(r.x+r.width/2),y-(r.y+r.height/2))<32;});
}
export function gateBlocked(x:number,y:number,closed:Partial<Record<GateId,boolean>>){return (Object.keys(gates) as GateId[]).some(id=>closed[id]&&inRect(x,y,gates[id]));}
