import {hierarchy,identifier} from './context.js';

const groups=['characteristics','personality','disposition','relationship','pronouns'];
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);

export function createEntityRegistry() {
  const scopes=new Map();
  return {
    register(scope,profiles){
      if(typeof scope!=='string'||!identifier.test(scope)||!Array.isArray(profiles)) throw Error('Invalid entity registration');
      const catalog=new Map(scopes.get(scope));
      for(const profile of profiles){
        if(!record(profile)||typeof profile.id!=='string'||!identifier.test(profile.id)||
          typeof profile.kind!=='string'||!identifier.test(profile.kind)||catalog.has(profile.id)) throw Error('Invalid or duplicate entity profile: '+profile?.id);
        if(profile.family!==undefined&&(typeof profile.family!=='string'||!hierarchy.test(profile.family))) throw Error('Invalid entity family: '+profile.id);
        for(const key of ['capabilities','tags']){
          if(profile[key]!==undefined&&(!Array.isArray(profile[key])||profile[key].some(value=>typeof value!=='string'||!hierarchy.test(value)))) {
            throw Error('Invalid entity '+key+': '+profile.id);
          }
        }
        if(groups.some(group=>profile[group]!==undefined&&!record(profile[group]))) throw Error('Invalid entity traits: '+profile.id);
        catalog.set(profile.id,structuredClone(profile));
      }
      scopes.set(scope,catalog);
    },
    resolve(scope,entity={}){
      if(!record(entity)) throw Error('Invalid runtime entity');
      const profile=scopes.get(scope)?.get(entity.profileId)||scopes.get('universal')?.get(entity.profileId);
      if(!profile){
        const {profileId,...runtime}=entity;
        return runtime;
      }
      const merged={...structuredClone(profile),...entity,id:entity.id,profileId:profile.id};
      for(const group of groups) if(profile[group]||entity[group]) merged[group]={...profile[group],...entity[group]};
      return merged;
    },
  };
}

export function hydrateEntities(game,event,registry) {
  if(!registry) return event;
  const actor=registry.resolve(game,event.actor);
  const target=registry.resolve(game,event.target);
  const instrument=registry.resolve(game,event.action?.instrument);
  const ability=registry.resolve(game,event.action?.ability);
  const location=registry.resolve(game,event.environment?.locationEntity);
  const conditions=(event.environment?.conditions||[]).map(condition=>registry.resolve(game,condition));
  const tags=[...(event.tags||[])];
  for(const [slot,entity] of [['actor',actor],['target',target],['instrument',instrument],['ability',ability],['location',location],...conditions.map(condition=>['condition',condition])]){
    if(entity.profileId) tags.push(slot+'/entity/'+entity.profileId);
    if(entity.kind) tags.push(slot+'/kind/'+entity.kind);
    if(entity.family) tags.push(slot+'/family/'+entity.family);
    for(const capability of entity.capabilities||[]) tags.push(slot+'/capability/'+capability);
    tags.push(...(entity.tags||[]));
  }
  return {...event,actor,target,tags,action:{...event.action,instrument,ability},
    environment:{...event.environment,locationEntity:location,conditions}};
}
