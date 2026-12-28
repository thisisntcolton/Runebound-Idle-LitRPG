# PR-ART-003 technical validation

Validator: `node scripts/validate.mjs`. Local result:
```json
{
  "filesChecked": 126,
  "cellCount": 257,
  "actorFrames": 130,
  "distinctActorAlphaShapes": 130,
  "creatures": 5,
  "skillFrames": 32,
  "skillTools": 12,
  "bridgeIcons": 6,
  "itemIcons": 30,
  "achievementEmblems": 5,
  "sourceMasters": 23,
  "allHashesAndDimensionsValid": true,
  "allCellsNonemptyAndTransparentBorder": true,
  "clipIndicesAndContactValid": true
}
```

- 126 manifest-listed files checked for byte counts, SHA-256 and matching decoded dimensions.
- 257 actor, skill, FX and static sprite cells verified nonempty with completely transparent outer borders, in-bounds rectangles, valid pivots and valid clip indices. All 130 actor alpha shapes distinct; both 16-frame worker sequences also distinct.
- 30 catalog regional item names, 6 additional bridge names, 5 exact enemy IDs, 5 achievement IDs and expected scene/asset counts checked.
- Contact sheets manually inspected on neutral matte, including creature roster, serpent, lynx, boss, work actions, 30 inventory icons, bridge icons, tools, props, emblems, trophy, NPC pairs, outpost stages and environment/stage mockups. No gross opaque background or displaced neighbouring subject evident in these previews. Serpent and tool masters were revised to correct background alpha.
- Source grids are generated art with hand-like variability. Some frames touch internal source cuts (lynx, colossus, resource atlas and props); the export adds transparent padding but cannot reconstruct a clipped leaf/claw/branch. A tiny stray light fragment near an awning is visible in the prop preview. Minor edge defects, pose-to-pose silhouette variation and positional jitter may require further polish after runtime review. No claim of pixel-perfect animation.
- Only canonical side-facing combat sequences are supplied. NPC body/portrait sets are static; skill workers depict the activity, not a four-direction character or customizable hero. Backgrounds are flat stage art, not segmented parallax/tilemaps.
- Visual cues, placements, scale, timings and item slugs are proposals; exact game behavior is not tested. No gameplay code, real UI, save migration, balance test, browser performance test, or live deployment was part of this art delivery. Stage mockups omit the hero and interface intentionally.
