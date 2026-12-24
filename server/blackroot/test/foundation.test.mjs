import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,rm,readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import { openStore } from '../dist/server/blackroot/store.js';
import { startService } from '../dist/server/blackroot/service.js';
import { move,REGION } from '../dist/server/blackroot/shared/protocol.js';
import { connect,ticket,delay,origin,password } from './helpers.mjs';

test('Connected Tribes real WebSocket foundation',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'blackroot-mp-'));const file=join(dir,'online.json');
  let service=await startService({store:await openStore({file}),origin,port:0,devPassword:password,log:()=>{}});
  const clients=[];const client=async(name,auth)=>{const c=await connect(service.port,auth??{ticket:await ticket(service.port,name)});clients.push(c);return c;};
  try{
    await t.test('health, origin and local authentication boundaries',async()=>{
      assert.equal((await fetch(`http://127.0.0.1:${service.port}/health`)).status,200);
      assert.equal((await fetch(`http://127.0.0.1:${service.port}/dev-login`,{method:'POST',headers:{Origin:'https://evil.example'}})).status,403);
      const response=await fetch(`http://127.0.0.1:${service.port}/dev-login`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({name:'Alice',password:'wrong'})});assert.equal(response.status,401);
      await assert.rejects(startService({store:service.store,origin,host:'0.0.0.0',port:0,devPassword:password}),/loopback/);
      const ws=new WebSocket(`ws://127.0.0.1:${service.port}/ws`,{origin:'https://evil.example'});await new Promise(resolve=>ws.once('error',resolve));
    });
    await t.test('version, ticket signature, replay and authentication required',async()=>{
      const c=await connect(service.port);clients.push(c);c.send({type:'rooms'});assert.equal((await c.wait('error')).code,'authentication_required');
      c.send({type:'auth',protocol:99,ticket:'invalid'});assert.equal((await c.wait('error')).code,'version_mismatch');
      c.send({type:'auth',protocol:1,ticket:'invalid.signature'});assert.equal((await c.wait('error')).code,'invalid_ticket');
      const tok=await ticket(service.port,'Replay');c.send({type:'auth',protocol:1,ticket:tok});await c.wait('welcome');
      const second=await connect(service.port);clients.push(second);second.send({type:'auth',protocol:1,ticket:tok});assert.equal((await second.wait('error')).code,'invalid_ticket');await c.close();await second.close();
    });
    const alice=await client('Alice'),bob=await client('Bob');let room;
    await t.test('public room discovery, independent identities and synchronized membership',async()=>{
      alice.send({type:'join',mode:'public'});room=(await alice.wait('joined')).room;
      bob.send({type:'rooms'});assert.equal((await bob.wait('rooms')).rooms[0].id,room.id);
      bob.send({type:'join',mode:'public',roomId:room.id});await bob.wait('joined');
      const a=await alice.wait('snapshot',m=>m.players.length===2);const b=await bob.wait('snapshot',m=>m.players.length===2);
      assert.notEqual(alice.welcome.playerId,bob.welcome.playerId);assert.equal(a.players[1].name,b.players[1].name);
    });
    await t.test('server-owned movement, normalization, collisions and teleport rejection',async()=>{
      alice.send({type:'input',seq:1,x:1,y:0});const state=await bob.wait('snapshot',m=>m.players.find(p=>p.id===alice.welcome.playerId)?.x>160);
      const player=state.players.find(p=>p.id===alice.welcome.playerId);assert.equal(player.facing,2);assert.equal(player.moving,true);assert.ok(player.x<190);
      alice.send({type:'input',seq:2,x:999,y:0});assert.equal((await alice.wait('error')).code,'invalid_input');
      alice.send({type:'input',seq:2,x:0,y:0,position:{x:9999,y:9999}});assert.equal((await alice.wait('error')).code,'invalid_input');
      alice.send({type:'input',seq:2,x:0,y:0});await delay(400);alice.messages.length=0;
      assert.equal((await alice.wait('snapshot')).players.find(p=>p.id===alice.welcome.playerId).moving,false);
      const straight=move({x:180,y:280},1,0,.05),diagonal=move({x:180,y:280},1,1,.05);
      assert.ok(Math.abs(Math.hypot(diagonal.x-180,diagonal.y-280)-(straight.x-180))<1e-8);
      assert.ok(move({x:343,y:280},1,0,.1).x<=REGION.bounds.right);
      assert.equal(move({x:30,y:125},1,0,.1).x,30);
    });
    await t.test('chat delivery, validation, anti-spam, mute, block and durable reporting',async()=>{
      alice.send({type:'chat',text:'Hello from Alice'});assert.equal((await bob.wait('chat',m=>m.text==='Hello from Alice')).name,'Alice');
      alice.send({type:'chat',text:'spam'});assert.equal((await alice.wait('error')).code,'chat_rate_limited');
      bob.send({type:'chat',text:'x'.repeat(241)});assert.equal((await bob.wait('error')).code,'invalid_chat');
      for(const action of ['mute','unmute','block','unblock']){bob.send({type:'social',action,target:alice.welcome.playerId});assert.equal((await bob.wait('social')).action,action);}
      bob.send({type:'social',action:'block',target:alice.welcome.playerId});await bob.wait('social');await delay(760);bob.messages.length=0;
      alice.send({type:'chat',text:'Blocked line'});await delay(150);assert.equal(bob.messages.some(m=>m.text==='Blocked line'),false);
      bob.send({type:'social',action:'report',target:alice.welcome.playerId,reason:'Fixture moderation report'});await bob.wait('social');
      const saved=JSON.parse(await readFile(file,'utf8'));assert.equal(saved.reports.length,1);assert.ok(saved.reports[0].evidence.some(e=>e.text==='Blocked line'));assert.ok(saved.accounts['dev:bob'].blocked.includes(alice.welcome.playerId));
    });
    await t.test('private room authorization, high-entropy invitations and capacity',async()=>{
      alice.send({type:'join',mode:'create-private'});const privateRoom=(await alice.wait('joined')).room;
      alice.send({type:'invite'});const invite=(await alice.wait('invite')).code;assert.ok(invite.length>=16);
      bob.send({type:'join',mode:'public',roomId:privateRoom.id});assert.equal((await bob.wait('error')).code,'room_not_found');
      bob.send({type:'join',mode:'private',code:'wrong'});assert.equal((await bob.wait('error')).code,'room_not_found');
      bob.send({type:'join',mode:'private',code:invite});await bob.wait('joined');bob.send({type:'invite'});assert.equal((await bob.wait('error')).code,'invite_not_allowed');
      for(let index=0;index<14;index++){const c=await client('Load'+index);c.send({type:'join',mode:'private',code:invite});await c.wait('joined');}
      const extra=await client('Overflow');extra.send({type:'join',mode:'private',code:invite});assert.equal((await extra.wait('error')).code,'room_full');
      assert.equal(service.rooms.get(privateRoom.id).members.size,16);
    });
    let resume=alice.welcome.resume,playerId=alice.welcome.playerId;
    await t.test('disconnect, resume rotation and duplicate-session eviction',async()=>{
      await alice.close();await delay(100);const again=await client('Alice',{resume});assert.equal(again.welcome.playerId,playerId);await again.wait('joined');resume=again.welcome.resume;
      const duplicate=await client('Alice');await delay(100);assert.equal(again.socket.readyState,WebSocket.CLOSED);assert.equal(duplicate.welcome.playerId,playerId);resume=duplicate.welcome.resume;
    });
    await t.test('malformed, oversized, unknown, rate-limited messages and feature disable',async()=>{
      const c=await client('Malformed');c.socket.send('{');assert.equal((await c.wait('error')).code,'invalid_message');
      c.send({type:'combat',damage:999});assert.equal((await c.wait('error')).code,'unsupported_message');
      for(let i=0;i<4;i++)c.send({type:'rooms'});await c.wait('error',m=>m.code==='rate_limited');
      c.socket.send('x'.repeat(5000));await new Promise(resolve=>c.socket.once('close',resolve));assert.equal(c.socket.readyState,WebSocket.CLOSED);
      service.setEnabled(false);assert.equal((await fetch(`http://127.0.0.1:${service.port}/health`)).status,503);service.setEnabled(true);
    });
    await t.test('restart restores identity, sessions and moderation but not offline progression',async()=>{
      await Promise.all(clients.map(c=>c.close()));await service.close();
      service=await startService({store:await openStore({file}),origin,port:0,devPassword:password,log:()=>{}});
      const restored=await client('Alice',{resume});assert.equal(restored.welcome.playerId,playerId);restored.send({type:'join',mode:'public'});await restored.wait('joined');
      assert.equal(service.store.data.reports.length,1);assert.ok(!('inventory' in service.store.data.accounts['dev:alice']));
      const data=await readFile(file,'utf8');assert.equal(data.includes('orc-village-v1'),false);assert.equal(data.includes('experience'),false);
    });
    await t.test('sessions expire rather than silently authorizing new connections',async()=>{
      const c=await connect(service.port);clients.push(c);c.send({type:'auth',protocol:1,resume:'not-a-session'});assert.equal((await c.wait('error')).code,'session_expired');
    });
  }finally{await Promise.all(clients.map(c=>c.close()));await service.close();await rm(dir,{recursive:true,force:true});}
});
