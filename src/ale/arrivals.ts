import { owns, type Save } from './business.ts';
import { demand, market, trade } from './catalog.ts';

/** Decides when someone wants to buy. It has nothing to do with how many people walk by. */
export class Arrivals {
  private until: number;
  private rush = 0;
  private random: () => number;
  constructor(random: () => number, soon: number) { this.random = random; this.until = soon; }

  /** Seconds to the next interested customer. */
  interval(s: Save): number {
    const pace = trade[s.stage].demand;
    if (this.rush > 0) {
      // A rush is two or three people close together, always followed by a breather.
      return --this.rush ? demand.rushGap[0] + this.random() * demand.rushGap[1] : pace.longest;
    }
    const roll = this.random();
    if (s.time >= market.afternoon && roll < pace.rush) { this.rush = 2 + Number(this.random() < .4); return pace.shortest; }
    if (roll > 1 - demand.lull) return pace.longest * 1.25;
    const appeal = (1 - Math.min(.12, s.reputation * .004)) * (owns(s, 'signs') ? .85 : 1) *
      (s.time < market.afternoon ? 1.08 : s.time < market.evening ? 1 : .92);
    const wait = pace.shortest + this.random() * (pace.longest - pace.shortest);
    return Math.max(pace.shortest, wait * appeal);
  }

  /** At most one arrival per call, however much time has passed. */
  update(seconds: number, s: Save): boolean {
    this.until -= seconds;
    if (this.until > 0) return false;
    this.until = this.interval(s);
    return true;
  }
}
