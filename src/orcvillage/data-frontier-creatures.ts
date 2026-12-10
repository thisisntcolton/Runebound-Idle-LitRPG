import type { WildCreature } from './data-wilds';
import {frontierItem, type FrontierRegion} from './data-frontier';

export type FrontierBehavior = 'flee' | 'territorial' | 'pursue' | 'ambush';
export type FrontierCreature=WildCreature & {
 behavior:FrontierBehavior; x:number;y:number; tint:number; texture:string;
 windup:number; reach:number; extra?:string; signature?:string; boss?:true;
};
type CreatureRow=readonly [id:string,name:string,x:number,y:number,tier:number,hp:number,damage:number,speed:number,detect:number,attackMs:number,windup:number,reach:number,behavior:FrontierBehavior,texture:string,tint:number,loot:string,extra?:string,signature?:string];
function creature(region:FrontierRegion,row:CreatureRow):FrontierCreature {
 const [id,name,x,y,tier,hp,damage,speed,detect,attackMs,windup,reach,behavior,texture,tint,loot,extra,signature]=row;
 return {id:'wilds.creature.'+id,name,region,x,y,tier,hp,damage,speed,detect,attackMs,windup,reach,behavior,texture,tint,
  defense:Math.max(0,tier-1),lootId:frontierItem(loot),lootName:loot,respawnMs:signature?900000:120000+tier*45000,
  rare:!!signature||id==='red-fox'||id==='young-treant',extra,signature,boss:signature?true:undefined};
}
export const frontierCreatures = [
 creature(3,['meadow-deer','Meadow Deer',236,287,1,15,1,95,86,1800,470,25,'flee','rabbit',0xc8a67d,'hide','antler']),
 creature(3,['red-fox','Red Fox',291,395,1,24,4,88,95,1200,350,27,'territorial','rabbit',0xd48056,'fur','sinew']),
 creature(3,['giant-hornet','Giant Hornet',297,224,1,17,3,96,74,1050,320,26,'ambush','goblin',0xeac75b,'beeswax','honey']),
 creature(5,['giant-rat','Giant Rat',121,205,1,20,3,78,86,1050,330,28,'pursue','rabbit',0x98917f,'sinew','bone']),
 creature(5,['cave-spider','Cave Spider',278,236,2,30,5,67,83,1350,500,31,'ambush','goblin',0xb0a399,'spider-silk','venom-sac']),
 creature(5,['forest-slime','Forest Slime',103,365,1,19,3,38,70,1600,540,28,'territorial','goblin',0x89ae67,'slime-gel','clay']),
 creature(7,['wild-boar','Wild Boar',110,292,1,38,5,62,102,1450,500,34,'territorial','bear',0xb8987d,'boar-tusk','boar-meat']),
 creature(7,['forest-wolf','Forest Wolf',230,190,2,42,6,86,120,1300,360,28,'pursue','rabbit',0x9b9f96,'wolf-pelt','wolf-fang']),
 creature(7,['giant-forest-spider','Giant Forest Spider',250,402,2,32,5,62,94,1550,500,30,'ambush','goblin',0x9b815d,'spider-silk','venom-sac']),
 creature(7,['young-treant','Young Treant',162,170,2,46,7,43,86,1600,600,37,'territorial','goblin',0x86a367,'heartwood','amber']),
 creature(7,['venomfang-snake','Venomfang Snake',113,433,1,22,4,70,77,1350,440,30,'ambush','goblin',0xa7ae63,'venom-sac','sinew']),
 creature(6,['restless-skeleton','Restless Skeleton',269,349,2,36,6,65,101,1400,430,32,'pursue','goblin',0xd3c8a5,'bone','ancient-bone']),
 creature(6,['giant-rat','Giant Rat',99,347,1,20,3,80,88,1050,330,27,'pursue','rabbit',0xa1917d,'sinew','bone']),
 creature(6,['goblin-scavenger','Goblin Scavenger',286,216,2,34,6,75,112,1450,480,35,'pursue','goblin',0x98aa70,'goblin-scrap','old-copper-coin']),
 creature(7,['goblin-archer','Goblin Archer',277,280,2,31,4,71,113,1800,650,53,'ambush','goblin',0xb8a36e,'reeds','goblin-scrap']),
 creature(7,['bandit-scout','Bandit Scout',45,276,2,35,5,78,105,1350,420,32,'pursue','bandit',0xbb9970,'feather','stolen-coin-purse']),
];
export const frontierBosses = [
 creature(7,['bristleback','Bristleback',78,235,3,118,10,85,110,1950,650,42,'territorial','bear',0xb88764,'bristleback-tusk','boar-meat','bristleback-guard']),
 creature(5,['broodmother','The Broodmother',308,183,3,108,9,73,110,1700,680,40,'ambush','goblin',0xbfa185,'broodmother-silk','spider-silk','brood-weave']),
 creature(5,['copperback','Copperback Guardian',271,413,3,138,12,55,102,2100,820,43,'territorial','bear',0xd29563,'copperback-scale','copper-ore','copperback-helm']),
 creature(6,['forgotten-sentinel','The Forgotten Sentinel',271,381,3,154,13,59,115,2050,760,46,'pursue','goblin',0xbac6b8,'sentinel-core','ancient-bone','sentinel-blade']),
];
export const frontierBossSites=[
 {boss:frontierBosses[0],x:72,y:231},
 {boss:frontierBosses[1],x:300,y:163},
 {boss:frontierBosses[2],x:285,y:417},
 {boss:frontierBosses[3],x:273,y:392},
];
export const isFrontierCreature=(value:WildCreature):value is FrontierCreature=>'behavior' in value;
