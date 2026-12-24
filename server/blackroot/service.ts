import { createServer, type IncomingMessage } from 'node:http';
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { PROTOCOL, REGION, move, type ClientMessage, type ServerMessage, type PlayerState, type RoomInfo, type ChatLine } from './shared/protocol.js';
import type { Account, Store } from './store.js';
import { restrictions,pruneModeration } from './moderation.js';
import { adminHandler } from './admin.js';

interface Room { info:RoomInfo; code:string; members:Map<string,Peer>; history:ChatLine[]; emptyAt:number }
interface Peer {
  socket:WebSocket; account?:Account; tokenHash?:string; state?:PlayerState; room?:Room;
  x:number; y:number; seq:number; lastInput:number; lastChat:number; rates:Map<string,{at:number;count:number}>;
  alive:boolean; expires:number; authTimer?:NodeJS.Timeout;
}
export interface Options {
  store:Store; origin:string; host?:string; port?:number; enabled?:boolean;
  ticketSecret?:string; devPassword?:string; capacity?:number; simulationHz?:number; snapshotHz?:number;
  sessionMs?:number; reconnectMs?:number; maxRooms?:number; log?:(event:Record<string,unknown>)=>void;
  ticketScope?:string; testerIds?:Set<string>; requireTesterAccess?:boolean; maxConnections?:number;
  authorizedMs?:number;chatEnabled?:boolean;adminKeys?:Record<string,string>;
}
export async function startService(options:Options) {
  const {store}=options;const host=options.host??'127.0.0.1';const origin=new URL(options.origin).origin;
  const loopback=['127.0.0.1','localhost','::1'].includes(host);
  if(options.devPassword&&(!loopback||!['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname)))throw new Error('dev_auth_requires_loopback');
  if(!options.devPassword&&(!options.ticketSecret||options.ticketSecret.length<32))throw new Error('ticket_secret_required');
  if(options.requireTesterAccess&&!options.testerIds?.size)throw new Error('tester_allowlist_required');
  const log=options.log??(event=>console.log(JSON.stringify({service:'blackroot-online',...event})));
  const rooms=new Map<string,Room>();const peers=new Set<Peer>();const active=new Map<string,Peer>();
  store.data.tickets??={};
  const httpRates=new Map<string,{at:number;count:number}>();
  const simulationHz=Math.min(60,Math.max(5,options.simulationHz??20));
  const snapshotHz=Math.min(simulationHz,Math.max(2,options.snapshotHz??10));
  const capacity=Math.min(16,Math.max(2,options.capacity??16));
  const sessionMs=options.sessionMs??86400000;const reconnectMs=options.reconnectMs??30000;
  let tick=0;let enabled=options.enabled!==false&&store.data.control?.online!==false;let chatEnabled=options.chatEnabled!==false&&store.data.control?.chatEnabled!==false;
  let persistenceHealthy=true;let storageFault=false;let drained=false;let bytesOut=0;let messagesIn=0;
  store.data.actions??=[];
  const counters={connections:0,connectionFailures:0,authFailures:0,databaseFailures:0,errors:0,unexpectedDisconnects:0,reconnections:0};
  let cpu=process.cpuUsage(),cpuAt=performance.now(),cpuPercent=0;
  let simulationMaxMs=0;let lastSimulation=performance.now();
  let authQueue:Promise<void>=Promise.resolve();
  const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
  const persist=async()=>{if(drained||storageFault)throw new Error('persistence_unavailable');try{await store.persist();}catch{persistenceHealthy=false;storageFault=true;counters.databaseFailures++;for(const peer of peers)setImmediate(()=>peer.socket.close(1011,'persistence_unavailable'));log({event:'persistence_failed'});throw new Error('persistence_unavailable');}};
  const metrics=()=>({players:active.size,rooms:rooms.size,bytesOut,messagesIn,simulationMaxMs,rss:process.memoryUsage().rss,heapUsed:process.memoryUsage().heapUsed,tick,cpuOneCorePercent:cpuPercent,uptimeSeconds:process.uptime(),enabled,chatEnabled,ready:enabled&&persistenceHealthy&&!drained,counters:{...counters},database:store.metrics?.()});
  const permitted=(accountId:string)=>!options.testerIds||options.testerIds.has(accountId);
  const enforce=()=>{for(const peer of active.values())if(peer.account&&(!permitted(peer.account.id)||restrictions(store.data,peer.account.id).suspended)){if(peer.tokenHash)delete store.data.sessions[peer.tokenHash];peer.socket.close(4004,'access_revoked');}};
  const send=(peer:Peer,message:ServerMessage)=>{
    if(peer.socket.readyState!==WebSocket.OPEN)return;
    if(peer.socket.bufferedAmount>128*1024){peer.socket.close(1013,'slow_client');return;}
    const value=JSON.stringify(message);bytesOut+=Buffer.byteLength(value);peer.socket.send(value);
  };
  const error=(peer:Peer,code:string,retryable=false)=>send(peer,{type:'error',code,retryable});
  const rate=(map:Map<string,{at:number;count:number}>,key:string,max:number,windowMs:number)=>{
    const now=Date.now();let bucket=map.get(key);if(!bucket||now-bucket.at>=windowMs){bucket={at:now,count:0};map.set(key,bucket);}return ++bucket.count<=max;
  };
  const broadcast=(room:Room,line:ChatLine)=>{
    for(const member of room.members.values())if(member.account&&member.account.preferences?.chatVisible!==false&&!member.account.blocked.includes(line.playerId)&&!member.account.muted.includes(line.playerId))send(member,line);
  };
  const system=(room:Room,text:string)=>broadcast(room,{type:'chat',id:randomUUID(),playerId:'system',name:'World',text,at:Date.now(),system:true});
  const refresh=(room:Room)=>{room.info.count=room.members.size;if(!room.members.size)room.emptyAt=Date.now();};
  const leave=(peer:Peer,explicit=true)=>{
    if(peer.room&&peer.state){const room=peer.room;room.members.delete(peer.state.id);refresh(room);
      if(room.info.owner===peer.state.id&&room.members.size)room.info.owner=room.members.keys().next().value!;
      system(room,peer.state.name+' left.');peer.room=undefined;
    }
    if(explicit&&peer.tokenHash&&store.data.sessions[peer.tokenHash])delete store.data.sessions[peer.tokenHash].roomId;
    peer.x=peer.y=0;
  };
  const join=(peer:Peer,room:Room)=>{
    if(room===peer.room){send(peer,{type:'joined',room:room.info});return;}
    if(room.members.size>=capacity)throw new Error('room_full');
    leave(peer);const slot=room.members.size;
    peer.state={id:peer.account!.characterId,name:peer.account!.name,x:155+(slot%4)*12,y:280+Math.floor(slot/4)*14,facing:0,moving:false,connected:true,appearance:'gruk',ack:peer.seq};
    room.members.set(peer.state.id,peer);peer.room=room;refresh(room);
    store.data.sessions[peer.tokenHash!].roomId=room.info.id;
    send(peer,{type:'joined',room:room.info});system(room,peer.state.name+' joined.');
  };
  const createRoom=(peer:Peer,isPrivate:boolean)=>{
    if(rooms.size>=(options.maxRooms??64))throw new Error('world_capacity');
    const id=randomUUID();const room:Room={info:{id,name:isPrivate?'Private clearing':'Ironwood clearing '+(rooms.size+1),count:0,capacity,owner:peer.account!.characterId,private:isPrivate},code:randomBytes(12).toString('base64url'),members:new Map(),history:[],emptyAt:Date.now()};rooms.set(id,room);return room;
  };
  const ticketIdentity=(ticket:unknown)=>{
      if(typeof ticket!=='string'||ticket.length>2048)throw new Error('invalid_ticket');
      const [payload,sig,extra]=ticket.split('.');if(extra||!payload||!sig)throw new Error('invalid_ticket');
      const expected=createHmac('sha256',options.ticketSecret??options.devPassword!).update(payload).digest();
      const actual=Buffer.from(sig,'base64url');if(actual.length!==expected.length||!timingSafeEqual(actual,expected))throw new Error('invalid_ticket');
      const data=JSON.parse(Buffer.from(payload,'base64url').toString());
      if(data.aud!=='blackroot-online'||(options.ticketScope&&data.scope!==options.ticketScope)||typeof data.sub!=='string'||!data.sub||data.sub.length>160||['__proto__','constructor','prototype'].includes(data.sub)||typeof data.name!=='string'||!/^[a-zA-Z0-9 _-]{1,24}$/.test(data.name)||typeof data.jti!=='string'||!/^[0-9a-f-]{36}$/.test(data.jti)||data.exp<Date.now()/1000||data.exp>Date.now()/1000+65||!Number.isFinite(data.exp)||Object.hasOwn(store.data.tickets,data.jti))throw new Error('invalid_ticket');
      return data as {sub:string;name:string;jti:string;exp:number};
  };
  const authenticate=async(peer:Peer,message:Extract<ClientMessage,{type:'auth'}>)=>{
    if(message.protocol!==PROTOCOL)throw new Error('version_mismatch');
    if(peer.account)throw new Error('already_authenticated');
    let account:Account|undefined;let oldRoom:string|undefined;let authorizedUntil=Date.now()+(options.authorizedMs??sessionMs);
    if(message.resume){
      const key=hash(message.resume);const session=store.data.sessions[key];
      if(!session||session.expires<Date.now()||(session.authorizedUntil??session.expires)<Date.now())throw new Error('session_expired');
      authorizedUntil=session.authorizedUntil??session.expires;
      account=store.data.accounts[session.accountId];oldRoom=session.roomId;delete store.data.sessions[key];
    }else if(message.ticket){
      const data=ticketIdentity(message.ticket);
      if(!permitted(data.sub))throw new Error('tester_access_denied');
      store.data.tickets[data.jti]=data.exp*1000;
      account=(Object.hasOwn(store.data.accounts,data.sub)?store.data.accounts[data.sub]:undefined)??{id:data.sub,name:data.name,characterId:randomUUID(),muted:[],blocked:[]};
      account.name=data.name;store.data.accounts[data.sub]=account;
    }
    if(!account)throw new Error('authentication_required');
    if(!permitted(account.id))throw new Error('tester_access_denied');
    if(restrictions(store.data,account.id).suspended)throw new Error('account_suspended');
    account.appearance??={model:'gruk'};account.preferences??={chatVisible:true};
    const previous=active.get(account.id);
    if(previous){oldRoom=oldRoom??previous.room?.info.id;leave(previous,false);if(previous.tokenHash)delete store.data.sessions[previous.tokenHash];previous.socket.close(4001,'duplicate_session');}
    for(const [key,session]of Object.entries(store.data.sessions))if(session.accountId===account.id)delete store.data.sessions[key];
    const token=randomBytes(32).toString('base64url');peer.tokenHash=hash(token);peer.account=account;peer.expires=Math.min(Date.now()+sessionMs,authorizedUntil);
    store.data.sessions[peer.tokenHash]={accountId:account.id,expires:peer.expires,authorizedUntil};
    await persist();if(peer.socket.readyState!==WebSocket.OPEN){delete store.data.sessions[peer.tokenHash];await persist();return;}active.set(account.id,peer);clearTimeout(peer.authTimer);
    send(peer,{type:'welcome',playerId:account.characterId,name:account.name,resume:token,expires:peer.expires,protocol:PROTOCOL,region:REGION,preferences:account.preferences});
    if(message.resume)counters.reconnections++;
    if(oldRoom&&rooms.has(oldRoom)){try{join(peer,rooms.get(oldRoom)!);}catch{error(peer,'reconnect_room_full',true);}}
    log({event:'authenticated',playerId:account.characterId});
  };
  const message=async(peer:Peer,raw:Buffer)=>{
    if(peer.socket.readyState!==WebSocket.OPEN)return;
    messagesIn++;
    if(!rate(peer.rates,'all',80,1000))throw new Error('rate_limited');
    const data=JSON.parse(raw.toString());
    if(!data||typeof data!=='object'||Array.isArray(data)||typeof data.type!=='string')throw new Error('invalid_message');
    if(data.type==='auth'){const operation=authQueue.then(()=>authenticate(peer,data));authQueue=operation.catch(()=>{});await operation;return;}
    if(!peer.account)throw new Error('authentication_required');
    if(active.get(peer.account.id)!==peer)return;
    if(peer.expires<Date.now()){peer.socket.close(4003,'session_expired');return;}
    if(!persistenceHealthy)throw new Error('persistence_unavailable');
    const account=peer.account;
    if(!permitted(account.id)||restrictions(store.data,account.id).suspended){peer.socket.close(4004,'access_revoked');return;}
    switch(data.type){
      case 'renew':{
        const identity=ticketIdentity(data.ticket);if(identity.sub!==account.id)throw new Error('invalid_ticket');
        if(!rate(peer.rates,'renew',2,60000))throw new Error('rate_limited');
        store.data.tickets[identity.jti]=identity.exp*1000;const token=randomBytes(32).toString('base64url');delete store.data.sessions[peer.tokenHash!];peer.tokenHash=hash(token);peer.expires=Date.now()+Math.min(options.authorizedMs??sessionMs,sessionMs);
        store.data.sessions[peer.tokenHash]={accountId:account.id,expires:peer.expires,authorizedUntil:peer.expires,...(peer.room?{roomId:peer.room.info.id}:{})};await persist();send(peer,{type:'renewed',resume:token,expires:peer.expires});break;
      }
      case 'preferences':
        if(typeof data.chatVisible!=='boolean'||Object.keys(data).some(k=>!['type','chatVisible'].includes(k)))throw new Error('invalid_preferences');
        account.preferences={chatVisible:data.chatVisible};await persist();send(peer,{type:'preferences',preferences:account.preferences});break;
      case 'rooms':
        if(!rate(peer.rates,'rooms',2,1000))throw new Error('rate_limited');
        send(peer,{type:'rooms',rooms:[...rooms.values()].filter(r=>!r.info.private).map(r=>r.info)});break;
      case 'join': {
        if(!rate(peer.rates,'join',5,10000))throw new Error('rate_limited');
        let room:Room|undefined;
        if(data.mode==='create-private')room=createRoom(peer,true);
        else if(data.mode==='private')room=[...rooms.values()].find(r=>r.info.private&&typeof data.code==='string'&&r.code===data.code);
        else if(data.mode==='public')room=data.roomId?rooms.get(data.roomId):[...rooms.values()].find(r=>!r.info.private&&r.members.size<capacity)??createRoom(peer,false);
        else throw new Error('invalid_message');
        if(!room||(data.mode==='public'&&room.info.private))throw new Error('room_not_found');
        join(peer,room);await persist();break;
      }
      case 'leave':leave(peer);await persist();send(peer,{type:'left'});break;
      case 'input':
        if(!peer.room||!peer.state)throw new Error('not_in_room');
        if(!Number.isSafeInteger(data.seq)||data.seq<=peer.seq||data.seq>peer.seq+10000||!Number.isFinite(data.x)||!Number.isFinite(data.y)||Math.abs(data.x)>1||Math.abs(data.y)>1||Object.keys(data).some(k=>!['type','seq','x','y'].includes(k)))throw new Error('invalid_input');
        peer.seq=data.seq;peer.x=data.x;peer.y=data.y;peer.lastInput=Date.now();break;
      case 'chat': {
        if(!chatEnabled)throw new Error('chat_disabled');
        if(restrictions(store.data,account.id).chat)throw new Error('chat_restricted');
        if(!peer.room)throw new Error('not_in_room');
        if(typeof data.text!=='string'||!data.text.trim()||data.text.length>240||/[\u0000-\u001f\u007f]/.test(data.text))throw new Error('invalid_chat');
        if(Date.now()-peer.lastChat<750||!rate(peer.rates,'chat',10,15000))throw new Error('chat_rate_limited');
        peer.lastChat=Date.now();const line:ChatLine={type:'chat',id:randomUUID(),playerId:account.characterId,name:account.name,text:data.text.trim(),at:Date.now()};
        peer.room.history.push(line);peer.room.history=peer.room.history.slice(-50);broadcast(peer.room,line);break;
      }
      case 'invite':
        if(!peer.room?.info.private||peer.room.info.owner!==account.characterId)throw new Error('invite_not_allowed');
        send(peer,{type:'invite',code:peer.room.code});break;
      case 'social': {
        if(!peer.room||typeof data.target!=='string'||!rate(peer.rates,'social',10,10000))throw new Error('invalid_social');
        const target=peer.room.members.get(data.target)?.account;
        if(!target||target.id===account.id)throw new Error('player_not_found');
        if(['mute','unmute','block','unblock'].includes(data.action)){
          const list=data.action.includes('mute')?account.muted:account.blocked;
          const index=list.indexOf(target.characterId);
          if(data.action.startsWith('un')){if(index>=0)list.splice(index,1);}else if(index<0){if(list.length>=500)throw new Error('social_limit');list.push(target.characterId);}
        }else if(data.action==='report'){
          if(typeof data.reason!=='string'||data.reason.trim().length<3||data.reason.length>300||!rate(peer.rates,'report',3,60000))throw new Error('invalid_report');
          store.data.reports.push({id:randomUUID(),reporter:account.characterId,target:target.characterId,reason:data.reason.trim(),at:Date.now(),roomId:peer.room.info.id,evidence:peer.room.history.filter(l=>l.playerId===target.characterId).slice(-10).map(l=>({text:l.text,at:l.at}))});
          store.data.reports=store.data.reports.filter(r=>r.at>Date.now()-30*86400000).slice(-10000);
        }else throw new Error('invalid_social');
        await persist();send(peer,{type:'social',action:data.action,target:data.target});break;
      }
      case 'logout':leave(peer);delete store.data.sessions[peer.tokenHash!];await persist();peer.socket.close(1000,'logged_out');break;
      default:throw new Error('unsupported_message');
    }
  };
  const allowed=(req:IncomingMessage)=>req.headers.origin===origin;
  const admin=adminHandler({store,keys:options.adminKeys??{},persist,metrics,enforce,control:async(data,actor)=>{
    if(drained||storageFault)throw new Error('service_restart_required');
    if(Object.keys(data).some(key=>!['online','chatEnabled','drain'].includes(key))||!Object.keys(data).length)throw new Error('invalid_control');
    if(data.online!==undefined&&typeof data.online!=='boolean'||data.chatEnabled!==undefined&&typeof data.chatEnabled!=='boolean'||data.drain!==undefined&&data.drain!==true)throw new Error('invalid_control');
    if(data.online===true&&options.enabled===false||data.chatEnabled===true&&options.chatEnabled===false)throw new Error('online_configuration_disabled');
    const next={online:typeof data.online==='boolean'?data.online:enabled,chatEnabled:typeof data.chatEnabled==='boolean'?data.chatEnabled:chatEnabled};
    store.data.control=next;await persist();enabled=data.drain===true?false:next.online;chatEnabled=next.chatEnabled;
    if(!enabled)for(const peer of peers)peer.socket.close(1012,'online_disabled');
    log({event:'operator_control',actor,online:enabled,chatEnabled,drain:data.drain===true});
    if(data.drain===true){drained=true;await store.close();}
  }});
  const http=createServer(async(req,res)=>{
    const json=(value:unknown,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(allowed(req)?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})});res.end(JSON.stringify(value));};
    if(req.url==='/health'&&req.method==='GET'){json({ok:enabled&&persistenceHealthy,protocol:PROTOCOL,players:active.size,rooms:rooms.size},enabled&&persistenceHealthy?200:503);return;}
    if(req.url==='/live'&&req.method==='GET'){json({ok:true});return;}
    if(req.url==='/ready'&&req.method==='GET'){const ok=enabled&&persistenceHealthy&&!drained;json({ok,protocol:PROTOCOL},ok?200:503);return;}
    if(req.url?.startsWith('/admin/')){if(!rate(httpRates,'admin:'+(req.socket.remoteAddress??''),60,60000)){json({error:'rate_limited'},429);return;}await admin(req,res);return;}
    if(!allowed(req)){json({error:'invalid_origin'},403);return;}
    if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, GET, OPTIONS','Vary':'Origin'});res.end();return;}
    if(!enabled){json({error:'online_disabled'},503);return;}
    if(req.url!=='/dev-login'||req.method!=='POST'||!options.devPassword){json({error:'not_found'},404);return;}
    if(!rate(httpRates,req.socket.remoteAddress??'',30,60000)){json({error:'rate_limited'},429);return;}
    if(req.headers['content-type']?.split(';')[0]!=='application/json'){json({error:'invalid_request'},415);return;}
    try{
      let body='';for await(const part of req){body+=part;if(Buffer.byteLength(body)>1024){json({error:'too_large'},413);return;}}
      const data=JSON.parse(body);
      if(typeof data.name!=='string'||!/^[a-zA-Z0-9_]{3,24}$/.test(data.name)||typeof data.password!=='string'||!equalSecret(data.password,options.devPassword)){json({error:'invalid_credentials'},401);return;}
      const payload=Buffer.from(JSON.stringify({aud:'blackroot-online',sub:'dev:'+data.name.toLowerCase(),name:data.name,jti:randomUUID(),exp:Math.floor(Date.now()/1000)+60})).toString('base64url');
      json({ticket:payload+'.'+createHmac('sha256',options.ticketSecret??options.devPassword).update(payload).digest('base64url')});
    }catch{json({error:'invalid_request'},400);}
  });
  const wss=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false});
  http.headersTimeout=5000;http.requestTimeout=10000;
  http.on('upgrade',(req,socket,head)=>{
    if(!enabled||!persistenceHealthy||drained||req.url!=='/ws'||!allowed(req)||peers.size>=(options.maxConnections??1024)||!rate(httpRates,'ws:'+(req.socket.remoteAddress??''),120,60000)){counters.connectionFailures++;socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
    wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
  });
  wss.on('connection',(socket:WebSocket)=>{
    counters.connections++;
    const peer:Peer={socket,x:0,y:0,seq:0,lastInput:0,lastChat:0,rates:new Map(),alive:true,expires:0};peers.add(peer);
    peer.authTimer=setTimeout(()=>socket.close(4003,'authentication_timeout'),5000);
    let chain=Promise.resolve();let queued=0;
    socket.on('message',(raw,isBinary)=>{
      if(!rate(peer.rates,'wire',100,1000)){socket.close(1008,'message_flood');return;}
      if(isBinary){error(peer,'invalid_message');return;}
      if(++queued>100){socket.close(1008,'message_flood');return;}
      chain=chain.then(()=>message(peer,raw as Buffer)).catch(err=>{
        const code=err instanceof SyntaxError?'invalid_message':err instanceof Error?err.message:'invalid_message';
        counters.errors++;if(!peer.account)counters.authFailures++;
        const allowedCodes=/^(invalid_|authentication_|already_|version_|session_|room_|world_|rate_|chat_|not_|invite_|player_|social_|unsupported_|persistence_|tester_|account_)/;
        error(peer,allowedCodes.test(code)?code:'invalid_message');
        if(code==='persistence_unavailable')socket.close(1011,'persistence_unavailable');
      }).finally(()=>{queued--;});
    });
    socket.on('pong',()=>{peer.alive=true;});socket.on('error',()=>{counters.errors++;});
    socket.on('close',code=>{
      if(![1000,1001,4001,4004].includes(code))counters.unexpectedDisconnects++;
      clearTimeout(peer.authTimer);peers.delete(peer);
      if(peer.account&&active.get(peer.account.id)===peer){active.delete(peer.account.id);leave(peer,false);void persist().catch(()=>{});}
    });
  });
  const simulation=setInterval(()=>{
    const start=performance.now();const dt=Math.min(.1,(start-lastSimulation)/1000);lastSimulation=start;tick++;
    if(!persistenceHealthy||drained)return;
    for(const peer of active.values()){
      if(peer.expires<Date.now()){peer.socket.close(4003,'session_expired');continue;}
      if(!peer.state||!peer.room)continue;
      if(Date.now()-peer.lastInput>350)peer.x=peer.y=0;
      const previous=peer.state;const next=move(previous,peer.x,peer.y,dt);
      const moving=Math.hypot(next.x-previous.x,next.y-previous.y)>.001;
      const facing=peer.x||peer.y?(Math.abs(peer.x)>Math.abs(peer.y)?peer.x<0?1:2:peer.y<0?3:0):previous.facing;
      Object.assign(peer.state,next,{moving,facing,ack:peer.seq});
    }
    simulationMaxMs=Math.max(simulationMaxMs,performance.now()-start);
  },1000/simulationHz);
  const snapshots=setInterval(()=>{
    for(const room of rooms.values()){
      const players=[...room.members.values()].map(p=>p.state!);
      for(const peer of room.members.values())send(peer,{type:'snapshot',tick,at:Date.now(),room:room.info,players});
    }
  },1000/snapshotHz);
  const maintenance=setInterval(()=>{
    if(drained||storageFault)return;
    const now=Date.now();for(const [key,expiry]of Object.entries(store.data.tickets))if(expiry<now)delete store.data.tickets[key];
    for(const [key,bucket]of httpRates)if(now-bucket.at>60000)httpRates.delete(key);
    for(const [key,session]of Object.entries(store.data.sessions))if(session.expires<now)delete store.data.sessions[key];
    for(const [id,room]of rooms)if(!room.members.size&&now-room.emptyAt>reconnectMs)rooms.delete(id);
    for(const peer of peers){if(!peer.alive){peer.socket.terminate();continue;}peer.alive=false;peer.socket.ping();}
    store.data.reports=store.data.reports.filter(r=>r.at>now-30*86400000);
    pruneModeration(store.data,now);
    void persist().catch(()=>{});
  },10000);
  let probing=false;
  const monitor=setInterval(async()=>{
    const now=performance.now(),usage=process.cpuUsage(cpu);cpu=process.cpuUsage();cpuPercent=(usage.user+usage.system)/1000/Math.max(1,now-cpuAt)*100;cpuAt=now;
    if(probing||drained||storageFault||!store.health)return;probing=true;
    try{if(!await store.health()){persistenceHealthy=false;storageFault=true;counters.databaseFailures++;for(const peer of peers)peer.socket.close(1011,'persistence_unavailable');log({event:'database_health_failed'});}}finally{probing=false;}
  },1000);
  await new Promise<void>((resolve,reject)=>{http.once('error',reject);http.listen(options.port??8787,host,resolve);});
  const address=http.address();const port=typeof address==='object'&&address?address.port:0;
  log({event:'listening',host,port,simulationHz,snapshotHz,devAuth:!!options.devPassword});
  return {
    port,rooms,store,metrics,
    setEnabled(value:boolean){enabled=value;if(!value)for(const peer of peers)peer.socket.close(1012,'online_disabled');},
    async close(){enabled=false;clearInterval(simulation);clearInterval(snapshots);clearInterval(maintenance);clearInterval(monitor);for(const peer of peers){leave(peer,false);peer.socket.close(1012,'server_restart');}
      let persistenceError:unknown;if(!drained)try{await persist();}catch(error){persistenceError=error;}
      await new Promise<void>(resolve=>{wss.close(()=>resolve());setTimeout(()=>{for(const peer of peers)peer.socket.terminate();resolve();},1000).unref();});
      await new Promise<void>(resolve=>http.close(()=>resolve()));await store.close();if(persistenceError)throw persistenceError;}
  };
}
function equalSecret(a:string,b:string){const first=createHash('sha256').update(a).digest(),second=createHash('sha256').update(b).digest();return timingSafeEqual(first,second);}
