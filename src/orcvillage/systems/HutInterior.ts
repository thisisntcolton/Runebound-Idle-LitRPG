import type {Building} from './Economy';

export const hutEntry = {x:180,y:410};
export type RoomFurniture = 'bed'|'dresser'|'forge'|'anvil'|'timber'|'saw'|'workbench'|'planters'|'sacks'|'stone'|'map'|'table'|'banners'|'stove'|'crates'|'rack'|'barrels';
type Fixture = {kind:RoomFurniture;x:number;y:number;width:number;height:number};
export type RoomAction = 'REST'|'WORK STATION'|'COOKBOOK'|'STORAGE'|'LEAVE HUT'|'—';
type Station = {label:Exclude<RoomAction,'LEAVE HUT'|'—'>;x:number;y:number;width:number;height:number};
const fixture=(kind:RoomFurniture,x:number,y:number,width:number,height:number):Fixture=>({kind,x,y,width,height});
const station=(label:Station['label'],x:number,y:number,width:number,height:number):Station=>({label,x,y,width,height});
const rooms:Partial<Record<Building,readonly Fixture[]>>={
 smith:[fixture('forge',74,172,61,76),fixture('rack',230,172,54,58),fixture('anvil',194,264,44,37),fixture('sacks',76,318,38,42)],
 yard:[fixture('saw',74,172,61,76),fixture('timber',230,172,54,58),fixture('workbench',189,264,60,39)],
 mill:[fixture('saw',74,172,61,76),fixture('timber',230,172,54,58),fixture('timber',75,318,55,43)],
 quarry:[fixture('stone',74,172,61,76),fixture('workbench',230,172,54,58),fixture('stone',216,304,59,42)],
 farm:[fixture('workbench',74,172,61,76),fixture('planters',230,172,54,58),fixture('sacks',75,316,58,49)],
 hall:[fixture('map',74,172,61,76),fixture('stove',230,172,54,58),fixture('table',160,270,46,74),fixture('banners',76,312,35,39)],
 tower:[fixture('map',74,172,61,76),fixture('banners',230,172,54,58),fixture('rack',79,307,54,38)],
 barracks:[fixture('map',74,172,61,76),fixture('rack',230,172,54,58),fixture('bed',231,305,44,51)],
 fortress:[fixture('map',74,172,61,76),fixture('banners',230,172,54,58),fixture('rack',75,311,47,44),fixture('table',197,278,43,47)],
 stockpile:[fixture('crates',74,172,61,76),fixture('barrels',230,172,54,58),fixture('sacks',231,305,48,52),fixture('crates',76,318,45,38)],
};
const hut=[fixture('bed',72,172,63,78),fixture('dresser',225,172,63,68),fixture('table',227,309,45,39)];
export function roomFixtures(building?:Building){return building?rooms[building]??hut:hut;}
export function roomStations(building?:Building):readonly Station[]{
 if(!building)return [station('REST',72,250,78,32)];
 if(building==='stockpile')return [station('STORAGE',135,222,42,61)];
 if(building==='hall')return [station('WORK STATION',135,221,37,46),station('COOKBOOK',211,230,77,33)];
 return [station('WORK STATION',72,248,78,32)];
}
export function hutBlocked(x:number,y:number,building?:Building):boolean {
 return x<72||x>288||y<172||y>430 || roomFixtures(building).some(f=>x>=f.x&&x<f.x+f.width&&y>=f.y&&y<f.y+f.height);
}
export function roomAction(x:number,y:number,building?:Building):RoomAction {
 if(y>=392&&Math.abs(x-180)<35)return 'LEAVE HUT';
 return roomStations(building).find(s=>x>=s.x&&x<=s.x+s.width&&y>=s.y&&y<=s.y+s.height)?.label??'—';
}
export function hutAction(x:number,y:number):'REST'|'LEAVE HUT'|'—' {
 const action=roomAction(x,y);
 return action==='REST'||action==='LEAVE HUT'?action:'—';
}
