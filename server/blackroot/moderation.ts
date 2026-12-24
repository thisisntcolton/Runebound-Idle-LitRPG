import { randomUUID } from 'node:crypto';
import type { Durable,ModerationAction } from './store.js';
export function restrictions(data:Durable,accountId:string,now=Date.now()){
  const actions=data.actions??[];const reversed=new Set(actions.filter(a=>a.kind==='revoke').map(a=>a.reverses));
  const active=actions.filter(a=>a.target===accountId&&a.kind!=='revoke'&&!reversed.has(a.id)&&(a.kind==='ban'||(a.until??0)>now));
  return {chat:active.some(a=>a.kind==='chat-restrict'),suspended:active.some(a=>a.kind==='suspend'||a.kind==='ban')};
}
export function recordModeration(data:Durable,actor:string,input:Record<string,unknown>):ModerationAction{
  if(typeof input.target!=='string'||!Object.hasOwn(data.accounts,input.target))throw Error('account_not_found');
  if(typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.length>300)throw Error('invalid_reason');
  if(!['chat-restrict','suspend','ban','revoke'].includes(String(input.kind)))throw Error('invalid_action');
  const kind=input.kind as ModerationAction['kind'];const now=Date.now();const actions=data.actions??=[];
  const action:ModerationAction={id:randomUUID(),actor,target:input.target,kind,reason:input.reason.trim(),at:now};
  if(kind==='revoke'){
    const original=actions.find(a=>a.id===input.reverses&&a.target===input.target&&a.kind!=='revoke');
    if(!original||actions.some(a=>a.reverses===original.id))throw Error('invalid_reversal');action.reverses=original.id;
  }else if(kind!=='ban'){
    if(typeof input.durationSeconds!=='number'||!Number.isSafeInteger(input.durationSeconds)||input.durationSeconds<1||input.durationSeconds>365*86400)throw Error('invalid_duration');
    action.until=now+input.durationSeconds*1000;
  }
  actions.push(action);return action;
}
