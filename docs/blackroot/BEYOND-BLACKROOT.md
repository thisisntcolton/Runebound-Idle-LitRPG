# Blackroot v0.12 — Beyond Blackroot

The feature branch starts from production `2523897` through mobile stabilization `cbdfdc9`. The gameplay save key is still `orc-village-v1`. The regions reuse the original numeric IDs, connected edges, campaign references and legacy harvesting coordinates. A save whose position is now inside a wall or water moves to nearby walkable ground on entry.

| ID | Existing region | Expanded area | What to do |
| --- | --- | --- | --- |
| 3 | Hunter’s Glade | Sun-Dappled Meadows | Gather berries, herbs and hive materials, hunt, fish at Stillwater Pond, and find a survivor camp. |
| 5 | Riverbend | Copper Creek | Cross either bridge, prospect for flint, copper and tin, fish at the creek, and investigate two optional lairs. |
| 6 | Abandoned Mine | Forgotten Ruins | Enter the watch court through its southern gateway, investigate caches and inscriptions, look for a survivor, and challenge the Sentinel. |
| 7 | Outer Woods | Briarwood Forest | Follow the trails to the cabin and shrine, harvest resin and fungi, and track Bristleback. |

Frontier contracts are in the Chronicle and desktop Side quests tab. Accept a contract before gathering its objective. Craft frontier equipment under Crafting → Gear and equip it in the existing character or inventory interface. Named forage substitutes for herbs and berries in the existing cookbook. The original recipes, cooking XP curve and base inventory remain in place. Riverhaven can buy frontier materials. Survivor requests are tracked in the Chronicle and use existing housing and jobs at Blackroot.

The frontier has 42 managed harvest sites with 40 distinct named node materials, 25 authored discoveries, 8 contracts, and 10 survivor requests. Three discoveries require reading a related trail clue first. The four maps have 23 regular creature types when legacy inhabitants are included. Four optional bosses join the existing Rabbit King. Frontier crafting and bosses provide 15 new equippable items. The early item catalogue includes 29 implemented gear pieces, 60 distinct frontier materials or trophies, and 20 starter fish species. That combined total is 109 and includes existing gear and fish.

## Consolidated artwork manifest

Batch 1 is installed under `public/assets/blackroot/beyond/`. Its manifest describes 16 creature portraits and 16 companion motion sheets. Fourteen motion sheets are used in encounters where the game had substitute art. The existing rabbit and Goblin Scout animation paths remain active, and the supplied stills appear in the Chronicle. Meadow Deer uses the `deer` sheet and Copperback Guardian uses `copperback-guardian`. Phaser applies nearest-neighbor filtering and uses the manifest origins. The three animation rows provide idle, movement and attack pose effects. Movement, attack contact, enemy tracking and saved positions continue to use the existing systems.

The pack also includes four short synthesized regional loops and 12 effects. The loops play over the existing ambience bed using the existing volume and mute controls. Effects play through Phaser sound after input unlock. Existing procedural gathering audio remains available when a clip cannot play. The pack contains no music or environment tiles.

Batch 2 is installed under `public/assets/blackroot/beyond/environment/`. The four regions use separate ground tile families. Paths, water, bridges, and foreground walls still follow the existing map geometry. Water tiles animate within the water footprint, with the bridge decks drawn above them. The creek has a waterfall, camps and lamps have fire effects, and the forest shrine and ruin court have rune effects. Named berry, mushroom, reed, resin, and mineral nodes reuse their existing positions, pointer targets, rewards and respawn timers.

The Batch 2 waterfall, campfire and wind recordings use distance falloff and stereo panning within the existing ambience mixer. They share its volume, mute and gesture unlock. The four Batch 1 regional loops remain the background beds. Extracted large trees, the brazier and the ruin arch have visible matte residue or clipped edges. Those placements retain the existing cleaner tree, cabin, camp and ruin silhouettes. The complete source manifest and pack are available for future art passes.

Batch 3 lives under `public/assets/blackroot/beyond/survivors/`. Talla Reedhand uses herbalist art, Brok Flintthumb miner art, Morga Bellkeeper tinkerer art, Brena Waxhand farmer art, Rusk Thornbinder woodcutter art, Nara Splitbark crafter art, and Thorn Stonewake scout art. Vasha Pitchbinder, Drega Reedcutter, and Korr Mosswise retain their atlas stand-ins. Portraits appear when the player opens a matched survivor’s recruitment dialogue. A matched recruit can also represent their assigned occupation in an existing village work loop. The packed motion is whole-pose movement, with the existing positions, interaction range, and save data still authoritative.

Eight workstation props appear as scenery at frontier work sites and beside completed village buildings. Detached pixels above the cookfire and workbench are cropped during rendering. The original smithy art remains in use because the forge cutout has a stray line across its chimney. No prop adds an interaction or changes collision. Gruk, Urga, and established NPC artwork keep their previous art and animations.

Batch 4 adds 149 transparent 32×32 RGBA icons and their manifest under `public/assets/blackroot/beyond/icons/`. Active art is matched to existing IDs in `src/orcvillage/assets/ItemArt.ts`. Inventory, equipment, crafting, the cookbook, Riverhaven trades, desktop gathering and loot notices, and Chronicle discoveries reuse the same mappings. Item rarity stays in the UI and supplies the border color independently of the PNG. Existing leather equipment, fish atlas artwork, and the original provisions and iron icons remain in use. The remaining files are an artwork library for future content.

The source sheet left disconnected fragments, alien outlines and parts of neighboring labels in some crops. Active cutouts with visible fragments were cleaned. For replacement art, deliver centered 32×32 RGBA PNGs with transparent padding, complete hard-edged silhouettes and no baked frames or labels. Species-specific berries, fungi and forage, dedicated shields, and frontier materials that have no clear equivalent still need that treatment.

Existing atlas art and native pixel graphics still provide placeholders for the categories below. Preserve the physics footprints and numeric world coordinates when replacing assets. Export transparent sRGB PNGs, use hard pixel edges and render with nearest-neighbor filtering.

| Art | Proposed file | Technical specification |
| --- | --- | --- |
| Meadow camp, hives and pond vegetation | `frontier/meadow-props.png` | Atlas of 32×32 tiles. Bedroll and hive use grounded center-bottom pivot. Pond vegetation stays outside the water footprint or in a purely decorative layer. |
| Copper Creek cave mouth, sluice and bridge | `frontier/creek-props.png` | 16×16 tile atlas. Mouth uses four 32×32 cells with a separate foreground lintel. Bridge deck must cover the 70×28 and 70×24 walkable footprints. Water overlays stay behind the deck. |
| Briarwood cabin, resin logs and shrine | `frontier/briarwood-props.png` | 32×32 tile atlas. Cabin base and roof in separate layers. Roof may extend beyond the 47×22 collision footprint. Resin log and shrine pivots at ground center. |
| Ruin walls, doorway, cistern and caches | `frontier/ruins-tiles.png` | 16×16 tile atlas with upright wall bases and separate cap tiles. Keep the watch court’s south opening at world X 262–286 and leave its player lane clear. |
| Species and boss sprites | `frontier/creatures/<id>.png` | 32×32 per frame for regular fauna, 64×64 for bosses. Four facing directions with at least idle 2, walk 4, telegraph 3, attack 4, hurt 2 and defeat 4 frames. Ground-center pivot. Keep the attack contact frame separate from the telegraph. |
| Harvest nodes and items | `frontier/resources.png`, `frontier/items.png` | 32×32 cells for node variants and 32×32 inventory icons. Separate healthy and depleted silhouettes where useful. Trees can use 48×64 sprites at a ground-center pivot. Keep named resources distinguishable without relying on tint alone. |
| Survivor art still needed | `frontier/survivors.png` | Identity-specific art for Vasha Pitchbinder, Drega Reedcutter, and Korr Mosswise. Use grounded frames matching the NPC scale, distinct tools and clothing, and separate portraits. Articulated movement can replace the seven supplied motion proxies when ready. |

The field bosses use distinct windups, ranges and movement rules. Articulated directional cycles and dedicated hurt and defeat frames remain production work. The ruin refuge uses a material turn-in. Additional dedicated quests, exotic equipment rarities, and full first-hour balance on clean saves are follow-up playtesting and content work.
