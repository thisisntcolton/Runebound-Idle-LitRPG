import { desktopPreferences, keyLabel } from './DesktopPreferences';
import { isMobileLayout } from './DesktopHud';
import { findTouchPosition } from './TouchLayout';

export const combatCommands=['ability1','ability2','ability3','dodge','block','target','clearTarget'] as const;
export type CombatCommand=typeof combatCommands[number];
type ControlState={label:string;available:boolean;cooldown?:number};

export class CombatHud {
 private root=document.createElement('section');
 private title=document.createElement('p');
 private controls=new Map<CombatCommand,HTMLButtonElement>();
 private releaseShield=()=>this.shield(false);
 private visible=false;
 private positionedAt=0;

 constructor(private canvas:HTMLCanvasElement,perform:(command:CombatCommand)=>void,private shield:(held:boolean)=>void){
  this.root.className='orc-combat-hud';this.root.setAttribute('aria-label','Combat controls');this.root.hidden=true;
  this.title.className='orc-combat-target';this.root.append(this.title);
  const grid=document.createElement('div');grid.className='orc-combat-buttons';this.root.append(grid);
  for(const command of combatCommands){
   const button=document.createElement('button');button.type='button';button.dataset.combat=command;
   if(command==='block'){
    button.onpointerdown=event=>{if(event.button!==0||button.disabled)return;button.setPointerCapture(event.pointerId);this.shield(true);};
    button.onpointerup=this.releaseShield;button.onpointercancel=this.releaseShield;button.onlostpointercapture=this.releaseShield;
   }else button.onclick=()=>perform(command);
   this.controls.set(command,button);grid.append(button);
  }
  document.body.append(this.root);
  window.addEventListener('orc-layout-change',this.layout);
  window.addEventListener('blur',this.releaseShield);
  document.addEventListener('visibilitychange',this.releaseShield);
 }

 update(target:string,status:string,controls:Record<CombatCommand,ControlState>,blocking:boolean){
  if(!target){this.hide();return;}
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

 hide(){if(this.visible){this.visible=false;this.root.hidden=true;this.releaseShield();}}

 private layout=()=>{
  if(!this.visible)return;
  this.positionedAt=performance.now();
  if(!isMobileLayout()){this.root.hidden=false;return;}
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
  this.releaseShield();this.root.remove();window.removeEventListener('orc-layout-change',this.layout);
  window.removeEventListener('blur',this.releaseShield);document.removeEventListener('visibilitychange',this.releaseShield);
 }
}
