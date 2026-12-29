import { items, modules, type ItemId, type Layer, type ModuleId, type TextureId } from './art/registry.ts';
import { mugCapacity, owns, type Point, type Save } from './business.ts';
import { drinkIds, foodIds, productIds, products, stages, upgrades, type ProductId, type Stage } from './catalog.ts';

/**
 * Buildings are lists of modules placed relative to one anchor: the middle of the counter's front edge.
 * Size, pivot, layer and footprint come from the art manifest. A new stage needs a row in `stages` and `trade`
 * (catalog.ts) and an entry in `buildings`; the compiler asks for each of them.
 */
export type Placement = {
  id: ModuleId; x: number; y: number;
  /** Row this piece sorts with, for things resting on or hanging from something else. */
  row?: number;
  /** Set for pieces standing on furniture, which already blocks the floor. */
  resting?: boolean;
};
export type Plan = { floor: { id: ModuleId; x: number; y: number; columns: number; rows: number }; pieces: Placement[] };
export type BuildingState = Pick<Save, 'stage' | 'upgrades'>;
export const anchor: Point = { x: 400, y: 226 };
/** The brewing bench stands west of the path to the road; the barrel beside it holds the batch. */
export const station: Point = { x: anchor.x - 160, y: anchor.y - 38 }, vessel: Point = { x: anchor.x - 204, y: anchor.y - 38 };
/** Height of a counter's working surface above its front edge. */
const surface = 27;
const at = (id: ModuleId, x: number, y: number, extra: Partial<Placement> = {}): Placement =>
  ({ id, x: anchor.x + x, y: anchor.y + y, ...extra, ...(extra.row === undefined ? {} : { row: anchor.y + extra.row }) });

type Building = {
  floor: Plan['floor'];
  pieces: (s: BuildingState) => Placement[];
  /** Outdoor furniture that comes with the seating upgrade. */
  seating?: Placement[];
  /** The tap used until the quick-pour tap is built. */
  tap: Point;
};
export function plan(s: BuildingState): Plan {
  const { floor, pieces, seating = [] } = buildings[s.stage];
  const shared = [
    ...(owns(s, 'storage') ? [at('service.triple_barrel_rack', 140, -40)] : []),
    ...(owns(s, 'brewery') ? [at('service.brewing_workbench', -160, -38), at('service.upright_barrel', -204, -38)] : []),
    ...(owns(s, 'signs') ? [at('stand.tankard_signpost', -166, 34)] : []),
    ...(owns(s, 'seating') ? [
      at('seating.bench_horizontal', 76, 186), at('seating.bench_horizontal', 140, 186), at('seating.table_horizontal', 108, 226),
      ...seating,
    ] : []),
  ];
  return { floor, pieces: [...shared, ...pieces(s)] };
}
const polished = (s: BuildingState) => owns(s, 'counter');
const buildings: Record<Stage, Building> = {
  tiki: {
    floor: { id: 'terrain.deck_planks', x: anchor.x - 128, y: anchor.y - 98, columns: 8, rows: 4 },
    tap: { x: anchor.x - 40, y: anchor.y - 44 },
    seating: [at('seating.umbrella_table', 8, 222)],
    pieces: s => [
      at('tiki.bottle_shelf', 0, -67), at('service.double_keg_rack', -57, -44),
      at(owns(s, 'mugs') ? 'service.tankard_shelf' : 'service.empty_shelf', 62, -45),
      at('tiki.corner_pillar', -92, 0), at('tiki.corner_pillar', 92, 0),
      at(polished(s) ? 'service.bar_left' : 'tiki.counter_left', polished(s) ? -50 : -56, 0),
      at(polished(s) ? 'service.bar_right' : 'tiki.counter_right', polished(s) ? 50 : 56, 0),
      at(polished(s) ? 'service.bar_center' : 'tiki.counter_center', 0, 0),
      ...(owns(s, 'efficiency') ? [at('service.brass_tap_stand', -56, -surface, { row: .2, resting: true })] : []),
      at('tiki.thatch_left', -63, -84), at('tiki.thatch_right', 63, -84), at('tiki.thatch_center', 0, -84),
      ...(owns(s, 'awning') ? [at('tiki.burgundy_curtain', -100, -58, { row: -1 }), at('tiki.burgundy_curtain', 100, -58, { row: -1 })] : []),
      at('decor.wall_lantern', -92, -34, { row: .3 }), at('decor.wall_lantern', 92, -34, { row: .3 }),
      at('decor.potted_plant', -108, 24), at('decor.potted_plant', 118, 6),
      at('decor.standing_lantern', 168, 36), at('decor.stacked_crates', -108, -66),
    ],
  },
  stand: {
    floor: { id: 'terrain.deck_planks', x: anchor.x - 64, y: anchor.y - 94, columns: 4, rows: 3 },
    tap: { x: anchor.x - 28, y: anchor.y - 49 },
    pieces: s => [
      at('stand.wood_screen', 0, -72),
      at('stand.log_upright', -54, -64), at('stand.log_upright', 54, -64),
      at('service.tapped_keg', -28, -49),
      owns(s, 'mugs') ? at('service.tankard_shelf', 32, -49) : at('service.upright_barrel', 33, -49),
      ...(polished(s) ? [at('service.bar_left', -50, 0), at('service.bar_right', 50, 0)] : [at('service.sideboard', 64, 0)]),
      at(polished(s) ? 'service.bar_center' : 'stand.counter_center', 0, 0),
      ...(owns(s, 'efficiency') ? [polished(s) ? at('service.brass_tap_stand', -52, -surface, { row: .2, resting: true })
        : at('service.brass_tap_stand', -44, 0)] : []),
      at('stand.timber_crossbeam', 0, -122),
      at(owns(s, 'awning') ? 'stand.striped_canopy' : 'stand.olive_canopy', 0, -80),
      at('decor.wall_lantern', -57, -100, { row: -63 }),
      at('decor.stacked_crates', -92, -56), at('decor.potted_plant', -68, 14), at('decor.potted_plant', 108, 10),
    ],
  },
};

export type Prop = { id: ItemId; x: number; y: number; row: number };

/** Where each food stands on the counter's east end. */
const display: Partial<Record<ProductId, number>> = { rolls: 52, pretzel: 76 };
/** Food in someone's hand. The basket art is a display piece, so one roll borrows the small loaf. */
export const handheld: Partial<Record<ProductId, ItemId>> = { rolls: 'items.bakery_snacks.bread_loaf', pretzel: 'items.bakery_snacks.pretzel' };
/** Barrels, mugs and food drawn from the save. Nothing here is stored or feeds back into the economy. */
export function stockProps(s: Save): Prop[] {
  const mugs = mugCapacity(s), row = anchor.y + .4;
  const counter = Array.from({ length: mugs }, (_, i): Prop => ({
    id: s.mugs[i] ? products[s.mugs[i].product].icon : 'items.containers_supply.empty_pewter_mug',
    x: Math.round(anchor.x + (i - (mugs - 1) / 2) * (mugs > 4 ? 13 : 14)), y: anchor.y - surface, row,
  }));
  const yard = stockYard(s);
  const kegs = Array.from({ length: Math.min(6, drinkIds.reduce((sum, id) => sum + Math.ceil(s.stock[id].units / products[id].packSize), 0)) }, (_, i): Prop => {
    const y = yard.y - 16 + Math.floor(i / 2) * 14;
    return { id: 'items.containers_supply.upright_sealed_keg', x: yard.x - 14 + i % 2 * 28, y, row: y };
  });
  // An empty plate shows at a glance that something on the menu has run out.
  const food = foodIds.flatMap((id): Prop[] => {
    const { units } = s.stock[id], x = anchor.x + display[id]!, y = anchor.y - surface + 2;
    if (!units) return s.menu[id] ? [{ id: 'items.containers_supply.empty_wooden_plate', x, y, row }] : [];
    return [...(units > products[id].packSize ? [{ id: products[id].icon, x: x + 3, y: y - 8, row: row - .1 }] : []), { id: products[id].icon, x, y, row }];
  });
  return [...kegs, ...counter, ...food];
}
export const stockYard = (s: BuildingState): Point => ({ x: anchor.x + (owns(s, 'storage') ? 212 : 140), y: anchor.y - 38 });

/** The tap the merchant faces while pouring. */
export function tap(s: BuildingState): Point {
  if (owns(s, 'efficiency')) return { x: anchor.x - 52, y: anchor.y - surface };
  return buildings[s.stage].tap;
}

const flat: Partial<Record<Layer, number>> = { ground: -15, floor_overlay: -3 };
export function depthOf(piece: Placement) {
  const { layer } = modules[piece.id];
  return flat[layer] ?? piece.row ?? (layer === 'roof_overlay' ? anchor.y + .05 : piece.y);
}
export const isRoof = (piece: Placement) => modules[piece.id].layer === 'roof_overlay';

/** Only the textures the playable world can show; the rest of the library stays on the server. */
export function requiredTextures(): TextureId[] {
  const all = Object.keys(upgrades) as (keyof typeof upgrades)[];
  const needed = new Set<TextureId>(['world.served_drinks', 'world.bakery_snacks', 'icon.served_drinks', 'icon.bakery_snacks', 'world.containers_supply', 'module.terrain', 'icon.inventory_utility', 'icon.brewing_ingredients']);
  for (const id of productIds) for (const region of [items[products[id].icon].icon, items[products[id].icon].world]) if (region) needed.add(region.texture);
  for (const { id: stage } of stages.filter(item => item.playable)) for (const owned of [[], all])
    for (const piece of plan({ stage, upgrades: owned }).pieces) needed.add(modules[piece.id].texture);
  return [...needed];
}
export const supplierGoods: Prop[] = [
  { id: 'items.containers_supply.sealed_ale_cask', x: 208, y: 414, row: 414 },
  { id: 'items.containers_supply.sealed_ale_cask', x: 194, y: 430, row: 430 },
  { id: 'items.containers_supply.grain_sack', x: 224, y: 432, row: 432 },
  { id: 'items.containers_supply.food_crate', x: 176, y: 440, row: 440 },
  { id: 'items.bakery_snacks.bread_rolls', x: 176, y: 419, row: 440.1 },
];
export const propRegion = (id: ItemId) => items[id].world!;
