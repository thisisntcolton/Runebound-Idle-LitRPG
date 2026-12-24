import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { empty, type Durable, type Store, type StoreMetrics } from './store.js';

/** One authoritative writer. Relational constraints + atomic, serialized delta commits. */
export async function openPostgres(databaseUrl:string):Promise<Store> {
  const pool=new pg.Pool({connectionString:databaseUrl,max:3,connectionTimeoutMillis:5000,idleTimeoutMillis:30000,query_timeout:5000});
  const stats:StoreMetrics={queries:0,failures:0,maxQueryMs:0,totalQueryMs:0,connections:0,revision:0};
  let healthy=true,closed=false;pool.on('error',()=>{healthy=false;stats.failures++;});
  const owner=await pool.connect();owner.on('error',()=>{healthy=false;stats.failures++;});
  const query=async(sql:string,parameters:unknown[]=[])=>{
    const start=performance.now();stats.queries++;
    try{return await owner.query(sql,parameters);}catch(error){stats.failures++;throw error;}
    finally{const elapsed=performance.now()-start;stats.totalQueryMs+=elapsed;stats.maxQueryMs=Math.max(stats.maxQueryMs,elapsed);}
  };
  try{
    const lock=await query('SELECT pg_try_advisory_lock(661933001) AS locked');
    if(!lock.rows[0].locked)throw new Error('online_store_already_owned');
    await query('BEGIN');
    try{
      await query('CREATE SCHEMA IF NOT EXISTS br_online');await query('REVOKE ALL ON SCHEMA br_online FROM PUBLIC');
      await query('CREATE TABLE IF NOT EXISTS br_online.migrations (version integer PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
      for(const [version,name]of [[1,'001_online_relations.sql'],[2,'002_control_state.sql'],[3,'003_report_decisions.sql']] as const){
      const source=(await readFile(new URL('./migrations/'+name,import.meta.url),'utf8')).replace(/\r\n/g,'\n');const checksum=createHash('sha256').update(source).digest('hex');
      const applied=await query('SELECT checksum FROM br_online.migrations WHERE version=$1',[version]);
      if(applied.rows.length&&applied.rows[0].checksum!==checksum)throw new Error('migration_checksum_mismatch');
      if(!applied.rows.length){await query(source);await query('INSERT INTO br_online.migrations(version,checksum) VALUES($1,$2)',[version,checksum]);}
      }
      await query('COMMIT');
    }catch(error){await query('ROLLBACK');throw error;}
    const data=empty();
    const control=(await query('SELECT online,chat_enabled FROM br_online.control_state')).rows[0];if(control)data.control={online:control.online,chatEnabled:control.chat_enabled};
    for(const row of (await query('SELECT * FROM br_online.accounts')).rows)data.accounts[row.account_id]={id:row.account_id,name:row.display_name,characterId:row.character_id,appearance:row.appearance,preferences:row.preferences,muted:[],blocked:[]};
    for(const row of(await query('SELECT * FROM br_online.social_preferences')).rows){const account=data.accounts[row.owner_id],target=data.accounts[row.target_id];account[row.kind==='mute'?'muted':'blocked'].push(target.characterId);}
    for(const row of(await query('SELECT * FROM br_online.sessions')).rows)data.sessions[row.token_hash]={accountId:row.account_id,expires:Number(row.expires_ms),authorizedUntil:Number(row.authorized_until_ms),...(row.room_id?{roomId:row.room_id}:{})};
    for(const row of(await query('SELECT * FROM br_online.used_tickets')).rows)data.tickets[row.ticket_id]=Number(row.expires_ms);
    for(const row of(await query('SELECT * FROM br_online.reports ORDER BY created_ms')).rows)data.reports.push({id:row.report_id,reporter:row.reporter,target:row.target,reason:row.reason,at:Number(row.created_ms),roomId:row.room_id,evidence:row.evidence,status:row.status,decisions:row.decisions,...(row.status==='resolved'?{resolution:row.resolution,resolvedBy:row.resolved_by,resolvedAt:Number(row.resolved_ms)}:{})});
    for(const row of(await query('SELECT * FROM br_online.moderation_actions ORDER BY created_ms, action_id')).rows)data.actions!.push({id:row.action_id,actor:row.actor,target:row.target_id,kind:row.kind,reason:row.reason,at:Number(row.created_ms),...(row.until_ms?{until:Number(row.until_ms)}:{}),...(row.reverses?{reverses:row.reverses}:{})});
    let previous=empty();let queue=Promise.resolve();
    const save=async(next:Durable)=>{
      if(closed||!healthy)throw new Error('database_unavailable');
      await query('BEGIN');
      try{
        if(next.control&&JSON.stringify(next.control)!==JSON.stringify(previous.control))await query('INSERT INTO br_online.control_state(singleton,online,chat_enabled) VALUES(true,$1,$2) ON CONFLICT(singleton) DO UPDATE SET online=$1,chat_enabled=$2',[next.control.online,next.control.chatEnabled]);
        for(const account of Object.values(next.accounts)){
          const before=previous.accounts[account.id];if(JSON.stringify(before)===JSON.stringify(account))continue;
          await query('INSERT INTO br_online.accounts(account_id,character_id,display_name,appearance,preferences) VALUES($1,$2,$3,$4,$5) ON CONFLICT(account_id) DO UPDATE SET display_name=$3,appearance=$4,preferences=$5 WHERE br_online.accounts.character_id=$2',[account.id,account.characterId,account.name,JSON.stringify(account.appearance??{model:'gruk'}),JSON.stringify(account.preferences??{chatVisible:true})]);
        }
        const byCharacter=new Map(Object.values(next.accounts).map(account=>[account.characterId,account.id]));
        for(const account of Object.values(next.accounts)){
          const before=previous.accounts[account.id];if(before&&JSON.stringify([before.muted,before.blocked])===JSON.stringify([account.muted,account.blocked]))continue;
          await query('DELETE FROM br_online.social_preferences WHERE owner_id=$1',[account.id]);
          for(const [kind,list]of [['mute',account.muted],['block',account.blocked]] as const)for(const target of list){const targetId=byCharacter.get(target);if(!targetId)throw new Error('unknown_social_target');await query('INSERT INTO br_online.social_preferences(owner_id,target_id,kind) VALUES($1,$2,$3)',[account.id,targetId,kind]);}
        }
        // Remove old tokens before inserting a rotated per-account-unique token.
        for(const key of Object.keys(previous.sessions))if(!next.sessions[key])await query('DELETE FROM br_online.sessions WHERE token_hash=$1',[key]);
        for(const [key,session]of Object.entries(next.sessions))if(JSON.stringify(previous.sessions[key])!==JSON.stringify(session))await query('INSERT INTO br_online.sessions(token_hash,account_id,expires_ms,room_id,authorized_until_ms) VALUES($1,$2,$3,$4,$5) ON CONFLICT(token_hash) DO UPDATE SET expires_ms=$3,room_id=$4,authorized_until_ms=$5',[key,session.accountId,session.expires,session.roomId??null,session.authorizedUntil??session.expires]);
        for(const key of Object.keys(previous.tickets))if(!next.tickets[key])await query('DELETE FROM br_online.used_tickets WHERE ticket_id=$1',[key]);
        for(const [key,expires]of Object.entries(next.tickets))if(previous.tickets[key]!==expires)await query('INSERT INTO br_online.used_tickets(ticket_id,expires_ms) VALUES($1,$2) ON CONFLICT(ticket_id) DO UPDATE SET expires_ms=$2',[key,expires]);
        const oldReports=new Map(previous.reports.map(report=>[report.id,report]));
        for(const report of next.reports)if(JSON.stringify(oldReports.get(report.id))!==JSON.stringify(report))await query('INSERT INTO br_online.reports(report_id,reporter,target,reason,created_ms,room_id,evidence,status,resolution,resolved_by,resolved_ms,decisions) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(report_id) DO UPDATE SET status=$8,resolution=$9,resolved_by=$10,resolved_ms=$11,decisions=$12',[report.id,report.reporter,report.target,report.reason,report.at,report.roomId,JSON.stringify(report.evidence),report.status??'open',report.resolution??null,report.resolvedBy??null,report.resolvedAt??null,JSON.stringify(report.decisions??[])]);
        const reportIds=new Set(next.reports.map(report=>report.id));for(const id of oldReports.keys())if(!reportIds.has(id))await query('DELETE FROM br_online.reports WHERE report_id=$1',[id]);
        const oldActions=new Set(previous.actions?.map(action=>action.id));
        // Revocations are written after their referenced action, even after a reload.
        const additions=(next.actions??[]).filter(action=>!oldActions.has(action.id)).sort((a,b)=>Number(a.kind==='revoke')-Number(b.kind==='revoke'));
        for(const action of additions)await query('INSERT INTO br_online.moderation_actions(action_id,actor,target_id,kind,reason,created_ms,until_ms,reverses) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[action.id,action.actor,action.target,action.kind,action.reason,action.at,action.until??null,action.reverses??null]);
        const actionIds=new Set(next.actions?.map(a=>a.id));for(const action of [...(previous.actions??[])].sort((a,b)=>Number(b.kind==='revoke')-Number(a.kind==='revoke')))if(!actionIds.has(action.id))await query('DELETE FROM br_online.moderation_actions WHERE action_id=$1',[action.id]);
        await query('COMMIT');previous=structuredClone(next);stats.revision++;
      }catch(error){await query('ROLLBACK').catch(()=>{});throw error;}
    };
    previous=structuredClone(data);
    // One-time import of the preceding prototype table, never offline saves.
    if(!Object.keys(data.accounts).length){const legacy=await query("SELECT to_regclass('public.blackroot_online_foundation') AS name");if(legacy.rows[0].name){const rows=await query('SELECT payload FROM public.blackroot_online_foundation WHERE id=1');if(rows.rows.length){Object.assign(data,rows.rows[0].payload);data.actions??=[];await save(structuredClone(data));}}}
    return {data,persist(){const snapshot=structuredClone(data);const operation=queue.then(()=>save(snapshot));queue=operation.catch(()=>{});return operation;},async health(){if(closed||!healthy)return false;try{await pool.query('SELECT 1');return true;}catch{stats.failures++;return false;}},metrics(){return{...stats,connections:pool.totalCount};},async close(){if(closed)return;await queue;closed=true;try{await query('SELECT pg_advisory_unlock(661933001)');}finally{owner.release();await pool.end();}}};
  }catch(error){owner.release();await pool.end();throw error;}
}
