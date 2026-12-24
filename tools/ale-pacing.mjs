// Prints pacing and profit measurements from simulated play: node tools/ale-pacing.mjs [seeds]
import { play, reconcile } from '../test/ale-player.mjs';
import { fresh, operatingProfit } from '../src/ale/business.ts';
const count = Number(process.argv[2] ?? 40), seeds = Array.from({ length: count }, (_, i) => 101 + i * 7919);
const median = list => { const s = list.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? +s[s.length >> 1].toFixed(1) : null; };
const mean = list => +(list.reduce((a, b) => a + b, 0) / list.length).toFixed(2);
const gaps = log => log.arrivals.slice(1).map((t, i) => t - log.arrivals[i]);

const journey = (name, options) => {
  const runs = seeds.map(seed => play({ seed, seconds: 5400, until: shop => shop.save.stage === 'tiki', ...options }));
  for (const run of runs) if (Object.values(reconcile(run.save)).some(Boolean)) throw new Error('Books do not reconcile');
  const reached = runs.filter(run => run.save.stage === 'tiki');
  console.log(name, JSON.stringify({ reached: reached.length + '/' + runs.length, firstSaleSec: median(runs.map(r => r.log.at.sale)), firstRestockSec: mean(runs.map(r => r.log.at.restock ?? NaN)), firstUpgradeSec: median(runs.map(r => r.log.at.upgrade)),
    hiredMin: median(runs.map(r => r.log.at.hired / 60)), tikiMin: median(reached.map(r => r.log.at.tiki / 60)), tikiMinRange: [Math.min(...reached.map(r => r.log.at.tiki / 60)).toFixed(1), Math.max(...reached.map(r => r.log.at.tiki / 60)).toFixed(1)],
    days: mean(reached.map(r => r.save.day)), pressesPerOrder: mean(runs.map(r => r.log.presses / r.save.lifetime.served)), byBartender: mean(runs.map(r => r.log.served.bartender ?? 0)), pressesPerMinute: mean(runs.map(r => r.log.presses / r.seconds * 60)),
    medianGap: median(runs.flatMap(r => gaps(r.log))), maxQueue: Math.max(...runs.map(r => r.log.queue)), served: mean(runs.map(r => r.save.lifetime.served)), missed: mean(runs.map(r => r.save.lifetime.missed)), trips: mean(runs.map(r => r.log.trips)) }));
};
journey('stand to Tiki Bar, ale only  ', { food: false });
journey('stand to Tiki Bar, with food ', {});
journey('stand to Tiki Bar, bartender ', { hire: true });

/** Ten steady days from the same established save. */
const steady = (name, at, options) => {
  const base = () => ({ ...fresh(), stage: at, gold: 60, reputation: 30, tutorial: 6, upgrades: ['counter', 'mugs'], lifetime: { ...fresh().lifetime, served: 20 } });
  const staffed = options.staffed, runs = seeds.map(seed => play({ seed, seconds: 1800, build: [], stage: false, ...options,
    save: { ...base(), staff: staffed ? [{ job: 'bartender', rota: true, paidDay: 0 }] : [], upgrades: [...base().upgrades], xp: { ...fresh().xp } } }));
  const l = runs.map(r => r.save.lifetime), day = f => mean(l.map(f)) / 10;
  console.log(name, JSON.stringify({ revenue: day(x => x.revenue / 100).toFixed(1), goods: day(x => x.goods / 100).toFixed(1), wages: day(x => x.wages / 100).toFixed(1), profit: day(x => operatingProfit(x) / 100).toFixed(1),
    served: day(x => x.served - 20).toFixed(1), missed: day(x => x.missed).toFixed(1), short: day(x => x.short).toFixed(1), presses: (mean(runs.map(r => r.log.presses)) / 10).toFixed(1) }));
};
const often = now => now % 60 < 30, away = now => now % 180 < 20 || now % 180 > 150;
for (const stage of ['stand', 'tiki']) {
  steady(stage + ' per day, owner always there            ', stage, {});
  steady(stage + ' per day, owner there + bartender       ', stage, { staffed: true });
  steady(stage + ' per day, owner half there              ', stage, { attend: often });
  steady(stage + ' per day, owner half there + bartender  ', stage, { attend: often, staffed: true });
  steady(stage + ' per day, owner mostly away             ', stage, { attend: away });
  steady(stage + ' per day, owner mostly away + bartender ', stage, { attend: away, staffed: true });
}
