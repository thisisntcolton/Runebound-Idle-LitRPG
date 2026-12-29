# AOD-ART-001 — Living Workforce & Adventurers' Guild

Runebound: Age of Dominion · original art-only pack.

## Runtime

- Nine new specialist worker identities mapped to existing **skill keys**.
- Four independently drawn work key poses per worker: ready, windup/preparation, contact/work, recovery. Frame 0 is also the standing idle.
- Seven professional adventurer role reference sprites plus the Guildmaster, and a matching roster portrait for each.
- PNG RGBA atlases with 192 × 192 cells and common floor pivot (96, 180). Use manifest rects and anchor rather than guessing from the source board.
- Individual standing actors and 96 × 96 derived roster portraits. Use the full actor in skill/workforce and guild interfaces; portraits are compact roster art.
- Source sheets are review masters, not runtime files.

The workforce artwork is keyed to woodcutting, mining, fishing, smithing, cooking, alchemy, farming, thieving and runecrafting. Guild roles warrior, ranger, mage, healer, rogue, engineer, scholar are proposed presentation keys; guildmaster is a non-recruitable reference NPC. Codex must map to the actual registered employee/party ID, not create gameplay from an atlas.

## Integration

Import runtime assets only. Use one atlas per three work types and load lazily. Render at a consistent game-specific height, planted pivot; do not use animation to trigger extra skill actions. Cycle poses are illustrative; the host chooses actual contact based on the existing completion events. Pause visual motion when a worker is paused/starved/unpaid or the UI is hidden; reduced motion uses frame 0. Do not play a sound on every illustrated frame.

Guild actors are **standing reference sprites**, not a finished movement/combat atlas; use the actual assigned party member and retain their real equipment/data. Do not imply the generic reference clothing is an equipped armor inventory. Future party walk/attack/defeat cycles will be a separate asset round if the guild needs in-world actors. Existing household expedition/pet/legacy art remains unchanged.

The PNG output is physically cropped to independent cells and aligned by lower-body center. The short loops are four drawn poses (not directional walking or a full 8-frame bespoke idle), so expect stylized motion; adjust transitions during integration. Portraits are original actor crops rather than separate generated faces. Original source boards contain small anti-aliasing/color artifacts; review silhouettes at game scale.

No game code, stats, fees, saves, quests, items, skill registry, server, main branch or deployment is changed by this pack.
