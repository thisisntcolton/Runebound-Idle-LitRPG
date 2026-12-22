import { DuelV3 } from '../src/godspit/duel-v3.ts';
import { fresh } from '../src/godspit/progression.ts';
import { weapons, stances, tacticsFor } from '../src/godspit/strategy.ts';

export function fighter({weaponId='sword', armorId='medium', stance='balanced', level=5, conservation, ...overrides}={}) {
  const tactics = tacticsFor(stance);
  if (conservation !== undefined) tactics.conservation = conservation;
  return { ...fresh('knight').champion, level, ...overrides, kit: { weaponId, armorId, tactics } };
}

export function sweep(a,b,iterations=96) {
  const results={wins:0,losses:0,draws:0,seconds:0,damage:0,received:0,stamina:0,enemyStamina:0,
    defense:0,enemyDefense:0,heavy:0,enemyHeavy:0,counters:0,enemyCounters:0,parries:0,enemyParries:0,timeCaps:0};
  for (let i=0;i<iterations;i++){
    const seed=Math.imul(i+149,2654435761)>>>0;
    const mirrored=i%2===1;
    const end=new DuelV3(mirrored?b:a,mirrored?a:b,seed).run();
    const side=mirrored?'enemy':'player', other=mirrored?'player':'enemy';
    results[end.outcome==='draw'?'draws':end.outcome===side?'wins':'losses']++;
    const p=end.stats[side],e=end.stats[other];
    results.seconds+=end.tick/10;results.damage+=p.damageDealt;results.received+=p.damageReceived;
    results.stamina+=p.staminaSpent;results.enemyStamina+=e.staminaSpent;
    results.defense+=p.damagePrevented;results.enemyDefense+=e.damagePrevented;
    results.heavy+=p.heavyAttacks;results.enemyHeavy+=e.heavyAttacks;
    results.counters+=p.counters;results.enemyCounters+=e.counters;
    results.parries+=p.parries;results.enemyParries+=e.parries;
    results.timeCaps+=Number(end.tick===600);
  }
  for (const key of ['seconds','damage','received','stamina','enemyStamina','defense','enemyDefense','heavy','enemyHeavy','counters','enemyCounters','parries','enemyParries']){
    results[key]=Math.round(results[key]/iterations*100)/100;
  }
  return results;
}

const f=fighter;
const configs=[
  ['aggressive vs defensive',f({stance:'aggressive'}),f({stance:'defensive'})],
  ['defensive vs counter',f({stance:'defensive'}),f({stance:'counter'})],
  ['daggers vs greatsword',f({weaponId:'daggers'}),f({weaponId:'greatsword'})],
  ['light vs heavy armor',f({armorId:'light'}),f({armorId:'heavy'})],
  ['spear vs daggers',f({weaponId:'spear',stance:'defensive'}),f({weaponId:'daggers',stance:'aggressive'})],
  ['conservation 95% vs 5%',f({conservation:.95}),f({conservation:.05})],
  ['hammer vs armored sword',f({weaponId:'hammer'}),f({armorId:'heavy'})],
  ['hammer vs light daggers',f({weaponId:'hammer'}),f({weaponId:'daggers',armorId:'light'})],
  ['level 4 greatsword vs level 6 dagger',f({weaponId:'greatsword',level:4,stance:'counter'}),f({weaponId:'daggers',armorId:'light',level:6,stance:'balanced'})],
];
if (process.argv[1]?.endsWith('godspit-balance.mjs')) {
  for (const [label,a,b] of configs) console.log(label,JSON.stringify(sweep(a,b)));
  const ids=Object.keys(weapons), tally=Object.fromEntries(ids.map(id=>[id,{wins:0,fights:0,matchupWins:0}]));
  for(let x=0;x<ids.length;x++)for(let y=x+1;y<ids.length;y++){
    const a=ids[x],b=ids[y],r=sweep(f({weaponId:a}),f({weaponId:b}));
    tally[a].wins+=r.wins;tally[b].wins+=r.losses;
    tally[a].fights+=96;tally[b].fights+=96;
    if(r.wins>r.losses)tally[a].matchupWins++;
    if(r.losses>r.wins)tally[b].matchupWins++;
    console.log(a+' vs '+b, r.wins, r.losses, r.draws);
  }
  console.log('weapon round robin',JSON.stringify(tally));
  const styles=Object.keys(stances);
  for(let x=0;x<styles.length;x++)for(let y=x+1;y<styles.length;y++){
    const a=styles[x],b=styles[y],total={wins:0,losses:0,draws:0,matchupsLed:0};
    for(const weaponId of ids){
      const r=sweep(f({stance:a,weaponId}),f({stance:b,weaponId}),48);
      total.wins+=r.wins;total.losses+=r.losses;total.draws+=r.draws;
      total.matchupsLed+=Number(r.wins>r.losses);
    }
    console.log(a+' vs '+b+' stance round robin',JSON.stringify(total));
  }
}
