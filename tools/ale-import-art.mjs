// Imports approved From Ale to Empire art packs and derives the runtime registry.
//
//   node tools/ale-import-art.mjs <path to art-workspace/ale-to-empire>   copy packs, then derive
//   node tools/ale-import-art.mjs                                         derive from committed manifests
//
// Only runtime atlases reach public/. Pack documents go to docs/. Source masters stay on the art branch.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const docs = join(root, 'docs/ale-to-empire/art-packs');
export const assets = join(root, 'public/assets/ale-to-empire');
export const registryFile = join(root, 'src/ale/art/registry.generated.ts');
const packs = {
  merchant: { dir: 'G6-ART-002-merchant', manifest: 'merchant_sprite_sheet.json', documents: ['README.md', 'validation.json'] },
  customers: { dir: 'G6-ART-003-customers', manifest: 'customer_manifest.json', documents: ['README.md', 'validation.json'] },
  environments: { dir: 'G6-ART-004-environments', manifest: 'environment_manifest.json', documents: ['README.md', 'validation.json', 'layout_recipes.json'] },
  consumables: { dir: 'G6-ART-005-consumables', manifest: 'inventory_manifest.json', documents: ['README.md', 'validation.json'] },
};
const target = (pack, file) => 'packs/' + packs[pack].dir.slice(0, 10).toLowerCase() + '/' + basename(file);
const json = async file => JSON.parse(await readFile(file, 'utf8'));
export const digest = async file => createHash('sha256').update(await readFile(file)).digest('hex');

export async function manifests() {
  const entries = await Promise.all(Object.entries(packs).map(async ([key, pack]) =>
    [key, await json(join(docs, pack.dir, pack.manifest))]));
  return Object.fromEntries(entries);
}

/** Every runtime texture, with the checksum its pack declares where one exists. */
export async function textures(m) {
  const customerChecks = (await json(join(docs, packs.customers.dir, 'validation.json'))).characters;
  const list = [{ key: 'merchant', pack: 'merchant', source: m.merchant.image, width: m.merchant.sheetWidth, height: m.merchant.sheetHeight }];
  for (const [id, c] of Object.entries(m.customers.characters)) list.push({ key: 'customer.' + id, pack: 'customers',
    source: c.spriteSheet, width: c.sheetWidth, height: c.sheetHeight, sha256: customerChecks[id].sha256,
    top: customerChecks[id].frameBounds[c.animations.idle.directions.south.frames[0]].top });
  const atlas = (key, pack, a) => list.push({ key, pack, source: a.file, width: a.dimensions[0], height: a.dimensions[1], sha256: a.sha256 });
  for (const [id, group] of Object.entries(m.environments.groups)) atlas('module.' + id, 'environments', group.atlas);
  for (const [id, group] of Object.entries(m.consumables.groups)) {
    atlas('icon.' + id, 'consumables', group.iconAtlas);
    if (group.worldAtlas) atlas('world.' + id, 'consumables', group.worldAtlas);
  }
  return list.map(item => ({ ...item, file: target(item.pack, item.source) }));
}

export function derive(m, sheets) {
  const clip = c => ({ frames: c.frames, durations: c.durationsMs ?? c.frameDurationsMs });
  const merchantClips = Object.fromEntries(Object.entries(m.merchant.animations).map(([k, c]) => [k, { ...clip(c), loop: c.repeat === -1 }]));
  const characters = {};
  for (const [id, c] of Object.entries(m.customers.characters)) {
    const clips = {};
    for (const [action, a] of Object.entries(c.animations)) for (const [direction, d] of Object.entries(a.directions))
      clips[action + '-' + direction] = { ...clip(d), loop: a.loop };
    characters[id] = { texture: 'customer.' + id, width: c.frameWidth, height: c.frameHeight, origin: [c.anchor.x, c.anchor.y],
      top: sheets.find(s => s.key === 'customer.' + id).top, clips };
  }
  const modules = Object.fromEntries(Object.values(m.environments.assets).map(a => [a.id, {
    texture: 'module.' + a.id.split('.')[0], x: a.atlas.x, y: a.atlas.y, width: a.atlas.w, height: a.atlas.h, pivot: a.pivotPixels,
    layer: a.layer, ...(a.recommendedFootprint ? { footprint: [a.recommendedFootprint.width, a.recommendedFootprint.height] } : {}),
  }]));
  const region = (kind, category, v) => ({ texture: kind + '.' + category, x: v.atlas.x, y: v.atlas.y, width: v.atlas.w, height: v.atlas.h, pivot: v.pivotPixels });
  const items = Object.fromEntries(Object.values(m.consumables.items).map(i => [i.id, {
    name: i.name, icon: region('icon', i.category, i.icon), ...(i.world ? { world: region('world', i.category, i.world) } : {}),
  }]));
  return {
    textures: Object.fromEntries(sheets.map(({ key, file, width, height }) => [key, { file, width, height }])),
    merchant: { texture: 'merchant', width: m.merchant.frameWidth, height: m.merchant.frameHeight,
      origin: [m.merchant.origin.x, m.merchant.origin.y], releaseFrame: m.merchant.actionEvents.serve.releaseFrame, clips: merchantClips },
    characters, modules, items,
  };
}

export function render(registry) {
  const block = (name, value) => `export const ${name} = {\n` + Object.entries(value).map(([k, v]) =>
    `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n') + '\n} as const;\n';
  return '// Generated by tools/ale-import-art.mjs from docs/ale-to-empire/art-packs. Do not edit by hand.\n' +
    Object.entries(registry).map(([name, value]) => block(name, value)).join('');
}

async function main(source) {
  if (source) for (const pack of Object.values(packs)) {
    await mkdir(join(docs, pack.dir), { recursive: true });
    for (const file of [pack.manifest, ...pack.documents]) await copyFile(join(source, pack.dir, file), join(docs, pack.dir, file));
  }
  const m = await manifests(), sheets = await textures(m);
  for (const sheet of sheets) {
    const file = join(assets, sheet.file);
    if (source) {
      await mkdir(dirname(file), { recursive: true });
      await copyFile(join(source, packs[sheet.pack].dir, sheet.source), file);
    }
    if (sheet.sha256 && await digest(file) !== sheet.sha256) throw new Error('Checksum mismatch: ' + sheet.file);
  }
  await mkdir(dirname(registryFile), { recursive: true });
  await writeFile(registryFile, render(derive(m, sheets)));
  console.log(sheets.length + ' textures, registry written.');
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main(process.argv[2]);
