// Isolated loopback HTTPS/WSS fixture with actual PostgreSQL and signed account cookies.
// Does not replace Google OAuth: provider consent/token exchange remains a hosted gate.
import {createServer} from 'node:https';
import {connect as tcpConnect} from 'node:net';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {join,resolve,extname,relative,isAbsolute} from 'node:path';
import {randomBytes} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import pg from 'pg';
import {postgresFixture} from './postgres-fixture.mjs';
import {openStore} from '../dist/server/blackroot/store.js';
import {startService} from '../dist/server/blackroot/service.js';
import {configuration} from '../dist/server/blackroot/config.js';
import {createBlackrootTicketHandler} from '../../../api/_lib/blackroot-ticket.js';
import {encodeToken} from '../../../api/_lib/session.js';
const run=promisify(execFile);const fixture=await postgresFixture();const pool=new pg.Pool({connectionString:fixture.url});
const origin='https://127.0.0.1:4198',root=resolve(process.env.BR_STAGING_BUILD??'../../../blackroot-staging-build');
const names=['Alice_desktop','Bob_desktop','Alice_mobile','Bob_mobile'];const secret=randomBytes(48).toString('base64url'),controlToken=randomBytes(32).toString('base64url');
process.env.SESSION_SECRET=randomBytes(48).toString('base64url');
const config=configuration({NODE_ENV:'production',BLACKROOT_ENV:'staging',BLACKROOT_APP_ORIGIN:origin,BLACKROOT_DATABASE_URL:fixture.url,BLACKROOT_TICKET_SECRET:secret,BLACKROOT_TICKET_SCOPE:'fixture-private-staging',BLACKROOT_TESTER_IDS:names.map(name=>'google:fixture-'+name).join(','),BLACKROOT_ADMIN_KEYS:JSON.stringify({fixture_owner:randomBytes(32).toString('base64url')}),BLACKROOT_ONLINE_ENABLED:'true',BLACKROOT_CHAT_ENABLED:'true',HOST:'127.0.0.1',PORT:'8789'});
const env={BLACKROOT_ENV:'staging',BLACKROOT_ONLINE_ENABLED:'true',BLACKROOT_TESTER_IDS:[...config.options.testerIds].join(','),BLACKROOT_TICKET_SCOPE:'fixture-private-staging',BLACKROOT_TICKET_SECRET:secret,APP_URL:origin};
let service;let server;
try{
  await pool.query('CREATE TABLE fixture_idle_realms_users(id text PRIMARY KEY, display_name text NOT NULL)');
  const cookies={};for(const name of names){const id='google:fixture-'+name;await pool.query('INSERT INTO fixture_idle_realms_users(id,display_name) VALUES($1,$2)',[id,name]);cookies[name]=encodeToken({uid:id,iat:Math.floor(Date.now()/1000)});}
  const file=join(fixture.directory,'browser-fixture.json');await writeFile(file,JSON.stringify({cookies,controlToken}),{mode:0o600});
  const issuer=createBlackrootTicketHandler({env,user:async id=>(await pool.query('SELECT id,display_name FROM fixture_idle_realms_users WHERE id=$1',[id])).rows[0]});
  const start=async()=>startService({...config.options,store:await openStore({databaseUrl:fixture.url})});service=await start();
  const key=join(fixture.directory,'tls.key'),cert=join(fixture.directory,'tls.crt');
  const openssl=process.env.BR_OPENSSL??(process.platform==='win32'?'C:/Program Files/Git/usr/bin/openssl.exe':'openssl');
  await run(openssl,['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1,DNS:localhost','-keyout',key,'-out',cert],{windowsHide:true,timeout:30000});
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'};
  server=createServer({key:await readFile(key),cert:await readFile(cert)},async(req,res)=>{
    if(req.url==='/__fixture/restart'&&req.method==='POST'){
      if(req.headers.authorization!=='Bearer '+controlToken){res.writeHead(401);res.end();return;}
      try{await service.close();service=await start();res.writeHead(200);res.end('restarted');}catch{res.writeHead(500);res.end('restart_failed');}return;
    }
    if(req.url==='/api/blackroot-ticket'&&req.method==='POST'){
      const request=new Request(origin+req.url,{method:'POST',headers:Object.fromEntries(Object.entries(req.headers).filter(([,v])=>typeof v==='string'))});
      const response=await issuer(request);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return;
    }
    try{const pathname=decodeURIComponent(new URL(req.url,origin).pathname);const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));const rel=relative(root,file);if(rel.startsWith('..')||isAbsolute(rel))throw Error('forbidden');if(!(await stat(file)).isFile())throw Error('not_found');res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(file));}catch{res.writeHead(404);res.end('not_found');}
  });
  server.on('upgrade',(req,socket,head)=>{
    if(req.url!=='/ws'){socket.destroy();return;}
    const upstream=tcpConnect({host:'127.0.0.1',port:8789},()=>{
      let headers=`GET /ws HTTP/1.1\r\n`;for(let i=0;i<req.rawHeaders.length;i+=2)if(!['cookie','authorization'].includes(req.rawHeaders[i].toLowerCase()))headers+=req.rawHeaders[i]+': '+req.rawHeaders[i+1]+'\r\n';upstream.write(headers+'\r\n');if(head.length)upstream.write(head);socket.pipe(upstream).pipe(socket);
    });upstream.on('error',()=>socket.destroy());socket.on('error',()=>upstream.destroy());socket.on('close',()=>upstream.destroy());
  });
  await new Promise(resolve=>server.listen(4198,'127.0.0.1',resolve));
  console.log(JSON.stringify({event:'local_https_staging_fixture_ready',url:origin,fixtureFile:file,database:'isolated PostgreSQL 17.7',googleOAuth:'not exercised'}));
  let closing=false;for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{if(closing)return;closing=true;await service.close().catch(()=>{});server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await pool.end();await fixture.close();process.exit(0);});
}catch(error){console.error(JSON.stringify({event:'fixture_start_failed',code:error.code??error.message}));await service?.close().catch(()=>{});await pool.end();await fixture.close();process.exitCode=1;}
