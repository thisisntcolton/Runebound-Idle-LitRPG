// Prints pacing and profit measurements from simulated play: node tools/ale-pacing.mjs [seeds] [--json]
//
// Days are counted when the business closes its books, never by the clock. Ten days means ten payrolls: stopping at
// "1800 seconds" used to run a few steps into day 11 and charge one wage too many in ten.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { play, reconcile, days } from '../test/ale-player.mjs';
import { fresh, operatingProfit, skillLevel } from '../src/ale/business.ts';
import { jobs, trade } from '../src/ale/catalog.ts';

const sorted = list => list.filter(Number.isFinite).sort((a, b) => a - b);
const round = (n, places = 1) => Number.isFinite(n) ? +n.toFixed(places) : null;
const median = list => { const s = sorted(list); return s.length ? s[s.length >> 1] : NaN; };
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const range = list => { const s = sorted(list); return s.length ? round(s[0]) + '-' + round(s.at(-1)) : null; };
const books = (runs, start) => { for (const run of runs) if (Object.values(reconcile(run.save, start)).some(Boolean)) throw new Error('Books do not reconcile'); };

/** From an empty roadside to the last establishment that can be built. */
const journeys = {
  'ale only': { food: false }, 'with food': {}, 'bartender first': { hire: true }, 'no upgrades': { build: [] },
  'every upgrade': { build: ['counter', 'mugs', 'storage', 'signs', 'seating', 'efficiency', 'awning'] }, 'slow owner (4 s)': { reaction: 4 },
};
function journey(options, seeds) {
  const runs = seeds.map(seed => play({ seed, seconds: 5400, until: shop => shop.save.stage === 'tiki', ...options }));
  books(runs);
  const minutes = key => runs.map(r => r.log.at[key] / 60);
  return { reached: runs.filter(r => r.save.stage === 'tiki').length + '/' + runs.length, firstSaleSec: round(median(runs.map(r => r.log.at.sale))), firstUpgradeSec: round(median(runs.map(r => r.log.at.upgrade))),
    hiredMin: round(median(minutes('hired'))), tikiMin: round(median(minutes('tiki'))), tikiRange: range(minutes('tiki')), pressesPerMinute: round(mean(runs.map(r => r.log.presses / r.seconds * 60))),
    pressesPerOrder: round(mean(runs.map(r => r.log.presses / r.save.lifetime.served)), 2), served: round(mean(runs.map(r => r.save.lifetime.served))), missed: round(mean(runs.map(r => r.save.lifetime.missed))) };
}
/** Ten complete business days from the same established save. */
const DAYS = 10;
const presence = { 'always there': () => true, 'half there': now => now % 60 < 30, 'mostly away': now => now % 180 < 20 || now % 180 > 150 };
function steady(stage, attend, staffed, seeds) {
  const start = { gold: 60, stock: 1500 };
  const runs = seeds.map(seed => { const s = fresh(); Object.assign(s, { stage, gold: start.gold, reputation: 30, tutorial: 6, upgrades: ['counter', 'mugs'] }); s.lifetime.served = 20;
    if (staffed) s.staff.push({ job: 'bartender', rota: true, paidDay: 0 });
    return play({ seed, save: s, build: [], stage: false, seconds: Infinity, until: days(DAYS), attend: presence[attend] }); });
  books(runs, start);
  for (const run of runs) if (staffed && run.save.lifetime.wages > DAYS * jobs.bartender.wage * 100) throw new Error('More wages than days');
  const day = f => round(mean(runs.map(r => f(r.save.lifetime))) / DAYS);
  return { revenue: day(l => l.revenue / 100), goods: day(l => l.goods / 100), wages: day(l => l.wages / 100), profit: day(l => operatingProfit(l) / 100), served: day(l => l.served - 20), missed: day(l => l.missed), short: day(l => l.short), presses: round(mean(runs.map(r => r.log.presses)) / DAYS) };
}

/** Buying against brewing at the Tiki Bar, from a new game: the first hours, then ten established days. */
const beers = { 'buys everything': [], 'brews pale': ['pale'], 'brews pale and amber': ['pale', 'amber'] };
function brewing(beer, staffed, level, seeds) {
  if (level) {
    const start = { gold: 60, stock: 1500 };
    const runs = seeds.map(seed => { const s = fresh(); Object.assign(s, { stage: 'tiki', gold: 60, reputation: 40, tutorial: 6, upgrades: ['counter', 'mugs', ...(beers[beer].length ? ['brewery'] : [])] }); s.lifetime.served = 20;
      s.xp.Brewing = (level - 1) * 35;
      if (staffed) s.staff.push({ job: 'bartender', rota: true, paidDay: 0 });
      return play({ seed, save: s, build: [], stage: false, brew: beers[beer], seconds: Infinity, until: days(DAYS), attend: staffed ? presence['half there'] : undefined }); });
    books(runs, start);
    const day = f => round(mean(runs.map(r => f(r.save.lifetime))) / DAYS);
    return { revenue: day(l => l.revenue / 100), goods: day(l => l.goods / 100), profit: day(l => operatingProfit(l) / 100), served: day(l => l.served - 20), brewed: day(l => l.brewed), short: day(l => l.short), pressesPerMinute: round(mean(runs.map(r => r.log.presses / r.seconds * 60))) };
  }
  const runs = seeds.map(seed => play({ seed, brew: beers[beer], hire: staffed, seconds: Infinity, until: days(20) }));
  books(runs);
  const minutes = key => round(median(runs.map(r => r.log.at[key] / 60)));
  return { tikiMin: minutes('tiki'), stationMin: minutes('brewery'), firstBatchMin: minutes('batch'), firstBatchPaidMin: minutes('batchPaid'), batches: round(mean(runs.map(r => r.log.batches))),
    level: round(mean(runs.map(r => skillLevel(r.save, 'Brewing')))), profit20days: round(mean(runs.map(r => operatingProfit(r.save.lifetime) / 100)), 0), afterInvesting: round(mean(runs.map(r => (operatingProfit(r.save.lifetime) - r.save.lifetime.capital) / 100)), 0) };
}

const jobsToRun = [...Object.keys(beers).flatMap(beer => [[beer, false, 0], [beer, true, 0], ...(beer === 'buys everything' ? [4] : [4, 8]).flatMap(level => [[beer, false, level], [beer, true, level]])].map(rest => ['brew', ...rest])),
  ...Object.keys(journeys).map(name => ['journey', name]),
  ...Object.keys(trade).flatMap(stage => Object.keys(presence).flatMap(attend => [false, true].map(staffed => ['steady', stage, attend, staffed])))];
const run = ([kind, a, b, c], seeds) => kind === 'journey' ? journey(journeys[a], seeds) : kind === 'brew' ? brewing(a, b, c, seeds) : steady(a, b, c, seeds);

if (!isMainThread) { for (const i of workerData.mine) parentPort.postMessage([i, run(jobsToRun[i], workerData.seeds)]); }
else {
  const count = Number(process.argv.find(a => /^\d+$/.test(a)) ?? 40), seeds = Array.from({ length: count }, (_, i) => 101 + i * 7919), results = [], threads = 4;
  await Promise.all(Array.from({ length: threads }, (_, t) => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: { seeds, mine: jobsToRun.map((_, i) => i).filter(i => i % threads === t) } })
    .on('message', ([i, value]) => { results[i] = value; }).on('error', fail).on('exit', done))));
  const rows = Object.fromEntries(jobsToRun.map(([kind, a, b, c], i) => [kind === 'journey' ? 'Stand to Tiki Bar, ' + a : kind === 'brew' ? a + (b ? ' + bartender' : '') + (c ? ', Brewing ' + c : ', new game, 20 days') : a + ', ' + b + (c ? ' + bartender' : ''), results[i]]));
  if (process.argv.includes('--json')) console.log(JSON.stringify({ seeds: count, days: DAYS, rows }, null, 1));
  else { console.log(count + ' seeds each; steady rows are gold a day over ' + DAYS + ' completed days'); for (const [name, value] of Object.entries(rows)) console.log(name.padEnd(48), JSON.stringify(value)); }
}
