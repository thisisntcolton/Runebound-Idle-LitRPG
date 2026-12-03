import {joystickVector} from './JoystickMath';
﻿import {ResponsiveUIManager} from './ResponsiveUIManager';
import Phaser from 'phaser';

export class Joystick {
 readonly vector = new Phaser.Math.Vector2();
 private element:HTMLDivElement;
 private pointer:number|null=null;
 private capture?:HTMLElement;
 private visible=false;
 setVisible(visible:boolean){this.visible=visible;this.element.hidden=!visible;if(!visible)this.reset();}
 private reset(){const target=this.capture,id=this.pointer;this.pointer=null;this.capture=undefined;this.vector.set(0,0);this.element.style.setProperty('--jx','0px');this.element.style.setProperty('--jy','0px');this.element.classList.remove('orc-joystick-active');this.element.style.removeProperty('left');this.element.style.removeProperty('top');this.element.style.removeProperty('bottom');if(target&&id!==null&&target.hasPointerCapture(id))target.releasePointerCapture(id);}
 constructor(s:Phaser.Scene,_ui:ResponsiveUIManager){
  const base=document.createElement('div');base.className='orc-joystick';base.setAttribute('aria-label','Movement joystick');base.append(document.createElement('span'));this.element=base;
  const game=document.getElementById('game')!;game.append(base);const canvas=s.game.canvas;
  const move=(e:PointerEvent)=>{if(e.pointerId!==this.pointer)return;e.preventDefault();const r=base.getBoundingClientRect(),radius=r.width*.34,dx=(e.clientX-r.left-r.width/2)/radius,dy=(e.clientY-r.top-r.height/2)/radius;const v=joystickVector(dx,dy,document.body.classList.contains('orc-mobile')?Number(document.documentElement.dataset.orcDeadZone??12)/100:0);this.vector.set(v.x,v.y);base.style.setProperty('--jx',`${this.vector.x*radius}px`);base.style.setProperty('--jy',`${this.vector.y*radius}px`);};
  const begin=(e:PointerEvent,target:HTMLElement)=>{if(!this.visible||this.pointer!==null)return;this.pointer=e.pointerId;this.capture=target;target.setPointerCapture(e.pointerId);move(e);};
  const fixed=(e:PointerEvent)=>{if(document.body.classList.contains('orc-mobile')&&document.documentElement.dataset.orcJoystick==='floating')return;e.preventDefault();begin(e,base);};
  const floating=(e:PointerEvent)=>{if(!document.body.classList.contains('orc-mobile')||document.querySelector('.orc-settings[open],.orc-management,dialog[open]')||e.pointerType!=='touch'||document.documentElement.dataset.orcJoystick!=='floating'||!this.visible||this.pointer!==null)return;const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const cx=Number(document.documentElement.dataset.orcJoyX??.16)*r.width,cy=Number(document.documentElement.dataset.orcJoyY??.75)*r.height;if(Math.abs(x-cx)>r.width*.23||Math.abs(y-cy)>r.height*.28)return;if(s.input.hitTestPointer(s.input.activePointer).length)return;e.preventDefault();const gr=game.getBoundingClientRect(),size=base.getBoundingClientRect(),left=Math.max(0,Math.min(gr.width-size.width,e.clientX-gr.left-size.width/2)),top=Math.max(0,Math.min(gr.height-size.height,e.clientY-gr.top-size.height/2));base.style.left=`${left}px`;base.style.top=`${top}px`;base.style.bottom='auto';base.classList.add('orc-joystick-active');begin(e,canvas);};
  const end=(e:PointerEvent)=>{if(e.pointerId===this.pointer)this.reset();};
  base.addEventListener('pointerdown',fixed);canvas.addEventListener('pointerdown',floating);
  for(const el of [base,canvas] as HTMLElement[]){el.addEventListener('pointermove',move);el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);}
  const startEditor=()=>{this.reset();s.input.keyboard?.resetKeys();s.scene.pause();};const endEditor=()=>{s.input.keyboard?.resetKeys();s.scene.resume();};window.addEventListener('orc-layout-editor-start',startEditor);window.addEventListener('orc-layout-editor-end',endEditor);const blur=()=>this.reset();const visibility=()=>{if(document.hidden)blur();};s.game.events.on(Phaser.Core.Events.BLUR,blur);window.addEventListener('blur',blur);window.addEventListener('orc-layout-change',blur);document.addEventListener('visibilitychange',visibility);document.querySelector('.orc-settings')?.addEventListener('toggle',blur);
  s.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{window.removeEventListener('orc-layout-editor-start',startEditor);window.removeEventListener('orc-layout-editor-end',endEditor);blur();base.remove();canvas.removeEventListener('pointerdown',floating);for(const el of [base,canvas] as HTMLElement[]){el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',end);el.removeEventListener('pointercancel',end);el.removeEventListener('lostpointercapture',end);}s.game.events.off(Phaser.Core.Events.BLUR,blur);window.removeEventListener('blur',blur);window.removeEventListener('orc-layout-change',blur);document.removeEventListener('visibilitychange',visibility);document.querySelector('.orc-settings')?.removeEventListener('toggle',blur);});
 }
}
