import { desktopPreferences, keyLabel, type Shortcut } from './DesktopPreferences';
import { isMobileLayout } from './DesktopHud';
import { findTouchPosition } from './TouchLayout';
import type { AbilityId } from '../data-combat';

export const combatCommands=['ability1','ability2','ability3','dodge','block','target','clearTarget'] as const;
export type CombatCommand=typeof combatCommands[number]|'attack';
type ControlState={label:string;available:boolean;cooldown?:number};
export type DesktopCombatControl={
 id:string;label:string;ability?:AbilityId;command?:CombatCommand;shortcut?:Shortcut;stamina?:string;issue?:string;remaining?:number;duration?:number;
};
type DesktopButton={button:HTMLButtonElement;label:HTMLElement;key:HTMLElement;detail:HTMLElement};
type ScreenDanger={x:number;y:number;radius:number};
const combatIcons:Partial<Record<AbilityId,string>>={
 heavy:'weapons-tools/battle-axe',dodge:'armor/travel-boots',cleave:'weapons-tools/greatsword',
 cry:'loot/boar-tusk',hamstring:'weapons-tools/dagger',execute:'weapons-tools/long-sword',
 rage:'loot/claw',wind:'resources/feather',fury:'weapons-tools/warhammer',
};

export class CombatHud {
 private root=document.createElement('section');
 private title=document.createElement('p');
 private controls=new Map<typeof combatCommands[number],HTMLButtonElement>();
 private desktop=document.createElement('section');
 private desktopTitle=document.createElement('p');
 private desktopTargeting=document.createElement('div');
 private desktopGrid=document.createElement('div');
 private desktopButtons=new Map<string,DesktopButton>();
 private desktopOrder='';
 private releaseShield=()=>this.shield(false);
 private visible=false;
 private positionedAt=0;

 constructor(private canvas:HTMLCanvasElement,private perform:(command:CombatCommand)=>void,private shield:(held:boolean)=>void){
  this.desktop.className='orc-desktop-combat';
  this.desktop.setAttribute('aria-label','Combat controls');this.desktop.hidden=true;
  const header=document.createElement('header');
  this.desktopTitle.className='orc-combat-target';this.desktopTargeting.className='orc-desktop-combat-targeting';
  this.desktopGrid.className='orc-desktop-combat-actions';
  header.append(this.desktopTitle,this.desktopTargeting);
  this.desktop.append(header,this.desktopGrid);canvas.parentElement!.append(this.desktop);
  this.root.className='orc-combat-hud';this.root.setAttribute('aria-label','Combat controls');this.root.hidden=true;
  this.title.className='orc-combat-target';this.root.append(this.title);
  const grid=document.createElement('div');grid.className='orc-combat-buttons';this.root.append(grid);
  for(const command of combatCommands){
   const button=document.createElement('button');button.type='button';button.dataset.combat=command;
   if(command==='block')this.bindBlock(button);
   else button.onclick=()=>this.perform(command);
   this.controls.set(command,button);grid.append(button);
  }
  document.body.append(this.root);
  window.addEventListener('orc-layout-change',this.layout);
  window.addEventListener('blur',this.releaseShield);
  document.addEventListener('visibilitychange',this.releaseShield);
 }

 private bindBlock(button:HTMLButtonElement,focusWorld?:()=>void){
  button.onpointerdown=event=>{if(event.button!==0||button.disabled)return;focusWorld?.();button.setPointerCapture(event.pointerId);this.shield(true);};
  button.onpointerup=this.releaseShield;button.onpointercancel=this.releaseShield;button.onlostpointercapture=this.releaseShield;
 }

 private makeDesktopButton({id,command,ability}:DesktopCombatControl){
  const button=document.createElement('button'),label=document.createElement('strong'),key=document.createElement('kbd'),detail=document.createElement('small');
  button.type='button';button.dataset.combat=id;
  if(id==='target'||id==='clearTarget')button.append(label,key);
  else{
   const icon=document.createElement('span');icon.className='orc-desktop-combat-icon';icon.setAttribute('aria-hidden','true');
   const file=ability&&combatIcons[ability];
   if(file||id==='attack'){
    const art=document.createElement('img');art.alt='';art.draggable=false;
    art.src=import.meta.env.BASE_URL+(file?'assets/blackroot/beyond/icons/'+file+'.png':'assets/blackroot/ui/icon-attack.png');
    icon.append(art);
   }else icon.classList.add('orc-combat-shield-icon');
   button.append(icon,label,key,detail);
  }
  // Preserve Tab navigation while pointer actions keep keyboard ownership in the world.
  const focusWorld=()=>this.canvas.focus({preventScroll:true});
  button.onmousedown=event=>event.preventDefault();
  if(id==='block'){
   this.bindBlock(button,focusWorld);
   const guardKey=(event:KeyboardEvent)=>event.key===' '||event.key==='Enter';
   button.onkeydown=event=>{if(guardKey(event)){event.preventDefault();if(!event.repeat)this.shield(true);}};
   button.onkeyup=event=>{if(guardKey(event)){event.preventDefault();this.releaseShield();}};
   button.onblur=this.releaseShield;
  }else if(command){
   button.onpointerdown=event=>{if(event.button===0)focusWorld();};
   button.onclick=()=>this.perform(command);
  }
  return {button,label,key,detail};
 }

 updateDesktop(target:string,status:string,controls:readonly DesktopCombatControl[],blocking:boolean,danger?:ScreenDanger){
  this.root.hidden=true;this.visible=true;
  this.desktop.hidden=false;
  const title=target+(status?' · '+status:'');
  if(this.desktopTitle.textContent!==title)this.desktopTitle.textContent=title;
  const order=controls.map(control=>control.id+':'+(control.ability??'')).join('/');
  if(order!==this.desktopOrder){
   this.desktopOrder=order;this.desktopButtons.clear();
   const actions:HTMLButtonElement[]=[],targeting:HTMLButtonElement[]=[];
   for(const control of controls){
    const row=this.makeDesktopButton(control);
    this.desktopButtons.set(control.id,row);
    (control.id==='target'||control.id==='clearTarget'?targeting:actions).push(row.button);
   }
   this.desktop.style.setProperty('--orc-combat-cards',String(actions.length));
   this.desktopGrid.replaceChildren(...actions);this.desktopTargeting.replaceChildren(...targeting);
  }
  for(const control of controls){
   const {button,label,key,detail}=this.desktopButtons.get(control.id)!;
   const bound=control.shortcut&&desktopPreferences.shortcuts[control.shortcut];
   const keyText=bound?keyLabel(bound):'';
   const left=Math.max(0,control.remaining??0);
   const detailText=[control.stamina,left>0?(left/1000).toFixed(1)+'s':control.issue].filter(Boolean).join(' · ');
   if(label.textContent!==control.label)label.textContent=control.label;
   if(key.textContent!==keyText)key.textContent=keyText;
   key.hidden=!keyText;
   if(detail.textContent!==detailText)detail.textContent=detailText;
   const description=[control.label,keyText,control.stamina,control.issue].filter(Boolean).join(' · ');
   if(button.title!==description){button.title=description;button.setAttribute('aria-label',description);}
   button.disabled=!!control.issue||left>0;
   button.style.setProperty('--orc-recovery',Math.min(100,left/Math.max(1,control.duration??1)*100)+'%');
   if(control.id==='block')button.setAttribute('aria-pressed',String(blocking));
  }
  const overlaps=!!danger&&this.dangerOverlap(danger);
  this.desktop.toggleAttribute('data-ground-warning',overlaps);
 }

 private dangerOverlap(danger:ScreenDanger){
  const {left,right,top,bottom}=this.desktop.getBoundingClientRect();
  const nearestX=Math.max(left,Math.min(right,danger.x)),nearestY=Math.max(top,Math.min(bottom,danger.y));
  return Math.hypot(nearestX-danger.x,nearestY-danger.y)<danger.radius;
 }

 update(target:string,status:string,controls:Record<typeof combatCommands[number],ControlState>,blocking:boolean){
  if(!target){this.hide();return;}
  this.desktop.hidden=true;
  const title=target+(status?' · '+status:'');
  if(this.title.textContent!==title)this.title.textContent=title;
  for(const [id,button] of this.controls){
   const {label,available,cooldown}=controls[id],key=desktopPreferences.shortcuts[id];
   const text=label+(cooldown?` ${cooldown}s`:'');
   if(button.textContent!==text)button.textContent=text;
   if(button.disabled===available)button.disabled=!available;
   const tip=label+(key&&!isMobileLayout()?` (${keyLabel(key)})`:'');
   if(button.title!==tip)button.title=tip;
   if(id==='block'){
    const pressed=String(blocking);
    if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
   }
  }
  if(!this.visible){this.visible=true;this.layout();}
  else if(isMobileLayout()&&performance.now()-this.positionedAt>=400)this.layout();
 }

 hide(){if(this.visible){this.visible=false;this.root.hidden=true;this.desktop.hidden=true;this.releaseShield();}}

 private layout=()=>{
  if(!this.visible)return;
  this.positionedAt=performance.now();
  if(!isMobileLayout()){this.root.hidden=true;return;}
  this.desktop.hidden=true;
  const canvas=this.canvas.getBoundingClientRect(),size=198,ratio=size/122;
  const action=document.querySelector('.orc-action')?.getBoundingClientRect();
  const obstacles=Array.from(document.querySelectorAll('#orc-header,.orc-quest-card,.orc-survival-buttons,.orc-game-nav,.orc-action,.orc-joystick'))
   .map(el=>el.getBoundingClientRect()).filter(rect=>rect.width&&rect.height)
   .map(rect=>({left:rect.left-canvas.left-5,right:rect.right-canvas.left+5,top:(rect.top-canvas.top-5)*ratio,bottom:(rect.bottom-canvas.top+5)*ratio}));
  const x=action?(action.x+action.width/2-canvas.left)/canvas.width:.78;
  const y=action?(action.top-canvas.top-61)/canvas.height:.68;
  const point=findTouchPosition(x,y,size,canvas.width,canvas.height*ratio,obstacles);
  this.root.hidden=!point;
  if(!point)return;
  this.root.style.setProperty('--orc-combat-x',`${canvas.left+point.x*canvas.width}px`);
  this.root.style.setProperty('--orc-combat-y',`${canvas.top+point.y*canvas.height}px`);
 };

 destroy(){
  this.releaseShield();this.root.remove();this.desktop.remove();window.removeEventListener('orc-layout-change',this.layout);
  window.removeEventListener('blur',this.releaseShield);document.removeEventListener('visibilitychange',this.releaseShield);
 }
}
