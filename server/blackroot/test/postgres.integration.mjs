import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {randomUUID,createHash,createHmac} from 'node:crypto';
import {openStore} from '../dist/server/blackroot/store.js';
import {startService} from '../dist/server/blackroot/service.js';
import {postgresFixture} from './postgres-fixture.mjs';
import {connect,delay,origin} from './helpers.mjs';
test('real PostgreSQL migrations, constraints, transactions and restart recovery',async t=>{
  const fixture=await postgresFixture();const pool=new pg.Pool({connectionString:fixture.url});pool.on('error',()=>{});let store;let service;const clients=[];
  try{
    store=await openStore({databaseUrl:fixture.url});
    await t.test('migrations apply once and schema is private',async()=>{assert.equal((await pool.query('SELECT count(*) FROM br_online.migrations')).rows[0].count,'3');assert.equal((await pool.query("SELECT has_schema_privilege('public','br_online','USAGE') AS allowed")).rows[0].allowed,false);});
    await t.test('single-writer lock refuses a competing process',async()=>{await assert.rejects(openStore({databaseUrl:fixture.url}),/already_owned/);});
    const alice={id:'google:test-alice',name:'Alice',characterId:randomUUID(),muted:[],blocked:[],appearance:{model:'gruk'},preferences:{chatVisible:true}};
    const bob={id:'google:test-bob',name:'Bob',characterId:randomUUID(),muted:[],blocked:[]};
    const token=createHash('sha256').update('fixture-only-token').digest('hex');const reportId=randomUUID();const actionId=randomUUID();
    await t.test('authoritative identity, preferences, sessions, reports and moderation persist atomically',async()=>{
      store.data.accounts[alice.id]=alice;store.data.accounts[bob.id]=bob;alice.blocked.push(bob.characterId);
      store.data.sessions[token]={accountId:alice.id,expires:Date.now()+60000,authorizedUntil:Date.now()+30000};
      store.data.tickets[randomUUID()]=Date.now()+60000;
      store.data.reports.push({id:reportId,reporter:alice.characterId,target:bob.characterId,roomId:randomUUID(),reason:'Fixture report',at:Date.now(),evidence:[{text:"quote '; DROP TABLE users; --",at:Date.now()}]});
      store.data.actions.push({id:actionId,actor:'fixture-operator',target:bob.id,kind:'chat-restrict',reason:'Fixture restriction',at:Date.now(),until:Date.now()+60000});
      await Promise.all([store.persist(),store.persist(),store.persist()]);
      assert.equal((await pool.query('SELECT count(*) FROM br_online.accounts')).rows[0].count,'2');assert.equal((await pool.query('SELECT target_id FROM br_online.social_preferences')).rows[0].target_id,bob.id);
      assert.equal((await pool.query('SELECT evidence FROM br_online.reports')).rows[0].evidence[0].text,"quote '; DROP TABLE users; --");
    });
    await t.test('database constraints reject duplicate identities and invalid foreign keys',async()=>{
      await assert.rejects(pool.query('INSERT INTO br_online.accounts(account_id,character_id,display_name) VALUES($1,$2,$3)',['duplicate',alice.characterId,'Duplicate']),error=>error.code==='23505');
      await assert.rejects(pool.query('INSERT INTO br_online.social_preferences(owner_id,target_id,kind) VALUES($1,$2,$3)',[alice.id,'missing','block']),error=>error.code==='23503');
    });
    await t.test('failed transaction rolls back every preceding change',async()=>{
      alice.name='Changed';store.data.reports.push({id:randomUUID(),reporter:alice.characterId,target:randomUUID(),reason:'Invalid foreign target',at:Date.now(),roomId:randomUUID(),evidence:[]});
      await assert.rejects(store.persist());assert.equal((await pool.query('SELECT display_name FROM br_online.accounts WHERE account_id=$1',[alice.id])).rows[0].display_name,'Alice');
      store.data.reports.pop();alice.name='Alice';await store.persist();
    });
    await store.close();store=await openStore({databaseUrl:fixture.url});
    await t.test('restart restores stable character, account-level block, evidence and session expiry',async()=>{
      assert.equal(store.data.accounts[alice.id].characterId,alice.characterId);assert.deepEqual(store.data.accounts[alice.id].blocked,[bob.characterId]);assert.equal(store.data.sessions[token].accountId,alice.id);assert.equal(store.data.reports[0].id,reportId);assert.equal(store.data.actions[0].id,actionId);assert.equal(await store.health(),true);
    });
    await t.test('resolved reports and action reversals survive restart',async()=>{
      Object.assign(store.data.reports[0],{status:'resolved',resolution:'Reviewed',resolvedBy:'fixture-operator',resolvedAt:Date.now()});
      store.data.actions.push({id:randomUUID(),actor:'fixture-operator',target:bob.id,kind:'revoke',reverses:actionId,reason:'Fixture reversal',at:Date.now()});await store.persist();await store.close();store=await openStore({databaseUrl:fixture.url});assert.equal(store.data.reports[0].status,'resolved');assert.equal(store.data.actions.length,2);
    });
    console.log(JSON.stringify({postgresVersion:(await pool.query('SHOW server_version')).rows[0].server_version,metrics:store.metrics(),offlineSavesImported:false}));
    const secret='real-pg-fixture-ticket-secret-32-characters',adminKey='real-pg-fixture-admin-secret-32-characters';
    const loginTicket=sub=>{const payload=Buffer.from(JSON.stringify({aud:'blackroot-online',sub,name:sub===alice.id?'Alice':'Bob',jti:randomUUID(),exp:Math.floor(Date.now()/1000)+60})).toString('base64url');return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');};
    const start=()=>startService({store,origin,port:0,ticketSecret:secret,testerIds:new Set([alice.id,bob.id]),requireTesterAccess:true,adminKeys:{owner:adminKey},authorizedMs:60000,log:()=>{}});
    let resume;
    await t.test('real database backs service moderation and player preferences',async()=>{
      service=await start();const client=await connect(service.port,{ticket:loginTicket(alice.id)});clients.push(client);resume=client.welcome.resume;client.send({type:'preferences',chatVisible:false});await client.wait('preferences');
      const response=await fetch(`http://127.0.0.1:${service.port}/admin/moderation`,{method:'POST',headers:{Authorization:'Bearer '+adminKey,'Content-Type':'application/json'},body:JSON.stringify({kind:'ban',target:bob.id,reason:'Database-backed fixture ban'})});assert.equal(response.status,200);
      for(const resolution of ['Database-backed first review','Database-backed follow-up review'])assert.equal((await fetch(`http://127.0.0.1:${service.port}/admin/reports/${reportId}/resolve`,{method:'POST',headers:{Authorization:'Bearer '+adminKey,'Content-Type':'application/json'},body:JSON.stringify({resolution})})).status,200);
      await client.close();await service.close();service=undefined;store=await openStore({databaseUrl:fixture.url});service=await start();
      const restored=await connect(service.port,{resume});clients.push(restored);assert.equal(restored.welcome.playerId,alice.characterId);assert.equal(restored.welcome.preferences.chatVisible,false);
      assert.equal(store.data.reports[0].decisions.length,2);assert.equal(store.data.reports[0].decisions[1].actor,'owner');
      const denied=await connect(service.port);clients.push(denied);denied.send({type:'auth',protocol:1,ticket:loginTicket(bob.id)});assert.equal((await denied.wait('error')).code,'account_suspended');
    });
    await t.test('real database outage fails readiness and closes authority safely',async()=>{
      await fixture.stop();await delay(1300);assert.equal((await fetch(`http://127.0.0.1:${service.port}/ready`)).status,503);assert.equal((await fetch(`http://127.0.0.1:${service.port}/live`)).status,200);assert.ok(service.metrics().counters.databaseFailures>0);
      await service.close().catch(()=>{});service=undefined;
    });
  }finally{await Promise.all(clients.map(c=>c.close()));await service?.close().catch(()=>{});await store?.close().catch(()=>{});await pool.end();await fixture.close();}
});
