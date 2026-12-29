import Phaser from 'phaser';
import { MainScene } from './scenes/MainScene';
import './style.css';
import './mobile.css';
import './desktop.css';
import './desktop-polish.css';
import './cookbook.css';
import './combat.css';
import './art-of-war.css';
import { installDesktopPreferences } from './ui/DesktopPreferences';
import { installCombatPreferences } from './ui/CombatPreferences';
import { installDesktopTooltip } from './ui/DesktopTooltip';
import { installMobilePreferences } from './ui/MobilePreferences';
import { installSettingsPosition } from './ui/SettingsPosition';
import { mobileViewport, ViewportHeight } from './ui/ViewportHeight';
import { resizeGameToParent } from './ui/ResizeGame';
import { OnlineScene, onlineEnabled, installOnlineEntry } from './online/OnlineScene';

installOnlineEntry();
const onlineMode=onlineEnabled()&&new URLSearchParams(location.search).get('online')==='1';

const parent = document.getElementById('game')!;
const viewportHeight = new ViewportHeight();
let retryTimer = 0;
function measureViewport() {
  const viewport = window.visualViewport;
  const result = viewportHeight.measure(window.innerWidth,window.innerHeight,viewport?.height,viewport?.scale,performance.now());
  if(result.height>0)document.documentElement.style.setProperty('--orc-visible-height', `${result.height}px`);
  if (window.innerWidth>0 && window.innerHeight>0 && result.height>0) {
    const box=mobileViewport(window.innerWidth,window.innerHeight,result.height,viewport??undefined);
    const style=document.documentElement.style;
    style.setProperty('--orc-mobile-left',`${box.left}px`);
    style.setProperty('--orc-mobile-top',`${box.top}px`);
    style.setProperty('--orc-mobile-width',`${box.width}px`);
    style.setProperty('--orc-mobile-height',`${box.height}px`);
    style.setProperty('--orc-mobile-right-gap',`${window.innerWidth-box.left-box.width}px`);
    style.setProperty('--orc-mobile-bottom-gap',`${window.innerHeight-box.top-box.height}px`);
  }
  if(retryTimer)clearTimeout(retryTimer);
  retryTimer=result.retry?window.setTimeout(scheduleResize,260):0;
}
measureViewport();
const disposePreferences = installMobilePreferences();
const disposeSettingsPosition = installSettingsPosition();
const disposeDesktopPreferences = installDesktopPreferences();
const disposeDesktopTooltip = installDesktopTooltip();
const commentary=document.createElement('input');
commentary.type='checkbox';commentary.id='orc-ambient-commentary';
try{commentary.checked=localStorage.getItem('orc-ambient-commentary')!=='off';}catch{commentary.checked=true;}
commentary.addEventListener('change',()=>{try{localStorage.setItem('orc-ambient-commentary',commentary.checked?'on':'off');}catch{}});
const commentaryLabel=document.createElement('label');
commentaryLabel.append(commentary,' Ambient Gruk commentary');
document.querySelector('.orc-tools')?.append(commentaryLabel);
installCombatPreferences();
const game = new Phaser.Game({
  type: Phaser.AUTO, parent, width: 360, height: 640,
  pixelArt: true, backgroundColor: '#283322',
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 }, scene: [onlineMode?OnlineScene:MainScene],
});
let frame = 0;
function scheduleResize() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    measureViewport();
    window.dispatchEvent(new Event('orc-layout-change'));
    resizeGameToParent(game,parent);
    if (game.isBooted && document.body.classList.contains('orc-mobile')) game.scale.updateBounds();
  });
}
const observer = new ResizeObserver(scheduleResize);
observer.observe(parent);
window.addEventListener('resize', scheduleResize);
window.addEventListener('orientationchange', scheduleResize);
window.addEventListener('pageshow', scheduleResize);
const resumeLayout = () => { if (!document.hidden) scheduleResize(); };
document.addEventListener('visibilitychange', resumeLayout);
window.visualViewport?.addEventListener('resize', scheduleResize);
window.visualViewport?.addEventListener('scroll', scheduleResize);
game.events.once(Phaser.Core.Events.DESTROY, () => {
  disposePreferences(); observer.disconnect(); cancelAnimationFrame(frame); if(retryTimer)clearTimeout(retryTimer);
  disposeSettingsPosition();
  disposeDesktopPreferences();
  disposeDesktopTooltip();
  window.removeEventListener('resize', scheduleResize);
  window.removeEventListener('orientationchange', scheduleResize);
  window.removeEventListener('pageshow', scheduleResize);
  document.removeEventListener('visibilitychange', resumeLayout);
  window.visualViewport?.removeEventListener('resize', scheduleResize);
  window.visualViewport?.removeEventListener('scroll', scheduleResize);
});

document.querySelector(".orc-tools")?.addEventListener("click",(event)=>{if (!(event.target instanceof HTMLButtonElement) || event.target.closest('.orc-desktop-preferences')) return;const settings=document.querySelector<HTMLDetailsElement>(".orc-settings");if(settings)settings.open=false;});

// Keep browser selection and long-press menus out of the game surface.
const gameplayTarget=(target:EventTarget|null)=>target instanceof Element && !!target.closest('#game,#orc-header,.orc-readable-hud');
const suppress=(event:Event)=>{if(gameplayTarget(event.target))event.preventDefault();};
document.addEventListener('selectstart',suppress);
document.addEventListener('contextmenu',suppress);
// Phaser also listens for presses on window. Keep DOM controls out of world hit tests.
const isolateGamePress = (event: Event) => {
  if (event.target !== game.canvas) event.stopPropagation();
};
document.addEventListener('mousedown', isolateGamePress);
document.addEventListener('touchstart', isolateGamePress);
game.events.once(Phaser.Core.Events.DESTROY,()=>{
  document.removeEventListener('selectstart',suppress);
  document.removeEventListener('contextmenu',suppress);
  document.removeEventListener('mousedown',isolateGamePress);
  document.removeEventListener('touchstart',isolateGamePress);
});
