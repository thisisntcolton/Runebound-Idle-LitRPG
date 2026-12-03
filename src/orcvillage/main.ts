import Phaser from 'phaser';
import { MainScene } from './scenes/MainScene';
import './style.css';
import './mobile.css';
import { installMobilePreferences } from './ui/MobilePreferences';
import { installMobileDiagnostics } from './ui/MobileDiagnostics';
import { installSettingsPosition } from './ui/SettingsPosition';
import { ViewportHeight } from './ui/ViewportHeight';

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
const game = new Phaser.Game({
  type: Phaser.AUTO, parent, width: 360, height: 640,
  pixelArt: true, backgroundColor: '#283322',
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 }, scene: [MainScene],
});
const disposeDiagnostics = installMobileDiagnostics(game);
let frame = 0;
function scheduleResize() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    measureViewport();
    window.dispatchEvent(new Event('orc-layout-change'));
    const width=parent.clientWidth,height=parent.clientHeight;
    if (game.isBooted && width>0 && height>0 && (game.scale.width!==width||game.scale.height!==height)) game.scale.resize(width,height);
  });
}
const observer = new ResizeObserver(scheduleResize);
observer.observe(parent);
window.addEventListener('resize', scheduleResize);
window.addEventListener('orientationchange', scheduleResize);
window.visualViewport?.addEventListener('resize', scheduleResize);
game.events.once(Phaser.Core.Events.DESTROY, () => {
  disposePreferences(); observer.disconnect(); cancelAnimationFrame(frame); if(retryTimer)clearTimeout(retryTimer);
  disposeDiagnostics();
  disposeSettingsPosition();
  window.removeEventListener('resize', scheduleResize);
  window.removeEventListener('orientationchange', scheduleResize);
  window.visualViewport?.removeEventListener('resize', scheduleResize);
});

document.querySelector(".orc-tools")?.addEventListener("click",(event)=>{if (!(event.target instanceof HTMLButtonElement)) return;const settings=document.querySelector<HTMLDetailsElement>(".orc-settings");if(settings)settings.open=false;});

// Keep browser selection and long-press menus out of the game surface.
const gameplayTarget=(target:EventTarget|null)=>target instanceof Element && !!target.closest('#game,#orc-header,.orc-readable-hud');
const suppress=(event:Event)=>{if(gameplayTarget(event.target))event.preventDefault();};
document.addEventListener('selectstart',suppress);
document.addEventListener('contextmenu',suppress);
game.events.once(Phaser.Core.Events.DESTROY,()=>{document.removeEventListener('selectstart',suppress);document.removeEventListener('contextmenu',suppress);});
