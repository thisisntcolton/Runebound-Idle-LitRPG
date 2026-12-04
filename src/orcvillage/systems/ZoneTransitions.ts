export interface RegionExit {dx:number;dy:number;arrivalX?:number;arrivalY?:number}
/** Existing edge exits are preserved; named entrance types are reserved for authored maps. */
export type EntranceKind='road'|'forest'|'bridge'|'cave'|'building';
export interface ZoneEntrance {id:string;kind:EntranceKind;region:number;destination:number;x:number;y:number;arrivalX:number;arrivalY:number;enabled:boolean}
export const futureWhisperingBog={id:'whispering-bog',enabled:true,terrain:'wetland',features:['paths','fishing','creature habitats','regional resources']} as const;
export function edgeArrival(dx:number,dy:number,currentX:number,currentY:number,villageTravel:boolean){return {x:dx?dx>0?25:335:currentX,y:villageTravel?260:dy?dy>0?110:482:currentY};}

/** Designated central openings; paired spawns keep the player clear of the boundary. */
export function inEdgeOpening(dx:number,dy:number,x:number,y:number){return dx!==0?Math.abs(y-260)<=38:dy!==0?Math.abs(x-180)<=38:false;}
export function pairedEdgeArrival(dx:number,dy:number){return {x:dx?dx>0?25:335:180,y:dy?dy>0?110:482:260};}
