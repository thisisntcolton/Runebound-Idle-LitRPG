const KEY='orc-combat-shake';
const REDUCED_KEY='orc-combat-reduced-effects';
let shake=true,reduced=false;
try{
 shake=localStorage.getItem(KEY)!=='off';
 reduced=localStorage.getItem(REDUCED_KEY)==='on';
}catch{}
export const reducedMotion=()=>reduced||matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Camera shake is off when either the player or the device asks for less movement. */
export const screenShake=()=>shake&&!reducedMotion();
export function installCombatPreferences(){
 const tools=document.querySelector('.orc-tools');
 if(!tools)return;
 const checkbox=(id:string,title:string,checked:boolean,onChange:(value:boolean)=>void)=>{
  const label=document.createElement('label'),box=document.createElement('input');
  box.type='checkbox';box.id=id;box.checked=checked;
  box.onchange=()=>{onChange(box.checked);try{localStorage.setItem(id,box.checked?'on':'off');}catch{}};
  label.append(box,' '+title);tools.append(label);
 };
 checkbox(KEY,'Screen shake in combat',shake,value=>{shake=value;});
 checkbox(REDUCED_KEY,'Reduce combat effects',reduced,value=>{reduced=value;});
}
