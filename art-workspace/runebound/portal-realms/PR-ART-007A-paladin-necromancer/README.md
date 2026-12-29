# PR-ART-007A — Paladin & Necromancer class artwork

**Runebound · Portal Realms · Milestone 4 art tranche · v0.1.0**

Status: two original class identities, class-reference body animation kits, crests and event overlays exported and checked. Art only; no class, ability, equipment, progression or save changes. These are the first two archetypes in PR-ART-007, not a completed five-class production pack.

## Identity

| Class | Visual identity | Character combat preview | Effects |
| --- | --- | --- | --- |
| Paladin | Ivory plate, burnished gold, slate-blue cape; steadfast guardian | [Combat](previews/paladin-combat.gif) | [Aegis ward](previews/paladin-aegis.gif), [radiant pulse](previews/paladin-radiant-pulse.gif) |
| Necromancer | Charcoal layered robes, violet details, bone-like fastenings; spectral magic | [Combat](previews/necromancer-combat.gif) | [Soul mark](previews/necromancer-soul-mark.gif), [spectral follow-up](previews/necromancer-spectral-followup.gif) |

Each class has a separate 384×384 transparent selection portrait and 128×128 mastery crest. The crest can also serve as its class-picker icon. These are archetype illustrations, never personalised character portraits. The class signature and talent mechanics remain the proposed design in CLASSES-SKILLS.md and must be implemented and balanced separately.

## Asset handoff

| Files | Count | Geometry | Use |
| --- | ---: | --- | --- |
| runtime/portraits/ | 2 | 384×384 RGBA PNG | class selector, journal and class info |
| runtime/icons/ | 2 | 128×128 RGBA PNG | mastery and class badge |
| runtime/actors/ | 2 | 800×800 RGBA PNG, 5×5 cells, 160px per cell | class identity motion review only |
| runtime/fx/ | 4 | 800×160 RGBA PNG, 5 frames, 160px per cell | optional decorative class event overlays |
| previews/ | 9 | contact sheets and GIFs | evaluate poses and motion, not public runtime |
| source/ | 4 | alpha-preserving WebP review masters | originals retained as PNGs in ChatGPT Library |

The normalized 50 actor poses all face right (hero positioned left); nominal ground pivot (80,148). Both actor atlases use one constant 0.48 source scale. Rows are idle, attack, guard/hurt (with separate subclips), signature cast, defeat. The manifest lists exact frame indices, clip timing, impact index and ground anchor. All pose angles are illustrative; no physical shield, staff or mace is baked into the body art. The current battle renderer does not directly consume 5-column class-reference sheets: a future compatible renderer must use manifest frames rather than guessing the old 8-column format.

The four signature clips are centered at (80,80), on independent transparent sprites. Emission target, timing and scaling are chosen by the actual authoritative combat event:
- Aegis ward: trigger on a real ward/guard effect; never grant extra mitigation.
- Radiant pulse: trigger on an actual spend/recovery/radiant effect.
- Soul mark: trigger on the real mark event, not each animation tick.
- Spectral follow-up: trigger only when that follow-up actually occurs. It is a temporary effect, not a new pet, combat actor or autonomous attack loop.

Respect reduced motion (still or omit). Fit or skip decorative frames at high attack speeds. Keep all damage, healing, RNG, rewards and timers independent of art.

## Player identity — critical

These actor atlases show **fixed illustrative class archetypes**, not modular or universally compatible player bodies. Do not register them as `battleHeroes.paladin`, `battleHeroes.necromancer` or a generic default. The current Runebound appearance editor stores 12 independent appearance selections (face, skin, hair, hairCol, eyes, eyeCol, brows, mouth, beard, mark, build, cloth), and its active character is composed by heroart.js. The painted atlas has a different fixed face, build, costume and hair. Keep the player's own saved appearance, actual weapon and pet on stage. A later RB-ART-004 needs compatible face/hair/build/skin/cloth/weapon layers and pose anchors plus a tested per-look fallback. These class references are inputs to that work, not a replacement for it.

The class portraits, emblems and signature effects are independently usable in Milestone 4 when the class implementations and their actual event names are approved. Their filenames are proposed art identities, not new game registry IDs. Keep the remaining PR-ART-007 class archetypes (Shaman, Druid, Artificer) for their later release milestones. Verdantia's complete creature, environment, hunting, leatherworking and inventory art is already in PR-ART-003.

## Export and independent integrity checks

Use Node.js and ImageMagick 7 (magick on PATH):

`node scripts/export.mjs`

`node scripts/validate.mjs`

The exporter detects 25 substantial silhouettes per class source, crops with margins, scales each sheet uniformly, places frames at a fixed ground pivot, and separately assembles alpha VFX and isolated identity art. The validator checks each committed asset dimension/hash, decoded atlas frame geometry, nonblank distinct visible pixel contents and actor anchors. See manifest.json and validation.json.

## Review limits

All 70 frame cells passed geometry and distinctness checks; actor ground alignment is within 1px. Distinct pixels do not prove smooth anatomical motion. The last two FX finish with intentionally sparse/faint particles. Some source poses have similar stance, some action poses shift around the fixed baseline, and the source art has soft antialiasing/very faint detached pixels. The reference portrait and sprite identity are coordinated but not pixel-identical. No in-game, real-device, class-sim or save tests were performed. Source PNG originals are retained separately; committed review masters use high-quality WebP. No gameplay files are included.
