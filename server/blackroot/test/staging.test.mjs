import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHmac,randomUUID} from 'node:crypto';
import {openStore} from '../dist/server/blackroot/store.js';
import {startService} from '../dist/server/blackroot/service.js';
import {configuration} from '../dist/server/blackroot/config.js';
import {restrictions,pruneModeration} from '../dist/server/blackroot/moderation.js';
import {connect,delay,origin} from './helpers.mjs';
const secret='fixture-only-staging-ticket-key-32-chars';const key='fixture-only-owner-admin-key-32-chars';
const token=(sub,name='Tester',overrides={})=>{const payload=Buffer.from(JSON.stringify({aud:'blackroot-online',scope:'fixture-staging',sub,name,jti:randomUUID(),exp:Math.floor(Date.now()/1000)+60,...overrides})).toString('base64url');return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');};
test('audit retention preserves active bans and recent reversals without reactivating old sanctions',()=>{
  const now=Date.now(),old=now-400*86400000;const data={accounts:{},sessions:{},reports:[],tickets:{},actions:[{id:'a',actor:'owner',target:'alice',kind:'ban',reason:'old active',at:old},{id:'b',actor:'owner',target:'bob',kind:'ban',reason:'old reversed',at:old},{id:'c',actor:'owner',target:'bob',kind:'revoke',reverses:'b',reason:'recent reversal',at:now-1000},{id:'d',actor:'owner',target:'old',kind:'suspend',reason:'expired',at:old,until:old+1000}]};
  pruneModeration(data,now);assert.equal(restrictions(data,'alice',now).suspended,true);assert.equal(restrictions(data,'bob',now).suspended,false);assert.deepEqual(data.actions.map(a=>a.id),['a','b','c']);
});
test('configured global connection limit rejects excess connections',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'br-cap-'));const service=await startService({store:await openStore({file:join(dir,'data.json')}),origin,port:0,ticketSecret:secret,maxConnections:2,log:()=>{}});const clients=[];
  try{clients.push(await connect(service.port),await connect(service.port));await assert.rejects(connect(service.port),/403/);assert.equal(service.metrics().counters.connectionFailures,1);}finally{await Promise.all(clients.map(c=>c.close()));await service.close();await rm(dir,{recursive:true,force:true});}
});
test('hosted configuration rejects development bypasses and incomplete security',()=>{
  const env={NODE_ENV:'production',BLACKROOT_ENV:'staging',BLACKROOT_APP_ORIGIN:'https://staging.example',BLACKROOT_DATABASE_URL:'postgresql://fixture',BLACKROOT_TICKET_SECRET:secret,BLACKROOT_TICKET_SCOPE:'fixture-staging',BLACKROOT_TESTER_IDS:'alice,bob',BLACKROOT_ADMIN_KEYS:JSON.stringify({owner:key}),BLACKROOT_ONLINE_ENABLED:'true'};
  assert.equal(configuration(env).options.devPassword,undefined);assert.equal(configuration(env).options.chatEnabled,false);
  for(const patch of [{BLACKROOT_DEV_PASSWORD:'bypass'},{BLACKROOT_TESTER_IDS:''},{BLACKROOT_ADMIN_KEYS:'{}'},{BLACKROOT_DATABASE_URL:''},{BLACKROOT_APP_ORIGIN:'http://staging.example'},{BLACKROOT_ENV:'development'},{BLACKROOT_MAX_CONNECTIONS:'100000'}])assert.throws(()=>configuration({...env,...patch}));
});
test('private staging access, moderation operations, renewal and emergency control',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'br-staging-'));const file=join(dir,'data.json');let service;
  const testers=new Set(['alice','bob']);const options={origin,port:0,ticketSecret:secret,ticketScope:'fixture-staging',testerIds:testers,requireTesterAccess:true,adminKeys:{owner:key},authorizedMs:5000,enabled:true,chatEnabled:true,log:()=>{}};
  const start=async()=>startService({...options,store:await openStore({file})});service=await start();const clients=[];
  const open=async id=>{const client=await connect(service.port,{ticket:token(id,id==='alice'?'Alice':'Bob')});clients.push(client);return client;};
  const admin=async(path,data,headers={Authorization:'Bearer '+key})=>{const response=await fetch(`http://127.0.0.1:${service.port}/admin/`+path,{method:data?'POST':'GET',headers:{...headers,...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})});return {status:response.status,body:await response.json()};};
  try{
    await t.test('signed but uninvited, wrong-scope and expired credentials are denied',async()=>{
      for(const ticket of [token('intruder'),token('alice','Alice',{scope:'other-environment'}),token('alice','Alice',{exp:1})]){const c=await connect(service.port);clients.push(c);c.send({type:'auth',protocol:1,ticket});assert.ok(['tester_access_denied','invalid_ticket'].includes((await c.wait('error')).code));}
      assert.equal(service.store.data.accounts.intruder,undefined);const response=await fetch(`http://127.0.0.1:${service.port}/dev-login`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'});assert.equal(response.status,404);
    });
    await t.test('operator endpoints reject ordinary, invalid and browser-origin credentials',async()=>{
      assert.equal((await admin('reports',null,{})).status,401);assert.equal((await admin('metrics',null,{Authorization:'Bearer wrong'})).status,401);assert.equal((await admin('audit',null,{Authorization:'Bearer '+key,Origin:origin})).status,401);
    });
    const alice=await open('alice');let bob=await open('bob');
    for(const c of [alice,bob]){c.send({type:'join',mode:'public'});await c.wait('joined');}
    let reportId,restrictionId;
    await t.test('reports, decisions and audit are restricted and durable',async()=>{
      bob.send({type:'chat',text:'Message requiring review'});await alice.wait('chat',m=>m.text==='Message requiring review');
      alice.send({type:'social',action:'report',target:bob.welcome.playerId,reason:'Fixture report for moderation'});await alice.wait('social');
      const reports=await admin('reports');assert.equal(reports.body.reports.length,1);reportId=reports.body.reports[0].id;assert.equal(reports.body.reports[0].evidence[0].text,'Message requiring review');
      assert.equal((await admin('account?id='+bob.welcome.playerId)).body.account.id,'bob');
      const decision=await admin('moderation',{kind:'chat-restrict',target:'bob',durationSeconds:60,reason:'Fixture chat restriction'});assert.equal(decision.status,200);restrictionId=decision.body.action.id;
      bob.send({type:'chat',text:'Denied during restriction'});assert.equal((await bob.wait('error')).code,'chat_restricted');
      assert.equal((await admin('reports/'+reportId+'/resolve',{resolution:'Reviewed and applied restriction'})).status,200);
      assert.equal((await admin('reports?status=all')).body.reports[0].decisions[0].actor,'owner');
      const audit=await admin('audit');assert.equal(audit.body.actions[0].actor,'owner');assert.equal(audit.body.actions[0].target,'bob');
    });
    await t.test('restrictions reverse, temporary suspensions and bans reject authentication',async()=>{
      assert.equal((await admin('moderation',{kind:'revoke',target:'bob',reverses:restrictionId,reason:'Restriction reversed'})).status,200);await delay(800);
      bob.send({type:'chat',text:'Restored chat'});await alice.wait('chat',m=>m.text==='Restored chat');
      for(const kind of ['suspend','ban']){
        const result=await admin('moderation',{kind,target:'bob',durationSeconds:60,reason:'Fixture '+kind});assert.equal(result.status,200);await delay(100);
        const denied=await connect(service.port);clients.push(denied);denied.send({type:'auth',protocol:1,ticket:token('bob','Bob')});assert.equal((await denied.wait('error')).code,'account_suspended');
        await admin('moderation',{kind:'revoke',target:'bob',reverses:result.body.action.id,reason:'Fixture restoration'});bob=await open('bob');bob.send({type:'join',mode:'public'});await bob.wait('joined');
      }
    });
    await t.test('renewal requires fresh verified identity, rotates resume and persists preference',async()=>{
      alice.send({type:'renew',ticket:token('bob','Bob')});assert.equal((await alice.wait('error')).code,'invalid_ticket');
      const before=alice.welcome.resume;alice.send({type:'renew',ticket:token('alice','Alice')});const renewed=await alice.wait('renewed');assert.notEqual(renewed.resume,before);
      alice.send({type:'preferences',chatVisible:false});assert.equal((await alice.wait('preferences')).preferences.chatVisible,false);
      const c=await connect(service.port);clients.push(c);c.send({type:'auth',protocol:1,resume:before});assert.equal((await c.wait('error')).code,'session_expired');
      alice.send({type:'admin',target:'bob',action:'ban'});assert.equal((await alice.wait('error')).code,'unsupported_message');
    });
    await t.test('global chat control, metrics and liveness/readiness are distinct',async()=>{
      assert.equal((await admin('control',{chatEnabled:false})).status,200);bob.send({type:'chat',text:'Disabled chat'});assert.equal((await bob.wait('error')).code,'chat_disabled');
      const metrics=(await admin('metrics')).body;assert.ok(metrics.counters.authFailures>=3);assert.ok(metrics.counters.connections>=2);assert.ok(metrics.rss>0);assert.equal((await fetch(`http://127.0.0.1:${service.port}/live`)).status,200);
      await admin('control',{online:false});assert.equal((await fetch(`http://127.0.0.1:${service.port}/ready`)).status,503);assert.equal((await fetch(`http://127.0.0.1:${service.port}/live`)).status,200);
    });
    await Promise.all(clients.map(c=>c.close()));await service.close();service=await start();
    await t.test('emergency disable, resolved decisions and preferences survive restart',async()=>{
      assert.equal((await fetch(`http://127.0.0.1:${service.port}/ready`)).status,503);assert.equal(service.store.data.accounts.alice.preferences.chatVisible,false);assert.equal(service.store.data.reports[0].status,'resolved');assert.ok(service.store.data.actions.length>=6);
      await admin('control',{online:true});assert.equal((await fetch(`http://127.0.0.1:${service.port}/ready`)).status,200);
      await admin('control',{drain:true});assert.equal((await fetch(`http://127.0.0.1:${service.port}/ready`)).status,503);
    });
  }finally{await Promise.all(clients.map(c=>c.close()));await service.close();await rm(dir,{recursive:true,force:true});}
});
