# Idle Realms — Art Workspace

This branch is the review and production-art staging area for Idle Realms. It is separate from runtime assets and the production branch. No gameplay features are implemented here.

## Games

- [From Ale to Empire](ale-to-empire/) — merchant, characters, environment, props, and interface art.
- [Blackroot — The Living Tribe](blackroot/) — current-state audit, 24-pack production roadmap, technical standards and catalog snapshot.
- [Runebound — Beyond the Last Flame](runebound/) — RB-EXP-001 expansion runbook, named content catalogs, [RB-ART-002 first-fights art](runebound/RB-ART-002-first-fights/), [RB-ART-003 original bestiary](runebound/RB-ART-003-original-bestiary/), and Portal Realms production packs. 
- [Idle Hub — Realmfolk](idle-hub/) — shared avatar visual direction, four-direction starter avatar pilot, and future home, trophy and social art packs.

Additional game directories are created as art work starts, rather than reserving empty placeholders.

## Layout and workflow

Each game has a directory and a pack index. Each numbered pack holds its review-ready atlas or sprites, machine-readable metadata, preview, source art where available, and an art/validation note. Original source art is retained outside the public runtime bundle.

1. Produce and visually inspect assets.
2. Normalize actual runtime sprites with their native frame size, transparent boundaries, anchors, and direction/frame ordering.
3. Record limitations and animation timing in the pack manifest or README. Do not claim successful in-game tests until they occur.
4. Obtain owner approval before integrating any assets into gameplay code or moving approved runtime assets into `public/assets/<game>/`.
5. Create a separate implementation branch for integration if requested. Do not merge this art workspace or deploy it to production without explicit authorization.

The branch excludes automatic Vercel builds using a branch-specific non-production setting. Do not copy that setting to main unless separately requested. For future assets, add a new pack or revise an existing pack with a documented change; keep source files and stable asset IDs intact.

This workspace is not a replacement for existing live artwork. No existing runtime sprites or saves are modified.
