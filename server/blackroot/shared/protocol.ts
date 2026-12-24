/** Rendering-independent wire contracts. Offline SaveData never crosses this boundary. */
export const PROTOCOL = 1;
export const REGION = {
  id: 'ironwood-meeting-clearing', name: 'Ironwood Meeting Clearing',
  bounds: { left: 16, right: 344, top: 100, bottom: 492 }, speed: 112,
  // Existing village tree positions, shared as immutable collision footprints.
  obstacles: [{ x:45,y:125,r:12 },{ x:310,y:130,r:12 },{ x:55,y:225,r:12 },
    { x:305,y:235,r:12 },{ x:45,y:335,r:12 },{ x:310,y:340,r:12 },
    { x:100,y:420,r:12 },{ x:250,y:430,r:12 }],
} as const;
export type Facing = 0 | 1 | 2 | 3;
export interface Position { x:number; y:number }
export interface PlayerState extends Position {
  id:string; name:string; facing:Facing; moving:boolean; connected:boolean;
  appearance:'gruk'; ack:number;
}
export interface RoomInfo {
  id:string; name:string; count:number; capacity:number; owner:string; private:boolean;
}
export interface Snapshot { type:'snapshot'; tick:number; at:number; room:RoomInfo; players:PlayerState[] }
export interface ChatLine { type:'chat'; id:string; playerId:string; name:string; text:string; at:number; system?:boolean }
export type ClientMessage =
  | { type:'auth'; protocol:number; ticket?:string; resume?:string }
  | { type:'rooms' }
  | { type:'join'; mode:'public'|'create-private'|'private'; roomId?:string; code?:string }
  | { type:'leave' }
  | { type:'input'; seq:number; x:number; y:number }
  | { type:'chat'; text:string }
  | { type:'social'; action:'mute'|'unmute'|'block'|'unblock'|'report'; target:string; reason?:string }
  | { type:'invite' }
  | { type:'renew';ticket:string }
  | { type:'preferences';chatVisible:boolean }
  | { type:'logout' };
export type ServerMessage = Snapshot | ChatLine
  | { type:'welcome'; playerId:string; name:string; resume:string; expires:number; protocol:number; region:typeof REGION;preferences?:{chatVisible:boolean} }
  | { type:'renewed';resume:string;expires:number }
  | { type:'preferences';preferences:{chatVisible:boolean} }
  | { type:'rooms'; rooms:RoomInfo[] }
  | { type:'joined'; room:RoomInfo }
  | { type:'left' }
  | { type:'invite'; code:string }
  | { type:'social'; action:string; target:string }
  | { type:'error'; code:string; retryable:boolean };
export function move(position:Position, x:number, y:number, dt:number):Position {
  const length=Math.max(1,Math.hypot(x,y));
  const step=REGION.speed*Math.min(.1,Math.max(0,dt));
  const b=REGION.bounds;
  const blocked=(px:number,py:number)=>REGION.obstacles.some(o=>Math.hypot(px-o.x,py-o.y)<o.r);
  const nx=Math.max(b.left,Math.min(b.right,position.x+x/length*step));
  const ny=Math.max(b.top,Math.min(b.bottom,position.y+y/length*step));
  const next={...position};
  if(!blocked(nx,next.y))next.x=nx;
  if(!blocked(next.x,ny))next.y=ny;
  return next;
}
/** Reserved only: no combat messages accepted by protocol v1. Art of War owns execution. */
export interface FutureCombatIntent {
  kind:'basic-attack'|'ability'; slot?:'Q'|'W'|'E'|'R'; targetId?:string;
  aim?:Position; sequence:number;
}
export interface FutureCombatEvent {
  eventId:string; tick:number; actorId:string; targetId?:string;
  kind:'cast'|'damage'|'heal'|'status'|'projectile'|'telegraph'|'death'|'respawn'|'reward';
  abilityId?:string;
}
export interface VillageVisitContract {
  instanceId:string; ownerId:string; visibility:'public'|'invited';
  role:'owner'|'visitor'; permissions:readonly ('read'|'invite')[]; revision:number;
}
