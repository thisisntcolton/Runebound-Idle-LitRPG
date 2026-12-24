import * as generated from './registry.generated.ts';

/** A rectangle inside one runtime atlas. Pivots are in logical pixels from the region's top left. */
export type Region = { texture: TextureId; x: number; y: number; width: number; height: number; pivot: readonly number[] };
export type Layer = 'ground' | 'floor_overlay' | 'structure' | 'furniture' | 'wall_attachment' | 'roof_overlay';
export type Module = Region & { layer: Layer; footprint?: readonly number[] };
export type Item = { name: string; icon: Region; world?: Region };
export type Clip = { frames: readonly number[]; durations: readonly number[]; loop: boolean };
export type Actor = { texture: TextureId; width: number; height: number; origin: readonly number[]; clips: Record<string, Clip> };
export type TextureId = keyof typeof generated.textures;
export type ModuleId = keyof typeof generated.modules;
export type ItemId = keyof typeof generated.items;
export type CharacterId = keyof typeof generated.characters;

export const textures: Record<TextureId, { file: string; width: number; height: number }> = generated.textures;
export const modules: Record<ModuleId, Module> = generated.modules;
export const items: Record<ItemId, Item> = generated.items;
export const merchant: Actor & { releaseFrame: number } = generated.merchant;
export const characters: Record<CharacterId, Actor & { top: number }> = generated.characters;

/** Catalog art IDs ("characters.knight") predate the packs and share their final segment with them. */
export const characterId = (art: string) => art.slice(art.indexOf('.') + 1) as CharacterId;

/** Head-and-shoulders crop of a customer's front-facing idle frame. */
export function portrait(id: CharacterId, size = 40): Region {
  const actor = characters[id], frame = actor.clips['idle-south']!.frames[0]!;
  const columns = textures[actor.texture].width / actor.width;
  return { texture: actor.texture, x: (frame % columns) * actor.width + (actor.width - size) / 2,
    y: Math.floor(frame / columns) * actor.height + actor.top, width: size, height: 36, pivot: [0, 0] };
}

/** Markup for a pixel-exact sprite. CSS multiplies every length by --s, which must stay 1 or .5. */
export function sprite(region: Region, className = '') {
  const sheet = textures[region.texture];
  return `<span class="sprite ${className}" aria-hidden="true" style="--w:${region.width}px;--h:${region.height}px;--x:${region.x}px;--y:${region.y}px;` +
    `--tw:${sheet.width}px;--th:${sheet.height}px;background-image:url('assets/ale-to-empire/${sheet.file}')"></span>`;
}
export const itemIcon = (id: ItemId, className = '') => sprite(items[id].icon, className);
