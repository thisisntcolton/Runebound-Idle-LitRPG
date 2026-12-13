import {normalizeEvent,valueAt} from './context.js';
import {renderContext,renderTemplate,styleProfile} from './language.js';

function rank(row,game) {
  return [Number(row.scope===game),row.tag==='any'?0:row.tag.split('/').length,
    Object.keys(row.requires).length,Number(!!row.styles)+Number(!!row.tones)];
}
function compare(left,right) {
  return (left[0]-right[0])||(left[1]-right[1])||(left[2]-right[2])||(left[3]-right[3]);
}

export function resolveNarration(registry,context,{style=styleProfile(),recent=[],random=Math.random}={}) {
  const values=renderContext(context,style);
  const eligible=[];
  for(const row of registry.candidates(context.game,context.type,context.outcome)){
    if(row.tag!=='any'&&!context.tags.has(row.tag)||row.styles&&!row.styles.includes(style.id)||
      row.tones&&!row.tones.includes(style.tone)||
      !Object.entries(row.requires).every(([path,expected])=>valueAt(values,path)===expected)) continue;
    const text=renderTemplate(row.text,row.tokens,values);
    if(text) eligible.push({row,text});
  }
  if(!eligible.length) return null;
  const excluded=new Set(style.recentLimit?recent.slice(-style.recentLimit):[]);
  const fresh=eligible.filter(({row})=>!excluded.has(row.id));
  let best=[],priority=[-1,-1,-1,-1];
  for(const candidate of fresh.length?fresh:eligible){
    const next=rank(candidate.row,context.game);
    const difference=compare(next,priority);
    if(difference>0){best=[];priority=next;}
    if(difference>=0) best.push(candidate);
  }
  const roll=random();
  if(!Number.isFinite(roll)||roll<0||roll>=1) throw Error('Narration RNG must return a value in [0, 1)');
  const {row,text}=best[Math.floor(roll*best.length)];
  return {id:row.id,event:context.type,outcome:context.outcome,text,...(context.id?{eventId:context.id}:{})};
}

export function createNarrativeMemory({readRecent,writeRecent,readReceipt,writeReceipt}) {
  return {
    recent:()=>readRecent()||[],
    receipt:eventId=>readReceipt?.(eventId),
    remember(receipt,limit){
      writeRecent(limit?[...(readRecent()||[]),receipt.id].slice(-limit):[]);
      if(receipt.eventId) writeReceipt?.(receipt.eventId,receipt);
    },
  };
}

export function createNarrativeAdapter({game,registry,adapt=event=>event,style=styleProfile(),random=Math.random}) {
  function select(event,recent=[]){
    return resolveNarration(registry,normalizeEvent(game,adapt(event)),{style,recent,random});
  }
  return {
    select,
    describe(event,memory){
      const context=normalizeEvent(game,adapt(event));
      const saved=context.id&&memory?.receipt?.(context.id);
      if(saved) return saved;
      const receipt=resolveNarration(registry,context,{style,recent:memory?.recent()||[],random});
      if(receipt) memory?.remember(receipt,style.recentLimit);
      return receipt;
    },
  };
}
