/** Keep the existing mobile settings menu inside the visible, safe viewport. */
export function installSettingsPosition(): () => void {
 const details=document.querySelector<HTMLDetailsElement>('.orc-settings');
 const anchor=details?.querySelector<HTMLElement>('summary');
 const menu=details?.querySelector<HTMLElement>('.orc-tools');
 if(!details||!anchor||!menu)return ()=>{};
 const probe=document.createElement('div');
 probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
 document.body.append(probe);
 let frame=0;
 const update=()=>{
  frame=0;
  if(!details.open||!document.body.classList.contains('orc-mobile'))return;
  const v=window.visualViewport, safe=getComputedStyle(probe);
  const inset=(value:string)=>parseFloat(value)||0;
  const margin=4, left=Math.max(v?.offsetLeft??0,inset(safe.paddingLeft))+margin;
  const right=Math.min((v?.offsetLeft??0)+(v?.width??innerWidth),innerWidth-inset(safe.paddingRight))-margin;
  const top=Math.max(v?.offsetTop??0,inset(safe.paddingTop))+margin;
  const bottom=Math.min((v?.offsetTop??0)+(v?.height??innerHeight),innerHeight-inset(safe.paddingBottom))-margin;
  const width=Math.max(0,Math.min(220,right-left));
  const x=Math.max(left,Math.min(anchor.getBoundingClientRect().right-width,right-width));
  const y=Math.max(top,Math.min(anchor.getBoundingClientRect().bottom,bottom-44));
  menu.style.setProperty('--settings-left',`${x}px`);
  menu.style.setProperty('--settings-top',`${y}px`);
  menu.style.setProperty('--settings-width',`${width}px`);
  menu.style.setProperty('--settings-height',`${Math.max(0,bottom-y)}px`);
 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
 const observer=new ResizeObserver(schedule);observer.observe(anchor);
 details.addEventListener('toggle',schedule);
 window.addEventListener('resize',schedule);window.addEventListener('orientationchange',schedule);
 window.addEventListener('orc-layout-change',schedule);
 window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);
 return ()=>{observer.disconnect();if(frame)cancelAnimationFrame(frame);details.removeEventListener('toggle',schedule);window.removeEventListener('resize',schedule);window.removeEventListener('orientationchange',schedule);window.removeEventListener('orc-layout-change',schedule);window.visualViewport?.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('scroll',schedule);probe.remove();};
}
