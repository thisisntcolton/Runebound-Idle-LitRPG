# Blackroot World Atlas v1

Design only. No runtime changes.

## Existing geography

Archived Wilderness.ts from v0.88 lists ten maps, nine in a 3×3 grid and Riverhaven east of Riverbend. Preserve numeric IDs and all existing links until current branch audit.

```text

Ashen Peaks (0) | Deep Ironwood (1) | Goblin Territory (2)

Hunter’s Glade (3) | Blackroot (4) | Riverbend (5) — Riverhaven (9)

Abandoned Mine (6) | Outer Woods (7) | Bandit Camp (8)

```

## Region catalog

### Blackroot

Heartlands · archived-existing · legacy ID 4

Purpose: Rebuild and manage village. Proposed landmark: Chronicle Monolith. Resources: wood, food. Return loop: construction and residents. Inspiration: Blackroot Basin.

### Riverhaven

Heartlands · archived-existing · legacy ID 9

Purpose: Trade and relationships. Proposed landmark: Silversash Bridge. Resources: trade goods. Return loop: merchant contracts. Inspiration: Riverhaven Crossing.

### Riverbend

Heartlands · archived-existing · legacy ID 5

Purpose: Fishing and water. Proposed landmark: Maiden’s Veil waterfall. Resources: willow, river fish. Return loop: rare fish. Inspiration: Weeping Willow Reach.

### Hunter’s Glade

Heartlands · archived-existing · legacy ID 3

Purpose: Hunting and early combat. Proposed landmark: Standing stones. Resources: meat, hides. Return loop: rabbit encounters. Inspiration: Sun-Dappled Meadows.

### Deep Ironwood

Wilds · archived-existing · legacy ID 1

Purpose: Woodcutting and hunting. Proposed landmark: Ancient Ironwood. Resources: ironwood, fungi. Return loop: Fenrir trophies. Inspiration: Whisper-Wood.

### Outer Woods

Wilds · archived-existing · legacy ID 7

Purpose: Exploration and combat. Proposed landmark: Ruined campsite. Resources: herbs, trophies. Return loop: roaming encounters. Inspiration: Briar-Thorn Thicket (motifs only).

### Goblin Territory

Wilds · archived-existing · legacy ID 2

Purpose: Goblin conflict. Proposed landmark: Smelting pits. Resources: copper, iron. Return loop: existing Goblin King. Inspiration: Cinder-Scar Hills / Skrag-Krag Ridge.

### Bandit Camp

Wilds · archived-existing · legacy ID 8

Purpose: Bandit encounters. Proposed landmark: Red-Cloak barricades. Resources: salvage, gold. Return loop: bandit loot. Inspiration: Briar-Thorn Thicket.

### Ashen Peaks

Reaches · archived-existing · legacy ID 0

Purpose: Advanced mining. Proposed landmark: Ember pass. Resources: coal, iron. Return loop: mineral routes. Inspiration: Iron-Tooth Foothills (partial motifs).

### Abandoned Mine

Reaches · archived-existing · legacy ID 6

Purpose: Dungeon exploration. Proposed landmark: Collapsed gallery. Resources: ore, crystals. Return loop: underground loot. Inspiration: Glimmer-Vein Caverns (upper galleries).

### Whispering Bog

Reaches · proposed · legacy ID None

Purpose: Wetland fishing and foraging. Proposed landmark: Sunken Idol of Ghor. Resources: bog iron, fungi. Return loop: aquatic collections. Inspiration: Whispering Bog.

### Amber Coast

Reaches · proposed · legacy ID None

Purpose: Coastal trade and fishing. Proposed landmark: Shipwreck cove. Resources: saltwater fish, amber. Return loop: tide caves. Inspiration: Amber Coast.

### Deep-Root Caverns

Shattered · proposed · legacy ID None

Purpose: Ancestral exploration. Proposed landmark: Root-Warden chamber. Resources: deep iron, cave fish. Return loop: ancestral lore. Inspiration: Deep-Root Caverns.

### Sunken Salt-Flats

Shattered · proposed · legacy ID None

Purpose: Desert gathering. Proposed landmark: Leviathan bones. Resources: salt, sulfur. Return loop: merchant routes. Inspiration: Sunken Salt-Flats.

### Ashen-Hold Ruins

Shattered · proposed · legacy ID None

Purpose: Ancient history. Proposed landmark: Basalt citadel. Resources: relics, runestones. Return loop: wonder plans. Inspiration: Ashen-Hold Ruins.

### Blood-Fang Bastion

Shattered · proposed · legacy ID None

Purpose: Clan diplomacy. Proposed landmark: Arena. Resources: war-steel. Return loop: clan relations. Inspiration: Blood-Fang Bastion.

### Frost-Fang Tundra

Frontier · proposed · legacy ID None

Purpose: Arctic survival. Proposed landmark: Aurora pass. Resources: frost herbs, hides. Return loop: rare trophies. Inspiration: Frost-Fang Tundra.

### Shattered Spire Isles

Frontier · proposed · legacy ID None

Purpose: Maritime exploration. Proposed landmark: Storm lighthouse. Resources: storm glass. Return loop: island collections. Inspiration: Shattered Spire Isles.

### Obsidian Maw

Frontier · proposed · legacy ID None

Purpose: Volcanic mastery. Proposed landmark: Obsidian bridge. Resources: star iron. Return loop: lava fishing. Inspiration: Obsidian Maw.

### Star-Fall Sanctuary

Frontier · proposed · legacy ID None

Purpose: Completionist mastery. Proposed landmark: Celestial monolith. Resources: star timber. Return loop: grandmaster discoveries. Inspiration: Star-Fall Sanctuary.

## Reconciliation decisions

Keep existing names and IDs. Gemini names are inspiration, not automatic renames. Fold Skrag-Krag into Goblin Territory, Glimmer-Vein into Abandoned Mine, and alpine motifs into Ashen Peaks only where compatible; standalone versions remain future candidates. Deep Ironwood retains its approved local blueprint. No new lore resolves the Goblin attack.

## Progression

0–10h survival; 10–25h village; 25–50h tribe; 50–100h fortified settlement; 100–250h regional power; 250–500h united clans; 500–1000h+ civilization. These are aspirational pacing bands, not time locks. Territories are thematic, not strict unlock order.

## Travel and preservation

New links are proposals, bidirectional by default. Do not change legacy edge exits, quest IDs, fishing habitats, spawn persistence or save indices. Allocate new runtime IDs only after branch audit. Keep a recoverable old layout, migrate invalid positions to safe entrances, preserve resource timers by stable ID, validate round-trip travel and quest reachability. Avoid mandatory long travel for routine chores; optional shortcuts require discovery.

## Production sequence

Finish Deep Ironwood pilot; then Outer Woods, Ashen Peaks, Abandoned Mine, Whispering Bog; then Riverbend, Riverhaven, Blackroot and remaining legacy combat maps. Add distant regions in later batches. Use shared terrain and object library, regional landmarks, per-zone ambient loops and performance budgets confirmed by Codex.

## Sources and limitations

Gemini world design bible (supplied ZIP), Deep Ironwood blueprint (supplied ZIP), archived v0.88 Wilderness.ts. New landmarks, routes and merges are design decisions, not verified live content. No current repository access. No finished tiles, collision geometry, audio or engine changes.