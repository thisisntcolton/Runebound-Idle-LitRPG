import type {BossPattern} from './data-combat-enemies';

/**
 * How an enemy fights as a member of a group. A creature keeps its own health, damage and speed;
 * the role decides where it stands, what it does and how well it defends itself.
 * Assassins, summoners and further roles are added here, plus a branch in Battlefield only if they act in a new way.
 */
export type RoleId='grunt'|'skirmisher'|'guardian'|'brute'|'archer'|'support';
export interface SupportRules {
 /** Uses in one encounter, of both kinds together. They are not restored until the encounter resets. */
 charges:number; cooldown:number; windup:number; range:number;
 /** Share of the ally's maximum health returned, and the health share below which it is offered. */
 mend:number; mendBelow:number;
 rally:{power:number;duration:number};
}
export interface EnemyRole {
 name:string; summary:string;
 /** Preferred distances from Gruk. Between them it holds or circles. */
 near:number; far:number;
 /** Greatest distance at which it starts an attack. */
 reach:number;
 speed:number;
 /** Share of stagger shrugged off, and chance to cover up when Gruk winds up in front of it. */
 poise:number; guard:number; guardTime:number; guardRest:number;
 /** Shortest time between its own attacks. */
 interval:number;
 /** Share of an attack's recovery spent rooted to the spot. */
 rooted:number;
 /** Looks for Gruk's back, and backs away after each attack for this long. */
 flanks?:boolean; repositions?:number;
 ranged?:boolean; support?:SupportRules;
 patterns:readonly BossPattern[];
}
const blow=(name:string,shape:BossPattern['shape'],range:number,angle:number,windup:number,recovery:number,power:number,extra:Partial<BossPattern>={}):BossPattern=>
 ({name,shape,range,angle,windup,recovery,power,...extra});

export const enemyRoles:Readonly<Record<RoleId,EnemyRole>>={
 grunt:{name:'Grunt',summary:'Steady melee attacks in a fixed order.',near:24,far:32,reach:36,speed:1,
  poise:.2,guard:.08,guardTime:700,guardRest:5000,interval:1900,rooted:.35,
  patterns:[blow('Swing','arc',44,84,520,700,.9),blow('Swing','arc',44,84,520,700,.9),blow('Overhead Blow','arc',48,58,820,950,1.25)]},
 skirmisher:{name:'Skirmisher',summary:'Quick, light blows from the side, then backs off.',near:24,far:32,reach:36,speed:1.15,
  poise:.05,guard:0,guardTime:0,guardRest:0,interval:1700,rooted:.1,flanks:true,repositions:900,
  patterns:[blow('Quick Strike','arc',43,74,360,520,.65)]},
 guardian:{name:'Guardian',summary:'Covers its front. Heavy attacks open it; so does a step behind it.',near:24,far:32,reach:36,speed:.85,
  poise:.4,guard:.7,guardTime:1300,guardRest:2600,interval:2300,rooted:.5,
  patterns:[blow('Shield Shove','arc',42,80,600,800,.8),blow('Measured Cut','arc',46,82,640,850,1)]},
 brute:{name:'Brute',summary:'Slow, wide and heavy. Leaves a long opening.',near:28,far:38,reach:42,speed:.75,
  poise:.65,guard:0,guardTime:0,guardRest:0,interval:3000,rooted:.75,
  patterns:[blow('Crushing Swing','arc',56,110,950,1300,1.35),blow('Ground Slam','circle',38,360,1050,1500,1.5)]},
 archer:{name:'Archer',summary:'Keeps its distance and needs a clear line. The arrow can be sidestepped or blocked.',near:72,far:125,reach:140,speed:.95,
  poise:.05,guard:0,guardTime:0,guardRest:0,interval:2700,rooted:.4,ranged:true,
  patterns:[blow('Arrow Shot','line',150,10,800,900,1,{missile:true})]},
 support:{name:'Support',summary:'Stays back, mends or rallies others a few times. A hit during the chant stops it.',near:80,far:130,reach:32,speed:.95,
  poise:0,guard:0,guardTime:0,guardRest:0,interval:2600,rooted:.3,
  support:{charges:3,cooldown:6500,windup:1300,range:110,mend:.25,mendBelow:.65,rally:{power:.2,duration:6000}},
  patterns:[blow('Desperate Jab','arc',38,70,560,800,.6)]},
};
