import { desktopPreferences, keyLabel, type Shortcut } from './DesktopPreferences';
import { isMobileLayout } from './DesktopHud';
import { findTouchPosition } from './TouchLayout';
import type { SlotView } from '../systems/CombatDirector';

export type CombatUtility='dodge'|'target'|'clearTarget'|'context';
export interface UtilityView {id:CombatUtility;label:string;shortcut?:Shortcut;issue?:string;remaining?:number}
export interface ScreenCircle {x:number;y:number;radius:number}
export interface CombatHudState {
 title:string;status:string;slots:readonly SlotView[];utilities:readonly UtilityView[];
 /** Warned ground in page pixels. The bar fades where it would cover it. */
 danger?:ScreenCircle;
 /** Gruk's body on the screen. */
 fighter:ScreenCircle;
}
export interface CombatHudActions {press(slot:number):void;release(slot:number):void;run(utility:CombatUtility):void}

const iconFolder=import.meta.env.BASE_URL+'assets/blackroot/beyond/icons/';
export const slotShortcut=(slot:number)=>('slot'+(slot+1)) as Shortcut;
const reserved='#orc-header,.orc-quest-card,.orc-survival-buttons,.orc-game-nav,.orc-joystick,.orc-combat header';
const banner='#orc-header,.orc-quest-card,.orc-status,.orc-survival-buttons,.orc-character-trigger';
const set=(element:HTMLElement,text:string)=>{if(element.textContent!==text)element.textContent=text;};

class SlotButton {
 readonly root=document.createElement('button');
 private readonly icon=document.createElement('span');
 private readonly name=document.createElement('strong');
 private readonly key=document.createElement('kbd');
 private readonly detail=document.createElement('small');
 private readonly clock=document.createElement('b');
 private drawn='';
 private pointer?:number;

 constructor(readonly slot:number,private readonly actions:CombatHudActions,focusWorld:()=>void){
  const {root}=this;
  root.type='button';root.dataset.combatSlot=String(slot+1);
  this.icon.className='orc-combat-icon';this.icon.setAttribute('aria-hidden','true');this.clock.className='orc-combat-clock';this.clock.setAttribute('aria-hidden','true');
  root.append(this.icon,this.name,this.key,this.detail,this.clock);
  // Pointers are captured one by one, so moving, blocking and attacking can use three fingers at once.
  root.onpointerdown=event=>{
   if(event.button!==0||this.pointer!==undefined)return;
   event.preventDefault();if(event.pointerType==='mouse')focusWorld();
   this.pointer=event.pointerId;root.setPointerCapture(event.pointerId);actions.press(slot);
  };
  root.onmousedown=event=>event.preventDefault();
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)root.addEventListener(type,event=>{
   if(event.pointerId===this.pointer)this.letGo();
  });
  const guardKey=(event:KeyboardEvent)=>event.key===' '||event.key==='Enter';
  root.onkeydown=event=>{if(guardKey(event)){event.preventDefault();if(!event.repeat)actions.press(slot);}};
  root.onkeyup=event=>{if(guardKey(event)){event.preventDefault();actions.release(slot);}};
  root.onblur=()=>{if(this.pointer===undefined)actions.release(slot);};
 }
 letGo(){
  const id=this.pointer;
  if(id===undefined)return;
  this.pointer=undefined;
  if(this.root.hasPointerCapture(id))this.root.releasePointerCapture(id);
  this.actions.release(this.slot);
 }
 update(view:SlotView){
  const {root}=this;
  if(this.drawn!==view.id){
   this.drawn=view.id;root.dataset.ability=view.id;this.icon.replaceChildren();
   this.icon.classList.toggle('orc-combat-shield-icon',view.icon==='shield');
   if(view.icon!=='shield'){
    const art=document.createElement('img');art.alt='';art.draggable=false;art.src=iconFolder+view.icon+'.png';this.icon.append(art);
   }
  }
  const bound=desktopPreferences.shortcuts[slotShortcut(this.slot)],key=isMobileLayout()||!bound?'':keyLabel(bound);
  const seconds=view.remaining>0?Math.max(.1,Math.ceil(view.remaining/100)/10).toFixed(1)+'s':'';
  const cost=view.stamina?Number(view.stamina.toFixed(1))+' STA':'';
  const issue=view.issue?.replace(/\.$/,'')??'';
  set(this.name,view.name);set(this.key,key);this.key.hidden=!key;
  set(this.detail,issue||cost||(view.guard?'Hold':''));
  set(this.clock,seconds);
  const label=[view.name,key,cost,view.guard?'Hold to guard':'',issue].filter(Boolean).join(' · ');
  if(root.getAttribute('aria-label')!==label){root.setAttribute('aria-label',label);root.title=label+'\n'+view.description;}
  const flag=(name:string,on:boolean)=>{const value=String(on);if(root.getAttribute(name)!==value)root.setAttribute(name,value);};
  // Not `disabled`: pressing an unavailable ability should say why.
  flag('aria-disabled',!!issue);flag('aria-pressed',view.pressed);
  root.dataset.recovering=String(view.remaining>0);
  root.dataset.issue=!issue?'':/stamina/i.test(issue)?'stamina':/stone|arrow/i.test(issue)?'ammo':'locked';
  root.style.setProperty('--orc-recovery',(view.duration?Math.min(100,view.remaining/view.duration*100):0).toFixed(1)+'%');
 }
}

/** The four ability slots. One set of controls serves keyboard, mouse and touch; only the layout differs. */
export class CombatHud {
 private readonly root=document.createElement('section');
 private readonly header=document.createElement('header');
 private readonly title=document.createElement('p');
 private readonly utilities=document.createElement('div');
 private readonly grid=document.createElement('div');
 private readonly slots:SlotButton[];
 private readonly extra=new Map<CombatUtility,HTMLButtonElement>();
 private visible=false;
 private positionedAt=0;

 constructor(private readonly canvas:HTMLCanvasElement,private readonly actions:CombatHudActions){
  const focusWorld=()=>canvas.focus({preventScroll:true});
  this.root.className='orc-combat';this.root.hidden=true;this.root.setAttribute('aria-label','Combat controls');
  this.title.className='orc-combat-target';this.utilities.className='orc-combat-utilities';this.grid.className='orc-combat-slots';
  this.slots=[0,1,2,3].map(slot=>new SlotButton(slot,actions,focusWorld));
  this.grid.append(...this.slots.map(slot=>slot.root));
  this.header.append(this.title,this.utilities);this.root.append(this.header,this.grid);
  canvas.parentElement!.append(this.root);
  window.addEventListener('orc-layout-change',this.layout);
 }
 private utility(id:CombatUtility){
  let button=this.extra.get(id);
  if(!button){
   button=document.createElement('button');button.type='button';button.dataset.combat=id;
   button.append(document.createElement('span'),document.createElement('kbd'));
   button.onmousedown=event=>event.preventDefault();
   button.onclick=()=>{this.canvas.focus({preventScroll:true});this.actions.run(id);};
   this.extra.set(id,button);
  }
  return button;
 }
 update(state:CombatHudState){
  set(this.title,state.title+(state.status?' · '+state.status:''));
  state.slots.forEach((view,index)=>this.slots[index].update(view));
  const wanted=state.utilities.map(view=>this.utility(view.id));
  if(wanted.length!==this.utilities.children.length||wanted.some((button,index)=>this.utilities.children[index]!==button))this.utilities.replaceChildren(...wanted);
  for(const view of state.utilities){
   const button=this.utility(view.id),[label,key]=button.children as unknown as HTMLElement[];
   const bound=view.shortcut&&!isMobileLayout()?desktopPreferences.shortcuts[view.shortcut]:'';
   set(label,view.label+(view.remaining&&view.remaining>0?' '+Math.ceil(view.remaining/1000)+'s':''));
   set(key,bound?keyLabel(bound):'');key.hidden=!bound;
   const off=!!view.issue||(view.remaining??0)>0;
   if(button.disabled!==off)button.disabled=off;
   const tip=[view.label,view.issue].filter(Boolean).join(' · ');
   if(button.title!==tip)button.title=tip;
  }
  if(!this.visible){this.visible=true;this.root.hidden=false;document.body.classList.add('orc-fighting');this.layout();}
  else if(isMobileLayout()&&performance.now()-this.positionedAt>=400)this.layout();
  // Controls may cover the fight on a small screen or near the edge of a map. Let it show through.
  const mobile=isMobileLayout(),panel=mobile?this.header:this.root;
  this.root.toggleAttribute('data-ground-warning',!!state.danger&&this.covers(panel,state.danger)||mobile&&this.covers(panel,state.fighter));
 }
 private covers(panel:HTMLElement,danger:ScreenCircle){
  const {left,right,top,bottom}=panel.getBoundingClientRect();
  return Math.hypot(Math.max(left,Math.min(right,danger.x))-danger.x,Math.max(top,Math.min(bottom,danger.y))-danger.y)<danger.radius;
 }
 hide(){
  if(!this.visible)return;
  this.visible=false;this.root.hidden=true;document.body.classList.remove('orc-fighting');
  for(const slot of this.slots)slot.letGo();
 }
 /** On touch the cluster stands where the player keeps the action button, clear of everything else. */
 private layout=()=>{
  if(!this.visible)return;
  this.positionedAt=performance.now();
  if(!isMobileLayout())return;
  const canvas=this.canvas.getBoundingClientRect(),action=document.querySelector('.orc-action')?.getBoundingClientRect();
  if(!canvas.width||!canvas.height)return;
  const left=action?.width?action.left+action.width/2<canvas.left+canvas.width/2:false;
  const obstacles=Array.from(document.querySelectorAll(reserved),element=>element.getBoundingClientRect()).filter(box=>box.width&&box.height)
   .map(box=>({left:box.left-canvas.left-4,right:box.right-canvas.left+4,top:box.top-canvas.top-4,bottom:box.bottom-canvas.top+4}));
  const roomy=Math.min(canvas.width,canvas.height)>=600;
  let size=0,point:{x:number;y:number}|null=null;
  for(const wanted of roomy?[200,176,152,136]:[168,152,136]){
   size=wanted;
   // The large button is the corner of the cluster nearest the thumb.
   const x=action?.width?action.left+action.width/2-canvas.left+(left?1:-1)*size*.2:canvas.width-size/2;
   const y=action?.height?action.top+action.height/2-canvas.top-size*.2:canvas.height-size/2;
   point=findTouchPosition(x/canvas.width,y/canvas.height,size,canvas.width,canvas.height,obstacles);
   if(point)break;
  }
  const center=point??{x:left?size/2/canvas.width:1-size/2/canvas.width,y:1-size/2/canvas.height};
  this.root.dataset.hand=left?'left':'right';
  const {style}=this.root;
  // The banner goes under whatever occupies the top middle of the screen.
  const middle=canvas.left+canvas.width/2,half=Math.min(150,canvas.width/2-8);
  const above=Array.from(document.querySelectorAll(banner),element=>element.getBoundingClientRect())
   .filter(box=>box.width&&box.height&&box.top<canvas.top+canvas.height*.4&&box.left<middle+half&&box.right>middle-half);
  style.setProperty('--orc-combat-top',Math.max(canvas.top,...above.map(box=>box.bottom))-canvas.top+4+'px');
  style.setProperty('--orc-combat-width',half*2+'px');
  style.setProperty('--orc-cluster',size+'px');
  style.setProperty('--orc-cluster-x',center.x*canvas.width+'px');
  style.setProperty('--orc-cluster-y',center.y*canvas.height+'px');
 };
 destroy(){this.hide();this.root.remove();window.removeEventListener('orc-layout-change',this.layout);}
}
