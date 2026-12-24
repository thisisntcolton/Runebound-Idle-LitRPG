import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { openPostgres } from './postgres.js';
export interface Account { id:string; name:string; characterId:string; muted:string[]; blocked:string[]; appearance?:{model:'gruk'}; preferences?:{chatVisible:boolean} }
export interface Session { accountId:string; expires:number; roomId?:string; authorizedUntil?:number }
export interface Report { id:string; reporter:string; target:string; reason:string; at:number; roomId:string; evidence:{text:string;at:number}[]; status?:'open'|'resolved'; resolution?:string; resolvedBy?:string; resolvedAt?:number; decisions?:{actor:string;resolution:string;at:number}[] }
export interface ModerationAction { id:string; actor:string; target:string; kind:'chat-restrict'|'suspend'|'ban'|'revoke'; reason:string; at:number; until?:number; reverses?:string }
export interface Durable { accounts:Record<string,Account>; sessions:Record<string,Session>; reports:Report[]; tickets:Record<string,number>; actions?:ModerationAction[]; control?:{online:boolean;chatEnabled:boolean} }
export const empty=():Durable=>({accounts:{},sessions:{},reports:[],tickets:{},actions:[]});
export interface StoreMetrics { queries:number; failures:number; maxQueryMs:number; totalQueryMs:number; connections:number; revision:number }
export interface Store { data:Durable; persist():Promise<void>; close():Promise<void>; health?():Promise<boolean>; metrics?():StoreMetrics }
/** Single-writer store. Production uses a private dedicated PostgreSQL database/schema. */
export async function openStore(options:{file?:string;databaseUrl?:string}):Promise<Store> {
  let data=empty();
  if(options.databaseUrl){
    return openPostgres(options.databaseUrl);
  }
  if(!options.file)throw new Error('persistence_required');
  await mkdir(dirname(options.file),{recursive:true});
  try{data=JSON.parse(await readFile(options.file,'utf8'));}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
  return queueStore(data,async snapshot=>{const temp=options.file+'.tmp';await writeFile(temp,snapshot,{mode:0o600});await rename(temp,options.file!);});
}
function queueStore(data:Durable,write:(snapshot:string)=>Promise<void>,end=async()=>{}):Store {
  let queue=Promise.resolve();
  return {data,persist(){const snapshot=JSON.stringify(data);const operation=queue.then(()=>write(snapshot));queue=operation.catch(()=>{});return operation;},async close(){await queue;await end();}};
}
