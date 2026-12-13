import {hierarchy,identifier,scalar,validPath} from './context.js';
import {templateTokens} from './language.js';

const fields=['id','event','outcome','tag','text','requires','styles','tones','weight'];
const entryId=/^([a-z0-9_]+\.)+[a-z0-9_]+$/;
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);

export function validatePack({manifest,files}) {
  if(!manifest||manifest.schemaVersion!==2) throw Error('Unsupported narration schema version');
  if(typeof manifest.id!=='string'||!identifier.test(manifest.id)||
    typeof manifest.scope!=='string'||!identifier.test(manifest.scope)) throw Error('Invalid narration library ID or scope');
  if(manifest.version!==undefined&&(typeof manifest.version!=='string'||!/^\d+\.\d+\.\d+$/.test(manifest.version))) throw Error('Invalid narrative library version');
  if(!record(manifest.files)||!record(files)||Object.keys(manifest.files).length!==Object.keys(files).length) {
    throw Error('Narration manifest file list does not match registered files');
  }
  const rows=[];
  for(const [path,entries] of Object.entries(files)){
    if(!Object.hasOwn(manifest.files,path)||!Array.isArray(entries)||manifest.files[path]!==entries.length) {
      throw Error('Narration count mismatch: '+path);
    }
    for(const entry of entries){
      if(!record(entry)||Object.keys(entry).some(key=>!fields.includes(key))) throw Error('Unexpected narration field');
      const {id,event,outcome,text,tag='any',requires={},styles,tones,weight=1}=entry;
      if(typeof id!=='string'||!entryId.test(id)) throw Error('Invalid narration ID: '+id);
      if(typeof event!=='string'||typeof outcome!=='string'||!identifier.test(event)||!identifier.test(outcome)) throw Error('Invalid narration event/outcome: '+id);
      if(typeof tag!=='string'||!hierarchy.test(tag)) throw Error('Invalid narration tag: '+id);
      if(!record(requires)||Object.entries(requires).some(([key,value])=>!validPath(key)||!scalar(value))) throw Error('Invalid narration requirement: '+id);
      for(const keys of [styles,tones]){
        if(keys!==undefined&&(!Array.isArray(keys)||!keys.length||keys.some(key=>typeof key!=='string'||!identifier.test(key)))) throw Error('Invalid narration style or tone: '+id);
      }
      if(!Number.isFinite(weight)||weight<=0||weight>1e9) throw Error('Invalid narration weight: '+id);
      const tokens=templateTokens(text);
      if(manifest.scope==='universal'&&tokens.some(token=>/^(metadata|environment|history)\./.test(token.replace(/^\?/,'')))){
        throw Error('Universal narration cannot interpolate private context: '+id);
      }
      rows.push(Object.freeze({id,event,outcome,tag,text,weight,tokens:Object.freeze(tokens),requires:Object.freeze({...requires}),
        styles:styles&&Object.freeze(styles.slice()),tones:tones&&Object.freeze(tones.slice()),scope:manifest.scope}));
    }
  }
  if(rows.length!==manifest.count) throw Error('Narration manifest total does not match registered entries');
  return rows;
}

export function createNarrativeRegistry(packs=[]) {
  const buckets=new Map();
  const scopes=new Map();
  const ids=new Set();
  const counts=[];
  function register(pack){
    const rows=validatePack(pack);
    const {id,scope}=pack.manifest;
    if(scopes.has(id)) throw Error('Duplicate narration library: '+id);
    const incoming=new Set();
    for(const row of rows){
      if(ids.has(row.id)||incoming.has(row.id)) throw Error('Invalid or duplicate narration ID: '+row.id);
      incoming.add(row.id);
    }
    scopes.set(id,scope);
    for(const row of rows){
      ids.add(row.id);
      const key=scope+'/'+row.event+'/'+row.outcome;
      if(!buckets.has(key)) buckets.set(key,new Map());
      const tags=buckets.get(key);
      if(!tags.has(row.tag)) tags.set(row.tag,[]);
      tags.get(row.tag).push(row);
    }
    counts.push(rows.length);
  }
  for(const pack of packs) register(pack);
  return {
    register,
    get counts(){return counts.slice();},
    candidates(game,event,outcome,activeTags){
      const collect=scope=>{
        const tags=buckets.get(scope+'/'+event+'/'+outcome);
        if(!tags) return [];
        return activeTags?[...new Set(['any',...activeTags])].flatMap(tag=>tags.get(tag)||[]):Array.from(tags.values()).flat();
      };
      return [...collect(game),...collect('universal')];
    },
  };
}

export function assertFallbacks(registry,game,pairs) {
  for(const [event,outcomes] of Object.entries(pairs)) for(const outcome of outcomes) {
    if(!registry.candidates(game,event,outcome).some(row=>row.tag==='any'&&!row.styles&&!row.tones&&!Object.keys(row.requires).length)){
      throw Error('Missing generic narration fallback: '+event+'/'+outcome);
    }
  }
}
