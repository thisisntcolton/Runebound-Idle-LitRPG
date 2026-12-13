import {createEntityRegistry} from '../../../shared/narrative/entities.js';

export const guildEntities=createEntityRegistry();
guildEntities.register('adventurers-guild',[
  ...[
    ['longsword','melee','sword'],['rapier','melee','sword'],['shortsword','melee','sword'],
    ['mace','melee'],['dagger','melee'],['quarterstaff','melee'],['warhammer','melee'],
    ['longbow','ranged','bow'],['shortbow','ranged','bow'],
  ].map(([id,range,family])=>({id,kind:'weapon',phrase:'a '+id,family:family||range,capabilities:[range],
    legacyTags:[range,...(family?[family]:[])]})),
  {id:'wolf',kind:'animal',family:'canid/wolf',capabilities:['bite'],standardMeleeTags:['wolf_bite']},
]);
