import type {Building} from './Economy';
/** Collision refers to the grounded wall, not the overhanging roof of the sprite. */
export interface BuildingFootprint { halfWidth:number; back:number; front:number; doorHalfWidth:number }
export const buildingFootprints:Record<Building,BuildingFootprint>={
 hut:{halfWidth:21,back:23,front:5,doorHalfWidth:7},chest:{halfWidth:8,back:7,front:2,doorHalfWidth:0},
 stockpile:{halfWidth:22,back:17,front:5,doorHalfWidth:9},yard:{halfWidth:22,back:18,front:5,doorHalfWidth:8},
 mill:{halfWidth:23,back:20,front:5,doorHalfWidth:8},quarry:{halfWidth:22,back:20,front:5,doorHalfWidth:7},
 farm:{halfWidth:24,back:20,front:5,doorHalfWidth:8},tower:{halfWidth:14,back:18,front:5,doorHalfWidth:6},
 barracks:{halfWidth:23,back:21,front:5,doorHalfWidth:8},smith:{halfWidth:23,back:22,front:5,doorHalfWidth:8},
 hall:{halfWidth:30,back:25,front:6,doorHalfWidth:10},fortress:{halfWidth:26,back:24,front:6,doorHalfWidth:9}
};
export interface PlacedBuilding {kind:Building;x:number;y:number}
export function buildingBlocked(x:number,y:number,b:PlacedBuilding){
 const f=buildingFootprints[b.kind],dx=Math.abs(x-b.x);
 return dx<f.halfWidth&&y>b.y-f.back&&y<b.y+f.front&&!(dx<f.doorHalfWidth&&y>=b.y+2);
}
export function buildingDoor(b:PlacedBuilding){return {x:b.x,y:b.y+buildingFootprints[b.kind].front+8};}
export function roofOccludes(x:number,y:number,b:PlacedBuilding){
 const footprint=buildingFootprints[b.kind];
 return Math.abs(x-b.x)<footprint.halfWidth+5&&y>=b.y-footprint.back-27&&y<b.y-3;
}
