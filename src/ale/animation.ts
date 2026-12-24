import { characters, characterId, merchant, type Clip } from './art/registry.ts';
import { customers } from './catalog.ts';
import type { Point } from './business.ts';
import { facingFor, type Facing } from './facing.ts';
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

/** Pixels per second at which the drawn walk cycles were timed. */
const pace = { merchant: 138, customer: 96 };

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

  serve() { this.served = 0; this.facing = 'south'; }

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
    ? pose('pay', guest.clock * 1000, service.pay * 1000) : pose('receive', (guest.clock - service.pay) * 1000, service.receive * 1000);
  // About to step aside: keep holding the mug.
  if (guest.mode === 'stepping') return pose('receive', Infinity);
  if (guest.mode === 'drinking') return pose('drink', guest.clock * 1000 % (service.sip * 1000), service.sip * 1000);
  if (guest.ready > 0) {
    const since = guest.ready % orderEvery * 1000;
    if (since < length(clips['order-north']!)) return pose('order', since);
  }
  return pose('idle', still ? 0 : guest.clock * 1000 + guest.key * 317);
}

/** Where a carried mug sits relative to the feet; undefined when the body hides it. */
export function carriedMug(guest: Guest): Point | undefined {
  if (guest.mode !== 'stepping' || guest.facing === 'north') return;
  return { x: guest.facing === 'west' ? -13 : guest.facing === 'east' ? 13 : 9, y: -16 };
}
