/** Debounce only sudden visual-viewport collapses that lack a matching layout-viewport change. */
export class ViewportHeight {
 private last=0; private width=0; private layoutHeight=0; private candidate=0; private since=0;
 measure(width:number,height:number,visualHeight:number|undefined,scale:number|undefined,now:number):{height:number;retry:boolean} {
  if(!Number.isFinite(width)||width<=0||!Number.isFinite(height)||height<=0)return {height:this.last,retry:false};
  const visual=Number.isFinite(visualHeight)&&visualHeight!>0&&Number.isFinite(scale)&&Math.abs(scale!-1)<.01?Math.min(height,visualHeight!):height;
  const next=Math.floor(visual), sameLayout=width===this.width&&height===this.layoutHeight;
  if(this.last>0&&sameLayout&&next<this.last*.5){
   if(this.candidate!==next){this.candidate=next;this.since=now;return {height:this.last,retry:true};}
   if(now-this.since<250)return {height:this.last,retry:true};
  }
  this.candidate=0;this.last=next;this.width=width;this.layoutHeight=height;
  return {height:next,retry:false};
 }
}

/** Intersect the unzoomed visual viewport with the layout space available to the page. */
export function mobileViewport(width:number,height:number,visibleHeight:number,visual?:Pick<VisualViewport,'width'|'offsetLeft'|'offsetTop'|'scale'>) {
 const unzoomed=visual&&Math.abs(visual.scale-1)<.01;
 const left=unzoomed?Math.min(width-1,Math.max(0,visual.offsetLeft||0)):0;
 const top=unzoomed?Math.min(height-1,Math.max(0,visual.offsetTop||0)):0;
 const availableWidth=unzoomed&&visual.width>0?Math.min(width-left,visual.width):width;
 return {left,top,width:Math.floor(availableWidth),height:Math.floor(Math.min(height-top,visibleHeight))};
}
