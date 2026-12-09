# Unified Blackroot development handoff

Branch: `feature/blackroot-unified-development`. The merge combines culinary checkpoint `8486bc4` (which includes desktop UI `76d8205`) with village checkpoint `6f21cfb`. Use `git log -1 --oneline` to identify the exact checkpoint; a commit cannot contain its own hash. This is a development checkpoint, not a production release.

The continuation from this checkpoint is recorded in the [village reconstruction handoff](VILLAGE-COMPLETION-HANDOFF.md).

## Included work and limitations

The candidate combines the desktop HUD and menus, culinary recipes and progression, and the village's expanded 720-by-890 coordinates, stable building plots, gates, farm sites, relocation and versioned legacy-coordinate migration. `Player.move` combines variable bounds and meal movement effects; save loading retains culinary state and recognizes expanded village coordinates. Existing save key `orc-village-v1` is unchanged.

The village is not functionally complete. Ground and road art still reflects the old map; building footprints, entrances, occlusion, residents, workers, geographical access and mobile/desktop gameplay require further reconstruction and verification. Cooking and desktop features also require integration playtesting. The modular building artwork and environmental assets are placeholders; see `DESKTOP-UI-HANDOFF.md`, `CULINARY-HANDOFF.md` and `DEVELOPMENT-HANDOFF.md` for artwork requirements and detail.

## Validation at checkpoint

All Blackroot `test/orc-*.test.cjs` scripts, including `orc-unified-save.test.cjs`, passed. The new fixture checks a legacy village save through repeated coordinate migration while preserving representative culinary state, farms, inventory and resource respawn. It is not exhaustive. `npm run typecheck:orc` and `npm run build` passed; Vite reported dynamic-import and chunk-size warnings. `npm ci` reported one moderate and two high dependency vulnerabilities; audit and address separately.

The Chromium desktop suite passed its initial desktop navigation, equipment, inventory, crafting, village and journal block, then failed its 1280x720 HUD bounds assertion: in that headless environment the page had switched to `orc-mobile` under Auto display mode. `MobilePreferences.ts` uses `(any-pointer: coarse)` and a short-side threshold; the cause of that emulation state was not conclusively determined. Full browser coverage, mobile controls, regional travel, building entrances, cooking interaction, desktop preferences, physical-device layouts and repeated production/village/culinary/unified save-reload scenarios remain unverified. Do not describe these as passed.

## Preserved material

Remote checkpoint branches `checkpoint/blackroot-original-source-20261204` and `checkpoint/blackroot-mobile-preview-local-0b24a76` preserve reviewed local source and mobile commits. `checkpoint/blackroot-alternate-ui-art-20261204` preserves 23 alternate UI PNGs; they were checked for valid PNG signature, size and obvious token/private-key patterns, but have not been integrated or visually reviewed. The nine original narrative-library files matched the culinary branch byte for byte. Other original checkout documents, design references, artwork, ZIPs and screenshots remain local pending provenance and duplication review; they were not uploaded. The two local backup archives from reconciliation are not remote checkpoints. Never commit `.browser-profile`, `node_modules` or backup archives.

## Resume on another computer

```powershell
git fetch origin
git switch -c feature/blackroot-unified-development --track origin/feature/blackroot-unified-development
npm ci
npm run typecheck:orc
npm run build
Get-ChildItem test/orc-*.test.cjs | ForEach-Object { node $_.FullName; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }
```

If the branch already exists locally, use `git switch feature/blackroot-unified-development` and `git pull --ff-only`. Read the three handoffs above before resuming. First reproduce and diagnose the desktop/mobile mode failure using an isolated browser profile outside the checkout, then verify combined save migrations and gameplay before continuing village reconstruction. Do not deploy or merge to main without a new instruction.
