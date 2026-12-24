import { createHmac, randomUUID } from 'node:crypto';
import { getSession } from './session.js';
import { db, ensureSchema } from './db.js';

/** No credential sharing with the WebSocket host. One-use, audience-scoped login ticket. */
export function createBlackrootTicketHandler({env=process.env,session=getSession,user=async id=>{
  await ensureSchema(); const rows=await db()`SELECT id, display_name FROM users WHERE id = ${id} LIMIT 1`;
  return rows[0];
}}={}) {
  return async request=>{
    const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
    if(env.VERCEL_ENV==='production'&&env.VERCEL_GIT_COMMIT_REF==='main')return json({error:'online_unavailable'},503);
    if(env.BLACKROOT_ONLINE_ENABLED!=='true'||!env.BLACKROOT_TICKET_SECRET||env.BLACKROOT_TICKET_SECRET.length<32)return json({error:'online_unavailable'},503);
    if(request.headers.get('origin')!==env.APP_URL?.replace(/\/$/,''))return json({error:'invalid_origin'},403);
    try {
      const identity=session(request);if(!identity)return json({error:'not_signed_in'},401);
      const testers=(env.BLACKROOT_TESTER_IDS??'').split(',').map(id=>id.trim()).filter(Boolean);
      if(env.BLACKROOT_ENV==='staging'&&(!testers.length||!env.BLACKROOT_TICKET_SCOPE))return json({error:'online_unavailable'},503);
      if(testers.length&&!testers.includes(identity.userId))return json({error:'tester_access_denied'},403);
      const account=await user(identity.userId);if(!account)return json({error:'not_signed_in'},401);
      const name=String(account.display_name??'Player').replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,24)||'Player';
      const payload=Buffer.from(JSON.stringify({aud:'blackroot-online',...(env.BLACKROOT_TICKET_SCOPE?{scope:env.BLACKROOT_TICKET_SCOPE}:{}),sub:account.id,name,jti:randomUUID(),exp:Math.floor(Date.now()/1000)+60})).toString('base64url');
      const signature=createHmac('sha256',env.BLACKROOT_TICKET_SECRET).update(payload).digest('base64url');
      return json({ticket:payload+'.'+signature});
    }catch{ return json({error:'identity_unavailable'},503); }
  };
}
