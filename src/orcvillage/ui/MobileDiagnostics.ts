import type Phaser from 'phaser';

/** Temporary, opt-in diagnostics. Failure reports stay in this browser session. */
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
  const copyFailure = document.createElement('button');
  copyFailure.type = 'button';
  copyFailure.textContent = 'Copy Last Failure Report';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  panel.append(summary, copy, copyFailure, status, report);
  document.body.append(panel);
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(probe);

  let events: string[] = [];
  let lastTouch = 'none';
  let timer = 0;
  let canvasResizes=0, layoutSignals=0, scaleResizes=0;
  let lastActionTime:number|undefined, lastActionInterval:number|undefined;
  let lastProfile='unavailable', lastCanvas='';
  let cameraTimer=0, lastCameras='';
  let zoomCaptured=false;
  const failureKey='orc-mobile-diagnostics-last-failure';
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
      width:camera.width, height:camera.height, zoom:camera.zoom, zoomX:camera.zoomX, zoomY:camera.zoomY
    })));
    return {
      window:{width:innerWidth,height:innerHeight},
      document:{clientWidth:document.documentElement.clientWidth,clientHeight:document.documentElement.clientHeight},
      visualViewport:viewport ? {width:viewport.width,height:viewport.height,offsetLeft:viewport.offsetLeft,offsetTop:viewport.offsetTop,scale:viewport.scale} : 'unavailable',
      devicePixelRatio:window.devicePixelRatio,
      orientation:screen.orientation ? {type:screen.orientation.type,angle:screen.orientation.angle} : 'unavailable',
      segments, safeArea:{top:style.paddingTop,right:style.paddingRight,bottom:style.paddingBottom,left:style.paddingLeft},
      gameContainer:document.getElementById('game') ? rect(document.getElementById('game')!.getBoundingClientRect()) : 'unavailable',
      canvas:canvas ? {width:canvas.width,height:canvas.height,display:rect(canvas.getBoundingClientRect())} : 'unavailable',
      scaleManager:{width:game.scale.width,height:game.scale.height,gameSize:{width:game.scale.gameSize.width,height:game.scale.gameSize.height},baseSize:{width:game.scale.baseSize.width,height:game.scale.baseSize.height},displaySize:{width:game.scale.displaySize.width,height:game.scale.displaySize.height}},
      cameras, profile:document.documentElement.dataset.orcTouchProfile ?? 'unavailable', lastTouch,
      counters:{canvasResizes,layoutSignals,scaleResizes}, lastActionIntervalMs:lastActionInterval??'unavailable',
      touchAction:{action:document.querySelector('.orc-action')?getComputedStyle(document.querySelector('.orc-action')!).touchAction:'unavailable',game:document.getElementById('game')?getComputedStyle(document.getElementById('game')!).touchAction:'unavailable'}
    };
  };
  const makeReport = () => 'BLACKROOT MOBILE DIAGNOSTICS\n\n' + JSON.stringify(state(), null, 2) + '\n\nRECENT EVENTS\n' + events.join('\n');
  const refresh = () => { timer = 0; if (toggle.checked && panel.open) report.value = makeReport(); };
  const schedule = () => { if (!timer) timer = window.setTimeout(refresh, 200); };
  const log = (message:string) => { events.push(`${new Date().toISOString()} ${message}`); if(events.length > 100) events.shift(); schedule(); };
  const onResize = () => log(`window resize ${innerWidth}x${innerHeight}`);
  const captureZoom = () => {const scale=window.visualViewport?.scale;if(scale!==undefined && scale>1.05){if(!zoomCaptured){zoomCaptured=true;try{sessionStorage.setItem(failureKey,makeReport());}catch{/* Diagnostics never block gameplay. */}}}else zoomCaptured=false;};
  const onVisual = () => { const v=window.visualViewport; log(`visual viewport ${v?.width}x${v?.height} offset ${v?.offsetLeft},${v?.offsetTop} scale ${v?.scale}`); captureZoom(); };
  const onOrientation = () => log(`orientation ${screen.orientation?.type ?? 'unavailable'} ${screen.orientation?.angle ?? ''}`);
  const onTouch = (e:PointerEvent) => {
    if(e.pointerType !== 'touch' || (e.target instanceof Element && e.target.closest('.orc-diagnostics'))) return;
    const target=e.target instanceof Element ? (['#game canvas','.orc-joystick','.orc-action','.orc-readable-hud','#orc-header'].find(s=>e.target instanceof Element && e.target.closest(s)) ?? e.target.tagName.toLowerCase()) : 'unknown';
    lastTouch=`${Math.round(e.clientX)},${Math.round(e.clientY)} target ${target}`;
    log(`touch ${lastTouch}`);
    if(e.target instanceof Element && e.target.closest('.orc-action')){
      const now=performance.now();lastActionInterval=lastActionTime===undefined?undefined:Math.round(now-lastActionTime);lastActionTime=now;
      log(`action press interval ${lastActionInterval===undefined?'first':`${lastActionInterval}ms`}`);
    }
  };
  const profileObserver=new MutationObserver(()=>{const next=document.documentElement.dataset.orcTouchProfile??'unavailable';if(next!==lastProfile){log(`profile ${lastProfile} -> ${next}`);lastProfile=next;}});
  const canvasObserver=new MutationObserver(()=>{const canvas=game.canvas;if(!canvas)return;const next=`${canvas.width}x${canvas.height}`;if(next!==lastCanvas){canvasResizes++;lastCanvas=next;log(`canvas resize #${canvasResizes} ${next}`);}});
  const sampleCameras=()=>{cameraTimer=0;if(!toggle.checked)return;const next=JSON.stringify(game.scene.getScenes(true).flatMap(scene=>scene.cameras.cameras.map(camera=>({name:camera.name||'main',zoom:camera.zoom,zoomX:camera.zoomX,zoomY:camera.zoomY}))));if(next!==lastCameras){lastCameras=next;log(`camera zoom ${next}`);}};
  const scheduleCameras=()=>{if(!cameraTimer)cameraTimer=window.setTimeout(sampleCameras,100);};
  const onLayout=()=>{layoutSignals++;log(`layout change signal #${layoutSignals}`);scheduleCameras();};
  const onScale=()=>{scaleResizes++;log(`Phaser scale resize #${scaleResizes} ${game.scale.width}x${game.scale.height}`);scheduleCameras();};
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
    window[method]('orc-layout-change',onLayout);
    if(add){profileObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-orc-touch-profile']});if(game.canvas)canvasObserver.observe(game.canvas,{attributes:true,attributeFilter:['width','height']});game.scale.on('resize',onScale);}
    else{profileObserver.disconnect();canvasObserver.disconnect();game.scale.off('resize',onScale);if(cameraTimer)clearTimeout(cameraTimer);cameraTimer=0;}
  };
  toggle.addEventListener('change',()=>{panel.hidden=!toggle.checked;if(toggle.checked){events=[];lastTouch='none';canvasResizes=0;layoutSignals=0;scaleResizes=0;lastActionTime=undefined;lastActionInterval=undefined;lastCameras='';zoomCaptured=false;lastProfile=document.documentElement.dataset.orcTouchProfile??'unavailable';lastCanvas=game.canvas?`${game.canvas.width}x${game.canvas.height}`:'';setListeners(true);log('Diagnostics enabled');captureZoom();scheduleCameras();}else{setListeners(false);events=[];report.value='';if(timer)clearTimeout(timer);timer=0;}});
  panel.addEventListener('toggle',refresh);
  copy.addEventListener('click',async()=>{
    refresh();
    try { if(!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable'); await navigator.clipboard.writeText(report.value); status.textContent='Report copied.'; }
    catch { report.focus(); report.select(); status.textContent='Copy unavailable. Select and copy the report below.'; }
  });
  copyFailure.addEventListener('click',async()=>{
    let saved:string|null=null;try{saved=sessionStorage.getItem(failureKey);}catch{/* Storage may be unavailable. */}
    if(!saved){status.textContent='No saved failure report is available.';return;}
    try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');await navigator.clipboard.writeText(saved);status.textContent='Last failure report copied.';}
    catch{report.value=saved;report.focus();report.select();status.textContent='Copy unavailable. Select and copy the saved report below.';}
  });
  return () => {if(toggle.checked)setListeners(false);if(timer)clearTimeout(timer);panel.remove();probe.remove();label.remove();};
}
