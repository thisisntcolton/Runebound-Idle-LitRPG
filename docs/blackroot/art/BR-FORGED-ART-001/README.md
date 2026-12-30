# BR-FORGED-ART-001 — Sword, Shield & Hood

Original Blackroot equipment pilot artwork; candidate for creative review.

The six runtime sheets are in `public/assets/blackroot/living/gruk/overlays/`. All are 256×288, RGBA PNG, 4×4 cells of 64×72, rows south/west/east/north, common declared foot pivot (32,64). Column 3 is the sword contact frame.

- Iron Sword: `weapon=sword`.
- Wooden Shield: `offhand=shield`.
- Leather Hood: `head=hood`.
- North sword/shield behind body; other directions in front; hood above body.
- Guard body is canonical idle translated +8,+12 without resampling; the renderer supplies the brace transform.
- Sword body is an artwork candidate regenerated from canonical Gruk's axe action sheet. It has minor pose, silhouette and proportion differences and is not an exact pixel-preserving reconstruction.

`validation.json` records file-level SHA-256 values, native dimensions, transparency, and cell bounds. All 96 cells are populated, RGBA8, with no pixels touching cell boundaries. The guard translation matches source visible pixels and alpha.

The two composite PNGs are static examples, not in-game renderer captures. The original generated masters remain in the standalone art handoff pack rather than duplicating them as runtime files.

Import and activate using the existing pilot renderer only after checking visual continuity, actual equipment-state changes, grip and head position, north layer ordering, transitions, brace behavior, legacy saves, performance, and mobile Safari. Keep other equipment and animations on existing fallback art. No combat mechanics or other games should change.
