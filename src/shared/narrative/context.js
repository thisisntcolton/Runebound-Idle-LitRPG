export const identifier = /^[a-z][a-z0-9_-]*$/;
export const hierarchy = /^[a-z][a-z0-9_-]*(?:\/[a-z][a-z0-9_-]*)*$/;
const unsafe = new Set(['__proto__','prototype','constructor']);
const roots = new Set(['game','type','outcome','actor','target','action','environment','history','metadata']);
const object = value => !!value && typeof value==='object' && !Array.isArray(value);
export const scalar = value => typeof value==='string'||typeof value==='boolean'||Number.isFinite(value);

export function validPath(path) {
  const parts = path.split('.');
  return roots.has(parts[0]) && parts.every(part=>/^[a-z][a-z0-9_-]*$/i.test(part)&&!unsafe.has(part)) &&
    (['game','type','outcome'].includes(parts[0])?parts.length===1:parts.length>1);
}

export function valueAt(record,path) {
  for(const key of path.split('.')){
    if(!object(record)||!Object.hasOwn(record,key)) return undefined;
    record=record[key];
  }
  return record;
}

export function normalizeEvent(game,input) {
  if(typeof game!=='string'||!identifier.test(game)||game==='universal'||!object(input)||
    typeof input.type!=='string'||!identifier.test(input.type)||typeof input.outcome!=='string'||!identifier.test(input.outcome)) throw Error('Invalid narrative event');
  const normalized={game,type:input.type,outcome:input.outcome};
  if(input.id!==undefined){
    if(typeof input.id!=='string'||!input.id.trim()) throw Error('Invalid narrative event ID');
    normalized.id=input.id;
  }
  if(input.viewerId!==undefined){
    if(!['string','number'].includes(typeof input.viewerId)||!scalar(input.viewerId)) throw Error('Invalid viewer ID');
    normalized.viewerId=input.viewerId;
  }
  for(const group of ['actor','target','action','environment','history','metadata']){
    if(input[group]!==undefined&&!object(input[group])) throw Error('Invalid narrative context: '+group);
    normalized[group]=input[group]||{};
  }
  if(input.tags!==undefined&&(!Array.isArray(input.tags)||input.tags.some(tag=>typeof tag!=='string'||!hierarchy.test(tag)))) {
    throw Error('Invalid narrative context tags');
  }
  normalized.directTags=new Set(input.tags||[]);
  normalized.tags=new Set(normalized.directTags);
  for(const tag of normalized.tags){
    const parent=tag.lastIndexOf('/');
    if(parent!==-1) normalized.tags.add(tag.slice(0,parent));
  }
  return normalized;
}
