import { owns, type Point, type Save } from './business.ts';

export const dimensions = { width: 832, height: 512 };
export const counter: Point = { x: 385, y: 239 };
export const supplier: Point = { x: 270, y: 364 };
type BuildingState = Pick<Save, 'stage' | 'upgrades'>;
export const stand: Point = { x: 390, y: 221 };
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
  scenery('world.stump', 258, 151, [22, 18]), scenery('world.stacked_crates', 313, 216, [24, 20]),
  scenery('world.road_sign', 464, 216, [14, 16]), scenery('props.upright_barrel', 449, 227, [16, 18]),
  scenery('world.supply_cart', 270, 422, [59, 28]), scenery('world.firewood', 311, 416, [23, 14]),
  scenery('world.well', 600, 430, [38, 29]), scenery('world.rail_fence', 650, 443, [49, 11]),
  scenery('world.rail_fence', 707, 443, [49, 11]), scenery('world.mossy_boulder', 547, 157, [37, 16]),
  scenery('world.mossy_boulder', 166, 435, [37, 16]), scenery('world.mushrooms', 156, 183, undefined, true),
  scenery('world.mushrooms', 747, 460, undefined, true), scenery('world.flower_tuft', 515, 203, undefined, true),
  scenery('world.flower_tuft', 227, 228, undefined, true), scenery('world.flower_tuft', 579, 460, undefined, true),
  scenery('world.flower_tuft', 107, 195, undefined, true), scenery('world.flower_tuft', 703, 248, undefined, true),
  scenery('world.flower_tuft', 448, 425, undefined, true),
  scenery('world.rail_fence', 644, 217, [42, 10]), scenery('world.rail_fence', 690, 217, [42, 10]),
  scenery('world.road_sign', 622, 232, [14, 12]), scenery('world.firewood', 703, 211), scenery('props.lantern', 331, 231),
];

export function additions(s: BuildingState): Scenery[] {
  return [
    scenery(s.stage === 'tiki' ? 'structures.02_tiki_bar' : 'structures.01_beer_stand',
      stand.x, stand.y, s.stage === 'tiki' ? [110, 48] : [80, 35]),
    ...(owns(s, 'storage') ? [scenery('props.upright_barrel', 305, 237, [17, 14])] : []),
    ...(owns(s, 'counter') ? [scenery('props.wooden_counter', 393, 229, [47, 6])] : []),
    ...(owns(s, 'mugs') ? [scenery('props.empty_pewter_mug', 410, 219), scenery('props.empty_pewter_mug', 419, 219)] : []),
    ...(owns(s, 'signs') ? [scenery('props.tankard_sign', 479, 233)] : []),
    ...(owns(s, 'seating') ? [scenery('props.bench', 505, 408, [38, 15]), scenery('props.bench', 558, 408, [38, 15])] : []),
    ...(owns(s, 'efficiency') ? [scenery('props.tapped_barrel', 338, 232, [16, 11])] : []),
    ...(owns(s, 'awning') ? [scenery('props.cloth_awning', 393, 199)] : []),
  ];
}

export function collision(s: BuildingState): Rect[] {
  return [...landscape, ...additions(s)].flatMap(item => {
    if (!item.footprint) return [];
    const [width, height] = item.footprint;
    return [{ x: item.point.x - width / 2, y: item.point.y - height, width, height }];
  });
}

export function blocked(p: Point, walls: Rect[]) {
  const radius = 7;
  return p.x < 16 || p.x > dimensions.width - 16 || p.y < 30 || p.y > dimensions.height - 16 ||
    walls.some(r => p.x + radius > r.x && p.x - radius < r.x + r.width &&
      p.y + radius > r.y && p.y - radius < r.y + r.height);
}

export function near(p: Point, target: Point, range: number) {
  return Math.hypot(p.x - target.x, p.y - target.y) <= range;
}

export type { Scenery };
