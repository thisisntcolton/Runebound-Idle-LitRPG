const [command,...args]=process.argv.slice(2);
const base=new URL(process.env.BLACKROOT_ADMIN_URL??'http://127.0.0.1:8787');
if(base.protocol!=='https:'&&!(base.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(base.hostname)))throw Error('admin_requires_https_or_loopback');
const token=process.env.BLACKROOT_ADMIN_TOKEN;if(!token||token.length<32)throw Error('BLACKROOT_ADMIN_TOKEN must be set securely in the environment');
let path='',data:unknown;
switch(command){
  case 'reports':path='/admin/reports?status='+(args[0]==='all'?'all':'open');break;
  case 'audit':path='/admin/audit';break;
  case 'account':path='/admin/account?id='+encodeURIComponent(args[0]??'');break;
  case 'metrics':path='/admin/metrics';break;
  case 'resolve':path='/admin/reports/'+args[0]+'/resolve';data={resolution:args.slice(1).join(' ')};break;
  case 'restrict':case 'suspend':path='/admin/moderation';data={kind:command==='restrict'?'chat-restrict':'suspend',target:args[0],durationSeconds:Number(args[1]),reason:args.slice(2).join(' ')};break;
  case 'ban':path='/admin/moderation';data={kind:'ban',target:args[0],reason:args.slice(1).join(' ')};break;
  case 'revoke':path='/admin/moderation';data={kind:'revoke',target:args[0],reverses:args[1],reason:args.slice(2).join(' ')};break;
  case 'online-off':case 'online-on':path='/admin/control';data={online:command==='online-on'};break;
  case 'chat-off':case 'chat-on':path='/admin/control';data={chatEnabled:command==='chat-on'};break;
  case 'drain':path='/admin/control';data={drain:true};break;
  default:throw Error('Usage: admin-cli reports [all] | account CHARACTER_OR_ACCOUNT_ID | audit | metrics | resolve REPORT REASON | restrict/suspend ACCOUNT SECONDS REASON | ban ACCOUNT REASON | revoke ACCOUNT ACTION REASON | online-off/on | chat-off/on | drain');
}
const response=await fetch(new URL(path,base),{method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(10000)});
console.log(JSON.stringify(await response.json(),null,2));if(!response.ok)process.exitCode=1;
