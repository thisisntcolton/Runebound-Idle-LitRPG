# Five regions beyond Aurelion

## Gate and progression

First regional access is proposed to require the **lifetime Aurelion clear plus the Last Flame completion** (not just combat level or Priest bypass), so someone who already cleared the finale can get a meaningful follow-up. Region 1 offers an early endgame bridge and can be prepared before breaking the cycle. Proposed Regions 2–5 require Era II/Break the Cycle and preceding region's first boss clear. In any future-approved Ascension design, permanent discoveries/region certifications and first-clear awards remain; readiness (gear/stat/consumables) is assessed by combat availability and risk rather than resetting first-clear flags. If existing mechanics make older clears inaccessible after reset, Codex reconciles that with the owner rather than silently shifting progress.

Enemy labels below refer to **displayed monster levels**, NOT the player combat-level threshold. Current combat level is floor((Attack+Strength+Defense+Hitpoints)/3); a fixed 199 label is not the same as a Lv199 skill. Region stats must be simulated against plausible earned skill levels, old and new BiS gear, talent ranks, food, hit chance, damage reduction and all 13 classes. Baseline Aurelion: HP 3200, attack 300, maxHit 95, defense 350, speed 3000ms. Illustrative relative boss HP anchors 1.2x/1.6x/2.1x/2.8x/3.6x (3,840/5,120/6,720/8,960/11,520 HP) are **initial playtest seeds only**, not final game data. Do not scale attack, defense and HP all by the same multiplier; maintain hit chances and viable costs, meaningful counterplay, measured time-to-kill. Distinct basic mechanic per boss—not just bigger HP. Provide all old and new classes a viable build. Final region highest difficulty; optional mastery modifiers only AFTER first clear.

| Zone ID | Region | Enemy level labels | Identity | Boss signature | New items / quests |
|---|---|---|---|---|---:|
| rbx_cinderwake | Cinderwake Expanse | 100–112 | Aftermath of the Last Flame, black glass, embers and broken spire paths | Heat buildup resolved by guard/prep, recover after vents | 30 / 8 |
| rbx_glassmarsh | Mirrorfen | 113–130 | Rain-drenched crystal wetlands and reflections; bypass signs of failing System | Distinguishable true/mirror windows, accuracy vs survival | 30 / 8 |
| rbx_archive | The Hollow Archive | 131–150 | Ruined indexing halls/reality behind the Wastes, pale runes, dark ink and ash | Seal charges; disrupt with timed strike/utility and capped damage windows | 30 / 8 |
| rbx_engineworks | Astral Engineworks | 151–172 | Ancient celestial mechanisms, brass/indigo, machinery maintaining the boundary | Alternating shield/overheat; prepare consumables, exploit opening | 30 / 8 |
| rbx_crown | The Unwritten Crown | 173–195 | Realm outside the System's map, fractured sky and a crown-shaped horizon | Three readable phases and real enrage warning; auto-battle preset viability | 30 / 8 |

First-clear boss gates wired to actual authoritative engine event and lifetime state. Bosses are one-attempt encounters or explicit replay once cleared; not repeat-respawn infinite free rewards. Basic opponents can be repeat-farmed; elites supply crafted gear materials and combat quest progression. Boss mechanics need actual data/resolver and event contracts, not just decorative cut-ins. Always support accessible static tell and autonomous viable strategy; no mandatory twitch click. Boss defeat isn't a death of the player avatar or new Ascension.

## New region enemy roster (25)

All actor IDs are proposed and distinct from the current registered monsters. Suffix boss gates permanent clear, exact progression state remains an implementation decision.

### 1. Cinderwake Expanse — charcoal rock, vermilion and gold

| Enemy ID | Display name | Tier | Attack / animation identity |
|---|---|---|---|
| rbx_cinderwake_ashling | Ashling | regular | Crouch and cinder spit; scatter/quiet ember defeat |
| rbx_cinderwake_glassback | Glassback Ram | regular | Horn windup and grounded ram; black obsidian flanks |
| rbx_cinderwake_pyrewisp | Pyrewisp | regular | Floating ember bursts, fade at defeat without hiding loot |
| rbx_cinderwake_warden | Cinderwake Warden | elite | Molten-armored spear sweep, obvious armor recovery |
| rbx_cinderwake_boss | Vharos, Keeper of Embers | boss | Ash-armored drake-like sentinel, heat buildup shows glowing seams, heavy plume strike and cooling window. Aurelion remains singular. |

### 2. Mirrorfen — blue-green water, silver reflections and lilac glass

| Enemy ID | Display name | Tier | Attack / animation identity |
|---|---|---|---|
| rbx_glassmarsh_reedstalker | Reedstalker | regular | Swamp lizard spring and retreat |
| rbx_glassmarsh_shell | Prismback Shell | regular | Crystalline crab pinch and defensive tuck |
| rbx_glassmarsh_moth | Mirror Moth | regular | Wing beat and floating dust pulse |
| rbx_glassmarsh_hunter | Glassfen Hunter | elite | Wet cloak, spectral bow, readable projectile |
| rbx_glassmarsh_boss | Selith, the Fractured Reflection | boss | Serpentine crystal entity; visible true form, deceptive reflection as visual decoy (no fake HP) |

### 3. The Hollow Archive — ivory vellum, ink and oxidized copper

| Enemy ID | Display name | Tier | Attack / animation identity |
|---|---|---|---|
| rbx_archive_inkbound | Inkbound Scribe | regular | Paper blade and spilled ink effects |
| rbx_archive_indexer | Lost Indexer | regular | Mechanical floating pages, glyph strike |
| rbx_archive_dreadleaf | Dreadleaf | regular | Living parchment beast, folding bite |
| rbx_archive_censor | The Censor | elite | Masked armored archivist, stamping hammer |
| rbx_archive_boss | Curator of the Broken Index | boss | Tall animated book construct, seals orbit during charge and shatter at true contact |

### 4. Astral Engineworks — copper, midnight indigo and turquoise

| Enemy ID | Display name | Tier | Attack / animation identity |
|---|---|---|---|
| rbx_engineworks_spark | Spark Runner | regular | Tiny articulated automaton, leaping spark |
| rbx_engineworks_piston | Piston Hound | regular | Clockwork quadruped piston lunge |
| rbx_engineworks_orb | Orrery Eye | regular | Floating concentric-ring sensor, beam tell |
| rbx_engineworks_foreman | Starforged Foreman | elite | Large bronze body, hammer pressure |
| rbx_engineworks_boss | The Meridian Engine | boss | Mechanical celestial titan, shield arc and overheat vent, complex defeat held on ground |

### 5. The Unwritten Crown — ink-dark starfield, pale gold and dawn

| Enemy ID | Display name | Tier | Attack / animation identity |
|---|---|---|---|
| rbx_crown_echo | Crownless Echo | regular | Shifting humanoid silhouette, readable weapon strike |
| rbx_crown_quill | Starquill Roc | regular | Wings, dive and grounded defeat |
| rbx_crown_knight | Unwritten Knight | regular | Dissolving seal armor, deliberate greatsword |
| rbx_crown_herald | Horizon Herald | elite | Tall masked rune-caster, burst and recovery |
| rbx_crown_boss | The Unwritten Sovereign | boss | Ancient crown-bearing figure with three real phase states: oath/ward, rupture, last dawn. No invulnerability without documented counter. |

## Per-zone delivery checklist

- 1 original combat panorama with clear stage/readable ground, optional boss variation; 5 full enemy action kits with side views, exact actor IDs, contact/defeat frames and optional phase FX. Class/weapon overlays in existing hero packs.
- 30 unique inventory definitions from catalog (six material/refines, seven universal gear, five class-flavored weapons, four consumables, three tomes, three valuable/collectible, two utility components). Exact named loot and craft requirements reviewed before coding. No untraceable sources or dead ends. Boss materials and first-clear certified trophy usable across loop.
- 8 named quests (3 progression chapter, 5 side); measurable event objectives; first-clear flag, no reward repeats. Regional encounter tags, bestiary descriptions/discovery.
- 3–5 timed/simmed representative builds; miss rate, kill time, net food/consumables/gold per hour, rare drop expected acquisition, leveling pace, compare to previous zone, existing Rifts/Descent and older farming. Sidegrades should not make older materials useless.
- First-clear and repeat, retreat/death, enter before prerequisites, reload and wrong-era tests; restore old saves; art stage in desktop/mobile screenshots. No interdependent region locked by item consumed on accident: gate with state flag, recipe materials other ways to recover.

**Quest implementation:** store these new main quests as a separate expedition chapter track in Journal (or support concurrent main tracks), not as an unconditional new suffix that blocks existing Era II quests such as Ledger, Syndicate recovery and the Deep Grey. Evaluate first clear lifetime state and already completed Last Flame on migration; never force an old player to repeat an earned award. Quest awards remain one-time and separate from repeat farm loot.
