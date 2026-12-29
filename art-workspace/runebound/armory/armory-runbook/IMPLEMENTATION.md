# Engineering handoff and release gates

## Workflow
Create isolated feature branch from latest approved Runebound integration baseline (coordinate with active Portal Realms Milestones 2–4). Keep main/production untouched. Inspect AGENTS.md and current save/server, state, inventory, skill, battle, class and test files. Review `../../RB-ART-004-living-hero/` and `../RB-ART-005-plate-mail/` by resolving paths from the Runebound art workspace. Art source lives on the art-only branch, not runtime. Do not import the whole art workspace into public assets. No other game changes.

## M0 — Contract
- Record exact item IDs, action IDs, current caps, source paths and authoritative combat/equip/skill/town events. Compare against actual Beyond the Gate branch if merged later.
- Cross-reference old runbook items.csv and Portal Realms catalogs for duplicate names, inputs and semantics; reconcile alias decisions with owner before registering anything. Item IDs are permanent.
- Inventory and server-side sanitization, cloud sync, import/export, reset, Ascension and old-tab behavior: inspect whitelist and unknown fields. Existing seven slots valid, old saves unchanged. Server-first additive support for any new skill/slot/preset; old client must never overwrite richer saves.
- Build deterministic fixture matrix for representative tiers, all 8 classes, actual enchant levels, complete and mixed gear, old persistent saves. Record baseline economy, DPS, rewards and offline outcomes. Propose gated stats and simulation report. No gameplay change in M0.

## M1 — Visual pilot & mail sidegrade, gated
- Import only approved runtime atlas sizes and mapping metadata; renderer uses exact **state.equipment** items, actual look (all 12 fields) and actual class. Map legacy 28 plate IDs without renaming or changing stats. Prior armor not owned is never rendered as equipped. Mixed actual equipment layers integrated into Living Hero at its anchors. Unknown item keeps original icon/fallback, no fictional armor replacement. Unarmored slot retains base body; class clothing cosmetic only. Helmets hide/unhide visually; face stays visible where possible.
- Verify data contract in Armory art pack; keep legacy icon fallback and simple/reduced-motion view. Use authoritative visual event phases across idle, approach, melee, cast, ranged, guard, hurt, defeat, victory, recover. Stage HP, rewards, XP, pet, food and RNG identical. Avoid replacing entire SVG every tick; preload only relevant atlases and cache crop surfaces. Keep frame timing host-authoritative.
- Only after approval register selected Mail tiers via existing item registry pattern. Existing slots only, no new skill or hard class lock. Include recipes, inventory icons, tooltip and compare. New IDs prefixed `arm_mail_`; confirm no collisions. Test equip, unequip, sale, buy, enchanting, recovery, mixed tiers, class change and save roundtrip. Use sample pilot tiers I, IV, VII, then remaining if approved.
- Tests for actual client combat events and real player-owned equipment. Existing outfit never changes face/save. Compare exact legacy deterministic outcomes.

## M2 — Armor families and weapons
- Integrate future Armory/RB-ART-006 and 007 after art review; exhaustive mapping of all approved recipe and drop item IDs. Add Leather/Cloth gradual trainable loops only after server contract for new skills. Start with existing materials and region-specific production where allowed. New weapon flavors initially existing attack/strength mechanics; no unimplemented stats.
- Increment by tier/recipe batch; build separate feature commit per slice after user approval. All class signatures remain existing. Validate all class/equipment combinations, food, XP, gold, crafting offline. Price recipe progression and cross-realm landed cost. No duplicated loot or stranded input.
- Existing cap 99→199, reset and town persistence remain unchanged; no major pace change to Fate Shards, demand or Ascension.

## M3 — Named sets, loadouts and collection
- Registry field `setId`, normalized slot IDs/family/tier, explicit effect IDs and supported effects. Authoritative effect aggregator must only consume equipped IDs. No level granted by art.
- Loadout UI and save contract: preserve source IDs, active slot ownership and enchant state, handle deleted/sold inventory, duplicate requests atomically. Server-first and stale-tab protections. New fields optional, defaults empty; old saves are unmodified until using the feature. No extra reward for swapping.
- Define behavior on Ascension/migration from actual current policies: discard ordinary gear only where the existing reset already does, do not make loadouts restore lost gear. Preserve permanent collections only if separately allowed. Reset progress clears all player-owned Armory additions according to existing safe reset generation. No import resurrects pre-reset gear.
- Integrate named sets one at a time, tests count actual equipped pieces, triggers, caps and real loot integration. Do not promise all 6 effects until real mechanics approved.

## M4 — Accessory and enchant extensions (optional)
Server schema first. Explicit offhand/two-handed compatibility, no silent purging or overwriting equipped old items. Validate atomic moves and full inventory behavior. Roll back via disabling feature/effects while data retained; don't deploy an old server that strips fields. Existing enchant-by-ID retained; no accidental duplicate rank upgrades. Introduce new effect cap only after simulation and review.

## M5–6 — Endgame, release and QA
- Advanced regional materials and class synergies only after respective Portal/Classes milestones. Run one coherent new-player and Era II staged playthrough, multiple class builds with mixed gear and old saves.
- Unit tests, content reachability/ID checks, server/API integration (throwaway DB), browser desktop/mobile 320–1440, keyboard/touch/escape, reduced motion, live stage events and floor alignment; on a **physical phone** before production. Report Safari/Firefox/real phone status accurately. Fix new regressions; record inherited test failures separately rather than overriding them.
- Measure memory/art download (one tier atlas per active loadout or shared cache, no 14 atlas preload by default). Target no significant stage FPS or initial-load regression; benchmark low-end/mobile and stage toggle. Include representative screenshots and motion sample.
- Check resets and Ascension with existing saves containing items/enchants, named gear, current era, plots, shipments. Replay time/offline. Two devices, stale page, rollback protection. Regression across existing games without modifying them.
- Add opt-in feature flag to hide NEW recipes/drops/effects without erasing new items or user-owned data; stable legacy fallback. Art-only rollback independent from gameplay. Review server rollback risks and preserve saves. Do not merge, push or deploy without explicit authorization.

### Handoff report
List commit/branch scopes, actual registered item IDs/counts, screenshots, test paths and results, balance tables, save parity and migration, asset manifests loaded/unused, remaining gaps, rollback/remediation plan, and independent approvals required. Explicitly distinguish art complete, feature built, preview, production live.
