import type Phaser from 'phaser';

/** Temporary, opt-in diagnostics. No report is stored or sent anywhere. */
export function installMobileDiagnostics(game: Phaser.Game): () => void {
  const label = document.createElement('label');
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.setAttribute('aria-label', 'Mobile Diagnostics');
  label.append(toggle, ' Mobile Diagnostics');
  document.querySelector('.orc-display-settings')?.append(label);

  const panel = document.createElement('details');
  panel.className = 'orc-diagnostics';
  panel.hidden = true;
  const summary = document.createElement('summary');
  summary.textContent = 'Mobile Diagnostics';
  const report = document.createElement('textarea');
  report.readOnly = true;
  report.setAttribute('aria-label', 'Diagnostic report');
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'Copy Diagnostic Report';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  panel.append(summary, copy, status, report);
  document.body.append(panel);
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(probe);

  let events: string[] = [];
  let lastTouch = 'none';
  let timer = 0;
  const rect = (r: DOMRect) => ({ x:r.x, y:r.y, width:r.width, height:r.height });
  const state = () => {
    const viewport = window.visualViewport;
    const w = window as Window & {getWindowSegments?: () => DOMRect[]};
    const v = viewport as (VisualViewport & {segments?: DOMRect[]}) | null;
    let segments: unknown = 'unavailable';
    try { segments = (w.getWindowSegments?.() ?? v?.segments)?.map(rect) ?? 'unavailable'; } catch { segments = 'unavailable'; }
    const canvas = game.canvas;
    const style = getComputedStyle(probe);
    const cameras = game.scene.getScenes(true).flatMap(scene => scene.cameras.cameras.map(camera => ({
      scene:scene.scene.key, name:camera.name || 'main', x:camera.x, y:camera.y,
      width:camera.width, height:camera.height
    })));
    return {
      window:{width:innerWidth,height:innerHeight},
      visualViewport:viewport ? {width:viewport.width,height:viewport.height,offsetLeft:viewport.offsetLeft,offsetTop:viewport.offsetTop,scale:viewport.scale} : 'unavailable',
      devicePixelRatio:window.devicePixelRatio,
      orientation:screen.orientation ? {type:screen.orientation.type,angle:screen.orientation.angle} : 'unavailable',
      segments, safeArea:{top:style.paddingTop,right:style.paddingRight,bottom:style.paddingBottom,left:style.paddingLeft},
      gameContainer:document.getElementById('game') ? rect(document.getElementById('game')!.getBoundingClientRect()) : 'unavailable',
      canvas:canvas ? {width:canvas.width,height:canvas.height,display:rect(canvas.getBoundingClientRect())} : 'unavailable',
      cameras, profile:document.documentElement.dataset.orcTouchProfile ?? 'unavailable', lastTouch
    };
  };
  const refresh = () => { timer = 0; if (toggle.checked && panel.open) report.value = 'BLACKROOT MOBILE DIAGNOSTICS\n\n' + JSON.stringify(state(), null, 2) + '\n\nRECENT EVENTS\n' + events.join('\n'); };
  const schedule = () => { if (!timer) timer = window.setTimeout(refresh, 200); };
  const log = (message:string) => { events.push(`${new Date().toISOString()} ${message}`); if(events.length > 100) events.shift(); schedule(); };
  const onResize = () => log(`window resize ${innerWidth}x${innerHeight}`);
  const onVisual = () => { const v=window.visualViewport; log(`visual viewport ${v?.width}x${v?.height} offset ${v?.offsetLeft},${v?.offsetTop} scale ${v?.scale}`); };
  const onOrientation = () => log(`orientation ${screen.orientation?.type ?? 'unavailable'} ${screen.orientation?.angle ?? ''}`);
  const onTouch = (e:PointerEvent) => {
    if(e.pointerType !== 'touch' || (e.target instanceof Element && e.target.closest('.orc-diagnostics'))) return;
    const target=e.target instanceof Element ? (['#game canvas','.orc-joystick','.orc-action','.orc-readable-hud','#orc-header'].find(s=>e.target instanceof Element && e.target.closest(s)) ?? e.target.tagName.toLowerCase()) : 'unknown';
    lastTouch=`${Math.round(e.clientX)},${Math.round(e.clientY)} target ${target}`;
    log(`touch ${lastTouch}`);
  };
  const onLost = () => log('WebGL context lost');
  const onRestored = () => log('WebGL context restored');
  // Do not capture exception messages, URLs, form values, or stack traces: they may contain personal data.
  const onError = (e:ErrorEvent) => log(`JavaScript error ${e.error instanceof Error ? e.error.name : 'Error'} at line ${e.lineno || 'unknown'}`);
  const onRejection = (e:PromiseRejectionEvent) => log(`Unhandled rejection ${e.reason instanceof Error ? e.reason.name : 'unknown'}`);
  const setListeners = (add:boolean) => {
    const method = add ? 'addEventListener' : 'removeEventListener';
    window[method]('resize',onResize); window[method]('orientationchange',onOrientation);
    window.visualViewport?.[method]('resize',onVisual); window.visualViewport?.[method]('scroll',onVisual);
    window[method]('pointerdown',onTouch as EventListener); window[method]('error',onError as EventListener); window[method]('unhandledrejection',onRejection as EventListener);
    game.canvas?.[method]('webglcontextlost',onLost); game.canvas?.[method]('webglcontextrestored',onRestored);
  };
  toggle.addEventListener('change',()=>{panel.hidden=!toggle.checked;if(toggle.checked){events=[];lastTouch='none';setListeners(true);log('Diagnostics enabled');}else{setListeners(false);events=[];report.value='';if(timer)clearTimeout(timer);timer=0;}});
  panel.addEventListener('toggle',refresh);
  copy.addEventListener('click',async()=>{
    refresh();
    try { if(!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable'); await navigator.clipboard.writeText(report.value); status.textContent='Report copied.'; }
    catch { report.focus(); report.select(); status.textContent='Copy unavailable. Select and copy the report below.'; }
  });
  return () => {if(toggle.checked)setListeners(false);if(timer)clearTimeout(timer);panel.remove();probe.remove();label.remove();};
}
