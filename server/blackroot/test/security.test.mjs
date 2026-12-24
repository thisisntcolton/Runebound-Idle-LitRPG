import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openStore} from '../dist/server/blackroot/store.js';
import {startService} from '../dist/server/blackroot/service.js';
import {origin,password,connect,ticket,delay} from './helpers.mjs';
test('parallel authentication serializes identity and invalidates older sessions',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'br-security-'));const store=await openStore({file:join(dir,'data.json')});
  const service=await startService({store,origin,devPassword:password,port:0,log:()=>{}});const clients=[];
  try{
    const tokens=await Promise.all([ticket(service.port,'SameUser'),ticket(service.port,'SameUser')]);
    const joined=await Promise.all(tokens.map(tok=>connect(service.port,{ticket:tok})));clients.push(...joined);await delay(150);
    assert.equal(service.metrics().players,1);assert.equal(joined.filter(c=>c.socket.readyState===1).length,1);
    const live=joined.find(c=>c.socket.readyState===1);const old=live.welcome.resume;await live.close();await delay(50);
    const fresh=await connect(service.port,{ticket:await ticket(service.port,'SameUser')});clients.push(fresh);
    const replay=await connect(service.port);clients.push(replay);replay.send({type:'auth',protocol:1,resume:old});assert.equal((await replay.wait('error')).code,'session_expired');
    const record=Object.values(store.data.sessions)[0];record.expires=Date.now()-1;await store.persist();
    const expired=await connect(service.port);clients.push(expired);expired.send({type:'auth',protocol:1,resume:fresh.welcome.resume});assert.equal((await expired.wait('error')).code,'session_expired');
  }finally{await Promise.all(clients.map(c=>c.close()));await service.close();await rm(dir,{recursive:true,force:true});}
});
test('persistence failure does not welcome an online identity',async()=>{
  const data={accounts:{},sessions:{},reports:[],tickets:{}};const store={data,persist:async()=>{throw Error('disk failed');},close:async()=>{}};
  const service=await startService({store,origin,devPassword:password,port:0,log:()=>{}});let client;
  try{client=await connect(service.port);client.send({type:'auth',protocol:1,ticket:await ticket(service.port,'DiskFailure')});assert.equal((await client.wait('error')).code,'persistence_unavailable');assert.equal(client.messages.some(m=>m.type==='welcome'),false);assert.equal(service.metrics().players,0);assert.equal((await fetch(`http://127.0.0.1:${service.port}/health`)).status,503);
  }finally{await client?.close();await service.close().catch(()=>{});}
});
test('logout revokes sessions and empty rooms expire without affecting identity',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'br-cleanup-'));const store=await openStore({file:join(dir,'data.json')});
  const service=await startService({store,origin,devPassword:password,port:0,reconnectMs:100,log:()=>{}});const clients=[];
  try{
    const client=await connect(service.port,{ticket:await ticket(service.port,'Cleanup')});clients.push(client);const resume=client.welcome.resume;
    client.send({type:'join',mode:'create-private'});const room=(await client.wait('joined')).room;assert.ok(service.rooms.has(room.id));
    client.send({type:'logout'});await new Promise(resolve=>client.socket.once('close',resolve));
    const replay=await connect(service.port);clients.push(replay);replay.send({type:'auth',protocol:1,resume});assert.equal((await replay.wait('error')).code,'session_expired');
    await delay(10200);assert.equal(service.rooms.has(room.id),false);assert.ok(store.data.accounts['dev:cleanup']);
  }finally{await Promise.all(clients.map(c=>c.close()));await service.close();await rm(dir,{recursive:true,force:true});}
});
