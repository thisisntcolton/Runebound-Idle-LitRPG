import type {CombatStats} from './systems/CombatResolver';

/** What a statistic is called, what it does and the most that equipment, passives and effects can add up to. */
export type StatId=Exclude<{[K in keyof CombatStats]-?:NonNullable<CombatStats[K]> extends number?K:never}[keyof CombatStats],'level'|'criticalMultiplier'|'block'|'blockStrength'>;
export interface StatRule {name:string;group:'Offence'|'Defence'|'Resources'|'Utility';percent?:boolean;cap:number;text:string;
 /** Less is better, as with damage taken. */
 bad?:boolean}
const rule=(name:string,group:StatRule['group'],percent:boolean,cap:number,text:string,bad?:boolean):StatRule=>({name,group,percent,cap,text,bad});
export const statRules:Record<StatId,StatRule>={
 power:rule('Physical damage','Offence',true,1,'Multiplies the damage of every weapon and missile.'),
 haste:rule('Attack speed','Offence',true,.8,'Weapon interval ÷ (1 + attack speed), never below 280 ms.'),
 critical:rule('Critical chance','Offence',true,.55,'Added to a base of 5%. The total stops at 60%.'),
 criticalDamage:rule('Critical damage','Offence',true,1,'Added to a base of ×2.'),
 penetration:rule('Armor penetration','Offence',false,100,'Points of enemy armor ignored.'),
 staggering:rule('Stagger strength','Offence',true,.6,'Lengthens the stagger of every blow, before the enemy’s poise.'),
 bleeding:rule('Bleeding damage','Offence',true,1,'Multiplies what your bleeding wounds deal.'),
 ranged:rule('Ranged damage','Offence',true,.5,'Added to physical damage for arrows, bolts and anything thrown.'),
 accuracy:rule('Accuracy','Offence',false,40,'Raises the chance to hit, with less gained for each further point.'),
 lifeSteal:rule('Life steal','Offence',true,.2,'Share of a direct blow’s damage returned as health.'),
 maxHealth:rule('Maximum health','Resources',false,60,'Added to 100 and any meal.'),
 armor:rule('Armor','Defence',false,1000,'Stops armor ÷ (50 + armor) of physical damage, up to 75%.'),
 evasion:rule('Evasion','Defence',false,40,'Lowers an enemy’s chance to hit.'),
 guard:rule('Damage reduction','Defence',true,.5,'Taken off every blow after armor.'),
 guardStrength:rule('Block effectiveness','Defence',true,.5,'Share of what a guard lets through that is stopped as well.'),
 stability:rule('Guard stability','Defence',true,.4,'Less stamina for each blocked blow.'),
 tenacity:rule('Stagger resistance','Defence',true,.7,'Shortens staggers that reach Gruk.'),
 vulnerability:rule('Extra damage taken','Defence',true,.25,'Added to every blow that lands.',true),
 maxStamina:rule('Maximum stamina','Resources',false,40,'Added to 100 and any meal.'),
 recovery:rule('Stamina recovery','Resources',true,.75,'Spent breath returns faster. It never returns more than was spent.'),
 efficiency:rule('Stamina efficiency','Resources',true,.3,'Lowers the stamina cost of every ability.'),
 heavyEase:rule('Heavy attack ease','Resources',true,.25,'Lowers the cost of heavy techniques further.'),
 durability:rule('Durability','Utility',true,.5,'Less wear on everything Gruk fights with.'),
 movement:rule('Movement speed','Utility',true,.12,'Walking speed, in and out of a fight.'),
};
export const statIds=Object.keys(statRules) as StatId[];
export const statText=(id:StatId,value:number,signed=true)=>{
 const {percent}=statRules[id],shown=percent?Math.round(value*1000)/10+'%':String(Math.round(value*10)/10);
 return (signed&&value>=0?'+':'')+shown;
};
