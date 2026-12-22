import test from 'node:test';
import assert from 'node:assert/strict';
import { DuelV3 } from '../src/godspit/duel-v3.ts';
import { ARENA_RADIUS, MIN_GAP, distance } from '../src/godspit/duel-v2.ts';
import { fresh, begin, beginStrategic, prepareSave, settle, decode } from '../src/godspit/progression.ts';
import { resumeDuel } from '../src/godspit/versioned-duel.ts';
import { rivalIds, rivalOffer } from '../src/godspit/rivals.ts';
import { weapons, stances, restoreLoadout } from '../src/godspit/strategy.ts';
import { fighter, sweep } from './godspit-balance.mjs';

test('v3 replays deterministically with detached tactical and frame data', () => {
  const pending = beginStrategic(fresh(), 'sentinel').pending;
  const uninterrupted = resumeDuel(pending);
  const loaded = resumeDuel(JSON.parse(JSON.stringify(pending)));
  for (let tick = 0; tick < 35; tick++) {
    const snapshot = uninterrupted.step();
    assert.deepEqual(snapshot, loaded.step());
    snapshot.player.kit.tactics.aggression = -1;
    snapshot.events.length = 0;
  }
  assert.deepEqual(uninterrupted.run(), loaded.run());
});

test('all melee profiles stay within geometry, facing, stamina and windup bounds', () => {
  const ids = Object.keys(weapons), styles = Object.keys(stances);
  const kinds = new Set();
  for (let n = 0; n < 180; n++) {
    const a = fighter({weaponId:ids[n%6],stance:styles[n%4],level:1+n%15});
    const b = fighter({weaponId:ids[(n+Math.floor(n/6)+1)%6],armorId:n%2?'light':'heavy',level:1+n%21});
    const duel = new DuelV3(a,b,n*5479), active = {};
    let last = duel.snapshot();
    for (let i=0;i<600;i++){
      const frame=duel.step();
      assert.ok(distance(frame.player,frame.enemy)>=MIN_GAP-.001);
      for(const side of ['player','enemy']){
        const f=frame[side];
        assert.ok(f.energy>=0 && f.energy<=100);
        assert.ok(f.hp>=0 && f.hp<=f.maxHp);
        assert.ok(Math.hypot(f.x,f.z)<=ARENA_RADIUS+.001);
        assert.ok(Math.abs(f.heading-last[side].heading)<=.390001);
      }
      for(const event of frame.events){
        kinds.add(event.kind);
        if(['attack','skill','critical'].includes(event.kind)){
          assert.equal(active[event.side]?.impactTick,frame.tick);
          assert.ok(distance(frame.player,frame.enemy)<=active[event.side].range+.001);
        }
        if(event.kind==='windup')active[event.side]=frame[event.side].action;
      }
      last=frame;
      if(frame.outcome)break;
    }
    assert.ok(last.outcome);
    assert.equal(last.stats.player.damageDealt,last.enemy.maxHp-last.enemy.hp);
    assert.equal(last.stats.enemy.damageDealt,last.player.maxHp-last.player.hp);
    assert.deepEqual(duel.step(),last);
  }
  for (const kind of ['windup','attack','skill','critical','block','dodge','parry','stagger','finish'])
    assert.ok(kinds.has(kind),kind);
});

test('stances and armor measurably affect choice, ability policy and stamina', () => {
  const a=sweep(fighter({stance:'aggressive'}),fighter({stance:'defensive'}));
  assert.ok(a.heavy>a.enemyHeavy);
  assert.ok(a.defense<a.enemyDefense);
  const b=sweep(fighter({stance:'defensive'}),fighter({stance:'counter'}));
  assert.equal(b.counters,0);
  assert.ok(b.enemyCounters>2 && b.enemyParries>b.parries);
  const c=sweep(fighter({armorId:'light'}),fighter({armorId:'heavy'}));
  assert.ok(c.stamina<c.enemyStamina);
  const d=sweep(fighter({conservation:.95}),fighter({conservation:.05}));
  assert.ok(d.heavy<d.enemyHeavy);
  const hold=fighter({stance:'aggressive'});
  hold.kit.tactics.ability='hold';
  const end=new DuelV3(hold,fighter(),85).run();
  assert.equal(end.stats.player.skills,0);
});

test('preparation can overcome a level disadvantage without a universally winning weapon', () => {
  const underdog=sweep(fighter({weaponId:'greatsword',level:4,stance:'counter'}),
    fighter({weaponId:'daggers',armorId:'light',level:6}));
  assert.ok(underdog.wins>48);
  const ids=Object.keys(weapons);
  for(const weaponId of ids){
    assert.ok(ids.some(opponent=>opponent!==weaponId && (() => {
      const result=sweep(fighter({weaponId}),fighter({weaponId:opponent}),64);
      return result.losses>=result.wins;
    })()),weaponId+' wins every matchup');
  }
});

test('legacy saves keep their progress, and v3 freezes loadout and pays exactly once', () => {
  const old=fresh('knight');
  Object.assign(old,{xp:17,gold:84,wins:1,losses:2,nextMatch:4});
  old.champion.weapon=4;
  const migrated=prepareSave(decode(JSON.stringify(old)));
  assert.deepEqual(migrated.champion,old.champion);
  assert.equal(migrated.existenceTier,'mortal');
  assert.equal(migrated.gold,84);
  assert.equal(migrated.kit.weaponId,'sword');
  assert.equal(begin(old).pending.engineVersion,2);
  const next=beginStrategic(migrated,'elite');
  migrated.kit.weaponId='axe';
  assert.equal(next.pending.player.kit.weaponId,'sword');
  const restored=decode(JSON.stringify(next));
  assert.deepEqual(restored.pending,next.pending);
  const result=resumeDuel(restored.pending).run();
  assert.equal(settle(restored,restored.pending.seed+1,result.outcome,result),restored);
  assert.equal(settle(restored,restored.pending.seed,result.outcome),restored);
  const paid=settle(restored,restored.pending.seed,result.outcome,result);
  assert.equal(paid.gold,old.gold+restored.pending.rewards[result.outcome].gold);
  assert.equal(paid.pending,null);
  assert.deepEqual(decode(JSON.stringify(paid)).report.stats,result.stats);
  assert.equal(settle(paid,restored.pending.seed,result.outcome,result),paid);
  restored.pending.player.kit.weaponId='bow';
  assert.equal(decode(JSON.stringify(restored)),null);
});

test('opponent, reward and save bounds reject unavailable or invalid settings', () => {
  const freshSave=fresh();
  assert.equal(beginStrategic(freshSave,'elite'),freshSave);
  assert.equal(beginStrategic(freshSave,'invalid'),freshSave);
  assert.equal(rivalIds.filter(id=>rivalOffer(id,freshSave).available).length,3);
  const veteran={...freshSave,champion:{...freshSave.champion,level:30}};
  assert.equal(rivalOffer('practice',veteran).rewards.player.gold,0);
  const normalized=restoreLoadout(freshSave.champion,{
    weaponId:'corrupt',tactics:{stance:'counter',defense:4,conservation:-3,aggression:'1',ability:'bad'},
  });
  assert.equal(normalized.weaponId,'axe');
  assert.equal(normalized.tactics.stance,'counter');
  assert.equal(normalized.tactics.defense,1);
  assert.equal(normalized.tactics.conservation,0);
  assert.equal(normalized.tactics.ability,'opportunity');
});
