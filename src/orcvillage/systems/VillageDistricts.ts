import {VILLAGE, hutPlot, farmPlot, villageProductionPlots, villageCommons} from './VillageLayout';

type Point = readonly [number, number];
type Road = {kind:'road'|'stone'|'gravel'|'farm'; width:number; points:readonly Point[]};
const {centerX:x, centerY:y, top, width, height} = VILLAGE;
export const villageRoads:readonly Road[] = [
 {kind:'road',width:27,points:[[x,top],[x,190],[316,236],[316,327],[325,352],[x,441],[x,y],[x,610],[x,top+height]]},
 {kind:'road',width:26,points:[[0,y],[98,y],[212,y],[x,y],[478,y],[width,y]]},
 {kind:'stone',width:19,points:[[316,326],[360,321],[418,326],[447,326],[447,441],[x,441]]},
 {kind:'stone',width:14,points:[[360,441],[318,420],[318,376],[285,323]]},
 {kind:'gravel',width:17,points:[[447,326],[490,322],[570,322],[650,322]]},
 {kind:'gravel',width:17,points:[[447,401],[490,401],[570,401],[640,402],[670,442],[670,y]]},
 {kind:'gravel',width:15,points:[[447,475],[490,481],[570,481],[600,y]]},
 {kind:'road',width:18,points:[[316,326],[275,363],[248,370],[248,478],[234,520],[248,714],[244,808]]},
 {kind:'farm',width:18,points:[[x,610],[424,628],[428,698],[428,924]]},
 {kind:'farm',width:18,points:[[428,628],[518,610],[580,594],[649,609],[649,919]]},
 ...Array.from({length:4},(_,row):Road=>({kind:'road',width:12,points:[[80,365+row*100],[170,365+row*100],[248,365+row*100]]})),
 ...Array.from({length:5},(_,row):Road=>({kind:'farm',width:10,points:[[428,746+row*45],[649,746+row*45]]})),
];
export const villageThresholds = [
 ...Object.values(villageProductionPlots).map(plot=>({x:plot.x,y:plot.y+13})),
 ...Array.from({length:13},(_,i)=>{const p=hutPlot(i);return {x:p.x,y:p.y+13};}),
 {x:villageCommons.stock.x,y:villageCommons.stock.y+11},
];
export const farmhouseBeds = Array.from({length:10},(_,i)=>farmPlot(i));
export const villageFeatures = {well:{x:410,y:666},notice:{x:397,y:322}} as const;
export function settlementStage(fire:boolean,huts:number,hall:number,fortress:boolean) {
 return fortress?4:hall?3:huts?2:fire?1:0;
}
