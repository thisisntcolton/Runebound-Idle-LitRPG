import type {FactionId} from './systems/Factions';
import type {RoleId} from './data-enemy-roles';

export type DifficultyId='trivial'|'easy'|'standard'|'challenging'|'elite'|'boss';
/** What an encounter allows its members to do together. None of these change health or damage. */
export interface DifficultyProfile {
 name:string;
 /** Most enemies winding up at once, the least time between two starting, and between two blows landing. */
 commitments:number; gap:number; spacing:number;
 /** Multiplies windups and the time between one enemy's attacks. */
 windup:number; pace:number;
 /** Added to every member's poise. */
 poise:number;
 /** Multiplies support charges, rounded. */
 support:number;
}
const profile=(name:string,commitments:number,gap:number,spacing:number,windup:number,pace:number,poise:number,support:number):DifficultyProfile=>
 ({name,commitments,gap,spacing,windup,pace,poise,support});
export const difficulties:Readonly<Record<DifficultyId,DifficultyProfile>>={
 trivial:profile('Trivial',1,1100,700,1.25,1.4,0,.34),
 easy:profile('Easy',1,800,550,1.15,1.2,0,.67),
 standard:profile('Standard',2,550,420,1,1,0,1),
 challenging:profile('Challenging',2,420,330,1,.92,.05,1),
 elite:profile('Elite',3,320,260,.95,.85,.1,1.34),
 boss:profile('Boss',3,380,300,1,.9,.1,1),
};

export type Spot=readonly [x:number,y:number];
export interface EncounterMember {
 /** Fixed for good: the save remembers defeated members by it. */
 slot:string;
 /** Last part of a creature id. Its health, damage, loot and experience are the creature's own. */
 creature:string;
 role:RoleId; at:Spot; name?:string;
 /** Tougher individual with a gold bar and its own slam. */
 elite?:boolean;
}
export type RespawnPolicy={kind:'timed';ms:number}|{kind:'once'};
export interface EncounterDefinition {
 id:string; name:string; region:number; difficulty:DifficultyId;
 /** hostile: attacks on sight. passive: only answers an attack. */
 mood:'hostile'|'passive';
 /** Members follow this faction's standing with Gruk instead of always being hostile. */
 faction?:FactionId;
 /** How near Gruk must come, how far the alarm carries and how far from home members will follow. */
 detect:number; alarm:number; leash:number;
 members:readonly EncounterMember[];
 /** Points the group walks between while undisturbed. */
 patrol?:readonly Spot[];
 /** Arrive once, when half the first members have fallen or as soon as the alarm is raised. */
 reinforcements?:{when:'half'|'alarm';delay:number;announce:string;members:readonly EncounterMember[]};
 respawn:RespawnPolicy;
}
const minutes=(count:number)=>count*60_000;
const member=(slot:string,creature:string,role:RoleId,x:number,y:number,extra:Partial<EncounterMember>={}):EncounterMember=>({slot,creature,role,at:[x,y],...extra});

/** Off the paths and away from region entrances, so that every one of them can be walked around. */
export const encounters:readonly EncounterDefinition[]=[
 {id:'creek-rat-nest',name:'Creekbank Rat Nest',region:5,difficulty:'easy',mood:'hostile',detect:52,alarm:70,leash:95,respawn:{kind:'timed',ms:minutes(12)},
  members:[member('a','giant-rat','grunt',42,124),member('b','giant-rat','skirmisher',66,122),member('c','giant-rat','grunt',50,146)]},
 {id:'briar-pack',name:'The Briar Pack',region:7,difficulty:'standard',mood:'hostile',detect:66,alarm:90,leash:125,respawn:{kind:'timed',ms:minutes(14)},
  patrol:[[304,452],[316,424]],
  members:[member('a','forest-wolf','grunt',304,446,{name:'Pack Leader'}),member('b','forest-wolf','skirmisher',286,464),member('c','forest-wolf','skirmisher',322,464)]},
 {id:'goblin-watchfire',name:'Goblin Watchfire',region:2,difficulty:'standard',mood:'hostile',faction:'goblins',detect:80,alarm:110,leash:135,respawn:{kind:'timed',ms:minutes(15)},
  members:[member('guard','goblin-warrior','guardian',264,166),member('scout','goblin-scout','grunt',290,174),
   member('bow','goblin-archer','archer',308,150),member('mender','goblin-scavenger','support',284,140,{name:'Goblin Salvekeeper'})]},
 {id:'bandit-toll-crew',name:'The Toll Crew',region:8,difficulty:'challenging',mood:'hostile',detect:88,alarm:120,leash:140,respawn:{kind:'timed',ms:minutes(18)},
  members:[member('enforcer','bandit-enforcer','brute',262,366),member('cutthroat','bandit-cutthroat','skirmisher',294,364),member('scout','bandit-scout','grunt',276,394)],
  reinforcements:{when:'half',delay:1400,announce:'More bandits answer the shouting.',members:[member('bow','bandit-scout','archer',322,342,{name:'Bandit Bowman'}),member('second','bandit-cutthroat','skirmisher',322,372)]}},
 {id:'sleepless-watch',name:'The Sleepless Watch',region:6,difficulty:'elite',mood:'hostile',detect:74,alarm:110,leash:130,respawn:{kind:'timed',ms:minutes(20)},
  members:[member('left','restless-skeleton','guardian',268,150),
   member('bow','restless-skeleton','archer',316,136,{name:'Bone Archer'}),member('ghoul','grave-ghoul','brute',292,158,{name:'Barrow Ghoul',elite:true})]},
];
export const encounterById=(id:string)=>encounters.find(entry=>entry.id===id);
/** Slots of first members and reinforcements alike. */
export const encounterMembers=(definition:EncounterDefinition)=>[...definition.members,...definition.reinforcements?.members??[]];
