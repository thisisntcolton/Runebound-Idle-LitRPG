# Artwork and animation requests

No new artwork is required for BR-MP-001. Existing colorful pixel-art Gruk, tree sprite, village ground painter and mobile joystick assets are reused unchanged. Online player nameplates identify authenticated players; NPC nameplates remain unchanged/absent. Fixed `gruk` appearance is the only supported visual; no unsupported equipment or cosmetic ownership is invented.

## Current runtime contract

- `src/orcvillage/assets/sprites/gruk.png`: existing 48×56 cells, four direction rows, eight frames per row. Facing 0 south, 1 west, 2 east, 3 north. Walk frames 0–3 within each row at 9fps; idle frame 4. Runtime origin `(0.5,52/56)`, scale 0.85, ground-Y depth.
- Existing tree image and village terrain generation retain their original proportions/palette. Immutable collision centers/radii are in the shared region definition, not inferred from painted pixels.
- Nameplates are text overlays, not permanent NPC labels or replacement sprites.

## Deferred requests, only if future cosmetics are approved

P2: distinguishable Gruk cosmetic variants using the exact existing sheet dimensions, row order, cell count, timing and bottom foot anchor; transparent PNG; naming `gruk-online-<approved-variant>.png`. Reference existing `gruk.png`, do not regenerate proportions or invent armor frames. No variant is needed or loaded now.

Future combat artwork requirements must come from the actual accepted Art of War animation specification, not this networking branch. ChatGPT owns original sprite sheets/art packages; runtime integration remains a Codex task.
