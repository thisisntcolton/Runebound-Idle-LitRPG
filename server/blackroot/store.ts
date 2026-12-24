import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import pg from 'pg';
export interface Account { id:string; name:string; characterId:string; muted:string[]; blocked:string[] }
export interface Session { accountId:string; expires:number; roomId?:string }
export interface Report { id:string; reporter:string; target:string; reason:string; at:number; roomId:string; evidence:{text:string;at:number}[] }
export interface Durable { accounts:Record<string,Account>; sessions:Record<string,Session>; reports:Report[]; tickets:Record<string,number> }
export const empty=():Durable=>({accounts:{},sessions:{},reports:[],tickets:{}});
export interface Store { data:Durable; persist():Promise<void>; close():Promise<void> }
/** Single-writer store. Production uses a private dedicated PostgreSQL database/schema. */
export async function openStore(options:{file?:string;databaseUrl?:string}):Promise<Store> {
  let data=empty();let pool:pg.Pool|undefined;
  if(options.databaseUrl){
    pool=new pg.Pool({connectionString:options.databaseUrl,max:2,connectionTimeoutMillis:5000});
    await pool.query('CREATE TABLE IF NOT EXISTS blackroot_online_foundation (id integer PRIMARY KEY CHECK(id=1), payload jsonb NOT NULL)');
    // A singleton advisory lock prevents accidental dual authoritative writers.
    const lock=await pool.connect();
    const result=await lock.query('SELECT pg_try_advisory_lock(661933001) AS locked');
    if(!result.rows[0].locked){lock.release();await pool.end();throw new Error('online_store_already_owned');}
    const rows=await pool.query('SELECT payload FROM blackroot_online_foundation WHERE id=1');
    if(rows.rows.length)data=rows.rows[0].payload;
    return queueStore(data,async snapshot=>{await pool!.query('INSERT INTO blackroot_online_foundation(id,payload) VALUES(1,$1) ON CONFLICT(id) DO UPDATE SET payload=$1',[snapshot]);},async()=>{await lock.query('SELECT pg_advisory_unlock(661933001)');lock.release();await pool!.end();});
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
