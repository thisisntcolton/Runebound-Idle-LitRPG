import type { Point } from './business.ts';
import { modules } from './art/registry.ts';
import { anchor, plan, stockYard, type BuildingState } from './establishment.ts';

export const dimensions = { width: 832, height: 512 };
/** Working space between the counter and the kegs. The west end is always open. */
export const counter: Point = { x: anchor.x, y: anchor.y - 28 };
export const supplier: Point = { x: 270, y: 364 };
type Rect = { x: number; y: number; width: number; height: number };
type Scenery = { art: string; point: Point; floor?: boolean; footprint?: [number, number] };
const scenery = (art: string, x: number, y: number, footprint?: [number, number], floor = false): Scenery => ({
  art, point: { x, y }, footprint, floor
});
export const landscape = [
  scenery('world.oak_tree', 122, 148, [45, 24]), scenery('world.golden_tree', 598, 142, [38, 22]),
  scenery('world.pine_tree', 674, 185, [34, 22]), scenery('world.pine_tree', 77, 438, [34, 22]),
  scenery('world.golden_tree', 712, 472, [34, 22]), scenery('world.oak_tree', 809, 263, [40, 18]),
  scenery('world.berry_bush', 204, 154, [30, 19]), scenery('world.berry_bush', 742, 103, [30, 19]),
  scenery('world.stump', 222, 214, [22, 18]),
  scenery('world.supply_cart', 270, 422, [59, 28]), scenery('world.firewood', 311, 416, [23, 14]),
  scenery('world.well', 600, 430, [38, 29]), scenery('world.rail_fence', 650, 443, [49, 11]),
  scenery('world.rail_fence', 707, 443, [49, 11]), scenery('world.mossy_boulder', 700, 128, [37, 16]),
  scenery('world.mossy_boulder', 166, 435, [37, 16]), scenery('world.mushrooms', 156, 183, undefined, true),
  scenery('world.mushrooms', 747, 460, undefined, true), scenery('world.flower_tuft', 486, 108, undefined, true),
  scenery('world.flower_tuft', 180, 244, undefined, true), scenery('world.flower_tuft', 579, 460, undefined, true),
  scenery('world.flower_tuft', 107, 195, undefined, true), scenery('world.flower_tuft', 703, 248, undefined, true),
  scenery('world.flower_tuft', 346, 472, undefined, true),
  scenery('world.rail_fence', 644, 217, [42, 10]), scenery('world.rail_fence', 690, 217, [42, 10]),
  scenery('world.road_sign', 622, 232, [14, 12]), scenery('world.firewood', 703, 211),
];

const rect = (x: number, y: number, [width, height]: readonly number[]): Rect =>
  ({ x: x - width! / 2, y: y - height!, width: width!, height: height! });

export function collision(s: BuildingState): Rect[] {
  const yard = stockYard(s);
  return [
    ...landscape.flatMap(item => item.footprint ? [rect(item.point.x, item.point.y, item.footprint)] : []),
    ...plan(s).pieces.flatMap(piece => {
      const { footprint } = modules[piece.id];
      return footprint && !piece.resting ? [rect(piece.x, piece.y, footprint)] : [];
    }),
    // The barrel yard and the supplier's goods keep one footprint however much stock is on show.
    rect(yard.x, yard.y, [60, 30]), rect(203, 440, [72, 40]),
  ];
}

export function blocked(p: Point, walls: Rect[]) {
  const radius = 7;
  return p.x < 16 || p.x > dimensions.width - 16 || p.y < 30 || p.y > dimensions.height - 16 ||
    walls.some(r => p.x + radius > r.x && p.x - radius < r.x + r.width &&
      p.y + radius > r.y && p.y - radius < r.y + r.height);
}

/** True in the working space, not on the customers' side of the counter. */
export const behindCounter = (p: Point) => Math.abs(p.x - counter.x) <= 46 && p.y < anchor.y - 14 && p.y > anchor.y - 52;

export function near(p: Point, target: Point, range: number) {
  return Math.hypot(p.x - target.x, p.y - target.y) <= range;
}

export type { Scenery };
