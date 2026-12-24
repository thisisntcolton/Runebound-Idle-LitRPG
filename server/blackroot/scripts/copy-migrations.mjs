import { cp,mkdir } from 'node:fs/promises';
const destination=new URL('../dist/server/blackroot/migrations/',import.meta.url);await mkdir(destination,{recursive:true});
await cp(new URL('../migrations/',import.meta.url),destination,{recursive:true});
