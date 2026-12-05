import type {Building} from './Economy';
/** Stable plot identity prevents existing buildings from moving when construction order differs. */
export const VILLAGE={width:720,height:890,top:65,left:16,right:704,north:100,south:937,centerX:360,centerY:510,offsetX:180,offsetY:220} as const;
export const villageCommons={fire:{x:360,y:410},stock:{x:415,y:375},visitor:{x:298,y:438},urga:{x:317,y:396}} as const;
export const villageProductionPlots:Record<Exclude<Building,'hut'|'chest'>,{x:number;y:number;district:'industrial'|'civic'|'agricultural'}>={
 yard:{x:490,y:300,district:'industrial'},mill:{x:570,y:300,district:'industrial'},quarry:{x:650,y:300,district:'industrial'},
 smith:{x:490,y:380,district:'industrial'},stockpile:{x:570,y:380,district:'industrial'},farm:{x:580,y:570,district:'agricultural'},
 hall:{x:360,y:300,district:'civic'},tower:{x:285,y:300,district:'civic'},barracks:{x:490,y:460,district:'civic'},fortress:{x:570,y:460,district:'civic'}
};
export function homeResourcePosition(x:number,y:number){if(x===305&&y===235)return {x:430,y:470};if(x===100&&y===420)return {x:320,y:690};return {x:x+180,y:y+220};}
export function hutPlot(i:number){return i===0?{x:360,y:377}:{x:80+((i-1)%3)*90,y:340+Math.floor((i-1)/3)*100};}
export function farmPlot(i:number){return {x:450+(i%2)*110,y:710+Math.floor(i/2)*45,width:80,height:30};}
export function villageArrival(dx:number,dy:number){return {x:dx?(dx>0?25:695):360,y:dy?(dy>0?110:927):510};}

/** Run once for legacy saves, including saves currently outside the village. */
export function migrateVillageGeometry<T extends {region:number;villageLayoutVersion?:number;respawns:Record<string,number>;farmSites?:unknown[]}>(wild:T,x:number,y:number){
 if(wild.villageLayoutVersion===1)return {wild,x,y};
 const respawns={...wild.respawns};
 for(const [key,value] of Object.entries(wild.respawns)){const match=/^4:(\d+):(\d+)$/.exec(key);if(!match)continue;delete respawns[key];let ox=Number(match[1]),oy=Number(match[2]);if(ox===105&&oy===285){ox=70;oy=270;}else if(ox===255&&oy===285){ox=290;oy=285;}const position=homeResourcePosition(ox,oy);const target=`4:${position.x}:${position.y}`;respawns[target]=Math.max(respawns[target]??0,value);}
 return {wild:{...wild,respawns,farmSites:(wild.farmSites??[]).map((_,i)=>farmPlot(i)),villageLayoutVersion:1},x:wild.region===4?x+180:x,y:wild.region===4?y+220:y};
}
