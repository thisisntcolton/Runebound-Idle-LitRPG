// Template only. No resources have been provisioned. Review a plan and obtain
// owner authorization before applying: service creation can incur charges.
import {defineRailway,github,project,service} from 'railway/iac';
export const partial='blackroot-staging-server';
export default defineRailway(context=>{
  if(context.environment!=='staging')throw Error('This template only targets staging');
  const server=service('blackroot-multiplayer-staging',{
    source:github('thisisntcolton/Runebound-Idle-LitRPG',{branch:'feature/blackroot-multiplayer-staging'}),
    build:{builder:'DOCKERFILE',dockerfilePath:'server/blackroot/Dockerfile',watchPatterns:['server/blackroot/**']},
    start:'node dist/server/blackroot/index.js',
    preDeploy:'npm run migrate',
    healthcheck:'/ready',healthcheckTimeout:90,replicas:1,
  });
  // Secrets and database references are set securely in the provider dashboard.
  // This named partial cannot delete unrelated project services/databases.
  return project('blackroot-multiplayer-staging',{variables:{managed:false},resources:[server]});
});
