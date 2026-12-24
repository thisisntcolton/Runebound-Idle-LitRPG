// Local synthetic measurement, not production scalability certification.
import { createHmac,randomUUID } from 'node:crypto';
import { mkdtemp,rm,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { WebSocket,WebSocketServer } from 'ws';
import { openStore } from '../dist/server/blackroot/store.js';
import { startService } from '../dist/server/blackroot/service.js';
import { connect,origin,delay } from './helpers.mjs';
const secret='test-only-load-ticket-secret-at-least-32';
const token=index=>{const payload=Buffer.from(JSON.stringify({aud:'blackroot-online',sub:'load:'+index,name:'Load'+index,jti:randomUUID(),exp:Math.floor(Date.now()/1000)+60})).toString('base64url');return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');};
const results=[];const dir=await mkdtemp(join(tmpdir(),'blackroot-mp-load-'));
try{
  for(const count of [2,4,8,16,32,64]){
    const service=await startService({store:await openStore({file:join(dir,count+'.json')}),origin,port:0,ticketSecret:secret,log:()=>{}});const clients=[];
    try{
      const start=performance.now();
      for(let index=0;index<count;index++){const c=await connect(service.port,{ticket:token(index)});clients.push(c);c.send({type:'join',mode:'public'});await c.wait('joined');}
      const connectionMs=(performance.now()-start)/count;const before=service.metrics();const cpu=process.cpuUsage();const elapsed=performance.now();let seq=0;
      const inputs=setInterval(()=>{seq++;for(const [i,c]of clients.entries())c.send({type:'input',seq,x:i%2?-.7:.7,y:0});},50);
      await delay(3000);clearInterval(inputs);const duration=performance.now()-elapsed;const usage=process.cpuUsage(cpu);const after=service.metrics();
      results.push({connections:count,rooms:after.rooms,seconds:Math.round(duration)/1000,averageConnectJoinMs:Math.round(connectionMs),cpuOneCorePercent:Number(((usage.user+usage.system)/1000/duration*100).toFixed(2)),rssMiB:Number((after.rss/1048576).toFixed(2)),outboundBytesPerPlayerSecond:Math.round((after.bytesOut-before.bytesOut)/count/(duration/1000)),inboundMessagesPerPlayerSecond:Number(((after.messagesIn-before.messagesIn)/count/(duration/1000)).toFixed(1)),maxSimulationMs:Number(after.simulationMaxMs.toFixed(3)),snapshotsPerPlayer:clients[0].messages.filter(m=>m.type==='snapshot').length});
    }finally{await Promise.all(clients.map(c=>c.close()));await service.close();}
  }
  for(const latency of [50,100,200]){
    const service=await startService({store:await openStore({file:join(dir,'latency-'+latency+'.json')}),origin,port:0,ticketSecret:secret,log:()=>{}});
    const relay=new WebSocketServer({host:'127.0.0.1',port:0});await new Promise(resolve=>relay.once('listening',resolve));
    let droppedSnapshots=0;const live=new Set();
    relay.on('connection',downstream=>{
      const upstream=new WebSocket(`ws://127.0.0.1:${service.port}/ws`,{origin});live.add(downstream);live.add(upstream);let queued=[];
      let upAt=0,downAt=0,snapshots=0;
      const schedule=(target,raw,direction)=>{
        if(direction==='down'&&JSON.parse(raw).type==='snapshot'&&++snapshots%25===0){droppedSnapshots++;return;}
        const last=direction==='up'?upAt:downAt;
        const at=Math.max(last+1,performance.now()+latency/2+(Math.random()*20-10));
        if(direction==='up')upAt=at;else downAt=at;
        setTimeout(()=>{if(target.readyState===WebSocket.OPEN)target.send(raw.toString());},Math.max(0,at-performance.now()));
      };
      downstream.on('message',raw=>{if(upstream.readyState===WebSocket.OPEN)schedule(upstream,raw,'up');else queued.push(raw);});
      upstream.on('open',()=>{for(const raw of queued)schedule(upstream,raw,'up');queued=[];});upstream.on('message',raw=>schedule(downstream,raw,'down'));
      downstream.on('close',()=>upstream.close());upstream.on('close',()=>downstream.close());upstream.on('error',()=>{});downstream.on('error',()=>{});
    });
    const clients=[];
    try{
      const port=relay.address().port;const a=await connect(port,{ticket:token('latA'+latency)}),b=await connect(port,{ticket:token('latB'+latency)});clients.push(a,b);
      a.send({type:'join',mode:'public'});await a.wait('joined');b.send({type:'join',mode:'public'});await b.wait('joined');
      const samples=[];for(let index=0;index<4;index++){a.messages.length=0;const start=performance.now();a.send({type:'rooms'});await a.wait('rooms');samples.push(performance.now()-start);await delay(550);}
      let seq=0;const inputs=setInterval(()=>a.send({type:'input',seq:++seq,x:1,y:0}),50);await delay(3000);clearInterval(inputs);
      const observed=await b.wait('snapshot',m=>m.players.some(p=>p.id===a.welcome.playerId&&p.x>200));
      const resume=a.welcome.resume;await a.close();await delay(100);const restored=await connect(port,{resume});clients.push(restored);await restored.wait('joined');
      results.push({simulatedRoundTripLatencyMs:latency,jitterMs:10,measuredRoomRoundTripMs:samples.map(n=>Math.round(n)),snapshotDrops:droppedSnapshots,dropModel:'one in 25 application snapshots, not TCP packet loss',movementObserved:!!observed,reconnected:restored.welcome.playerId===a.welcome.playerId});
    }finally{await Promise.all(clients.map(c=>c.close()));for(const ws of live)ws.terminate();await new Promise(resolve=>relay.close(resolve));await service.close();}
  }
  const report={environment:{node:process.version,platform:process.platform,scope:'single local process, synthetic WebSocket clients; browser FPS measured separately'},results};
  await writeFile(resolve('../../docs/blackroot/multiplayer/performance-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{await rm(dir,{recursive:true,force:true});}
