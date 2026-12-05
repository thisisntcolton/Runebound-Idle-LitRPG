import type {Building} from './Economy';
/** Collision refers to the grounded wall, not the overhanging roof of the sprite. */
export interface BuildingFootprint { halfWidth:number; back:number; front:number; doorHalfWidth:number }
export const buildingFootprints:Record<Building,BuildingFootprint>={
 hut:{halfWidth:19,back:19,front:3,doorHalfWidth:6},chest:{halfWidth:8,back:7,front:2,doorHalfWidth:0},
 stockpile:{halfWidth:17,back:12,front:3,doorHalfWidth:6},yard:{halfWidth:17,back:15,front:3,doorHalfWidth:6},
 mill:{halfWidth:18,back:17,front:3,doorHalfWidth:6},quarry:{halfWidth:18,back:13,front:3,doorHalfWidth:6},
 farm:{halfWidth:19,back:14,front:3,doorHalfWidth:6},tower:{halfWidth:13,back:16,front:3,doorHalfWidth:5},
 barracks:{halfWidth:21,back:19,front:3,doorHalfWidth:6},smith:{halfWidth:18,back:16,front:3,doorHalfWidth:6},
 hall:{halfWidth:23,back:19,front:3,doorHalfWidth:7},fortress:{halfWidth:23,back:19,front:3,doorHalfWidth:7}
};
export interface PlacedBuilding {kind:Building;x:number;y:number}
export function buildingBlocked(x:number,y:number,b:PlacedBuilding){const f=buildingFootprints[b.kind];return Math.abs(x-b.x)<f.halfWidth&&y>b.y-f.back&&y<b.y+f.front;}
export function buildingDoor(b:PlacedBuilding){return {x:b.x,y:b.y+buildingFootprints[b.kind].front+8};}
