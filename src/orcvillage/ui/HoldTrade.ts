/** A short press is one transaction. A long press starts the same action at a fixed cadence. */
export function bindHoldTrade(button:HTMLButtonElement,trade:()=>boolean,valid:()=>boolean){
 let timer=0,pointer:number|undefined,repeated=false;
 const stop=()=>{window.clearTimeout(timer);timer=0;pointer=undefined;};
 const step=()=>{
  if(pointer===undefined||document.hidden||!button.isConnected||!valid()||button.disabled){stop();return;}
  repeated=true;
  if(trade()&&!button.disabled)timer=window.setTimeout(step,240);
  else stop();
 };
 button.addEventListener('pointerdown',event=>{
  if(event.button!==0||pointer!==undefined||button.disabled)return;
  repeated=false;
  pointer=event.pointerId;
  button.setPointerCapture(pointer);
  timer=window.setTimeout(step,420);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)button.addEventListener(type,stop);
 button.addEventListener('click',event=>{
  if((!repeated||event.detail===0)&&valid())trade();
  repeated=false;
 });
 window.addEventListener('blur',stop);
 document.addEventListener('visibilitychange',stop);
 return ()=>{stop();window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);};
}
