import {races} from './races.js';
import {items} from '../data/content.js';
export const mod=n=>Math.floor((n-10)/2);
export const pb=l=>2+Math.floor((l-1)/4);
export function random(){return globalThis.crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;}
export const die=(n,r=random)=>{let value;if(r===random||r.secure){const limit=Math.floor(4294967296/n)*n;let x;do{x=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];}while(x>=limit);value=1+x%n;}else value=1+Math.floor(r()*n);r.record?.(n,value,r.label);return value;};
export function d20(rng, advantage=false, disadvantage=false) {
  const edge = advantage===disadvantage ? null : advantage ? 'advantage' : 'disadvantage';
  const dice = [die(20,rng)];
  if(edge) dice.push(die(20,rng));
  return {dice,edge,roll:edge==='advantage'?Math.max(...dice):Math.min(...dice)};
}
export const skills5={athletics:0,acrobatics:1,'sleight of hand':1,stealth:1,arcana:3,history:3,investigation:3,nature:3,religion:3,'animal handling':4,insight:4,medicine:4,perception:4,survival:4,deception:5,intimidation:5,performance:5,persuasion:5};
export const rules={Fighter:{hd:10,ac:18,ability:0,weapon:'Longsword',dice:8,saves:[0,2],skills:['athletics','intimidation']},Cleric:{hd:8,ac:18,ability:0,weapon:'Mace',dice:6,saves:[4,5],skills:['medicine','persuasion']},Rogue:{hd:8,ac:14,ability:1,weapon:'Rapier',dice:8,saves:[1,3],skills:['stealth','acrobatics','investigation','sleight of hand']},Ranger:{hd:10,ac:14,ability:1,weapon:'Longbow',dice:8,saves:[0,1],skills:['survival','perception','nature']},Wizard:{hd:6,ac:12,ability:3,weapon:'Fire Bolt',dice:10,saves:[3,4],skills:['investigation','arcana']}};
export const backgrounds={Soldier:['athletics','intimidation'],Acolyte:['insight','religion'],Criminal:['deception','stealth'],Sage:['arcana','history'],Outlander:['athletics','survival']};
export function equipmentProficient(hero, item) {
  if (!item) return true;
  if (item.slot==='weapon') {
    if (hero.type==='Fighter'||hero.type==='Ranger') return true;
    const family=item.id>=20 ? item.id : item.id%10;
    if(hero.type==='Wizard') return [1,3].includes(family);
    if(hero.type==='Cleric') return [1,3,20].includes(family);
    return [0,1,3,20,22,23].includes(family);
  }
  const kind=item.id===21 ? 'medium' : ['light','medium','light','heavy','none'][item.id%10-5];
  return kind==='none'||hero.type==='Fighter'||(kind==='light'&&hero.type!=='Wizard')||
    (kind==='medium'&&['Cleric','Ranger'].includes(hero.type));
}
export const shieldProficient = hero => ['Fighter','Cleric','Ranger'].includes(hero.type);
export function sheet(h){const r=rules[h.type],a=h.scores||[15,14,13,12,10,8],m=a.map(mod),p=pb(h.level),max=Math.max(1,r.hd+m[2]+(h.level-1)*Math.max(1,Math.floor(r.hd/2)+1+m[2]));const unarmed=h.unequipped?.weapon&&h.gear?.weapon==null;const w=items[h.gear?.weapon], armor=items[h.gear?.armor], weapons=[['Longsword',8,0,5],['Quarterstaff',6,0,5],['Longbow',8,1,150],['Dagger',4,m[1]>m[0]?1:0,5],['Warhammer',8,0,5]], eq=w?({20:["Mace",6,0,5],22:["Rapier",8,m[1]>m[0]?1:0,5],23:["Shortsword",6,m[1]>m[0]?1:0,5]}[w.id]||weapons[w.id%10]):null, ability=unarmed?0:eq?eq[2]:h.type==='Rogue'&&m[0]>m[1]?0:r.ability, magic=w?.id>=10&&w.id<20?1:0;const armorUntrained=!equipmentProficient(h,armor)||(h.shield&&!shieldProficient(h));const ac=h.unequipped?.armor?10+m[1]:armor?.id===21?14+Math.min(2,m[1]):armor?[11+m[1],13+Math.min(2,m[1]),11+m[1],16,10+m[1]][armor.id%10-5]+(armor.id>=10?1:0):null;return {...r,a,m,p,armorUntrained,max:max+(races[h.species]?.hp||0)*h.level,speed:(races[h.species]||races.Human).speed,weapon:unarmed?'Unarmed strike':eq?eq[0]:r.weapon,dice:unarmed?0:eq?eq[1]:r.dice,range:unarmed?5:eq?eq[3]:h.type==='Ranger'?150:h.type==='Wizard'?120:5,ac:(h.shield?2:0)+(ac??(h.type==='Wizard'?10+m[1]:h.type==='Rogue'?11+m[1]:h.type==='Ranger'?14+Math.min(2,m[1]):r.ac)),attack:m[ability]+(equipmentProficient(h,w)?p:0)+magic,damage:unarmed?1+m[0]:!eq&&h.type==='Wizard'?0:m[ability]+magic,trained:h.trained||r.skills};}
export function skillBonus(h,k){k=k==='lockpicking'?'sleight of hand':k;const s=sheet(h);return (s.m[skills5[k]]||0)+(s.trained.includes(k)?s.p:0);}

export const xpThresholds=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
export const hpOf=h=>h.hpActual??Math.ceil(h.hp*sheet(h).max/100);
export function setHP(h,n){h.hpActual=Math.max(0,Math.min(sheet(h).max,n));h.hp=h.hpActual?Math.ceil(h.hpActual/sheet(h).max*100):0;}
