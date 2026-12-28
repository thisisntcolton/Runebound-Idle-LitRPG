const KEY='orc-combat-shake';
let shake=true;
try{shake=localStorage.getItem(KEY)!=='off';}catch{}
export const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Camera shake is off when either the player or the device asks for less movement. */
export const screenShake=()=>shake&&!reducedMotion();
export function installCombatPreferences(){
 const label=document.createElement('label'),box=document.createElement('input');
 box.type='checkbox';box.id='orc-combat-shake';box.checked=shake;
 box.onchange=()=>{shake=box.checked;try{localStorage.setItem(KEY,shake?'on':'off');}catch{}};
 label.append(box,' Screen shake in combat');
 document.querySelector('.orc-tools')?.append(label);
}
