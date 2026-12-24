import { resolve } from 'node:path';
import { openStore } from './store.js';
import { startService } from './service.js';
import { configuration } from './config.js';
try{
  const env=process.env;const config=configuration(env);
  const store=await openStore({databaseUrl:config.databaseUrl,file:config.hosted?undefined:resolve(env.BLACKROOT_DATA_FILE??'data/online.json')});
  const service=await startService({store,...config.options});let closing=false;
  const shutdown=async(code:number)=>{if(closing)return;closing=true;const deadline=setTimeout(()=>process.exit(1),8000);deadline.unref();try{await service.close();process.exit(code);}catch{console.error(JSON.stringify({service:'blackroot-online',event:'shutdown_persistence_failed'}));process.exit(1);}};
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{void shutdown(0);});
  for(const event of ['uncaughtException','unhandledRejection'])process.on(event,()=>{console.error(JSON.stringify({service:'blackroot-online',event:'fatal_runtime_error'}));void shutdown(1);});
}catch(error){
  const code=error instanceof Error&&/^(invalid_|hosted_|production_|tester_|ticket_|online_store_|migration_)/.test(error.message)?error.message:'startup_configuration_or_database_failed';
  console.error(JSON.stringify({service:'blackroot-online',event:'startup_failed',code}));process.exit(1);
}
