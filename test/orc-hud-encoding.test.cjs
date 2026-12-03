// Guard the HUD's user-visible glyphs and the no-action sentinel against encoding damage.
const fs=require('node:fs'),assert=require('node:assert/strict');
const text=fs.readFileSync('src/orcvillage/ui/ResponsiveUIManager.ts','utf8');
for(const glyph of ['\u2726','\u2692','\u25a4','\u2302','\u25a3','\u{1fab5}','\u25c6','\u25b0','\u{1f34e}'])assert.ok(text.includes(glyph),`Missing HUD glyph ${glyph}`);
assert.ok(text.includes('action==="\u2014"'),'The disabled-action sentinel must match the game action');
assert.ok(text.includes("stats.split(' \u00b7 HP')"),'The status delimiter must match the game status');
for(const bad of ['\u00c3','\u00c2','\u00e2\u20ac','\u00f0\u0178','\ufffd'])assert.ok(!text.includes(bad),`Corrupt sequence ${bad}`);
console.log('HUD Unicode and action sentinel assertions passed');
