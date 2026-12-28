import type { WildCreature } from './data-wilds';
import type { Variant } from './systems/CombatProgress';
import type { CombatStats, DamageType } from './systems/CombatResolver';

export interface EnemyProfile {
 behavior:'passive'|'flee'|'defensive'|'territorial'|'aggressive'|'melee'|'ranged'|'armored'|'ambush'|'boss';
 reach:number; leash:number; windup:number; recovery:number; stats?:CombatStats;
 attack?:DamageType; hindrance?:'slow'|'venom';
}
const profiles = {
 passive:{behavior:'passive',reach:0,leash:75,windup:600,recovery:400},
 flee:{behavior:'flee',reach:0,leash:125,windup:500,recovery:420,stats:{evasion:4}},
 melee:{behavior:'melee',reach:31,leash:130,windup:370,recovery:370},
 defensive:{behavior:'defensive',reach:34,leash:105,windup:460,recovery:490},
 territorial:{behavior:'territorial',reach:36,leash:96,windup:530,recovery:650},
 aggressive:{behavior:'aggressive',reach:32,leash:145,windup:355,recovery:450},
 ranged:{behavior:'ranged',reach:73,leash:115,windup:650,recovery:650,stats:{accuracy:4}},
 ambush:{behavior:'ambush',reach:34,leash:104,windup:520,recovery:570,attack:'venom',hindrance:'venom'},
 armored:{behavior:'armored',reach:37,leash:100,windup:650,recovery:700,stats:{armor:16,tenacity:.28,resistance:{venom:.25}}},
 slime:{behavior:'territorial',reach:37,leash:95,windup:540,recovery:650,attack:'venom',hindrance:'slow',stats:{resistance:{venom:.42}}},
 root:{behavior:'territorial',reach:38,leash:110,windup:570,recovery:620,hindrance:'slow',stats:{resistance:{venom:.35}}},
} satisfies Record<string,EnemyProfile>;

export function enemyProfile(id:string):EnemyProfile{
 if(/hornet/.test(id))return profiles.passive;
 if(/deer|rabbit|fox/.test(id))return profiles.flee;
 if(/spider|snake|widow/.test(id))return profiles.ambush;
 if(/slime/.test(id))return profiles.slime;
 if(/treant/.test(id))return profiles.root;
 if(/archer/.test(id))return profiles.ranged;
 if(/wolf|fenrir/.test(id))return profiles.aggressive;
 if(/boar|bear/.test(id))return profiles.territorial;
 if(/golem|skeleton|guardian/.test(id))return profiles.armored;
 if(/goblin/.test(id))return profiles.defensive;
 return profiles.melee;
}

export interface BossPattern {name:string; shape:'arc'|'circle'|'line'; range:number; angle:number; windup:number; recovery:number; power:number; type?:DamageType; status?:'slow'|'venom';
 /** Looses a missile along the warning instead of striking the whole of it at once. */
 missile?:true}
const pattern=(name:string,shape:BossPattern['shape'],range:number,angle:number,windup:number,recovery:number,power:number,type?:DamageType,status?:BossPattern['status']):BossPattern=>
 ({name,shape,range,angle,windup,recovery,power,type,status});
/** Each creature works through its list in order, so a fight can be read. Damage averages out near 1 per attack. */
const creaturePatterns:readonly [RegExp,readonly BossPattern[]][]=[
 [/wolf|fenrir/,[pattern('Lunge','arc',45,95,420,650,.95),pattern('Lunge','arc',45,95,420,650,.95),pattern('Throat Snap','arc',50,60,640,850,1.2)]],
 [/boar/,[pattern('Tusk Charge','arc',53,52,600,680,1)]],
 [/spider/,[pattern('Venom Fang','arc',39,90,520,630,1,'venom','venom')]],
 [/slime/,[pattern('Acid Splash','circle',24,360,620,780,1,'venom','slow')]],
 [/skeleton/,[pattern('Overhead Cut','arc',46,82,640,700,1),pattern('Low Sweep','arc',42,130,560,700,.9)]],
 [/treant/,[pattern('Grasping Roots','circle',27,360,650,770,1,undefined,'slow')]],
 [/golem/,[pattern('Quake','circle',32,360,790,880,1)]],
 [/goblin-archer/,[{...pattern('Arrow Shot','arc',78,34,650,950,1),missile:true}]],
 [/goblin-king/,[pattern('Royal Cleave','arc',50,95,560,620,.9),pattern('Royal Cleave','arc',50,95,560,620,.9),pattern('Crown Crusher','circle',34,360,900,1000,1.35)]],
 [/goblin/,[pattern('Quick Slash','arc',44,84,440,560,.85),pattern('Quick Slash','arc',44,84,440,560,.85),pattern('Overhead Smash','arc',48,58,820,950,1.35)]],
 [/bandit/,[pattern('Dagger Cut','arc',42,90,430,540,.9),pattern('Dagger Cut','arc',42,90,430,540,.9),pattern('Cutthroat Lunge','arc',58,46,720,900,1.25)]],
 [/bear/,[pattern('Mauling Swipe','arc',50,110,740,900,1)]],
 [/rat|snake|fox|hornet/,[pattern('Quick Bite','arc',38,80,360,420,1)]],
];
/** Large specimens of note mix in a blow of their own. */
const eliteSlam=pattern('Savage Slam','circle',38,360,900,1050,1.4);
export function creaturePattern(id:string,turn=0,elite=false){
 const list=creaturePatterns.find(([match])=>match.test(id))?.[1];
 return elite&&list&&turn%3===2?eliteSlam:list?.[turn%list.length];
}
export const bossPatterns:Record<string,readonly BossPattern[]>= {
 bristleback:[pattern('Tusk Sweep','arc',44,95,650,630,.92),pattern('Bristle Charge','arc',66,52,850,740,1.19),pattern('Wild Trample','circle',48,360,780,780,1.18)],
 broodmother:[pattern('Fang Lunge','arc',47,72,690,620,.9,'venom','venom'),pattern('Web Trap','circle',35,360,900,700,.68,'venom','slow'),pattern('Brood Venom','circle',44,360,830,820,1.15,'venom','venom')],
 copperback:[pattern('Hammering Fist','arc',48,84,820,790,1),pattern('Stonefall','circle',37,360,970,730,.93),pattern('Fault Line','arc',72,50,950,960,1.23)],
 'forgotten-sentinel':[pattern('Watchman’s Cut','arc',54,100,760,640,.93),pattern('Grave Rune','circle',35,360,920,760,1,'arcane'),pattern('Last Vigil','arc',63,115,820,960,1.24,'arcane')],
 'rabbit-king':[pattern('Killer Leap','arc',42,73,520,730,.60),pattern('Burrow Burst','circle',36,360,790,760,.68),pattern('Final Bite','arc',57,64,670,860,.82)],
};
export const rabbitKingCombat={health:460,damage:48,level:22,respawn:120_000} as const;

export function bossPhase(health:number,max:number){return health<=max*.30?2:health<=max*.70?1:0;}
export function chooseBossPattern(id:string,health:number,max:number,turn:number){
 const list=bossPatterns[id.replace(/^wilds\.creature\./,'')];
 if(list)return list[turn%(bossPhase(health,max)+1)];
}

export const variantOdds=[['normal',.90],['large',.06],['alpha',.03],['named',.009],['legendary',.001]] as const;
const variantNames:readonly [RegExp,string,string][]=[
 [/boar/,'Old Ironhide','The Tusk of Thorns'],[/spider/,'Crimson Widow','Silken Night'],
 [/deer/,'Golden Stag','The Dawn Stag'],[/skeleton/,'Hollow Knight','The Hollow Marshal'],
 [/slime/,'Emerald Slime','Jade Torrent'],[/wolf/,'Ashfang','The Moonfang'],
];
const adjustments={normal:[1,1,0],large:[1.10,1.04,2],alpha:[1.14,1.12,3],named:[1.16,1.18,4],legendary:[1.21,1.25,6]} as const;
export function rollVariant(id:string,random:()=>number=Math.random):Variant{
 if(/fenrir|broodmother|copperback|sentinel|bristleback|rabbit-king/.test(id))return 'normal';
 let roll=random();
 // Passive hornets have fewer large specimens and the same top-end rare chance.
 for(const [idName,chance] of variantOdds){
  const adjusted=/hornet/.test(id)?chance+(idName==='normal'?.03:idName==='large'?-.03:0):chance;
  if(roll<adjusted)return idName;
  roll-=adjusted;
 }
 return 'legendary';
}
export function variantCreature<T extends WildCreature>(creature:T,variant:Variant):T{
 if(variant==='normal')return creature;
 const [hp,damage,defense]=adjustments[variant];
 const titles=variantNames.find(([match])=>match.test(creature.id));
 const name=variant==='named'?(titles?.[1]??`Veteran ${creature.name}`):variant==='legendary'?(titles?.[2]??`Legendary ${creature.name}`):
  `${variant==='large'?'Large':'Alpha'} ${creature.name}`;
 return {...creature,name,hp:Math.round(creature.hp*hp),damage:Math.round(creature.damage*damage),defense:creature.defense+defense};
}
