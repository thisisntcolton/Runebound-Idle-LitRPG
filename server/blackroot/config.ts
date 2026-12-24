export function configuration(env:NodeJS.ProcessEnv){
  const environment=env.BLACKROOT_ENV??(env.NODE_ENV==='production'?'production':'development');
  if(!['development','staging','production'].includes(environment))throw Error('invalid_environment');
  if(env.NODE_ENV==='production'&&environment==='development')throw Error('production_forbids_development_mode');
  const hosted=environment!=='development';
  const number=(name:string,fallback:number,min:number,max:number)=>{const value=Number(env[name]??fallback);if(!Number.isSafeInteger(value)||value<min||value>max)throw Error('invalid_'+name.toLowerCase());return value;};
  const origin=env.BLACKROOT_APP_ORIGIN??'http://127.0.0.1:4195';let url:URL;try{url=new URL(origin);}catch{throw Error('invalid_app_origin');}
  if(origin!==url.origin||!['http:','https:'].includes(url.protocol))throw Error('invalid_app_origin');
  const testerIds=new Set((env.BLACKROOT_TESTER_IDS??'').split(',').map(s=>s.trim()).filter(Boolean));
  let adminKeys:Record<string,string>={};try{adminKeys=JSON.parse(env.BLACKROOT_ADMIN_KEYS??'{}');}catch{throw Error('invalid_admin_keys');}
  if(!adminKeys||Array.isArray(adminKeys)||typeof adminKeys!=='object'||Object.entries(adminKeys).some(([actor,key])=>!/^[a-zA-Z0-9_-]{1,80}$/.test(actor)||typeof key!=='string'||key.length<32))throw Error('invalid_admin_keys');
  if(new Set(Object.values(adminKeys)).size!==Object.values(adminKeys).length)throw Error('admin_keys_must_be_unique');
  if(hosted&&(env.BLACKROOT_DEV_PASSWORD||!env.BLACKROOT_DATABASE_URL||url.protocol!=='https:'||!env.BLACKROOT_TICKET_SECRET||env.BLACKROOT_TICKET_SECRET.length<32))throw Error('hosted_requires_database_https_ticket_secret_and_no_dev_login');
  if(hosted&&(!testerIds.size||!Object.keys(adminKeys).length||!env.BLACKROOT_TICKET_SCOPE))throw Error('hosted_requires_testers_admin_and_ticket_scope');
  return {environment,hosted,databaseUrl:env.BLACKROOT_DATABASE_URL,options:{
    origin,host:env.HOST??(hosted?'0.0.0.0':'127.0.0.1'),port:number('PORT',8787,0,65535),enabled:env.BLACKROOT_ONLINE_ENABLED==='true',
    ticketSecret:env.BLACKROOT_TICKET_SECRET,ticketScope:env.BLACKROOT_TICKET_SCOPE,devPassword:hosted?undefined:env.BLACKROOT_DEV_PASSWORD,
    capacity:number('BLACKROOT_ROOM_CAPACITY',16,2,16),simulationHz:number('BLACKROOT_SIMULATION_HZ',20,5,60),snapshotHz:number('BLACKROOT_SNAPSHOT_HZ',10,2,60),
    maxConnections:number('BLACKROOT_MAX_CONNECTIONS',128,2,1024),maxRooms:number('BLACKROOT_MAX_ROOMS',16,1,64),
    authorizedMs:number('BLACKROOT_REAUTHORIZE_SECONDS',900,120,86400)*1000,chatEnabled:env.BLACKROOT_CHAT_ENABLED==='true',
    testerIds:testerIds.size?testerIds:undefined,adminKeys,requireTesterAccess:hosted,
  }};
}
