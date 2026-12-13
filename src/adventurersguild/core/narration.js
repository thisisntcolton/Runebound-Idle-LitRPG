import {narrationPacks} from '../data/narration/index.js';

const outcomes = {
  attack: ['hit','miss','critical'], heal: ['success'], defeat: ['unconscious'],
  check: ['success','failure'], social: ['success','failure'], rest: ['success'],
};
const tags = ['any','melee','ranged','sword','bow','wolf_bite'];
const supportedTags = {melee:1,ranged:1,sword:2,bow:2,wolf_bite:3,any:0};
const placeholders = ['actor','target','target_possessive','weapon'];
const roles = ['player','companion','enemy','npc'];
const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const requires = {
  actorRole: {events:['attack','heal','check','social'], valid:value=>roles.includes(value)},
  targetRole: {events:['attack','heal','defeat'], valid:value=>roles.includes(value)},
  weapon: {events:['attack'], valid:value=>typeof value==='string'&&slug.test(value)},
  creature: {events:['attack'], valid:value=>typeof value==='string'&&slug.test(value)},
  skill: {events:['check','social'], valid:value=>typeof value==='string'&&slug.test(value)},
  spell: {events:['heal'], valid:value=>typeof value==='string'&&slug.test(value)},
  rest: {events:['rest'], valid:value=>['short','long'].includes(value)},
  continues: {events:['defeat'], valid:value=>typeof value==='boolean'},
  retry: {events:['check','social'], valid:value=>typeof value==='boolean'},
};

function placeholdersOf(template) {
  return [...template.matchAll(/\{(\w+)\}/g)].map(match=>match[1]);
}

export function compileNarration(packs, {requireFallbacks=true}={}) {
  const byOutcome = new Map();
  const ids = new Set();
  const counts = [];
  for (const {manifest,files} of packs) {
    if(manifest.schemaVersion!==1) throw Error('Unsupported narration schema version');
    if(Object.keys(manifest.files).length!==Object.keys(files).length) throw Error('Narration manifest file list does not match registered files');
    let count=0;
    for (const [path, rows] of Object.entries(files)) {
      if(!Array.isArray(rows)||manifest.files[path]!==rows.length) throw Error('Narration count mismatch: '+path);
      for(const row of rows) {
        const {id,event,outcome,tag,text}=row;
        if(typeof id!=='string'||!/^([a-z0-9_]+\.)+[a-z0-9_]+$/.test(id)||ids.has(id)) throw Error('Invalid or duplicate narration ID: '+id);
        if(!Object.hasOwn(outcomes,event)||!outcomes[event].includes(outcome)) throw Error('Unsupported narration event/outcome: '+id);
        if(!tags.includes(tag)||tag!=='any'&&event!=='attack') throw Error('Unsupported narration tag: '+id);
        if(Object.keys(row).some(key=>!['id','event','outcome','tag','text','requires'].includes(key))) throw Error('Unexpected narration field: '+id);
        if(typeof text!=='string'||!text.trim()||text.length>1000) throw Error('Invalid narration text: '+id);
        const tokens=placeholdersOf(text);
        const allowed=event==='attack'?placeholders:event==='heal'?placeholders.slice(0,3):
          event==='defeat'?placeholders.slice(1,3):event==='rest'?[]:['actor'];
        if(tokens.some(token=>!allowed.includes(token))||/[{}]/.test(text.replaceAll(/\{\w+\}/g,''))) throw Error('Invalid narration placeholder: '+id);
        if(tokens.includes('weapon')&&!['melee','sword','bow','ranged'].includes(tag)&&!row.requires?.weapon) throw Error('Unconfirmed weapon placeholder: '+id);
        if(row.requires!==undefined&&(!row.requires||typeof row.requires!=='object'||Array.isArray(row.requires))) throw Error('Invalid narration requirements: '+id);
        for (const [key,value] of Object.entries(row.requires||{})) {
          if(!Object.hasOwn(requires,key)||!requires[key].events.includes(event)||!requires[key].valid(value)) throw Error('Invalid narration requirement '+key+': '+id);
        }
        const key=event+'/'+outcome;
        if(!byOutcome.has(key)) byOutcome.set(key,[]);
        byOutcome.get(key).push({...row,tokens});
        ids.add(id);
        count++;
      }
    }
    if(count!==manifest.count) throw Error('Narration manifest total does not match registered entries');
    counts.push(count);
  }
  if(requireFallbacks) {
    for(const [event,results] of Object.entries(outcomes)) for(const outcome of results) {
      if(!byOutcome.get(event+'/'+outcome)?.some(row=>row.tag==='any'&&!Object.keys(row.requires||{}).length)){
        throw Error('Missing generic narration fallback: '+event+'/'+outcome);
      }
    }
  }
  return {byOutcome,counts};
}

export const narrationLibrary = compileNarration(narrationPacks);
const canonical = name => name?.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const narrationSlug = canonical;
const weapons = {
  longsword: ['a longsword','melee','sword'], rapier: ['a rapier','melee','sword'],
  shortsword: ['a shortsword','melee','sword'], mace: ['a mace','melee'],
  dagger: ['a dagger','melee'], quarterstaff: ['a quarterstaff','melee'],
  warhammer: ['a warhammer','melee'], longbow: ['a longbow','ranged','bow'],
  shortbow: ['a shortbow','ranged','bow'],
};

export function attackNarration(actor,target,outcome) {
  const weapon = canonical(actor.weapon);
  const known = Object.hasOwn(weapons,weapon) ? weapons[weapon] : null;
  const ordinaryMelee = actor.weapon==='Attack' && actor.range<=5;
  const wolfBite = actor.kind==='wolf' && ordinaryMelee;
  return {
    event:'attack',outcome,actor:actor.name,target:target.name,
    actorRole:actor.role, targetRole:target.role, creature:canonical(actor.kind),
    weapon:known?weapon:undefined, weaponPhrase:known?.[0],
    tags:wolfBite?['melee','wolf_bite']:ordinaryMelee?['melee']:known?.slice(1)||[],
  };
}

export function selectNarration(context, recent=[], random=Math.random, library=narrationLibrary) {
  const {event,outcome}=context;
  const target=context.target;
  const words={
    actor:context.actor,target,
    target_possessive:target && (target.endsWith('s')?target+'’':target+'’s'),
    weapon:context.weaponPhrase,
  };
  const eligible=(library.byOutcome.get(event+'/'+outcome)||[]).filter(row=>
    (row.tag==='any'||context.tags?.includes(row.tag))&&
    Object.entries(row.requires||{}).every(([key,value])=>context[key]===value)&&
    row.tokens.every(token=>words[token]));
  if(!eligible.length) return null;
  const fresh=eligible.filter(row=>!recent.slice(-8).includes(row.id));
  const score=row=>supportedTags[row.tag]+Object.keys(row.requires||{}).length/10;
  const pool=fresh.length?fresh:eligible;
  const highest=Math.max(...pool.map(score));
  const best=pool.filter(row=>score(row)===highest);
  const row=best[Math.floor(random()*best.length)];
  const description=row.text.replaceAll(/\{(\w+)\}/g,(_,token)=>words[token]);
  return {id:row.id,event,outcome,text:description[0].toUpperCase()+description.slice(1)};
}

export function narrate(owner,context) {
  const recent=owner.narrationRecent||[];
  const receipt=selectNarration(context,recent);
  if(receipt) owner.narrationRecent=[...recent.slice(-7),receipt.id];
  return receipt;
}
