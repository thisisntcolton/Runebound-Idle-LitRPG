import {normalizeEvent,valueAt} from './context.js';
import {hydrateEntities} from './entities.js';
import {missingTokens,renderContext,renderTemplate,styleProfile} from './language.js';

let seedSerial=0;
export function createNarrativeRandom(seed=(Date.now()^Math.floor(performance.now()*1000)^++seedSerial)>>>0) {
  let state=seed>>>0;
  return ()=>{
    state=(state+0x6d2b79f5)>>>0;
    let sample=Math.imul(state^(state>>>15),state|1);
    sample^=sample+Math.imul(sample^(sample>>>7),sample|61);
    return ((sample^(sample>>>14))>>>0)/4294967296;
  };
}
const defaultRandom=createNarrativeRandom();

function rank(row,game) {
  return [Number(row.scope===game),row.tag==='any'?0:row.tag.split('/').length,
    Object.keys(row.requires).length,Number(!!row.styles)+Number(!!row.tones)];
}
function compare(left,right) {
  return (left[0]-right[0])||(left[1]-right[1])||(left[2]-right[2])||(left[3]-right[3]);
}
function evaluate(registry,context,style,recent,trace) {
  const values=renderContext(context,style);
  const eligible=[];
  const scoped=registry.candidates(context.game,context.type,context.outcome,trace?undefined:context.tags);
  const excluded=new Set(style.recentLimit?recent.slice(-style.recentLimit):[]);
  let freshCount=0;
  for(const row of scoped){
    const reasons=[];
    if(row.tag!=='any'&&!context.tags.has(row.tag)) reasons.push('tag not matched');
    if(row.styles&&!row.styles.includes(style.id)||row.tones&&!row.tones.includes(style.tone)) reasons.push('style or tone not matched');
    for(const [path,expected] of Object.entries(row.requires)){
      if(valueAt(values,path)!==expected) reasons.push('requirement not matched: '+path);
    }
    if(trace) reasons.push(...missingTokens(row.tokens,values).map(token=>'missing '+token));
    const text=reasons.length?null:renderTemplate(row.text,row.tokens,values);
    if(!text&&!reasons.length) reasons.push('unrenderable template');
    const isRecent=excluded.has(row.id);
    const priority=rank(row,context.game);
    if(trace) trace.push({id:row.id,scope:row.scope,tag:row.tag,weight:row.weight,text,priority,recent:isRecent,reasons});
    if(text){
      eligible.push({row,text,priority,isRecent});
      if(!isRecent) freshCount++;
    }
  }
  let best=[],priority=[-1,-1,-1,-1];
  for(const candidate of eligible){
    if(freshCount&&candidate.isRecent) continue;
    const difference=compare(candidate.priority,priority);
    if(difference>0){best=[];priority=candidate.priority;}
    if(difference>=0) best.push(candidate);
  }
  return best;
}

export function resolveNarration(registry,context,{style=styleProfile(),recent=[],random=defaultRandom}={}) {
  const best=evaluate(registry,context,style,recent);
  if(!best.length) return null;
  const roll=random();
  if(!Number.isFinite(roll)||roll<0||roll>=1) throw Error('Narration RNG must return a value in [0, 1)');
  let ticket=roll*best.reduce((sum,entry)=>sum+entry.row.weight,0);
  const {row,text}=best.find(entry=>(ticket-=entry.row.weight)<0)??best.at(-1);
  return {id:row.id,event:context.type,outcome:context.outcome,text,...(context.id?{eventId:context.id}:{})};
}

export function createNarrativeMemory({readRecent,writeRecent,readReceipt,writeReceipt,history}) {
  return {
    recent:()=>readRecent()||[],
    receipt:eventId=>readReceipt?.(eventId),
    history:query=>history?.query(query)||[],
    remember(receipt,limit){
      writeRecent(limit?[...(readRecent()||[]),receipt.id].slice(-limit):[]);
      if(receipt.eventId) writeReceipt?.(receipt.eventId,receipt);
    },
  };
}

export function createNarrativeAdapter({game,registry,entities,adapt=event=>event,style=styleProfile(),random=createNarrativeRandom()}) {
  function contextFor(event,memory) {
    const context=adapt(event,memory);
    // Validate the host input before profile tags are merged into it.
    if(entities) normalizeEvent(game,context);
    return normalizeEvent(game,hydrateEntities(game,context,entities));
  }
  return {
    select(event,recent=[]){
      return resolveNarration(registry,contextFor(event),{style,recent,random});
    },
    inspect(event,recent=[]){
      const context=contextFor(event);
      const candidates=[];
      const best=evaluate(registry,context,style,recent,candidates);
      return {game,type:context.type,outcome:context.outcome,tags:[...context.tags],candidates,
        finalists:best.map(entry=>entry.row.id),
        fallback:!best.length?'original-feedback':best[0].row.scope==='universal'?'universal':
          best[0].row.tag==='any'?'generic':!context.directTags.has(best[0].row.tag)?'hierarchical':'specific'};
    },
    describe(event,memory){
      const context=contextFor(event,memory);
      const saved=context.id&&memory?.receipt?.(context.id);
      if(saved) return saved;
      const receipt=resolveNarration(registry,context,{style,recent:memory?.recent()||[],random});
      if(receipt) memory?.remember(receipt,style.recentLimit);
      return receipt;
    },
  };
}
