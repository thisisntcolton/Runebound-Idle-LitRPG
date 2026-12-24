import {openPostgres} from './postgres.js';
const url=process.env.BLACKROOT_DATABASE_URL;if(!url)throw Error('BLACKROOT_DATABASE_URL is required; configure it securely, not as a CLI argument');
const store=await openPostgres(url);await store.close();console.log(JSON.stringify({event:'migrations_complete',schema:'br_online'}));
