import {defaultTouchLayout,restoreTouchLayout,touchProfile,mirrorTouchLayout,TouchLayout,TouchProfile} from './TouchLayout';
import {fitMobileControls} from './MobileControls';
type Mode = 'Auto'|'Desktop'|'Mobile';
const KEY='orc-display-preferences';
export function installMobilePreferences(){
 let saved:any={};try{const parsed=JSON.parse(localStorage.getItem(KEY)??'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))saved=parsed;}catch{}
 let mode:Mode=['Auto','Desktop','Mobile'].includes(saved.mode)?saved.mode:'Auto';
 let joystick:string=['floating','fixed'].includes(saved.joystick)?saved.joystick:'floating';
 let deadZone=Number.isFinite(saved.deadZone)?Math.max(0,Math.min(40,saved.deadZone)):12;
 const legacyScale=Number.isFinite(saved.size)?Math.max(75,Math.min(125,saved.size))/100:1;
 const legacyOpacity=Number.isFinite(saved.opacity)?Math.max(40,Math.min(100,saved.opacity)):85;
 const profiles:TouchProfile[]=['compactPortrait','expandedPortrait','expandedLandscape'];
 const layouts={} as Record<TouchProfile,TouchLayout>;
 for(const p of profiles){const d=defaultTouchLayout(p);const legacy={...d,joystick:{...d.joystick,size:Math.round(d.joystick.size*legacyScale)},action:{...d.action,size:Math.round(d.action.size*legacyScale)},opacity:legacyOpacity};layouts[p]=restoreTouchLayout(saved.layouts?.[p]??legacy,p);}
 let profile=touchProfile(innerWidth,innerHeight);
 const panel=document.createElement('div');panel.className='orc-display-settings';
 const makeSelect=(label:string,values:string[],selected:string)=>{const wrapper=document.createElement('label');wrapper.textContent=label;const input=document.createElement('select');input.setAttribute('aria-label',label);for(const v of values){const option=document.createElement('option');option.value=v;option.textContent=v;input.append(option);}input.value=selected;wrapper.append(input);panel.append(wrapper);return input;};
 const makeRange=(label:string,min:number,max:number)=>{const wrapper=document.createElement('label');wrapper.textContent=label;const input=document.createElement('input');input.type='range';input.min=String(min);input.max=String(max);input.setAttribute('aria-label',label);wrapper.append(input);panel.append(wrapper);return input;};
 const select=makeSelect('Display layout',['Auto','Desktop','Mobile'],mode);
 const joySize=makeRange('Joystick size',80,144),actionSize=makeRange('Action button size',56,104),opacityInput=makeRange('Control opacity',25,100);
 const joystickInput=makeSelect('Joystick mode',['floating','fixed'],joystick),deadZoneInput=makeRange('Joystick dead zone',0,40);deadZoneInput.value=String(deadZone);
 const handInput=makeSelect('Handedness',['right','left'],layouts[profile].hand);const notice=document.createElement('p');notice.setAttribute('role','status');panel.append(notice);
 const reset=document.createElement('button');reset.type='button';reset.textContent='Reset current layout';panel.append(reset);document.querySelector<HTMLElement>('.orc-tools')?.append(panel);
 const edit=document.createElement('button');edit.type='button';edit.textContent='Edit Control Layout';panel.append(edit);
 const coarse=matchMedia('(any-pointer: coarse)');
 const fine=matchMedia('(any-pointer: fine)');
 const standalone=matchMedia('(display-mode: standalone)');
 let editing=false,draft:TouchLayout|undefined,toolbar:HTMLElement|undefined;
 const canvas=()=>document.querySelector<HTMLCanvasElement>('#game canvas');
 const fit=(layout:TouchLayout,first?:'joystick'|'action')=>{
  const surface=canvas();
  return surface&&document.body.classList.contains('orc-mobile')?fitMobileControls(layout,surface,first):layout;
 };
 const constrain=(layout:TouchLayout,which:'joystick'|'action')=>{
  const fitted=fit(layout,which==='joystick'?'action':'joystick');
  if(fitted.joystick.size!==layout.joystick.size||fitted.action.size!==layout.action.size){
   notice.textContent='No clear space for this control. Try a smaller size.';
   return false;
  }
  Object.assign(layout[which],fitted[which]);notice.textContent='';return true;
 };
 const apply=()=>{
  const root=document.documentElement;
  const iosStandalone=(navigator as Navigator & {standalone?:boolean}).standalone===true;
  const touchInstalled=(iosStandalone&&navigator.maxTouchPoints>0)||(standalone.matches&&matchMedia('(pointer: coarse)').matches);
  document.body.classList.toggle('orc-mobile',mode==='Mobile'||(mode==='Auto'&&(touchInstalled||(coarse.matches&&!fine.matches&&Math.min(innerWidth,innerHeight)<900&&(Math.max(innerWidth,innerHeight)<1200||Math.min(innerWidth,innerHeight)<700)))));
  const bounds=document.getElementById('game')!.getBoundingClientRect();
  const next=touchProfile(bounds.width||innerWidth,bounds.height||innerHeight);
  if(editing&&next!==profile)finish(false);
  profile=next;
  const savedLayout=editing&&draft?draft:layouts[profile];
  const l=fit(savedLayout);
  root.style.setProperty('--orc-joystick-size',l.joystick.size+'px');
  root.style.setProperty('--orc-action-size',l.action.size+'px');
  root.style.setProperty('--orc-control-opacity',String(l.opacity/100));
  root.style.setProperty('--orc-joy-x',String(l.joystick.x*100)+'%');
  root.style.setProperty('--orc-joy-y',String(l.joystick.y*100)+'%');
  root.style.setProperty('--orc-act-x',String(l.action.x*100)+'%');
  root.style.setProperty('--orc-act-y',String(l.action.y*100)+'%');
  root.dataset.orcJoystick=joystick;root.dataset.orcDeadZone=String(deadZone);root.dataset.orcTouchProfile=profile;
  joySize.value=String(savedLayout.joystick.size);actionSize.value=String(savedLayout.action.size);opacityInput.value=String(l.opacity);handInput.value=l.hand;
 };
 const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify({...saved,mode,joystick,deadZone,layouts}));return true;}catch{return false;}};
 const change=()=>{
  joystick=joystickInput.value;deadZone=Number(deadZoneInput.value);
  let layout=restoreTouchLayout(layouts[profile],profile);
  if(handInput.value!==layout.hand)layout=mirrorTouchLayout(layout);
  layout.joystick.size=Number(joySize.value);layout.action.size=Number(actionSize.value);
  layout.opacity=Number(opacityInput.value);layouts[profile]=layout;
  apply();persist();window.dispatchEvent(new Event('orc-layout-change'));
 };
 select.addEventListener('change',()=>{mode=select.value as Mode;apply();persist();window.dispatchEvent(new Event('orc-layout-change'));});
 for(const e of [joystickInput,handInput])e.addEventListener('change',change);for(const e of [joySize,actionSize,opacityInput,deadZoneInput])e.addEventListener('input',change);
 reset.addEventListener('click',()=>{layouts[profile]=defaultTouchLayout(profile);apply();persist();window.dispatchEvent(new Event('orc-layout-change'));});
 let actionWasDisabled=false;let activePointer:number|null=null,dragTarget:HTMLElement|null=null,which:'joystick'|'action'='joystick';
 const onPointer=(e:PointerEvent)=>{if(!editing||!draft)return;if(e.type==='pointerdown'){const target=e.target as HTMLElement;if(!target.classList.contains('orc-joystick')&&!target.classList.contains('orc-action'))return;e.preventDefault();e.stopImmediatePropagation();if(activePointer!==null)return;which=target.classList.contains('orc-joystick')?'joystick':'action';activePointer=e.pointerId;dragTarget=target;target.setPointerCapture(e.pointerId);return;}if(e.pointerId!==activePointer)return;e.preventDefault();e.stopImmediatePropagation();if(e.type==='pointermove'){const canvas=document.querySelector<HTMLCanvasElement>('#game canvas'),rect=canvas?.getBoundingClientRect(),control=dragTarget?.getBoundingClientRect();if(!rect||!control)return;const c=draft[which],before={...c};c.x=Math.max(control.width/2,Math.min(rect.width-control.width/2,e.clientX-rect.left))/rect.width;c.y=Math.max(control.height/2,Math.min(rect.height-control.height/2,e.clientY-rect.top))/rect.height;if(!constrain(draft,which)){Object.assign(c,before);toolbar?.setAttribute('data-error','No clear space. Try smaller controls.');}else toolbar?.removeAttribute('data-error');apply();}else {const el=dragTarget, id=activePointer;activePointer=null;dragTarget=null;if(el&&id!==null&&el.hasPointerCapture(id))el.releasePointerCapture(id);}};
 const finish=(save:boolean)=>{if(!editing)return;if(save&&draft){const previous=layouts[profile];layouts[profile]=restoreTouchLayout(draft,profile);if(!persist()){layouts[profile]=previous;toolbar?.setAttribute('data-error','Unable to save; check browser storage.');return;}}const action=document.querySelector<HTMLButtonElement>('.orc-action');if(action)action.disabled=actionWasDisabled;editing=false;draft=undefined;activePointer=null;dragTarget=null;document.documentElement.removeAttribute('data-orc-editing');toolbar?.remove();toolbar=undefined;window.dispatchEvent(new Event('orc-layout-editor-end'));apply();};
 edit.addEventListener('click',()=>{if(editing)return;draft=restoreTouchLayout(layouts[profile],profile);editing=true;const action=document.querySelector<HTMLButtonElement>('.orc-action');if(action){actionWasDisabled=action.disabled;action.disabled=false;}document.documentElement.dataset.orcEditing='true';(document.querySelector('.orc-settings') as HTMLDetailsElement|null)?.removeAttribute('open');window.dispatchEvent(new Event('orc-layout-change'));window.dispatchEvent(new Event('orc-layout-editor-start'));toolbar=document.createElement('div');toolbar.className='orc-layout-toolbar';toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label','Edit touch controls');for(const [label,fn] of [['Save',()=>finish(true)],['Cancel',()=>finish(false)],['Reset',()=>{const next=defaultTouchLayout(profile);if(constrain(next,'joystick')&&constrain(next,'action'))draft=next;else toolbar?.setAttribute('data-error','No clear space. Try smaller controls.');apply();}]] as [string,()=>void][]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;toolbar.append(b);}document.body.append(toolbar);apply();});
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,onPointer as EventListener,true);
 const interrupted=()=>{if(document.hidden)finish(false);};document.addEventListener('visibilitychange',interrupted);
 let frame=0;
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{
  frame=0;
  const height=document.getElementById('orc-header')?.getBoundingClientRect().height??0;
  if(height)document.body.style.setProperty('--orc-mobile-header-height',height+'px');
  apply();
 });};
 const observer=new ResizeObserver(schedule);
 const observeHud=()=>{
  document.querySelectorAll('#game,#orc-header,.orc-quest-card,.orc-survival-buttons,.orc-game-nav').forEach(el=>observer.observe(el));
  schedule();
 };
 window.addEventListener('orc-mobile-hud-ready',observeHud);
 window.addEventListener('orc-layout-change',schedule);
 window.addEventListener('resize',schedule);
 coarse.addEventListener('change',apply);fine.addEventListener('change',apply);standalone.addEventListener('change',apply);
 apply();
 return ()=>{
  finish(false);observer.disconnect();cancelAnimationFrame(frame);
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])window.removeEventListener(type,onPointer as EventListener,true);
  document.removeEventListener('visibilitychange',interrupted);
  window.removeEventListener('orc-mobile-hud-ready',observeHud);
  window.removeEventListener('orc-layout-change',schedule);
  window.removeEventListener('resize',schedule);
  coarse.removeEventListener('change',apply);fine.removeEventListener('change',apply);standalone.removeEventListener('change',apply);panel.remove();
 };
}
