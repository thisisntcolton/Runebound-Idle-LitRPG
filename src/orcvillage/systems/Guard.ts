import {combatTuning,shieldStyle,styleOverrides,warGearById,weaponStyles,type StyleId,type WeaponStyle} from '../data-combat';
import {equippedWeaponFamily} from './WeaponFamily';
import {AXE,broken} from './Durability';
import type {Progression} from './Progression';

export interface Implement {style:WeaponStyle;styleId?:StyleId;
 /** Item whose durability it uses; bare hands have none. */
 item?:string}
const held=(id:StyleId,item?:string):Implement=>({style:weaponStyles[id],styleId:id,item});

/** What Gruk strikes with. A broken weapon gives way to his gathering axe, and a broken axe to his fists. */
export function strikingImplement(progress:Progression):Implement{
 const id=progress.equipped.weapon;
 if(id&&!broken(progress.combat,id))return held(styleOverrides[id]??equippedWeaponFamily(id),id);
 return broken(progress.combat,AXE)?held('unarmed'):held('tool',AXE);
}
export const usableShield=(progress:Progression)=>{
 const id=progress.equipped.offhand;
 return id&&!broken(progress.combat,id)?id:undefined;
};
/** Shield, then weapon, then tool, then bare arms. */
export function guardingImplement(progress:Progression):Implement{
 const shield=usableShield(progress);
 return shield?{style:shieldStyle,item:shield}:strikingImplement(progress);
}
/** Better shields are lighter work to hold up; their block rating was a passive chance before active guarding. */
export const shieldEase=(progress:Progression)=>{
 const shield=usableShield(progress);
 return shield?1-Math.min(.4,(warGearById.get(shield)?.stats?.block??.16)):1;
};

export interface GuardResult {damage:number;stamina:number;wear:number;broken:boolean;perfect:boolean}
/** Resolves a blow that has already reached a raised guard. `damage` is what it would have done without one. */
export function resolveGuard(guard:Implement,damage:number,stamina:number,perfect:boolean,ease=1,force=1,
 {strength=0,technique=0}:{strength?:number;technique?:number}={}):GuardResult{
 const rules=combatTuning.guard,{style}=guard;
 const cost=Math.min(rules.maxStamina,(rules.baseStamina+damage*style.guardStamina)*ease*force)*(perfect?rules.perfectStamina:1);
 const wear=style.guardWear*(.5+Math.min(2,damage/20))*(perfect?rules.perfectWear:1);
 // Block effectiveness stops part of what would get through. A technique may add to it or take away, but some always lands.
 const own=style.guard+(1-style.guard)*strength,share=Math.min(.94,technique<0?own*(1+technique):own+(1-own)*technique);
 const taken=(1-share)*(perfect?rules.perfectTaken:1);
 if(cost>stamina)return {damage:Math.ceil(damage*Math.max(taken,rules.brokenTaken)),stamina,wear,broken:true,perfect:false};
 return {damage:Math.floor(damage*taken+.5),stamina:cost,wear,broken:false,perfect};
}
