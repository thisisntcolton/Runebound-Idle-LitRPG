import {legacyFamilies,warGearById,type WeaponFamily} from '../data-combat';

export function equippedWeaponFamily(id:string|undefined):WeaponFamily{
 return id?(warGearById.get(id)?.family??legacyFamilies[id]??'axe'):'axe';
}
