const gearIcons:Record<string,string>={'../assets/sprites/gear-hood.png':new URL('../assets/sprites/gear-hood.png',import.meta.url).href,'../assets/sprites/gear-chest.png':new URL('../assets/sprites/gear-chest.png',import.meta.url).href,'../assets/sprites/gear-legs.png':new URL('../assets/sprites/gear-legs.png',import.meta.url).href,'../assets/sprites/gear-boots.png':new URL('../assets/sprites/gear-boots.png',import.meta.url).href,'../assets/sprites/gear-gloves.png':new URL('../assets/sprites/gear-gloves.png',import.meta.url).href,'../assets/sprites/gear-belt.png':new URL('../assets/sprites/gear-belt.png',import.meta.url).href};
import Phaser from 'phaser';
import { SafeArea } from './SafeArea';
import {layout,DESIGN} from './ResponsiveLayout';
import { desktopCatalog, desktopMerchant, desktopChronicle } from './DesktopWindows';
import { setTooltip } from './DesktopTooltip';
import { itemIcon } from './ItemIcon';
import { DesktopFeedback, type DesktopNotice } from './DesktopFeedback';
import { DesktopHud, type DesktopActions, type DesktopDestination, type DesktopHudState, illustration, isMobileLayout } from './DesktopHud';
import {adventureZoom,type CameraZoom} from '../systems/AdventureMovement';
import {adventureCameraPreference} from './AdventurePreferences';
function actionKind(action:string):string {const a=action.toUpperCase();if(a==='ENTER BUILDING'||a==='LEAVE BUILDING'||a==='LEAVE HUT'||a==='WORK STATION')return 'enter';if(a.length===1)return 'neutral';if(a.includes('ATTACK')||a.includes('HUNT')||a.includes('GRENADE'))return 'attack';if(a.includes('TALK'))return 'talk';if(a.includes('FISH')||a.includes('NET'))return 'fish';if(a.includes('CHOP'))return 'chop';if(a.includes('MINE'))return 'mine';if(a.includes('HARVEST'))return 'harvest';if(a.includes('BUILD'))return 'build';if(a.includes('ENTER')||a.includes('MANAGE')||a.includes('STORAGE'))return 'enter';return 'collect';}
function actionLabel(action:string):string {if(action==='LEAVE BUILDING'||action==='LEAVE HUT')return 'Leave';if(action==='WORK STATION')return 'Work station';const labels:Record<string,string>={neutral:'Ready',attack:'Attack',talk:'Talk',fish:'Fish',chop:'Chop',mine:'Mine',harvest:'Harvest',build:'Build',enter:'Enter'};return labels[actionKind(action)]??action;}
export class ResponsiveUIManager {
 private desktop?: DesktopHud;
 private feedback?: DesktopFeedback;
 private exiting?: HTMLElement;
 private catalogQueries = new Map<string,string>();
 private catalogSelection = new Map<string,string>();
 private openShell?: HTMLElement;
 activeDialog() { return this.openShell; }
 private worldBounds={x:0,y:65,width:360,height:445};
 private fitRoom=false;
 private zoomPreference=adventureCameraPreference();
 setWorldBounds(width:number,height:number,fitRoom=false){this.worldBounds={x:0,y:65,width,height};this.fitRoom=fitRoom;this.resize();}
 private resourceLine?:HTMLElement; private statusLine?:HTMLElement; private actionButton?:HTMLButtonElement; private inventoryButton?:HTMLButtonElement; private villageButton?:HTMLButtonElement; private hudOverlay?:HTMLElement; private questTitle?:HTMLElement; private questGoals?:HTMLElement; private questProgress?:HTMLElement; private survivalButtons?:HTMLElement;
 installHud(eat:()=>void,drink:()=>void,act:()=>void,release:(completedPress?:boolean)=>void,village:()=>void,inventory:()=>void,story:()=>void,skills:()=>void,build:()=>void,character:()=>void,desktop:DesktopActions){this.desktop=new DesktopHud(desktop);this.feedback=new DesktopFeedback();this.scene.events.once('shutdown',()=>{this.desktop?.destroy();this.feedback?.destroy();this.exiting?.remove();});const root=document.createElement('div');root.className='orc-readable-hud';const quest=document.createElement('details');quest.className='orc-quest-card';quest.open=false;const title=document.createElement('summary');title.textContent='Active quest';const goals=document.createElement('div');goals.className='orc-quest-goals';const progress=document.createElement('div');progress.className='orc-quest-progress';quest.append(title,goals,progress);const survival=document.createElement('div');survival.className='orc-survival-buttons';for(const [label,fn] of [['Eat',eat],['Drink',drink]] as const){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.consume=label.toLowerCase();b.onclick=fn;survival.append(b);}const resources=document.createElement("div");resources.className="orc-resources";this.resourceLine=resources;document.getElementById("orc-header")?.append(resources);const status=document.createElement("div");status.className="orc-status";this.statusLine=status;const portrait=document.createElement('button');portrait.type='button';portrait.className='orc-character-trigger';portrait.setAttribute('aria-label','Open character sheet');portrait.onclick=()=>{if(document.body.classList.contains('orc-mobile'))character();};survival.prepend(status,portrait);const action=document.createElement("button");action.className="orc-action";action.type="button";let actionPointer:number|null=null;const stop=(e?:PointerEvent)=>{if(e&&e.pointerId!==actionPointer)return;if(actionPointer===null)return;const id=actionPointer;actionPointer=null;if(action.hasPointerCapture(id))action.releasePointerCapture(id);release(e?.type==="pointerup");};action.onpointerdown=e=>{e.preventDefault();if(actionPointer!==null||action.disabled)return;actionPointer=e.pointerId;action.setPointerCapture(e.pointerId);act();};action.onpointerup=stop;action.onpointercancel=stop;action.onlostpointercapture=stop;const blur=()=>stop();const suspend=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',suspend);window.addEventListener('blur',blur);window.addEventListener('orc-layout-change',blur);this.scene.events.once('shutdown',()=>{stop();document.removeEventListener('visibilitychange',suspend);window.removeEventListener('blur',blur);window.removeEventListener('orc-layout-change',blur);});action.onkeydown=e=>{if(e.key==="Enter"&&!e.repeat){e.preventDefault();act();release(true);}};this.actionButton=action;const villageButton=document.createElement("button");villageButton.className="orc-village";villageButton.textContent="Village";villageButton.onclick=village;this.villageButton=villageButton;const inv=document.createElement("button");inv.className="orc-inventory";inv.textContent="Gruk";inv.onclick=inventory;inv.hidden=true;this.inventoryButton=inv;const nav=document.createElement('nav');nav.className='orc-game-nav';nav.setAttribute('aria-label','Blackroot navigation');for(const [label,icon,fn] of [['Skills','✦',skills],['Build','⚒',build],['Story','▤',story]] as const){const b=document.createElement('button');b.textContent=label;b.dataset.icon=icon;b.onclick=fn;nav.append(b);}villageButton.dataset.icon='⌂';inv.dataset.icon='▣';inv.textContent='Bag';nav.prepend(inv);nav.append(villageButton);const top=document.createElement('div');top.className='orc-top-hud';top.append(quest,survival);root.append(top,action,nav);document.body.append(root);this.hudOverlay=root;this.questTitle=title;this.questGoals=goals;this.questProgress=progress;this.survivalButtons=survival;this.scene.events.once('shutdown',()=>{root.remove();resources.remove();});this.positionHud();window.dispatchEvent(new Event('orc-mobile-hud-ready'));}
 private positionHud(){if(!this.hudOverlay)return;const b=this.scene.game.canvas.getBoundingClientRect(),p=document.body.classList.contains('orc-mobile')?{x:0,y:0,width:b.width,height:b.height}:this.safe.segments(this.scene.game.canvas)[0]??{x:0,y:0,width:b.width,height:b.height};Object.assign(this.hudOverlay.style,{left:`${b.left+p.x}px`,top:`${b.top+p.y}px`,width:`${p.width}px`,height:`${p.height}px`});}
 updateHud(name:string,goals:string,food:number,water:number,modal:boolean,region:string,inventory:string[],stats:string,action:string,home:boolean,inventoryUnlocked=false,gold=0,caps:readonly number[]=[100,100],actionDetail=''){if(!this.hudOverlay||!this.questTitle||!this.questGoals||!this.questProgress||!this.survivalButtons)return;this.hudOverlay.hidden=modal;const displayInventory=document.body.classList.contains('orc-mobile')?[...inventory,`Gold ${gold}`]:inventory;const raw=displayInventory.join(' | ');if(this.resourceLine!.dataset.raw!==raw){this.resourceLine!.dataset.raw=raw;this.resourceLine!.replaceChildren();displayInventory.forEach((item,i)=>{const el=document.createElement('span');el.textContent=(i===4?'G':['🪵','◆','▰','🍎'][i])+' '+item.replace(/^\w+ /,'');el.dataset.value=item.replace(/^\w+ /,'');el.title=item;this.resourceLine!.append(el);});}const statusKey=stats+caps.join('/');if(this.statusLine!.dataset.raw!==statusKey){this.statusLine!.dataset.raw=statusKey;this.statusLine!.replaceChildren();const info=document.createElement('small');info.textContent=stats.split(' · HP')[0];this.statusLine!.append(info);for(const [key,label] of [['HP','Health'],['STA','Stamina'],['Food','Hunger'],['Water','Thirst']]){const value=Number(stats.match(new RegExp(key+' (\\d+)'))?.[1]??0);const line=document.createElement('div');line.className='orc-meter '+key.toLowerCase();const bar=document.createElement('progress');bar.max=key==='HP'?caps[0]:key==='STA'?caps[1]:100;bar.value=value;bar.setAttribute('aria-label',label);const text=document.createElement('span');text.textContent=key+' '+value;line.append(bar,text);this.statusLine!.append(line);}}document.getElementById("orc-region")!.textContent=region;const actionText=document.body.classList.contains('orc-mobile')?actionLabel(action):action;if(this.actionButton!.textContent!==actionText)this.actionButton!.textContent=actionText;this.actionButton!.dataset.action=actionKind(action);const actionName=actionDetail?actionText+' · '+actionDetail:actionText;if(this.actionButton!.getAttribute('aria-label')!==actionName)this.actionButton!.setAttribute('aria-label',actionName);this.actionButton!.disabled=action==="—";this.actionButton!.hidden=!this.touchControls();this.villageButton!.hidden=!home;this.hudOverlay.querySelectorAll<HTMLButtonElement>('.orc-game-nav button').forEach(b=>{if(b.textContent==='Skills'||b.textContent==='Build')b.hidden=!home;});this.inventoryButton!.hidden=!inventoryUnlocked;const title='Quest: '+name;if(this.questTitle.textContent!==title)this.questTitle.textContent=title;if(this.questGoals.textContent!==goals){this.questGoals.textContent=goals;this.questProgress.replaceChildren();for(const m of goals.matchAll(/(\d+)\s*\/\s*(\d+)/g)){const max=Number(m[2]);if(max<=0)continue;const bar=document.createElement('progress');bar.max=max;bar.value=Math.min(max,Number(m[1]));bar.setAttribute('aria-label',`Objective progress ${m[0]}`);this.questProgress.append(bar);}}const buttons=this.survivalButtons.querySelectorAll('button:not(.orc-character-trigger)');buttons[0].textContent=`Eat (${food})`;buttons[1].textContent=`Drink (${water})`; (buttons[0] as HTMLButtonElement).disabled=food<=0;(buttons[1] as HTMLButtonElement).disabled=water<=0;}
 notify(notice:DesktopNotice) { this.feedback?.show(notice); }
 contextIcon(action: string) { return actionKind(action); }
 updateDesktop(state: DesktopHudState) {
  if (!isMobileLayout()) this.desktop?.update(state);
 }
 private touch:'Auto'|'On'|'Off'='Auto';
 touchMode(){return this.touch;}
 cycleTouch(){this.touch=this.touch==='Auto'?'On':this.touch==='On'?'Off':'Auto';try{localStorage.setItem('orc-touch-controls',this.touch);}catch{}}
 touchControls(){return isMobileLayout() && (this.touch==='On'||(this.touch==='Auto'&&(document.body.classList.contains('orc-mobile')||(matchMedia('(pointer: coarse)').matches||(matchMedia('(any-pointer: coarse)').matches&&Math.min(window.innerWidth,window.innerHeight)<900)))));}
 private next?:()=>void; advanceDialog(){this.next?.();} private anchors=new Map<Phaser.GameObjects.GameObject,{x:number;y:number}>(); private objects=new Set<Phaser.GameObjects.GameObject>(); private ui:Phaser.Cameras.Scene2D.Camera; private safe=new SafeArea(); private panel:HTMLElement; private current!:ReturnType<typeof layout>;
 constructor(private scene:Phaser.Scene){try{const t=localStorage.getItem("orc-touch-controls");if(t==="On"||t==="Off")this.touch=t;}catch{}this.ui=scene.cameras.add(0,0,1,1);this.ui.setName('responsive-ui');this.ui.setBackgroundColor('rgba(0,0,0,0)');const isolate=()=>this.isolateWorld();scene.events.on(Phaser.Scenes.Events.PRE_RENDER,isolate);scene.events.once('shutdown',()=>scene.events.off(Phaser.Scenes.Events.PRE_RENDER,isolate));this.panel=document.createElement('aside');this.panel.className='orc-side-panel';document.body.append(this.panel);scene.scale.on('resize',this.resize,this);const relayout=()=>this.resize();const zoom=(event:Event)=>{const value=(event as CustomEvent<CameraZoom>).detail;if(value==='standard'||value==='wide'||value==='close'){this.zoomPreference=value;this.resize();}};window.addEventListener('orc-adventure-zoom',zoom);window.addEventListener('orc-layout-change',relayout);scene.events.once('shutdown',()=>{window.removeEventListener('orc-adventure-zoom',zoom);window.removeEventListener('orc-layout-change',relayout);scene.scale.off('resize',this.resize,this);this.panel.remove();this.safe.destroy();});this.resize();}
 register<T extends Phaser.GameObjects.GameObject>(o:T,anchor?:{x:number;y:number}):T{if(anchor){this.anchors.set(o,anchor);(o as unknown as {setPosition(x:number,y:number):void}).setPosition(anchor.x*DESIGN.width/3,anchor.y*DESIGN.height/3);}this.objects.add(o);o.cameraFilter &= ~this.ui.id;this.scene.cameras.main.ignore(o);return o;}
 modal<T extends Phaser.GameObjects.Container>(o:T):T{return this.register(o);}
 anchor(x:number,y:number){return {x:DESIGN.width*x/3,y:DESIGN.height*y/3};}
 resize(){this.positionHud();const s=this.scene.scale;this.current=layout(s.width,s.height,this.safe.segments(this.scene.game.canvas));const pane=document.body.classList.contains('orc-mobile')?{x:0,y:0,width:s.width,height:s.height}:this.safe.segments(this.scene.game.canvas)[0]??{x:0,y:0,width:s.width,height:s.height};this.ui.setViewport(pane.x,pane.y,pane.width,pane.height);this.ui.setZoom(1);this.ui.setScroll(0,0);const main=this.scene.cameras.main;main.setViewport(pane.x,pane.y,pane.width,pane.height);main.setZoom(adventureZoom({x:pane.width,y:pane.height},{x:this.worldBounds.width,y:this.worldBounds.height},this.fitRoom,this.zoomPreference));if(this.fitRoom)main.removeBounds().centerOn(180,291);else main.setBounds(this.worldBounds.x,this.worldBounds.y,this.worldBounds.width,this.worldBounds.height);const p=this.current.panel;this.panel.hidden=true;if(p){const b=this.scene.game.canvas.getBoundingClientRect();Object.assign(this.panel.style,{left:`${b.left+p.x}px`,top:`${b.top+p.y}px`,width:`${p.width}px`,height:`${p.height}px`});}}
 openDialog(title: string, close: () => void, destination?: DesktopDestination | 'merchant' | 'conversation' | 'cookbook', journal = false) {
  this.scene.events.emit('orc-dialog-opening');
  window.dispatchEvent(new Event('orc-layout-change'));
  const token = this.scene.add.container(0, 0);
  this.exiting?.remove();
  this.exiting = undefined;
  const continuing = !!this.openShell||!!this.exiting;
  const shell = document.createElement('section');
  shell.className = 'orc-management';
  shell.dataset.view = destination ?? 'context';
  if (journal) shell.dataset.journal = '';
  shell.setAttribute('role', 'dialog');
  shell.setAttribute('aria-label', title);
  const header = document.createElement('header');
  const heading = document.createElement('h2');
  heading.textContent = title;
  const button = (label: string, fn: () => void, enabled = true) => {
   const el = document.createElement('button');
   el.type = 'button';
   el.textContent = label;
   el.disabled = !enabled;
   el.onclick = fn;
   return el;
  };
  const closeButton = button('Close', close);
  closeButton.className = 'orc-management-close';
  setTooltip(closeButton, 'Close', 'Escape');
  header.append(heading, closeButton);
  const content = document.createElement('div');
  content.className = 'orc-management-content';
  const shade = document.createElement('div');
  shade.className = 'orc-desktop-shade';
  shade.setAttribute('aria-hidden', 'true');
  shell.append(header, content);
  this.openShell = shell;
  document.body.append(shade, shell);
  const gameHeader = document.getElementById('orc-header')!;
  const position = () => {
   const bounds = this.scene.game.canvas.getBoundingClientRect();
   const desktop = !isMobileLayout();
   if (desktop) gameHeader.querySelector<HTMLDetailsElement>('.orc-settings')!.open = false;
   this.desktop?.setDialog(desktop ? (destination==='merchant'||destination==='conversation'||destination==='cookbook'?'other':destination??'other') : undefined);
   gameHeader.inert = desktop;
   if (desktop) shell.setAttribute('aria-modal','true');
   else shell.removeAttribute('aria-modal');
   if (desktop) {
    const wide = destination && destination !== 'quests' && destination !== 'conversation';
    const edge = Math.min(32, Math.max(10, bounds.width * .015));
    const top = bounds.height < 540 ? edge : edge + 16;
    shell.style.cssText = '';
    shell.style.setProperty('--orc-window-top', `${bounds.top + top}px`);
    shell.style.setProperty('--orc-window-center', `${bounds.left + bounds.width / 2}px`);
    shell.style.setProperty('--orc-window-width', `${Math.min(bounds.width - 2 * edge, wide ? Math.min(bounds.width * .76, 1250) : 725)}px`);
    shell.style.setProperty('--orc-window-height', `${Math.max(100, bounds.height - top - (bounds.height < 540 ? 108 : 140) - edge)}px`);
    content.tabIndex = 0;
   } else {
    const width = Math.min(bounds.width, 480);
    Object.assign(shell.style, {left: `${bounds.right - width}px`, top: `${bounds.top}px`, width: `${width}px`, height: `${bounds.height}px`});
    content.removeAttribute('tabindex');
   }
  };
  position();
  this.scene.scale.on('resize', position);
  window.addEventListener('orc-layout-change', position);
  window.addEventListener('orc-desktop-preferences', position);
  const trap = (event: KeyboardEvent) => {
   if (event.key !== 'Tab' || isMobileLayout()) return;
   const stops = Array.from(shell.querySelectorAll<HTMLElement>('button:not(:disabled), select, input, [tabindex="0"]')).filter(el => el.getClientRects().length);
   const first = stops[0], last = stops.at(-1);
   if ((event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
   }
  };
  shell.addEventListener('keydown', trap);
  queueMicrotask(() => {
   if (isMobileLayout() || !shell.isConnected) return;
   if (destination === 'crafting' || destination === 'construction') {
    desktopCatalog(content, destination, this.catalogSelection.get(title), name => this.catalogSelection.set(title,name),
     this.catalogQueries.get(title)??'', query=>this.catalogQueries.set(title,query));
   }
   if (destination === 'merchant') desktopMerchant(content);
   if (destination === 'chronicle') desktopChronicle(content);
   if (!continuing) shell.classList.add('orc-window-opening');
   if (!shell.contains(document.activeElement)) closeButton.focus({preventScroll: true});
  });
  this.next = close;
  token.once('destroy', () => {
   shell.remove();
   shade.remove();
   this.scene.scale.off('resize', position);
   window.removeEventListener('orc-layout-change', position);
   window.removeEventListener('orc-desktop-preferences', position);
   this.next = undefined;
   this.openShell = undefined;
   this.desktop?.setDialog();
   gameHeader.inert = false;
   queueMicrotask(() => {
    if (this.openShell) return;
    if (!isMobileLayout() && !matchMedia('(prefers-reduced-motion: reduce)').matches && this.scene.sys.isActive()) {
     this.exiting = shell;
     shell.inert = true;
     shell.setAttribute('aria-hidden','true');
     shell.removeAttribute('role');
     shell.classList.remove('orc-window-opening');
     shell.classList.add('orc-window-closing');
     document.body.append(shell);
     window.setTimeout(()=>{
      shell.remove();
      if(this.exiting===shell)this.exiting=undefined;
     },145);
    }
    if (!isMobileLayout()&&!gameHeader.querySelector('.orc-settings[open]'))
     this.scene.game.canvas.focus({preventScroll:true});
   });
  });

  let parent: HTMLElement = content;
  const note = (value: string, art?: string, item = false) => {
   const line = document.createElement('p');
   line.textContent = value;
   if(art){
    const image=itemIcon(art);
    image.className=item?'orc-item-inline':'orc-creature-portrait';
    image.loading='lazy';
    line.prepend(image);
   }
   const skill = value.match(/^(Woodcutting|Mining|Hunting|Combat|Leatherworking|Smithing|Construction|Cooking|Fishing|Farming) .*Level /);
   if (skill) line.dataset.skill = skill[1].toLowerCase();
   parent.append(line);
  };
  const itemNote = (value: string, art?: string) => note(value, art, true);
  const row = (name: string, detail: string, label: string, fn: () => void, enabled = true, art?: string | HTMLElement, rarity?: string) => {
   const card = document.createElement('article');
   if (rarity) card.dataset.rarity = rarity.toLowerCase();
   const info = document.createElement('div');
   const title = document.createElement('strong');
   title.textContent = name;
   const body = document.createElement('p');
   body.textContent = detail;
   info.append(title, body);
   if (art) {
    const icon = typeof art === 'string' ? itemIcon(art) : art;
    icon.classList.add('orc-row-art');
    info.prepend(icon);
   }
   card.classList.toggle('orc-dialog-choice', !name && !detail);
   const action = button(label, fn, enabled);
   if(name&&detail) {
    setTooltip(card, name, detail, rarity);
    if(!enabled) setTooltip(action, name, detail, rarity);
   }
   card.append(info, action);
   parent.append(card);
   return card;
  };
  const section = (layout: string, draw: () => void, title?: string) => {
   const previous = parent;
   const zone = document.createElement('section');
   zone.className = 'orc-menu-section';
   zone.dataset.layout = layout;
   if (title) {
    const header = document.createElement('h3');
    header.textContent = title;
    zone.append(header);
   }
   parent.append(zone);
   parent = zone;
   try { draw(); } finally { parent = previous; }
  };
  const tabs = (labels: string[], active: number, fn: (i: number) => void) => {
   const nav = document.createElement('nav');
   nav.setAttribute('aria-label', 'Sections');
   labels.forEach((label, i) => {
    const tab = button(label, () => fn(i));
    tab.setAttribute('aria-pressed', String(i === active));
    nav.append(tab);
   });
   parent.append(nav);
  };
  const progress = (label: string, value: number, max: number) => {
   const wrap = document.createElement('div');
   wrap.className = 'orc-menu-meter';
   const text = document.createElement('small');
   const bar = document.createElement('progress');
   bar.max = max;
   bar.setAttribute('aria-label', label);
   bar.style.width = '100%';
   const update = (next: number, limit=max) => {
    if(bar.max!==limit)bar.max=limit;
    const caption = `${label}: ${next}/${limit}`;
    if (text.textContent !== caption) text.textContent = caption;
    bar.value = Math.min(next,limit);
   };
   update(value);
   wrap.append(text, bar);
   parent.append(wrap);
   return update;
  };
  const slots = (items: {id: string; label: string; item: string; rarity?: string; art?: string; description?: string}[], selected: string, fn: (id: string) => void) => {
   const grid = document.createElement('div');
   grid.className = 'orc-gear-grid';
   for (const item of items) {
    const el = button(`${item.label} — ${item.item}`, () => fn(item.id));
    el.dataset.slot = item.id;
    el.dataset.empty = String(item.item === 'Empty');
    if (item.rarity) el.dataset.rarity = item.rarity.toLowerCase();
    setTooltip(el,el.textContent!,item.description??'',item.rarity);
    el.setAttribute('aria-pressed', String(item.id === selected));
    const id = ({head: 'hood', chest: 'chest', legs: 'legs', feet: 'boots', hands: 'gloves', waist: 'belt'} as Record<string,string>)[item.id];
    const url = item.art ?? gearIcons[`../assets/sprites/gear-${id}.png`];
    if (url && item.item !== 'Empty') {
     const image = document.createElement('img');
     image.src = url;
     image.alt = '';
     image.style.cssText = 'width:32px;height:32px;image-rendering:pixelated;display:block;margin:auto';
     el.prepend(image);
    }
    grid.append(el);
   }
   parent.append(grid);
  };
  const fishArt = (frame: {x: number; y: number; w: number; h: number}, large = false) => {
   const el = document.createElement('div');
   el.className = 'orc-fish-art';
   const scale = large ? 2 : 1;
   Object.assign(el.style, {width: `${frame.w * scale}px`, height: `${frame.h * scale}px`, backgroundImage: `url(${import.meta.env.BASE_URL}assets/orcvillage/fish/fish-atlas.png)`, backgroundSize: `${1024 * scale}px ${640 * scale}px`, backgroundPosition: `${-frame.x * scale}px ${-frame.y * scale}px`, imageRendering: 'pixelated', margin: '8px auto'});
   parent.append(el);
  };
  const npcArt = (id: number) => {
   const el = document.createElement('div');
   el.className = 'orc-npc-portrait';
   const i = id - 1;
   Object.assign(el.style, {width: '144px', height: '144px', backgroundImage: `url(${import.meta.env.BASE_URL}assets/orcvillage/npc/npc-atlas.png)`, backgroundSize: '1440px 1440px', backgroundPosition: `${-(i % 10) * 144}px ${-Math.floor(i / 10) * 144}px`, imageRendering: 'pixelated', margin: '8px auto'});
   parent.append(el);
  };
  const characterPortrait = () => {
   shell.classList.add('orc-character-sheet');
   const portrait = document.createElement('div');
   portrait.className = 'orc-character-portrait orc-character-full';
   portrait.setAttribute('aria-hidden', 'true');
   const full = illustration('gruk-character-full.png');
   full.onload = () => {
    portrait.style.backgroundImage = `url("${full.src}")`;
   };
   parent.append(portrait);
  };
  return {token, note, itemNote, row, tabs, progress, slots, fishArt, npcArt, characterPortrait, section,
   mark: (tone:string, rarity?:string)=>{shell.dataset.tone=tone;if(rarity)shell.dataset.rarity=rarity.toLowerCase();},
   speakerArt:()=>{const portrait=illustration('gruk-portrait.png');portrait.className='orc-npc-portrait orc-speaker-art';parent.append(portrait);},
   add: (element: HTMLElement) => parent.append(element),
   primary: (fn: () => void) => { this.next = fn; }};
 }
 private isolated=new WeakSet<object>(); isolateWorld(){const fresh=this.scene.children.list.filter(o=>!this.objects.has(o)&&!this.isolated.has(o));if(fresh.length){this.ui.ignore(fresh);fresh.forEach(o=>this.isolated.add(o));}}
 sync(quest:string,resources:string,stats:string){this.isolateWorld();for(const o of this.objects)if(!o.active){this.objects.delete(o);this.anchors.delete(o);}const content=`BLACKROOT VILLAGE\n\n${quest}\n\n${resources}\n\n${stats}\n\nUse the camp menu near the stockpile to manage upgrades.`;if(this.panel.textContent!==content)this.panel.textContent=content;}
}
