import { PROTOCOL, type ClientMessage, type ServerMessage } from '../../../server/blackroot/shared/protocol';
import { developmentLoginEnabled } from './configuration';

export class OnlineClient {
  socket?:WebSocket; playerId=''; name=''; seq=0; stopped=false;
  private timer=0;private attempts=0;private generation=0;
  private renewal=0;
  onmessage:(message:ServerMessage)=>void=()=>{};
  onstatus:(status:string)=>void=()=>{};
  constructor(readonly endpoint:string){}
  async login(name:string,password:string){
    const response=developmentLoginEnabled()
      ?await fetch(this.endpoint+'/dev-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,password}),signal:AbortSignal.timeout(8000)})
      :await fetch('/api/blackroot-ticket',{method:'POST',signal:AbortSignal.timeout(8000)});
    const data=await response.json();if(!response.ok||!data.ticket)throw new Error(data.error??'authentication_failed');
    this.stopped=false;this.connect(data.ticket);
  }
  restore(){try{if(sessionStorage.getItem('blackroot-online-session')){this.connect();return true;}}catch{}return false;}
  private connect(ticket?:string){
    clearTimeout(this.timer);const generation=++this.generation;
    this.onstatus(this.attempts?'Reconnecting…':'Connecting…');
    const url=new URL('/ws',this.endpoint);url.protocol=url.protocol==='https:'?'wss:':'ws:';
    const socket=new WebSocket(url);this.socket=socket;
    const timeout=window.setTimeout(()=>socket.close(),8000);
    socket.onopen=()=>{if(generation!==this.generation)return;let resume:string|null=null;try{resume=sessionStorage.getItem('blackroot-online-session');}catch{}
      this.send({type:'auth',protocol:PROTOCOL,...(ticket?{ticket}:{resume:resume??''})});};
    socket.onmessage=event=>{
      if(generation!==this.generation)return;
      let data:ServerMessage;try{data=JSON.parse(event.data);}catch{return;}
      if(data.type==='welcome'){
        clearTimeout(timeout);this.attempts=0;this.playerId=data.playerId;this.name=data.name;this.seq=0;
        try{sessionStorage.setItem('blackroot-online-session',data.resume);}catch{}
        this.onstatus('Connected as '+data.name);
        this.scheduleRenewal(data.expires);
      }
      if(data.type==='renewed'){try{sessionStorage.setItem('blackroot-online-session',data.resume);}catch{}this.scheduleRenewal(data.expires);}
      if(data.type==='error'&&['session_expired','invalid_ticket','authentication_required','version_mismatch','tester_access_denied','account_suspended'].includes(data.code)){
        this.stopped=true;try{sessionStorage.removeItem('blackroot-online-session');}catch{}this.onstatus('Sign in again: '+data.code.replaceAll('_',' '));socket.close();
      }
      this.onmessage(data);
    };
    socket.onerror=()=>{};
    socket.onclose=event=>{
      clearTimeout(this.renewal);
      clearTimeout(timeout);if(generation!==this.generation)return;
      this.onmessage({type:'left'});
      if(event.code===4001||event.code===4003||event.code===4004){this.stopped=true;try{sessionStorage.removeItem('blackroot-online-session');}catch{}}
      if(this.stopped){this.onmessage({type:'error',code:event.code===4001?'duplicate_session':event.code===4004?'access_revoked':'session_expired',retryable:false});this.onstatus(event.code===4001?'Signed in in another tab.':event.code===4004?'Online access revoked. Contact the testing owner.':'Disconnected — sign in to continue.');return;}
      if(++this.attempts>6){this.onstatus('Service unavailable. Your single-player save is safe.');return;}
      this.onstatus('Connection lost. Reconnecting…');this.timer=window.setTimeout(()=>this.connect(),Math.min(5000,500*2**this.attempts));
    };
  }
  private scheduleRenewal(expires:number){
    clearTimeout(this.renewal);if(developmentLoginEnabled())return;
    this.renewal=window.setTimeout(async()=>{
      try{const response=await fetch('/api/blackroot-ticket',{method:'POST',signal:AbortSignal.timeout(8000)});const data=await response.json();if(!response.ok||!data.ticket)throw Error('session_expired');this.send({type:'renew',ticket:data.ticket});}
      catch{this.stopped=true;try{sessionStorage.removeItem('blackroot-online-session');}catch{}this.socket?.close();this.onstatus('Sign in again to renew your online session.');}
    },Math.max(1000,expires-Date.now()-60000));
  }
  send(message:ClientMessage){if(this.socket?.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify(message));}
  input(x:number,y:number){this.send({type:'input',seq:++this.seq,x,y});return this.seq;}
  close(logout=false){this.stopped=true;clearTimeout(this.timer);clearTimeout(this.renewal);if(logout){this.send({type:'logout'});try{sessionStorage.removeItem('blackroot-online-session');}catch{}}this.socket?.close();}
}
