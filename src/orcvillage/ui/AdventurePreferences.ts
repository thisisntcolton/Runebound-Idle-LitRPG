import type {CameraZoom} from '../systems/AdventureMovement';

const zoomKey='orc-adventure-zoom';
export function adventureCameraPreference():CameraZoom{
 try{
  const value=localStorage.getItem(zoomKey);
  if(value==='wide'||value==='close')return value;
 }catch{}
 return 'standard';
}

export function installAdventurePreferences(){
 const label=document.createElement('label');
 const select=document.createElement('select');
 select.id='orc-adventure-zoom';
 for(const [title,value] of [['Wide','wide'],['Standard','standard'],['Close','close']])select.add(new Option(title,value));
 select.value=adventureCameraPreference();
 select.onchange=()=>{
  try{localStorage.setItem(zoomKey,select.value);}catch{}
  window.dispatchEvent(new CustomEvent('orc-adventure-zoom',{detail:select.value}));
 };
 label.append('Camera zoom ',select);
 document.querySelector('.orc-tools')?.append(label);
 return ()=>label.remove();
}
