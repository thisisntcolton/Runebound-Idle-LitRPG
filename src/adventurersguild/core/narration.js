import {narrationPacks} from '../data/narration/index.js';
import {guildEntities} from '../data/narration/entities.js';
import {createNarrativeAdapter,createNarrativeMemory} from '../../shared/narrative/engine.js';
import {assertFallbacks,createNarrativeRegistry} from '../../shared/narrative/registry.js';
import {styleProfile} from '../../shared/narrative/language.js';
import {universalNarration} from '../../shared/narrative/universal.js';

const GAME='adventurers-guild';
const guildStyle=styleProfile({id:'living-gamebook',tone:'fantasy',perspective:'third',recentLimit:8});
const outcomes={
  attack:['hit','miss','critical'],heal:['success'],defeat:['unconscious'],
  check:['success','failure'],social:['success','failure'],rest:['success'],
};
const tagPaths={
  any:'any',melee:'melee',ranged:'ranged',sword:'melee/sword',bow:'ranged/bow',wolf_bite:'melee/bite/wolf',
};
const variables={
  actor:'actor.name',target:'target.name',target_possessive:'target.possessive',weapon:'action.instrument.phrase',
};
const roles=['player','companion','enemy','npc'];
const slug=/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const isSlug=value=>typeof value==='string'&&slug.test(value);
const legacyRequirements={
  actorRole:['actor.role',['attack','heal','check','social'],value=>roles.includes(value)],
  targetRole:['target.role',['attack','heal','defeat'],value=>roles.includes(value)],
  weapon:['action.instrument.id',['attack'],isSlug],
  creature:['actor.kind',['attack'],isSlug],
  skill:['action.skill',['check','social'],isSlug],
  spell:['action.spell',['heal'],isSlug],
  rest:['action.rest',['rest'],value=>['short','long'].includes(value)],
  continues:['environment.continues',['defeat'],value=>typeof value==='boolean'],
  retry:['history.retry',['check','social'],value=>typeof value==='boolean'],
};
const allowedVariables={
  attack:Object.keys(variables),heal:['actor','target','target_possessive'],
  defeat:['target','target_possessive'],rest:[],check:['actor'],social:['actor'],
};

function adaptEntry(row) {
  const {id,event,outcome,tag}=row;
  if(!Object.hasOwn(outcomes,event)||!outcomes[event].includes(outcome)) throw Error('Unsupported narration event/outcome: '+id);
  if(!Object.hasOwn(tagPaths,tag)||tag!=='any'&&event!=='attack') throw Error('Unsupported narration tag: '+id);
  if(Object.keys(row).some(key=>!['id','event','outcome','tag','text','requires'].includes(key))) throw Error('Unexpected narration field: '+id);
  if(typeof row.text!=='string') throw Error('Invalid narration text: '+id);
  if(row.requires!==undefined&&(!row.requires||typeof row.requires!=='object'||Array.isArray(row.requires))) throw Error('Invalid narration requirements: '+id);

  const requires={};
  for(const [key,value] of Object.entries(row.requires||{})){
    const [path,events,validate]=legacyRequirements[key]||[];
    if(!path||!events.includes(event)||!validate(value)) throw Error('Invalid narration requirement '+key+': '+id);
    requires[path]=value;
  }
  const text=row.text.replaceAll(/\{(\w+)\}/g,(_,token)=>{
    if(!allowedVariables[event].includes(token)) throw Error('Invalid narration placeholder: '+id);
    if(token==='weapon'&&!['melee','sword','bow','ranged'].includes(tag)&&!row.requires?.weapon) throw Error('Unconfirmed weapon placeholder: '+id);
    return '{'+variables[token]+'}';
  });
  return {id,event,outcome,tag:tagPaths[tag],text,requires};
}

export function compileNarration(packs,{requireFallbacks=true}={}) {
  const adapted=packs.map(({manifest,files},i)=>{
    if(manifest.schemaVersion!==1) throw Error('Unsupported Guild narration schema version');
    return {
      manifest:{...manifest,schemaVersion:2,id:'guild-legacy-'+(i+1),scope:GAME},
      files:Object.fromEntries(Object.entries(files).map(([path,rows])=>[path,Array.isArray(rows)?rows.map(adaptEntry):rows])),
    };
  });
  const registry=createNarrativeRegistry([...adapted,universalNarration]);
  if(requireFallbacks) assertFallbacks(registry,GAME,outcomes);
  return registry;
}

export const narrationLibrary=compileNarration(narrationPacks);
export function registerGuildNarration(pack){
  if(!['adventurers-guild','universal'].includes(pack?.manifest?.scope)) throw Error('Foreign Guild narration pack');
  narrationLibrary.register(pack);
}
export const narrationSlug=name=>name?.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function attackNarration(actor,target,outcome) {
  const weapon=narrationSlug(actor.weapon);
  const known=guildEntities.resolve(GAME,{profileId:weapon});
  const creature=guildEntities.resolve(GAME,{profileId:narrationSlug(actor.kind)});
  const ordinaryMelee=actor.weapon==='Attack'&&actor.range<=5;
  return {
    event:'attack',outcome,actor:actor.name,target:target.name,actorId:actor.id,targetId:target.id,
    actorRole:actor.role,targetRole:target.role,creature:narrationSlug(actor.kind),targetKind:narrationSlug(target.kind),
    weapon:known.phrase?weapon:undefined,weaponPhrase:known.phrase,
    tags:ordinaryMelee?['melee',...(creature.standardMeleeTags||[])]:known.legacyTags||[],
  };
}

function adaptEvent(context) {
  return {
    type:context.event,outcome:context.outcome,
    actor:{id:context.actorId,name:context.actor,role:context.actorRole,profileId:context.creature,kind:context.creature,...context.actorFacts},
    target:{id:context.targetId,name:context.target,role:context.targetRole,profileId:context.targetKind,kind:context.targetKind,...context.targetFacts},
    action:{instrument:{id:context.weapon,profileId:context.weapon,phrase:context.weaponPhrase},skill:context.skill,spell:context.spell,rest:context.rest,...context.action},
    tags:context.tags?.map(tag=>tagPaths[tag]||tag),
    environment:{...context.environment,continues:context.continues},
    history:{...context.history,retry:context.retry},
    metadata:context.metadata,
  };
}

const adapter=createNarrativeAdapter({game:GAME,registry:narrationLibrary,entities:guildEntities,adapt:adaptEvent,style:guildStyle});
export function selectNarration(context,recent=[],random,library=narrationLibrary) {
  return createNarrativeAdapter({game:GAME,registry:library,entities:guildEntities,adapt:adaptEvent,style:guildStyle,random}).select(context,recent);
}

export function narrate(owner,context) {
  return adapter.describe(context,createNarrativeMemory({
    readRecent:()=>owner.narrationRecent,
    writeRecent:recent=>{owner.narrationRecent=recent;},
  }));
}
