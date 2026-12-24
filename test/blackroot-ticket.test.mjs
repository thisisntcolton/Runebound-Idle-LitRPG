import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createBlackrootTicketHandler } from '../api/_lib/blackroot-ticket.js';
import { encodeToken } from '../api/_lib/session.js';
const env={BLACKROOT_ONLINE_ENABLED:'true',BLACKROOT_TICKET_SECRET:'test-only-ticket-key-32-characters-minimum',APP_URL:'https://fixture.example'};
const request=origin=>new Request('https://fixture.example/api/blackroot-ticket',{method:'POST',headers:{Origin:origin}});
test('live main release refuses multiplayer even if environment enable flags are set',async()=>{
  const handler=createBlackrootTicketHandler({env:{...env,VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'main'},session:()=>{throw Error('must not read identity');}});
  const response=await handler(request(env.APP_URL));assert.equal(response.status,503);assert.deepEqual(await response.json(),{error:'online_unavailable'});
});
test('online ticket bridge preserves existing authentication and hides private data',async()=>{
  const handler=createBlackrootTicketHandler({env,session:()=>({userId:'fixture-account'}),user:async id=>({id,display_name:'Alice <script>',email:'private@example.test'})});
  const response=await handler(request(env.APP_URL));assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
  const {ticket}=await response.json();const [payload,signature]=ticket.split('.');assert.equal(signature,createHmac('sha256',env.BLACKROOT_TICKET_SECRET).update(payload).digest('base64url'));
  const data=JSON.parse(Buffer.from(payload,'base64url'));assert.equal(data.sub,'fixture-account');assert.equal(data.name,'Alice script');assert.equal(data.aud,'blackroot-online');assert.ok(data.exp*1000>Date.now());assert.ok(data.exp*1000<Date.now()+61000);assert.ok(data.jti);assert.equal(data.email,undefined);
});
test('staging ticket uses actual signed Idle Realms cookies, tester access and environment scope',async()=>{
  const previous=process.env.SESSION_SECRET;process.env.SESSION_SECRET='fixture-session-secret-32-characters-only';
  const staging={...env,BLACKROOT_ENV:'staging',BLACKROOT_TESTER_IDS:'google:allowed',BLACKROOT_TICKET_SCOPE:'fixture-staging'};
  const handler=createBlackrootTicketHandler({env:staging,user:async id=>({id,display_name:'Allowed'})});
  const signedRequest=(id,iat=Math.floor(Date.now()/1000))=>new Request('https://fixture.example/api/blackroot-ticket',{method:'POST',headers:{Origin:env.APP_URL,Cookie:'rb_session='+encodeURIComponent(encodeToken({uid:id,iat}))}});
  try{
    const response=await handler(signedRequest('google:allowed'));assert.equal(response.status,200);const {ticket}=await response.json();const claims=JSON.parse(Buffer.from(ticket.split('.')[0],'base64url'));assert.equal(claims.scope,'fixture-staging');assert.equal(claims.sub,'google:allowed');
    assert.equal((await handler(signedRequest('google:uninvited'))).status,403);assert.equal((await handler(signedRequest('google:allowed',1))).status,401);
    const modified=new Request('https://fixture.example/api/blackroot-ticket',{method:'POST',headers:{Origin:env.APP_URL,Cookie:'rb_session=fake.signature'}});assert.equal((await handler(modified)).status,401);
    const misconfigured=createBlackrootTicketHandler({env:{...staging,BLACKROOT_TESTER_IDS:''},session:()=>({userId:'google:allowed'})});assert.equal((await misconfigured(request(env.APP_URL))).status,503);
  }finally{if(previous===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=previous;}
});
test('online ticket bridge rejects origin, unauthenticated, unavailable identity and disabled mode',async()=>{
  const handler=createBlackrootTicketHandler({env,session:()=>null});assert.equal((await handler(request('https://evil.example'))).status,403);assert.equal((await handler(request(env.APP_URL))).status,401);
  const disabled=createBlackrootTicketHandler({env:{},session:()=>({userId:'x'})});assert.equal((await disabled(request(env.APP_URL))).status,503);
  const failed=createBlackrootTicketHandler({env,session:()=>({userId:'x'}),user:async()=>{throw Error('private database details');}});const response=await failed(request(env.APP_URL));assert.equal(response.status,503);assert.deepEqual(await response.json(),{error:'identity_unavailable'});
});
