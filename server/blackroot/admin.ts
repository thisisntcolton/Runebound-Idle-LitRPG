import type { IncomingMessage,ServerResponse } from 'node:http';
import {createHash,timingSafeEqual} from 'node:crypto';
import {recordModeration} from './moderation.js';
import type {Store} from './store.js';
export function adminHandler(options:{store:Store;keys:Record<string,string>;persist:()=>Promise<void>;metrics:()=>unknown;control:(data:Record<string,unknown>,actor:string)=>Promise<void>;enforce:()=>void}){
  return async(req:IncomingMessage,res:ServerResponse)=>{
    if(!req.url?.startsWith('/admin/'))return false;
    const json=(data:unknown,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
    const token=req.headers.authorization?.startsWith('Bearer ')?req.headers.authorization.slice(7):'';
    const digest=(value:string)=>createHash('sha256').update(value).digest();
    const actor=token&&!req.headers.origin?Object.entries(options.keys).find(([,key])=>timingSafeEqual(digest(key),digest(token)))?.[0]:undefined;
    if(!actor){json({error:'admin_unauthorized'},401);return true;}
    const url=new URL(req.url,'http://internal');
    try{
      if(req.method==='GET'&&url.pathname==='/admin/metrics'){json(options.metrics());return true;}
      if(req.method==='GET'&&url.pathname==='/admin/reports'){const status=url.searchParams.get('status')??'open';json({reports:options.store.data.reports.filter(r=>status==='all'||(r.status??'open')===status).slice(-100)});return true;}
      if(req.method==='GET'&&url.pathname==='/admin/audit'){json({actions:options.store.data.actions?.slice(-100)??[]});return true;}
      if(req.method==='GET'&&url.pathname==='/admin/account'){const id=url.searchParams.get('id');const account=Object.values(options.store.data.accounts).find(a=>a.id===id||a.characterId===id);json(account?{account:{id:account.id,characterId:account.characterId,name:account.name}}:{error:'account_not_found'},account?200:404);return true;}
      if(req.method!=='POST'||req.headers['content-type']?.split(';')[0]!=='application/json'){json({error:'invalid_request'},400);return true;}
      let raw='';for await(const part of req){raw+=part;if(Buffer.byteLength(raw)>2048)throw Error('invalid_request');}
      const data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))throw Error('invalid_request');
      if(url.pathname==='/admin/control'){await options.control(data,actor);json({ok:true});return true;}
      if(url.pathname==='/admin/moderation'){
        const action=recordModeration(options.store.data,actor,data);await options.persist();options.enforce();json({action});return true;
      }
      const match=url.pathname.match(/^\/admin\/reports\/([0-9a-f-]{36})\/resolve$/);
      if(match){
        const report=options.store.data.reports.find(r=>r.id===match[1]);if(!report)throw Error('report_not_found');
        if(typeof data.resolution!=='string'||data.resolution.trim().length<3||data.resolution.length>300)throw Error('invalid_resolution');
        const at=Date.now();report.decisions=[...(report.decisions??[]),{actor,resolution:data.resolution.trim(),at}].slice(-50);
        Object.assign(report,{status:'resolved',resolution:data.resolution.trim(),resolvedBy:actor,resolvedAt:at});await options.persist();json({ok:true});return true;
      }
      json({error:'not_found'},404);
    }catch(error){const code=error instanceof SyntaxError?'invalid_request':error instanceof Error?error.message:'invalid_request';json({error:/^(invalid_|account_|report_|persistence_|online_|service_)/.test(code)?code:'operation_failed'},400);}
    return true;
  };
}
