// Lists which art-pack assets the playable game shows. Prints Markdown: node tools/ale-art-usage.mjs
import { readFile, readdir } from 'node:fs/promises';
import { items, modules, textures } from '../src/ale/art/registry.ts';
import { upgrades, stages } from '../src/ale/catalog.ts';
import { plan, requiredTextures } from '../src/ale/establishment.ts';

const all = Object.keys(upgrades), usedModules = new Set(['stand.plank_stoop', ...Object.values(upgrades).map(u => u.art), stages[1].art]);
for (const stage of ['stand', 'tiki']) for (let mask = 0; mask < 2 ** all.length; mask++) {
  const { floor, pieces } = plan({ stage, upgrades: all.filter((_, i) => mask >> i & 1) });
  for (const { id } of [floor, ...pieces]) usedModules.add(id);
}
const files = (await readdir('src/ale')).filter(f => f.endsWith('.ts')).map(f => 'src/ale/' + f);
const code = (await Promise.all([...files, 'ale-to-empire.html'].map(f => readFile(f, 'utf8')))).join('\n');
const usedItems = new Set(Object.keys(items).filter(id => code.includes(id)));
const table = (title, ids, used) => {
  console.log(`\n### ${title}: ${used.size} of ${ids.length} shown\n\n| Group | Shown | Registered, not shown |\n| --- | --- | --- |`);
  for (const group of new Set(ids.map(id => id.split('.').slice(0, -1).join('.')))) {
    const own = ids.filter(id => id.startsWith(group + '.')), name = id => id.split('.').at(-1);
    const list = wanted => own.filter(id => used.has(id) === wanted).map(name).join(', ') || 'none';
    console.log(`| ${group} | ${list(true)} | ${list(false)} |`);
  }
};
table('G6-ART-004 modules', Object.keys(modules), usedModules);
table('G6-ART-005 items', Object.keys(items), usedItems);
console.log(`\nScene atlases loaded: ${requiredTextures().length} of ${Object.keys(textures).length - 8} (plus merchant and seven customer sheets).`);
