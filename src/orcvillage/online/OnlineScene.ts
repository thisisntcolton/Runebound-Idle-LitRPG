import Phaser from 'phaser';
import { paintTerrain } from '../assets/Terrain';
import { Joystick } from '../ui/Joystick';
import type { ResponsiveUIManager } from '../ui/ResponsiveUIManager';
import { OnlineClient } from './Client';
import { developmentLoginEnabled } from './configuration';
import { move, REGION, type PlayerState, type ServerMessage } from '../../../server/blackroot/shared/protocol';
import './online.css';

const node=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',parent?:HTMLElement)=>{const element=document.createElement(tag);element.textContent=text;parent?.append(element);return element;};
export class OnlineScene extends Phaser.Scene {
  private client!:OnlineClient;private ui!:HTMLElement;private status!:HTMLElement;private roomLabel!:HTMLElement;
  private messages!:HTMLElement;private roster!:HTMLElement;private login!:HTMLFormElement;private roomControls!:HTMLElement;
  private worldMenu!:HTMLDetailsElement;
  private chatDetails!:HTMLDetailsElement;private chatVisibility!:HTMLInputElement;
  private joystick!:Joystick;private actors=new Map<string,{sprite:Phaser.GameObjects.Sprite;label:Phaser.GameObjects.Text;state:PlayerState;samples:{at:number;x:number;y:number}[]}>();
  private cursors?:Phaser.Types.Input.Keyboard.CursorKeys;private keys?:Record<string,Phaser.Input.Keyboard.Key>;
  private pending:{seq:number;x:number;y:number;dt:number}[]=[];private local={x:180,y:280};
  private inRoom=false;private accumulator=0;private chatOpen=false;
  constructor(){super('ConnectedTribes');}
  preload(){
    this.load.spritesheet('gruk',new URL('../assets/sprites/gruk.png',import.meta.url).href,{frameWidth:48,frameHeight:56});
    this.load.image('tree',new URL('../assets/sprites/tree.png',import.meta.url).href);
  }
  create(){
    for(let facing=0;facing<4;facing++)if(!this.anims.exists('gruk-walk-'+facing))this.anims.create({key:'gruk-walk-'+facing,frames:this.anims.generateFrameNumbers('gruk',{start:facing*8,end:facing*8+3}),repeat:-1,frameRate:9});
    paintTerrain(this,4);for(const obstacle of REGION.obstacles)this.add.image(obstacle.x,obstacle.y,'tree').setOrigin(.5,.9).setDepth(obstacle.y);
    this.cameras.main.setBounds(0,65,360,445);
    this.cursors=this.input.keyboard?.createCursorKeys();
    this.keys=this.input.keyboard?.addKeys('W,A,S,D') as Record<string,Phaser.Input.Keyboard.Key>;
    // The existing floating-control fitter obtains safe padding from this HUD
    // anchor. Online uses the anchor, not the single-player HUD or its systems.
    const controlSpace=node('div','',document.getElementById('game')!);controlSpace.className='orc-readable-hud br-online-control-space';controlSpace.setAttribute('aria-hidden','true');
    this.joystick=new Joystick(this,{} as ResponsiveUIManager);
    this.joystick.setVisible(false);
    // Keep actor selection out of Phaser's interactive-object hit list: the existing
    // floating joystick checks that list before beginning a touch gesture.
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
      const world=this.cameras.main.getWorldPoint(pointer.x,pointer.y);
      const actor=[...this.actors.values()].find(a=>a.state.id!==this.client.playerId&&Math.abs(a.sprite.x-world.x)<18&&world.y>a.sprite.y-48&&world.y<a.sprite.y+8);
      if(actor){(this.roster as HTMLDetailsElement).open=true;this.status.textContent='Selected '+actor.state.name+' — player actions are in Players.';}
    });
    this.client=new OnlineClient(import.meta.env.VITE_BLACKROOT_SERVER_URL??'http://127.0.0.1:8787');
    this.buildUI();
    this.client.onmessage=message=>this.receive(message);
    this.client.onstatus=status=>{this.status.textContent=status;};
    if(!this.client.restore())this.status.textContent='Sign in to join a shared clearing.';
    const resize=()=>{this.cameras.main.setZoom(Math.max(this.scale.width/360,this.scale.height/445));this.cameras.main.centerOn(this.local.x,this.local.y);};
    this.scale.on('resize',resize);resize();
    const stop=()=>{this.joystick.setVisible(false);this.input.keyboard?.resetKeys();if(this.inRoom)this.client.input(0,0);};
    const visibility=()=>{if(document.hidden)stop();};window.addEventListener('blur',stop);document.addEventListener('visibilitychange',visibility);
    this.events.once('shutdown',()=>{this.client.close();this.ui.remove();controlSpace.remove();document.body.classList.remove('orc-online');this.scale.off('resize',resize);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',visibility);});
  }
  private button(parent:HTMLElement,label:string,action:()=>void){const button=node('button',label,parent);button.type='button';button.addEventListener('click',action);return button;}
  private buildUI(){
    document.body.classList.add('orc-online');this.ui=node('section','',document.body);this.ui.className='br-online-ui';this.ui.setAttribute('aria-label','Connected Tribes');
    const top=node('header','',this.ui);node('strong','Connected Tribes',top);this.button(top,'Continue Single-player',()=>{this.client.close();const url=new URL(location.href);url.searchParams.delete('online');location.assign(url);});
    this.status=node('p','Connecting…',this.ui);this.status.setAttribute('role','status');this.status.id='br-status';
    this.worldMenu=node('details','',this.ui);this.worldMenu.id='br-world-menu';this.worldMenu.open=true;node('summary','World controls',this.worldMenu);
    node('p','Social clearing · No combat, gathering or offline progression is available online yet.',this.worldMenu).className='br-restrictions';
    this.login=node('form','',this.worldMenu);this.login.id='br-login';
    if(developmentLoginEnabled()){
      const nameLabel=node('label','Local test name ',this.login);const name=node('input','',nameLabel);name.name='name';name.required=true;name.pattern='[a-zA-Z0-9_]{3,24}';name.maxLength=24;name.autocomplete='username';
      const passwordLabel=node('label','Development password ',this.login);const password=node('input','',passwordLabel);password.name='password';password.type='password';password.required=true;password.autocomplete='current-password';
      node('small','Loopback development accounts only — not production authentication.',this.login);
    }else{
      node('p','Use your existing Idle Realms account. No local save will be imported.',this.login);
      const link=node('a','Sign in with Google',this.login);link.href='/api/auth/login?provider=google';
    }
    node('button','Play Online',this.login).type='submit';
    this.login.addEventListener('submit',async event=>{event.preventDefault();const data=new FormData(this.login);try{await this.client.login(String(data.get('name')??''),String(data.get('password')??''));}catch(error){this.status.textContent=error instanceof Error?error.message:'Connection failed';}});
    this.roomControls=node('section','',this.worldMenu);this.roomControls.id='br-rooms';this.roomControls.hidden=true;
    this.button(this.roomControls,'Join Public World',()=>this.client.send({type:'join',mode:'public'}));
    this.button(this.roomControls,'Create Private World',()=>this.client.send({type:'join',mode:'create-private'}));
    const privateForm=node('form','',this.roomControls);const codeLabel=node('label','Invitation code ',privateForm);const code=node('input','',codeLabel);code.name='code';code.autocomplete='off';code.maxLength=32;code.required=true;
    node('button','Join Private World',privateForm).type='submit';privateForm.addEventListener('submit',event=>{event.preventDefault();this.client.send({type:'join',mode:'private',code:code.value.trim()});});
    this.button(this.roomControls,'Refresh Public Worlds',()=>this.client.send({type:'rooms'}));node('div','',this.roomControls).id='br-public-worlds';
    this.roomLabel=node('p','Not in a world',this.ui);this.roomLabel.id='br-room';
    const actions=node('div','',this.worldMenu);this.button(actions,'Leave World',()=>this.client.send({type:'leave'}));this.button(actions,'Get Invitation',()=>this.client.send({type:'invite'}));this.button(actions,'Logout',()=>{this.client.close(true);this.login.hidden=false;this.roomControls.hidden=true;});
    this.roster=node('details','',this.ui);node('summary','Players',this.roster);node('div','',this.roster).id='br-roster';
    const visibilityLabel=node('label','Show room chat ',this.worldMenu);this.chatVisibility=node('input','',visibilityLabel);this.chatVisibility.name='chatVisible';this.chatVisibility.type='checkbox';this.chatVisibility.checked=true;this.chatVisibility.addEventListener('change',()=>this.client.send({type:'preferences',chatVisible:this.chatVisibility.checked}));
    const chat=node('details','',this.ui);this.chatDetails=chat;chat.id='br-chat';node('summary','Room chat',chat);chat.addEventListener('toggle',()=>{this.chatOpen=chat.open;});
    this.messages=node('div','',chat);this.messages.id='br-messages';this.messages.setAttribute('role','log');this.messages.setAttribute('aria-live','polite');
    const chatForm=node('form','',chat);const chatLabel=node('label','Message ',chatForm);const input=node('input','',chatLabel);input.name='message';input.maxLength=240;input.autocomplete='off';input.required=true;
    node('button','Send',chatForm).type='submit';chatForm.addEventListener('submit',event=>{event.preventDefault();this.client.send({type:'chat',text:input.value});input.value='';});
    // Phaser global keyboard handlers must not capture letters or arrows while typing.
    this.ui.addEventListener('focusin',event=>{if(event.target instanceof HTMLInputElement){this.input.keyboard?.resetKeys();if(this.input.keyboard)this.input.keyboard.enabled=false;}});
    this.ui.addEventListener('focusout',()=>{if(this.input.keyboard)this.input.keyboard.enabled=true;});
  }
  private receive(message:ServerMessage){
    switch(message.type){
      case 'welcome':this.login.hidden=true;this.roomControls.hidden=false;this.chatVisibility.checked=message.preferences?.chatVisible!==false;this.chatDetails.hidden=!this.chatVisibility.checked;this.client.send({type:'rooms'});break;
      case 'preferences':this.chatVisibility.checked=message.preferences.chatVisible;this.chatDetails.hidden=!message.preferences.chatVisible;if(!message.preferences.chatVisible){this.chatDetails.open=false;this.chatOpen=false;}break;
      case 'rooms':{
        const list=this.ui.querySelector('#br-public-worlds')!;list.replaceChildren();for(const room of message.rooms)this.button(list as HTMLElement,`${room.name} · ${room.count}/${room.capacity}`,()=>this.client.send({type:'join',mode:'public',roomId:room.id}));break;
      }
      case 'joined':this.inRoom=true;this.worldMenu.open=false;this.roomControls.hidden=true;this.pending=[];this.accumulator=0;this.roomLabel.textContent=`${message.room.name} · ${message.room.count}/${message.room.capacity}`;break;
      case 'left':this.inRoom=false;this.worldMenu.open=true;this.rosterIds='';this.roomControls.hidden=!this.login.hidden;this.roomLabel.textContent='Not in a world';for(const actor of this.actors.values()){actor.sprite.destroy();actor.label.destroy();}this.actors.clear();this.joystick.setVisible(false);this.ui.querySelector('#br-roster')?.replaceChildren();break;
      case 'snapshot':{
        if(!this.inRoom)return;
        this.roomLabel.textContent=`${message.room.name} · ${message.room.count}/${message.room.capacity}`;
        const ids=new Set(message.players.map(p=>p.id));
        for(const [id,actor]of this.actors)if(!ids.has(id)){actor.sprite.destroy();actor.label.destroy();this.actors.delete(id);}
        for(const state of message.players){
          let actor=this.actors.get(state.id);
          if(!actor){
            const sprite=this.add.sprite(state.x,state.y,'gruk',4).setOrigin(.5,52/56).setScale(.85);
            const label=this.add.text(state.x,state.y-53,state.name,{fontSize:'11px',color:'#fff3ca',backgroundColor:'#20291dd9',padding:{x:3,y:2}}).setOrigin(.5,1).setDepth(1000);
            actor={sprite,label,state,samples:[]};this.actors.set(state.id,actor);
          }
          actor.state=state;actor.samples.push({at:performance.now(),x:state.x,y:state.y});actor.samples=actor.samples.slice(-8);
          if(state.id===this.client.playerId){this.pending=this.pending.filter(input=>input.seq>state.ack);this.local={x:state.x,y:state.y};for(const input of this.pending)this.local=move(this.local,input.x,input.y,input.dt);}
        }
        this.updateRoster(message.players);break;
      }
      case 'chat':{
        const line=node('p',`${message.name}: ${message.text}`,this.messages);line.dataset.playerId=message.playerId;while(this.messages.children.length>50)this.messages.firstElementChild?.remove();this.messages.scrollTop=this.messages.scrollHeight;break;
      }
      case 'invite':this.status.textContent='Private invitation code: '+message.code;this.status.dataset.invite=message.code;this.worldMenu.open=false;break;
      case 'social':this.status.textContent=`${message.action} saved`;break;
      case 'error':this.status.textContent=message.code.replaceAll('_',' ');if(['session_expired','invalid_ticket','authentication_required','duplicate_session','version_mismatch','tester_access_denied','account_suspended','access_revoked'].includes(message.code)){this.login.hidden=false;this.roomControls.hidden=true;}break;
    }
  }
  private rosterIds='';
  private updateRoster(players:PlayerState[]){
    const key=players.map(p=>p.id).sort().join(',');if(key===this.rosterIds)return;this.rosterIds=key;
    const list=this.ui.querySelector<HTMLElement>('#br-roster')!;list.replaceChildren();
    for(const player of players){const row=node('section','',list);node('strong',player.name+(player.id===this.client.playerId?' (you)':''),row);node('small',' · Gruk appearance · Social clearing',row);
      if(player.id===this.client.playerId)continue;
      for(const action of ['mute','unmute','block','unblock'] as const)this.button(row,action[0].toUpperCase()+action.slice(1),()=>this.client.send({type:'social',action,target:player.id}));
      const report=node('form','',row);const label=node('label','Report reason ',report);const reason=node('input','',label);reason.maxLength=300;reason.minLength=3;reason.required=true;node('button','Report',report).type='submit';report.addEventListener('submit',event=>{event.preventDefault();this.client.send({type:'social',action:'report',target:player.id,reason:reason.value});reason.value='';});
    }
  }
  update(_time:number,delta:number){
    if(!this.client||!this.inRoom)return;
    const typing=document.activeElement instanceof HTMLInputElement||document.hidden;
    this.joystick.setVisible(!typing&&document.body.classList.contains('orc-mobile')&&!this.chatOpen);
    let x=typing?0:(Number(!!(this.cursors?.right.isDown||this.keys?.D.isDown))-Number(!!(this.cursors?.left.isDown||this.keys?.A.isDown))||this.joystick.vector.x);
    let y=typing?0:(Number(!!(this.cursors?.down.isDown||this.keys?.S.isDown))-Number(!!(this.cursors?.up.isDown||this.keys?.W.isDown))||this.joystick.vector.y);
    this.accumulator+=Math.min(delta,100);
    while(this.accumulator>=50){this.accumulator-=50;const seq=this.client.input(x,y);this.pending.push({seq,x,y,dt:.05});this.pending=this.pending.slice(-100);this.local=move(this.local,x,y,.05);}
    const renderAt=performance.now()-110;
    for(const [id,actor]of this.actors){
      let target={x:actor.state.x,y:actor.state.y};
      if(id===this.client.playerId)target=this.local;
      else{const a=[...actor.samples].reverse().find(s=>s.at<=renderAt)??actor.samples[0];const b=actor.samples.find(s=>s.at>renderAt)??actor.samples.at(-1);if(a&&b){const t=Math.max(0,Math.min(1,(renderAt-a.at)/Math.max(1,b.at-a.at)));target={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}}
      const distance=Phaser.Math.Distance.Between(actor.sprite.x,actor.sprite.y,target.x,target.y);const blend=id===this.client.playerId&&distance<60?Math.min(1,delta/35):1;
      actor.sprite.setPosition(Phaser.Math.Linear(actor.sprite.x,target.x,blend),Phaser.Math.Linear(actor.sprite.y,target.y,blend)).setDepth(actor.sprite.y);
      actor.label.setPosition(actor.sprite.x,actor.sprite.y-53);
      if(actor.state.moving)actor.sprite.play('gruk-walk-'+actor.state.facing,true);else{actor.sprite.stop();actor.sprite.setFrame(actor.state.facing*8+4);}
    }
    this.cameras.main.centerOn(this.local.x,this.local.y);
  }
}

export function onlineEnabled(){return import.meta.env.VITE_BLACKROOT_ONLINE_ENABLED==='true';}
export function installOnlineEntry(){
  if(!onlineEnabled())return;
  const button=node('button','Play Online');button.id='orc-online-entry';button.type='button';
  button.addEventListener('click',()=>{const url=new URL(location.href);url.searchParams.set('online','1');location.assign(url);});
  document.querySelector('.orc-tools')?.append(button);
}
