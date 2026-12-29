import { characters, characterId, merchant, type Clip } from './art/registry.ts';
import { drinkIds, customers, foodIds, productIds, type ProductId } from './catalog.ts';
import type { Lines, Point } from './business.ts';
import { facingFor, type Facing } from './facing.ts';
import type { Bartender } from './staff.ts';
import { service, type Guest } from './traffic.ts';

export type Pose = { clip: string; frame: number };

/** Frame at a given time. `fit` stretches a one-shot clip to the real duration of its action. */
export function frameAt(clip: Clip, elapsedMs: number, fit?: number) {
  const natural = clip.durations.reduce((sum, ms) => sum + ms, 0);
  let time = Math.max(0, elapsedMs) * (fit ? natural / fit : 1);
  if (clip.loop) time %= natural;
  for (const [index, duration] of clip.durations.entries()) {
    if (time < duration) return clip.frames[index]!;
    time -= duration;
  }
  return clip.frames[clip.frames.length - 1]!;
}
const length = (clip: Clip) => clip.durations.reduce((sum, ms) => sum + ms, 0);

/** Ground covered per second of the drawn walk cycle, matched to the length of the drawn steps so feet do not slide. */
const pace = { merchant: 104, customer: 80 };

/** Milliseconds at rest behind the counter before he turns back to his customers. */
const greetAfter = 350;

export type MerchantInput = {
  seconds: number; moved: Point; pour?: { elapsed: number; duration: number }; toTap: Point; greet: boolean; still: boolean;
};
/** Presentation only. It observes gameplay and never reports anything back to it. */
export class MerchantAnimator {
  facing: Facing = 'east';
  private stride = 0;
  private rest = 0;
  private served: number | undefined;

  /** The drawn gesture hands over a mug. An order of food alone starts at the open hand instead. */
  serve(mug = true) {
    this.served = mug ? 0 : merchant.clips['serve-south']!.durations.slice(0, merchant.releaseFrame).reduce((sum, ms) => sum + ms, 0);
    this.facing = 'south';
  }

  update({ seconds, moved, pour, toTap, greet, still }: MerchantInput): Pose {
    const distance = Math.hypot(moved.x, moved.y), clips = merchant.clips;
    if (distance > .01) {
      this.facing = facingFor(moved.x, moved.y, this.facing);
      this.stride += distance;
      this.rest = 0;
      this.served = undefined;
      return this.pose('walk', this.stride / pace.merchant * 1000);
    }
    this.stride = 0;
    if (this.served !== undefined) {
      const at = this.served, clip = clips['serve-south']!;
      this.served += seconds * 1000;
      // Let the mug leave his hand before the next pour takes over.
      const released = clip.durations.slice(0, merchant.releaseFrame + 1).reduce((sum, ms) => sum + ms, 0);
      if (at < (pour ? released : length(clip))) return this.pose('serve', at);
      this.served = undefined;
    }
    if (pour) {
      this.facing = facingFor(toTap.x, toTap.y, this.facing);
      this.rest = 0;
      return this.pose('pour', pour.elapsed * 1000, pour.duration * 1000);
    }
    this.rest += seconds * 1000;
    if (greet && this.rest > greetAfter) this.facing = 'south';
    return this.pose('idle', still ? 0 : this.rest);
  }

  private pose(action: string, elapsed: number, fit?: number): Pose {
    const clip = action + '-' + this.facing;
    return { clip, frame: frameAt(merchant.clips[clip]!, elapsed, fit) };
  }
}

/** The bartender shares the merchant's drawn actions, recoloured. */
export function staffPose(b: Bartender, still = false): Pose {
  const pose = (action: string, elapsed: number, fit?: number): Pose => {
    const clip = action + '-' + b.facing;
    return { clip, frame: frameAt(merchant.clips[clip]!, elapsed, fit) };
  };
  if (b.moving) return pose('walk', b.stride / pace.merchant * 1000);
  if (b.duty === 'serving') return pose('serve', b.clock * 1000);
  if (b.duty === 'preparing' && b.task && drinkIds.includes(b.task.product)) return pose('pour', b.task.elapsed * 1000, b.task.length * 1000);
  return pose('idle', still ? 0 : b.clock * 1000);
}

/** What a customer is enjoying right now: one unit after another, drinks first. */
export function enjoying(guest: Guest): { product: ProductId; bite: number } {
  const all = productIds.flatMap(id => Array.from({ length: guest.lines[id] ?? 0 }, () => id));
  const turn = Math.min(all.length - 1, Math.floor(guest.clock / service.sip));
  return { product: all[Math.max(0, turn)] ?? 'ale', bite: guest.clock % service.sip / service.sip };
}
export const hasDrink = (lines: Lines) => drinkIds.some(id => lines[id]);

/** Seconds between repeats of the ordering gesture while the head customer waits. */
const orderEvery = 6;

export function guestPose(guest: Guest, still = false): Pose {
  const clips = characters[characterId(customers[guest.kind]!.art)].clips;
  const pose = (action: string, elapsed: number, fit?: number): Pose => {
    const clip = action + '-' + guest.facing;
    return { clip, frame: frameAt(clips[clip]!, elapsed, fit) };
  };
  if (guest.moving) return pose('walk', guest.stride / pace.customer * 1000);
  if (guest.mode === 'serving') return guest.clock < service.pay
    ? pose('pay', guest.clock * 1000, service.pay * 1000)
    // The receiving pose holds a mug. For food alone the open hand of the ordering pose fits.
    : hasDrink(guest.lines) ? pose('receive', (guest.clock - service.pay) * 1000, service.receive * 1000) : pose('order', 200);
  // About to step aside: keep holding the mug.
  if (guest.mode === 'stepping') return hasDrink(guest.lines) ? pose('receive', Infinity) : pose('order', 200);
  // There is no drawn eating pose: the open hand holds the food, and the still pose is the bite.
  if (guest.mode === 'drinking' && !drinkIds.includes(enjoying(guest).product)) return enjoying(guest).bite < .5 ? pose('order', 200) : pose('idle', 0);
  if (guest.mode === 'drinking') return pose('drink', guest.clock * 1000 % (service.sip * 1000), service.sip * 1000);
  if (guest.ready > 0) {
    const since = guest.ready % orderEvery * 1000;
    if (since < length(clips['order-north']!)) return pose('order', since);
  }
  return pose('idle', still ? 0 : guest.clock * 1000 + guest.key * 317);
}

/** Something held, relative to the feet; undefined when the body hides it or the pose already draws it. */
export function carried(guest: Guest): (Point & { product: ProductId }) | undefined {
  if (guest.mode === 'drinking') {
    const { product, bite } = enjoying(guest);
    return drinkIds.includes(product) ? undefined : bite < .5 ? { product, x: -16, y: -21 } : { product, x: -1, y: -31 };
  }
  if (guest.mode !== 'stepping' || guest.facing === 'north') return;
  const product = productIds.find(id => drinkIds.includes(id) && guest.lines[id]) ?? foodIds.find(id => guest.lines[id]) ?? 'ale';
  return { product, x: guest.facing === 'west' ? -13 : guest.facing === 'east' ? 13 : 9, y: -16 };
}
