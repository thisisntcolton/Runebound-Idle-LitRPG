import type {DifficultyId,EncounterDefinition,EncounterMember} from './data-encounters';
import type {RoleId} from './data-enemy-roles';

/**
 * Groups for trying out combinations of roles. Development only: the scene loads this file behind a build-time
 * check, so it is not part of a production build. Bench fights pay nothing and switch saving off until a reload.
 */
const kinds:Readonly<Record<RoleId,string>>={grunt:'goblin-scout',skirmisher:'bandit-cutthroat',guardian:'goblin-warrior',brute:'bandit-enforcer',archer:'goblin-archer',support:'goblin-scavenger'};
const crowd=(count:number):RoleId[]=>Array.from({length:count},(_,index)=>(['grunt','skirmisher','archer','guardian','grunt','support','brute','grunt'] as const)[index%8]);
export const benchScenarios:Readonly<Record<string,{name:string;roles:readonly RoleId[];difficulty?:DifficultyId}>>={
 one:{name:'One grunt',roles:['grunt']},
 melee3:{name:'Three melee enemies',roles:['grunt','grunt','grunt']},
 archer:{name:'Two melee enemies and one archer',roles:['grunt','grunt','archer']},
 guardian:{name:'One guardian and two skirmishers',roles:['guardian','skirmisher','skirmisher']},
 brute:{name:'One brute and two grunts',roles:['brute','grunt','grunt']},
 support:{name:'Two melee enemies and one support',roles:['grunt','grunt','support']},
 mixed5:{name:'Mixed five',roles:['guardian','grunt','skirmisher','archer','support'],difficulty:'challenging'},
 crowd8:{name:'Eight enemies',roles:crowd(8),difficulty:'challenging'},
 crowd12:{name:'Twelve enemies',roles:crowd(12),difficulty:'elite'},
 crowd20:{name:'Twenty enemies',roles:crowd(20),difficulty:'elite'},
};
export function benchEncounter(id:string,region:number,centre:{x:number;y:number},difficulty?:DifficultyId):EncounterDefinition|undefined{
 const scenario=benchScenarios[id];
 if(!scenario)return;
 const members=scenario.roles.map((role,index):EncounterMember=>{
  // Rings around the middle of the map, on the side away from Gruk first.
  const ring=Math.floor(index/8),angle=index*Math.PI/4+ring*.4,radius=66+ring*34;
  return {slot:'m'+index,creature:kinds[role],role,at:[Math.min(330,Math.max(30,centre.x+Math.cos(angle)*radius)),Math.min(476,Math.max(114,centre.y+Math.sin(angle)*radius))]};
 });
 return {id:'bench',name:scenario.name,region,difficulty:difficulty??scenario.difficulty??'standard',mood:'hostile',detect:260,alarm:400,leash:400,members,respawn:{kind:'once'}};
}
