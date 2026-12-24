import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:net';
const run=promisify(execFile);
/** A real isolated PostgreSQL cluster, not an in-memory SQL emulator. */
export async function postgresFixture(){
  const bin=process.env.BLACKROOT_PG_BIN??join(tmpdir(),'blackroot-postgres-tools-20261224/node_modules/@embedded-postgres/windows-x64/native/bin');
  const extension=process.platform==='win32'?'.exe':'';const executable=name=>join(bin,name+extension);
  try{await access(executable('initdb'));}catch{throw Error('Real PostgreSQL binaries required: set BLACKROOT_PG_BIN to an installed PostgreSQL bin directory. No database tests were run.');}
  const directory=await mkdtemp(join(tmpdir(),'blackroot-pg-fixture-'));const data=join(directory,'data');
  const password=randomBytes(32).toString('base64url');const passwordFile=join(directory,'password');await writeFile(passwordFile,password,{mode:0o600});
  const socket=createServer();await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
  let started=false;
  try{
    await run(executable('initdb'),['-D',data,'-U','blackroot_test','--locale=C','--encoding=UTF8','--auth-host=scram-sha-256','--auth-local=trust','--pwfile='+passwordFile],{windowsHide:true,timeout:30000});
    await run(executable('pg_ctl'),['-D',data,'-l',join(directory,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port} -F`,'-w','start'],{windowsHide:true,timeout:30000});started=true;
    return {url:`postgresql://blackroot_test:${password}@127.0.0.1:${port}/postgres`,bin,port,directory,async stop(){if(!started)return;await run(executable('pg_ctl'),['-D',data,'-m','fast','-w','stop'],{windowsHide:true,timeout:30000});started=false;},async close(){if(started)await this.stop();const root=resolve(tmpdir()).toLowerCase();if(!resolve(directory).toLowerCase().startsWith(root)||!directory.includes('blackroot-pg-fixture-'))throw Error('invalid_fixture_path');await rm(directory,{recursive:true,force:true,maxRetries:3,retryDelay:100});}};
  }catch(error){if(started)await run(executable('pg_ctl'),['-D',data,'-m','fast','-w','stop'],{windowsHide:true}).catch(()=>{});throw Error('Local PostgreSQL startup failed: '+(error.stderr??error.message));}
}
