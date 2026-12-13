import {identifier,scalar,validPath,valueAt} from './context.js';

export function styleProfile({id='standard',tone='neutral',perspective='third',recentLimit=8}={}) {
  if(typeof id!=='string'||typeof tone!=='string'||!identifier.test(id)||!identifier.test(tone)||!['third','second','first'].includes(perspective)||
    !Number.isInteger(recentLimit)||recentLimit<0||recentLimit>100) throw Error('Invalid narrative style profile');
  return Object.freeze({id,tone,perspective,recentLimit});
}

function grammar(entity,context,style) {
  const name=typeof entity.name==='string'&&entity.name.trim()?entity.name:undefined;
  const isViewer=context.viewerId!==undefined&&entity.id===context.viewerId;
  const voice=isViewer?style.perspective:'third';
  const pronouns=entity.pronouns||{};
  const plural=pronouns.plural===true;
  const subject=voice==='first'?'I':voice==='second'?'you':pronouns.subject??name;
  const object=voice==='first'?'me':voice==='second'?'you':pronouns.object??name;
  const possessive=voice==='first'?'my':voice==='second'?'your':pronouns.possessive??
    (name?name+(name.endsWith('s')?'’':'’s'):undefined);
  return {...entity,name,subject,object,possessive,
    be:subject===undefined?undefined:voice==='first'?'am':voice==='second'||plural?'are':'is',
    verbSuffix:subject===undefined?undefined:voice==='third'&&!plural?'s':'',
  };
}

export function renderContext(context,style) {
  return {...context,actor:grammar(context.actor,context,style),target:grammar(context.target,context,style)};
}

export function templateTokens(text) {
  if(typeof text!=='string'||!text.trim()||text.length>1000) throw Error('Invalid narration text');
  const pattern=/\{([^{}]+)\}/g;
  const tokens=[...text.matchAll(pattern)].map(match=>match[1]);
  if(tokens.some(token=>!validPath(token))||/[{}]/.test(text.replaceAll(pattern,''))) throw Error('Invalid narration placeholder');
  return tokens;
}

export function renderTemplate(text,tokens,context) {
  for(const token of tokens){
    const value=valueAt(context,token);
    if(!scalar(value)||(typeof value==='string'&&!value.trim()&&!token.endsWith('.verbSuffix'))) return null;
  }
  const rendered=text.replaceAll(/\{([^{}]+)\}/g,(_,token)=>String(valueAt(context,token)));
  return rendered[0].toUpperCase()+rendered.slice(1);
}
