import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, transact, advance, net, inventoryValue, eligibility, beerCapacity, mugCapacity,
  queueCapacity, pourTime, patience, price } from '../src/ale/business.ts';
import { market, stages, upgrades, SAVE_KEY } from '../src/ale/catalog.ts';
import { Traffic, drinkingSpots } from '../src/ale/traffic.ts';
import { BusinessStore, decode } from '../src/ale/save.ts';
import { blocked, collision, supplier, counter } from '../src/ale/layout.ts';

test('starter inventory, fulfilled order, receivable and one-time collection reconcile', () => {
  let s = fresh();
  assert.equal(s.gold, 25);
  assert.equal(inventoryValue(s), 1500);
  for (const type of ['approach', 'pour', 'pour']) s = transact(s, {type});
  assert.equal(s.beer, 18);
  assert.equal(s.mugs.length, 2);
  assert.equal(inventoryValue(s), 1500);
  assert.equal(transact(s, {type:'pour'}), s);
  const command = {type:'serve',order:{id:1,quantity:2,satisfaction:.8,tips:true}};
  s = transact(s, command);
  assert.equal(transact(s, command), s);
  assert.equal(s.till, 5);
  assert.equal(s.gold, 25);
  assert.equal(inventoryValue(s), 1350);
  assert.deepEqual(s.today, {revenue:500,goods:150,expenses:0,served:1});
  assert.equal(net(s.today), 350);
  s = transact(s, {type:'collect'});
  assert.equal(s.gold, 30);
  assert.equal(transact(s, {type:'collect'}), s);
  s = transact(s, {type:'buy'});
  assert.equal(s.gold, 15);
  assert.equal(s.beer, 38);
  assert.equal(s.tutorial, 5);
  assert.equal(net(s.today), 350);
  assert.equal(transact(s, {type:'buy'}), s);
});

test('every upgrade has a distinct effect, stage is gated, and capital expenses recorded once', () => {
  const start = fresh();
  assert.ok(eligibility(start,'tiki'));
  let s = {...start, gold:350, reputation:20};
  s = transact(s, {type:'upgrade',id:'storage'});
  assert.equal(beerCapacity(s),60);
  s = transact(s, {type:'upgrade',id:'counter'});
  assert.equal(queueCapacity(s),3);
  s = transact(s, {type:'upgrade',id:'mugs'});
  assert.equal(mugCapacity(s),4);
  s = transact(s, {type:'upgrade',id:'seating'});
  assert.equal(patience(s),8);
  s = transact(s, {type:'upgrade',id:'efficiency'});
  assert.ok(pourTime(s)<pourTime(start));
  s = transact(s, {type:'upgrade',id:'awning'});
  s = transact(s, {type:'upgrade',id:'signs'});
  assert.equal(transact(s,{type:'upgrade',id:'signs'}),s);
  assert.equal(s.upgrades.length,Object.keys(upgrades).length);
  s = transact(s,{type:'tiki'});
  assert.equal(s.stage,'tiki');
  assert.equal(price(s),3);
  assert.equal(mugCapacity(s),6);
  assert.equal(beerCapacity(s),80);
  assert.equal(queueCapacity(s),4);
  assert.equal(transact(s,{type:'tiki'}),s);
  assert.deepEqual(stages.filter(item=>item.playable).map(item=>item.id),['stand','tiki']);
  assert.equal(s.today.expenses,(350-s.gold)*100);
  assert.equal(s.lifetime.expenses,s.today.expenses);
});

test('emergency recovery is bounded; no inventory can go negative', () => {
  let s = {...fresh(),gold:0,beer:0,beerValue:0};
  assert.equal(transact(s,{type:'pour'}),s);
  s = transact(s,{type:'buy'});
  assert.equal(s.beer,3);
  assert.equal(inventoryValue(s),0);
  assert.equal(transact(s,{type:'buy'}),s);
  s = transact(s,{type:'pour'});
  const order={id:1,quantity:2,satisfaction:1,tips:true};
  assert.equal(transact(s,{type:'serve',order}),s);
  const closed={...s,time:market.closing};
  assert.equal(transact(closed,{type:'serve',order:{...order,quantity:1}}),closed);
});

test('time rollover takes true active seconds, archives bounded history, and preserves lifetime and till', () => {
  const s=fresh();
  s.time=179.8;s.till=9;s.today.revenue=900;s.lifetime.revenue=900;
  assert.equal(advance(s,0),false);
  assert.equal(advance(s,.21),true);
  assert.equal(s.history[0].day,1);
  assert.equal(s.history[0].revenue,900);
  assert.equal(s.today.revenue,0);
  assert.equal(s.lifetime.revenue,900);
  assert.equal(s.till,9);
  for(let i=0;i<20;i++){s.time=179.9;advance(s,.2);}
  assert.equal(s.history.length,14);
});

test('traffic, queue and patience stay bounded and customers leave instead of getting stuck', () => {
  let seed=117;
  const traffic = new Traffic(0,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32));
  const s=fresh(), designs=new Set();
  let served=0, abandoned=0, last=0;
  const angry=new Set();
  for(let frame=0;frame<24000;frame++){
    traffic.update(.05,s);
    assert.ok(traffic.waiting<=queueCapacity(s));
    assert.ok(traffic.travelers<=11);
    assert.ok(traffic.guests.length<=11+drinkingSpots(s).length);
    for (const guest of traffic.guests) {
      designs.add(guest.kind);
      if(guest.reaction==='angry')angry.add(guest.key);
      assert.ok(Number.isFinite(guest.point.x)&&Number.isFinite(guest.point.y));
    }
    const order=traffic.order();
    if(order && frame%1200<500){
      assert.ok(order.id>last);
      last=order.id;
      traffic.complete(order.id);
      assert.notEqual(traffic.order()?.id,order.id);
      served++;
    }
    abandoned=angry.size;
  }
  assert.equal(designs.size,7);
  assert.ok(served>80 && abandoned>1,JSON.stringify({served,abandoned}));
  s.open=false;
  for(let i=0;i<1200;i++)traffic.update(.05,s);
  assert.equal(traffic.waiting,0);
  assert.equal(traffic.order(),undefined);
});

test('advertising increases visits and an awning improves reputation on good service', () => {
  const sample = (advertised) => {
    let seed = 505, serves = 0;
    const t = new Traffic(0, () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2**32);
    const s = { ...fresh(), upgrades: advertised ? ['signs'] : [] };
    for (let i=0;i<10000;i++) {
      t.update(.05,s);
      const order=t.order();
      if(order){t.complete(order.id);serves++;}
    }
    return serves;
  };
  assert.ok(sample(true) > sample(false));
  const ready=transact(fresh(),{type:'pour'});
  const sale={type:'serve',order:{id:1,quantity:1,satisfaction:.55,tips:false}};
  assert.equal(transact({...ready,upgrades:['awning']},sale).reputation,transact(ready,sale).reputation+1);
});

test('save isolation, corruption handling, persistence, and stale-tab detection', () => {
  const bag = new Map([['orc-village-v1','protected']]);
  const storage={getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,v),removeItem:k=>bag.delete(k)};
  const one=new BusinessStore(storage), two=new BusinessStore(storage);
  assert.equal(one.load(),null);
  assert.equal(two.load(),null);
  const s={...fresh(),intro:true,till:2};
  assert.equal(one.write(s),true);
  assert.equal(two.write(s),false);
  assert.equal(two.status,'conflict');
  assert.equal(decode(bag.get(SAVE_KEY)).till,2);
  assert.equal(two.reset(),false);
  storage.setItem(SAVE_KEY,'damaged');
  const broken=new BusinessStore(storage);
  assert.equal(broken.load(),null);
  assert.equal(broken.write(s),false);
  assert.equal(bag.get(SAVE_KEY),'damaged');
  assert.equal(broken.reset(),true);
  assert.equal(bag.get('orc-village-v1'),'protected');
});

test('runtime manifest references real PNGs and keeps both service zones clear',async()=>{
  const manifest=JSON.parse(await readFile('src/ale/assets.json','utf8'));
  for(const art of Object.values(manifest)){
    const data=await readFile('public/assets/ale-to-empire/'+art.file);
    assert.equal(data.readUInt32BE(16),art.width);
    assert.equal(data.readUInt32BE(20),art.height);
  }
  const walls=collision({...fresh(),stage:'tiki',upgrades:Object.keys(upgrades)});
  assert.ok(!blocked(counter,walls));
  assert.ok(!blocked(supplier,walls));
});
