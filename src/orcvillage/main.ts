import Phaser from 'phaser';
import { MainScene } from './scenes/MainScene';
import './style.css';
import './mobile.css';
import './desktop.css';
import './desktop-polish.css';
import './cookbook.css';
import { installDesktopPreferences } from './ui/DesktopPreferences';
import { installDesktopTooltip } from './ui/DesktopTooltip';
import { installMobilePreferences } from './ui/MobilePreferences';
import { installSettingsPosition } from './ui/SettingsPosition';
import { ViewportHeight } from './ui/ViewportHeight';
import { resizeGameToParent } from './ui/ResizeGame';
import { isMobileLayout } from './ui/DesktopHud';

const parent = document.getElementById('game')!;
const viewportHeight = new ViewportHeight();
let retryTimer = 0;
function measureViewport() {
  const viewport = window.visualViewport;
  const result = viewportHeight.measure(window.innerWidth,window.innerHeight,viewport?.height,viewport?.scale,performance.now());
  if(result.height>0)document.documentElement.style.setProperty('--orc-visible-height', `${result.height}px`);
  if(retryTimer)clearTimeout(retryTimer);
  retryTimer=result.retry?window.setTimeout(scheduleResize,260):0;
}
measureViewport();
const disposePreferences = installMobilePreferences();
const disposeSettingsPosition = installSettingsPosition();
const disposeDesktopPreferences = installDesktopPreferences();
const disposeDesktopTooltip = installDesktopTooltip();
const game = new Phaser.Game({
  type: Phaser.AUTO, parent, width: 360, height: 640,
  pixelArt: true, backgroundColor: '#283322',
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 }, scene: [MainScene],
});
let frame = 0;
function scheduleResize() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    measureViewport();
    window.dispatchEvent(new Event('orc-layout-change'));
    resizeGameToParent(game,parent);
  });
}
const observer = new ResizeObserver(scheduleResize);
observer.observe(parent);
window.addEventListener('resize', scheduleResize);
window.addEventListener('orientationchange', scheduleResize);
window.visualViewport?.addEventListener('resize', scheduleResize);
game.events.once(Phaser.Core.Events.DESTROY, () => {
  disposePreferences(); observer.disconnect(); cancelAnimationFrame(frame); if(retryTimer)clearTimeout(retryTimer);
  disposeSettingsPosition();
  disposeDesktopPreferences();
  disposeDesktopTooltip();
  window.removeEventListener('resize', scheduleResize);
  window.removeEventListener('orientationchange', scheduleResize);
  window.visualViewport?.removeEventListener('resize', scheduleResize);
});

document.querySelector(".orc-tools")?.addEventListener("click",(event)=>{if (!(event.target instanceof HTMLButtonElement) || event.target.closest('.orc-desktop-preferences')) return;const settings=document.querySelector<HTMLDetailsElement>(".orc-settings");if(settings)settings.open=false;});

// Keep browser selection and long-press menus out of the game surface.
const gameplayTarget=(target:EventTarget|null)=>target instanceof Element && !!target.closest('#game,#orc-header,.orc-readable-hud');
const suppress=(event:Event)=>{if(gameplayTarget(event.target))event.preventDefault();};
document.addEventListener('selectstart',suppress);
document.addEventListener('contextmenu',suppress);
// Phaser also listens for presses on window. Keep desktop DOM controls out of world hit tests.
const isolateDesktopPress = (event: Event) => {
  if (!isMobileLayout() && event.target !== game.canvas) event.stopPropagation();
};
document.addEventListener('mousedown', isolateDesktopPress);
document.addEventListener('touchstart', isolateDesktopPress);
game.events.once(Phaser.Core.Events.DESTROY,()=>{
  document.removeEventListener('selectstart',suppress);
  document.removeEventListener('contextmenu',suppress);
  document.removeEventListener('mousedown',isolateDesktopPress);
  document.removeEventListener('touchstart',isolateDesktopPress);
});
