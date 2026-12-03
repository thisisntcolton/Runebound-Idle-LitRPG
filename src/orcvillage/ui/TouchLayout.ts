export type TouchProfile='compactPortrait'|'expandedPortrait'|'expandedLandscape';
export interface ControlPosition {x:number;y:number;size:number}
export interface TouchLayout {joystick:ControlPosition;action:ControlPosition;opacity:number;hand:'right'|'left'}
export type TouchLayouts=Record<TouchProfile,TouchLayout>;
export interface TouchRect {left:number;top:number;right:number;bottom:number}
export function mirrorTouchLayout(layout:TouchLayout):TouchLayout {
 return {...layout,hand:layout.hand==='right'?'left':'right',joystick:{...layout.joystick,x:1-layout.joystick.x},action:{...layout.action,x:1-layout.action.x}};
}
/** Find the nearest fully visible non-overlapping center, or return null. */
export function findTouchPosition(x:number,y:number,size:number,width:number,height:number,obstacles:TouchRect[]):{x:number;y:number}|null {
 if(![x,y,size,width,height].every(Number.isFinite)||size<=0||width<size||height<size)return null;
 const half=size/2,clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
 const px=clamp(x*width,half,width-half),py=clamp(y*height,half,height-half);
 const xs=[px,half,width-half],ys=[py,half,height-half];
 for(const o of obstacles){xs.push(clamp(o.left-half,half,width-half),clamp(o.right+half,half,width-half));ys.push(clamp(o.top-half,half,height-half),clamp(o.bottom+half,half,height-half));}
 let best:{x:number;y:number;distance:number}|null=null;
 for(const cx of xs)for(const cy of ys){if(obstacles.some(o=>cx+half>o.left&&cx-half<o.right&&cy+half>o.top&&cy-half<o.bottom))continue;const distance=(cx-px)**2+(cy-py)**2;if(!best||distance<best.distance)best={x:cx/width,y:cy/height,distance};}
 return best&&{x:best.x,y:best.y};
}
export function touchProfile(width:number,height:number):TouchProfile {
 if(width>height&&width>=900)return 'expandedLandscape';
 return width>=600&&height>=width?'expandedPortrait':'compactPortrait';
}
export function defaultTouchLayout(profile:TouchProfile):TouchLayout {
 const sizes=profile==='compactPortrait'?[96,64]:profile==='expandedPortrait'?[120,88]:[112,80];
 return {joystick:{x:.16,y:.75,size:sizes[0]},action:{x:.84,y:.72,size:sizes[1]},opacity:85,hand:'right'};
}
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
/** Ignore malformed saved values; the original preferences object is never modified. */
export function restoreTouchLayout(value:unknown,profile:TouchProfile):TouchLayout {
 const defaults=defaultTouchLayout(profile);
 if(!value||typeof value!=='object'||Array.isArray(value))return defaults;
 const saved=value as Record<string,unknown>;
 const control=(input:unknown,base:ControlPosition,min:number,max:number):ControlPosition=>{
  if(!input||typeof input!=='object'||Array.isArray(input))return {...base};
  const p=input as Record<string,unknown>;
  const n=(key:string,fallback:number,lo:number,hi:number)=>typeof p[key]==='number'&&Number.isFinite(p[key])?clamp(p[key] as number,lo,hi):fallback;
  return {x:n('x',base.x,0,1),y:n('y',base.y,0,1),size:n('size',base.size,min,max)};
 };
 return {joystick:control(saved.joystick,defaults.joystick,80,144),action:control(saved.action,defaults.action,56,104),opacity:typeof saved.opacity==='number'&&Number.isFinite(saved.opacity)?clamp(saved.opacity,25,100):85,hand:saved.hand==='left'?'left':'right'};
}
