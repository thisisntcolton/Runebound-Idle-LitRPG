import { findTouchPosition, type ControlPosition, type TouchLayout } from './TouchLayout';

const reservedControls = '#orc-header,.orc-quest-card,.orc-survival-buttons,.orc-game-nav,.orc-layout-toolbar';

function controlSpace(canvas: HTMLCanvasElement) {
 const rect=canvas.getBoundingClientRect();
 const hud=document.querySelector('.orc-readable-hud');
 if(!hud||!rect.width||!rect.height)return;
 const padding=getComputedStyle(hud);
 const margin=(value:string)=>(parseFloat(value)||0)+4;
 const left=margin(padding.paddingLeft),top=margin(padding.paddingTop);
 const width=rect.width-left-margin(padding.paddingRight),height=rect.height-top-margin(padding.paddingBottom);
 if(width<=0||height<=0)return;
 const localLeft=rect.left+left,localTop=rect.top+top;
 const relative=(box:DOMRect)=>({
  left:box.left-localLeft-4,top:box.top-localTop-4,right:box.right-localLeft+4,bottom:box.bottom-localTop+4
 });
 const obstacles=Array.from(document.querySelectorAll(reservedControls),el=>el.getBoundingClientRect())
  .filter(box=>box.width&&box.height).map(relative);
 return {rect,left,top,width,height,obstacles,relative};
}

function place(control: ControlPosition, space: NonNullable<ReturnType<typeof controlSpace>>) {
 const {rect,left,top,width,height,obstacles}=space;
 const point=findTouchPosition((control.x*rect.width-left)/width,(control.y*rect.height-top)/height,control.size,width,height,obstacles);
 return point&&{...control,x:(left+point.x*width)/rect.width,y:(top+point.y*height)/rect.height};
}

/** Project saved centers into the current safe canvas without changing the saved profile. */
export function fitMobileControls(layout: TouchLayout, canvas: HTMLCanvasElement, first:'joystick'|'action'='joystick') {
 const space=controlSpace(canvas);
 if(!space)return layout;
 const second=first==='joystick'?'action':'joystick';
 for(const ratio of [1,.85,.7,.55]) {
  const a=place({...layout[first],size:Math.max(44,Math.round(layout[first].size*ratio))},space);
  if(!a)continue;
  const half=a.size/2+4,x=a.x*space.rect.width-space.left,y=a.y*space.rect.height-space.top;
  const obstacle={left:x-half,top:y-half,right:x+half,bottom:y+half};
  const b=place({...layout[second],size:Math.max(44,Math.round(layout[second].size*ratio))},{...space,obstacles:[...space.obstacles,obstacle]});
  if(b)return {...layout,[first]:a,[second]:b};
 }
 return layout;
}

export function floatingJoystickPosition(canvas:HTMLCanvasElement,clientX:number,clientY:number,size:number) {
 const space=controlSpace(canvas);
 if(!space)return null;
 const action=document.querySelector('.orc-action')?.getBoundingClientRect();
 if(action?.width&&action.height)space.obstacles.push(space.relative(action));
 const {rect,left,top,width,height,obstacles}=space;
 const x=clientX-rect.left-left,y=clientY-rect.top-top;
 if(x<0||x>width||y<0||y>height||obstacles.some(o=>x>o.left&&x<o.right&&y>o.top&&y<o.bottom))return null;
 const point=place({x:(clientX-rect.left)/rect.width,y:(clientY-rect.top)/rect.height,size},space);
 return point&&{left:point.x*rect.width-size/2,top:point.y*rect.height-size/2};
}
