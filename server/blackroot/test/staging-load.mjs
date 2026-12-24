// Real PostgreSQL + private staging authorization; synthetic clients, not hosted players.
import{createHmac,randomUUID}from'node:crypto';
import{writeFile,mkdir}from'node:fs/promises';
import{resolve}from'node:path';
import{openStore}from'../dist/server/blackroot/store.js';
import{startService}from'../dist/server/blackroot/service.js';
import{configuration}from'../dist/server/blackroot/config.js';
import{postgresFixture}from'./postgres-fixture.mjs';
import{connect,delay}from'./helpers.mjs';
const fixture=await postgresFixture(),results=[];const secret='staging-load-fixture-ticket-secret-32-chars';
const origin='https://fixture-staging.example';
const signed=(id)=>{const payload=Buffer.from(JSON.stringify({aud:'blackroot-online',scope:'fixture-staging-load',sub:'google:load-'+id,name:'Load'+id,jti:randomUUID(),exp:Math.floor(Date.now()/1000)+60})).toString('base64url');return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');};
const config=configuration({NODE_ENV:'production',BLACKROOT_ENV:'staging',BLACKROOT_APP_ORIGIN:origin,BLACKROOT_DATABASE_URL:fixture.url,BLACKROOT_TICKET_SECRET:secret,BLACKROOT_TICKET_SCOPE:'fixture-staging-load',BLACKROOT_TESTER_IDS:Array.from({length:100},(_,i)=>'google:load-'+i).join(','),BLACKROOT_ADMIN_KEYS:JSON.stringify({fixture_owner:'fixture-only-load-admin-secret-32-characters'}),BLACKROOT_ONLINE_ENABLED:'true',BLACKROOT_CHAT_ENABLED:'false',HOST:'127.0.0.1',PORT:'0'});
try{
  for(const count of [2,4,8,16,32,64,100]){
    const store=await openStore({databaseUrl:fixture.url});const service=await startService({...config.options,store,log:()=>{}});const clients=[];
    try{
      const started=performance.now();for(let i=0;i<count;i++){const c=await connect(service.port,{ticket:signed(i)},origin);clients.push(c);c.send({type:'join',mode:'public'});await c.wait('joined');}
      const joinMs=(performance.now()-started)/count;const before=service.metrics(),cpu=process.cpuUsage(),at=performance.now();let seq=0;
      const inputs=setInterval(()=>{seq++;for(const [i,c]of clients.entries())c.send({type:'input',seq,x:i%2?-.6:.6,y:0});},50);
      await delay(4000);clearInterval(inputs);const elapsed=performance.now()-at,usage=process.cpuUsage(cpu),after=service.metrics();
      const prior=clients[0].welcome.resume,identity=clients[0].welcome.playerId;await clients[0].close();await delay(30);const restored=await connect(service.port,{resume:prior},origin);clients.push(restored);await restored.wait('joined');
      results.push({connections:count,rooms:after.rooms,seconds:Number((elapsed/1000).toFixed(3)),averageConnectJoinMs:Number(joinMs.toFixed(2)),cpuOneCorePercent:Number(((usage.user+usage.system)/1000/elapsed*100).toFixed(2)),rssMiB:Number((after.rss/1048576).toFixed(2)),databaseConnections:after.database.connections,databaseQueries:after.database.queries,databaseMeanQueryMs:Number((after.database.totalQueryMs/after.database.queries).toFixed(3)),databaseMaxQueryMs:Number(after.database.maxQueryMs.toFixed(3)),maxSimulationMs:Number(after.simulationMaxMs.toFixed(3)),outboundBytesPerPlayerSecond:Math.round((after.bytesOut-before.bytesOut)/count/(elapsed/1000)),inputMessagesPerPlayerSecond:Number(((after.messagesIn-before.messagesIn)/count/(elapsed/1000)).toFixed(1)),authFailures:after.counters.authFailures,databaseFailures:after.counters.databaseFailures,reconnected:restored.welcome.playerId===identity});
      console.log(JSON.stringify({measuredConnections:count,rooms:after.rooms,errors:after.counters.errors}));
    }finally{await Promise.all(clients.map(c=>c.close()));await service.close();}
  }
  const evidence=resolve('../../docs/blackroot/multiplayer/staging-evidence');await mkdir(evidence,{recursive:true});
  const report={environment:{node:process.version,platform:process.platform,database:'real isolated PostgreSQL 17.7',transport:'local backend WebSockets; hosted WSS measured separately',cpu:'test driver and server in one process; coarse Windows process time',scope:'synthetic four-second samples, not production/soak certification'},results};await writeFile(resolve(evidence,'postgres-load.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{await fixture.close();}
