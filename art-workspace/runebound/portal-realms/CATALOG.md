# Portal Realms · Proposed content catalog
## RB-PR-001 companion · version 0.1

This catalog is the **target net-new content budget**, not existing game data. All names, IDs, stats, recipes and rewards are proposals. Before importing, compare against current registries and the previous Beyond the Last Flame catalog on the art branch. Never rename/delete shipped IDs, duplicate an already shipped reward or inflate totals by counting decoration, alternate recipe variations or generated enemies. If the old concept already shipped, reuse it and record a one-to-one reconciliation. Work in one world at a time. Lock exact sources, costs, effects, skill gates and drop rates after M0 simulation and appropriate owner art approval.

| Batch | Quests | Achievements | Items | Enemy types |
|---|---:|---:|---:|---:|
| Hearthwick / bridge | 10 | 5 | 50 | 0 |
| Emberforge | 8 | 5 | 30 | 5 |
| Verdantia | 8 | 5 | 30 | 5 |
| Mirrorfen | 8 | 5 | 30 | 5 |
| Frostward | 8 | 5 | 30 | 5 |
| Astralis | 8 | 5 | 30 | 5 |
| **Total** | **50** | **30** | **200** | **25** |

15 main quests, 35 side quests; no mandatory rotating daily quests. 25 new enemies includes 5 bosses; Unwritten Crown is a finale trial using those bosses' proven mechanics, existing encounter framework and shared effects, not an unbudgeted 26th enemy/6th realm. A standalone new final boss can be considered separately after the launch. Repeatable contracts, cosmetic placeables and non-inventory titles do not count toward permanent totals.

## 1. Realm enemy roster

Proposed stable namespace `pr_<realm>_<slug>`. Give each enemy a recognizable distinct silhouette; no variation that is merely recolored. Suggested encounter order is local, not a fixed global level scale; the first two realms should be comparable in difficulty. Simulate every class, health/food use and kill time before choosing actual stats. All mechanics are legible and auto-strategy viable.

| ID | Enemy | Trait / readable combat cue | Primary materials |
|---|---|---|---|
| pr_emberforge_cinder_mite | Cinder Mite | scuttling segmented crawler; sparks signal spit | Cinder Iron, Slag Pearl |
| pr_emberforge_basalt_shell | Basalt Shell | heavy plated reptile; closes shell before guard | Basalt Plate, Cinder Iron |
| pr_emberforge_forge_wraith | Forge Wraith | drifting soot specter; visible ember cast | Heatstone, Slag Pearl |
| pr_emberforge_brass_jackal | Brass Jackal | agile scrap-metal hound; short pounce tell | Brass Cog, Smelter Flux |
| pr_emberforge_crucible_warden | **Crucible Warden** | hulking furnace guardian; heat pulse then cooling window | Warden Core, Ember Steel; first-clear proof |
| pr_verdantia_mossback_hare | Mossback Hare | springing woodland prey, evasive bounds | Mossback Pelt, Wild Berries |
| pr_verdantia_thornstag | Thornstag | broad antlers, charges after pawing | Thorn Antler, Mossback Pelt |
| pr_verdantia_canopy_serpent | Canopy Serpent | vine-colored snake, coiled poison tell | Verdant Resin, Silk Sinew |
| pr_verdantia_briar_lynx | Briar Lynx | stalking cat with leaf ruff, short lunge | Mossback Pelt, Silk Sinew |
| pr_verdantia_greenheart_colossus | **Greenheart Colossus** | ancient tree spirit with branch arms; root wave and regeneration pause | Heartseed, Ancient Timber; first-clear proof |
| pr_mirrorfen_mire_skimmer | Mire Skimmer | water insect with translucent wings, darting attack | Lens Glass, Marsh Salt |
| pr_mirrorfen_lantern_eel | Lantern Eel | luminous crest, electric charge pulse | Eel Oil, Mire Pearl |
| pr_mirrorfen_siltbound | Siltbound | clay-and-reed humanoid, slow crushing strike | Silt Clay, Salvaged Fitting |
| pr_mirrorfen_echo_mimic | Echo Mimic | distorted reflection in water, visible false duplicate | Reflection Shard, Lens Glass |
| pr_mirrorfen_quay_oracle | **Quay Oracle** | masked amphibian mage, alternates marked reflections and true strike | Oracle Sigil, Moonleaf Extract; first-clear proof |
| pr_frostward_snow_prowler | Snow Prowler | white-gray feline, crouched pounce | Frosthide, Snowmint |
| pr_frostward_ice_grazer | Ice Grazer | shaggy horned beast, stomping ice shatter | Tundra Horn, Frosthide |
| pr_frostward_glacier_crawler | Glacier Crawler | many-legged crystal creature, charge before shard burst | Frost Crystal, Ice Carapace |
| pr_frostward_wind_revenant | Wind Revenant | spectral climber, gust gathers before strike | Windthread, Ice Carapace |
| pr_frostward_whitefang_regent | **Whitefang Regent** | enormous wolf, howl and chill stacks with recovery window | Regent Fang, Frost Crystal; first-clear proof |
| pr_astralis_lumen_drone | Lumen Drone | floating geometric construct, winding beam | Lumen Wire, Astral Crystal |
| pr_astralis_archive_sentinel | Archive Sentinel | angular armored scholar automaton, guard and counter | Archive Vellum, Aether Gear |
| pr_astralis_star_moth | Star Moth | winged void insect, orbiting cast | Star Silk, Astral Crystal |
| pr_astralis_orrery_knight | Orrery Knight | ringed construct, rotating charge tell | Orbitspring, Aether Gear |
| pr_astralis_nexus_archon | **Nexus Archon** | many-ringed celestial construct, shield/charge cycles | Archon Prism, Crown Fragment; first-clear proof |

## 2. Permanent quests (50)

IDs `pr_q001`–`pr_q050`; "M" = main, "S" = side. Rewards are unlocks, appropriately priced gold/materials or a named concept, not final amounts. All objectives measured from actual canonical counters; no daily resets. Each world first-clear quest is permanent, requires actual clear and pays once. Non-combat skill proofs use earned levels or actual task completions, not boosted effective levels. Bridge chapters may occur interleaved; the following IDs are stable identities, not mandatory chronological ordering.

| ID | Type | Title | Gate / objective | Reward / next step |
|---|:---:|---|---|---|
| pr_q001 | M | The Door That Stayed | Era II, lifetime Aurelion clear; investigate Hearthwick's portal with existing townsfolk | tier 1 portal, safe home return |
| pr_q002 | M | A Charter Beyond the Cycle | q001; contribute common timber, bars and gold to civic charter | Freehold district permit, Town Hall |
| pr_q003 | S | Room for the Future | q002; build Town Hall, purchase one new slot | charter decoration, civic tutorial |
| pr_q004 | S | A Place for Everything | q002; construct Warehouse, configure minimum reserve and successfully route one stack | warehouse blueprint access |
| pr_q005 | M | The First Cargo | q001, discover one realm; manually prepare and deliver cargo once | tier 2 shipments |
| pr_q006 | S | Tracks at the Threshold | Verdantia discovery; unlock Hunting on quest acceptance, then complete 3 successful hunts and bring hide home | Hunting tutorial completion and Trail Ration recipe |
| pr_q007 | S | A Second Skin | q006 or equivalent hide acquisition; unlock Leatherworking on quest acceptance, then tan hide and make an accessory | starter pattern access |
| pr_q008 | S | A Machine With No Master | Mirrorfen trade/research; make a prototype from metal, lens and rune resource | Artificing prototype work order |
| pr_q009 | M | A Town of Many Worlds | establish two trade routes and contribute regional inputs to Guildhall | Borough charter; 15 slots and new specializations |
| pr_q010 | M | The Unwritten Crown | all five first-clears, legendary cross-world civic project and tier 6 eligibility; complete multi-phase finale trial | permanent legacy title/trophy, capstone research |
| pr_q011 | M | The Forge Beyond the Gate | q001; discover Cinderwake Foundry, survey basalt site and meet foreman | Emberforge work and combat sites |
| pr_q012 | S | Iron Under Ash | q011; gather Cinder Iron and smelt first Ember Steel | alloy recipe |
| pr_q013 | S | A Furnace Needs Fuel | q012; supply common wood, compatible existing fuel and provisions without depleting reserve | efficient fuel recipe |
| pr_q014 | S | Cooling the Crucible | complete heatproof tool and coolant prep | heat counter explanation, potion recipe |
| pr_q015 | S | The Brass Trail | defeat Brass Jackals and recover cogs | Brass Cog component blueprint |
| pr_q016 | S | Smoke and Stone | defeat Cinder Mites, Basalt Shells, Forge Wraiths | Cinderwork contract board |
| pr_q017 | S | A Kiln of Our Own | license first outpost, complete a paid shift and ship Ember Steel | outpost license or recipe upgrade |
| pr_q018 | M | The Crucible Warden | q011 plus prep proof; defeat boss legitimately | realm first-clear, Warden Core, trophy |
| pr_q019 | M | The Greenheart Invitation | q001; discover Greenheart Commune and survey groves | Verdantia work and combat sites |
| pr_q020 | S | Read the Living Trail | q019; learn Hunting via q006 and complete varied hunt | target-tracking license |
| pr_q021 | S | A Grove That Endures | gather Ancient Timber with sustainable harvest plan | grove specialization blueprint |
| pr_q022 | S | Seed and Season | cultivate plants with deterministic local rotation | Verdant provisions and seed recipe |
| pr_q023 | S | Leather for the Road | q007; tan pelt and craft Trailhide gear | specialist pattern |
| pr_q024 | S | Beneath the Canopy | defeat Canopy Serpent and Briar Lynx; collect Silk Sinew | reinforced recipe |
| pr_q025 | S | Feed the Foundry | ship provisions and Ancient Timber to industrial route | Greenheart estate permit |
| pr_q026 | M | Heart of the Greenheart | q019 plus prep; defeat Greenheart Colossus | realm first-clear, Heartseed, trophy |
| pr_q027 | M | A Lantern across the Water | both initial realm discoveries and appropriate proof; reach Lantern Quay | Mirrorfen trade board |
| pr_q028 | S | The Fen's Measure | gather Marsh Salt and Moonleaf, extract Moonleaf Extract | medicine recipe |
| pr_q029 | S | The Drowned Vault | recover Salvaged Fitting and Lens Glass through bounded salvage | workbench blueprint |
| pr_q030 | S | Goods without Gold | fulfill a material supply contract using actual delivered items | contract choice access |
| pr_q031 | S | Glass of Two Faces | craft Mirror Lens using Lens Glass and Reflection Shard | optics component recipe |
| pr_q032 | S | Price of a Passage | ship actual goods on a licensed route, pay costs and complete order | Caravan Depot route upgrade |
| pr_q033 | S | The Echo's Shape | defeat Echo Mimic and other marsh creatures | illusion counter prep |
| pr_q034 | M | The Truth in the Reflection | q027, prep proof; defeat Quay Oracle | realm first-clear, Oracle Sigil, trophy |
| pr_q035 | M | North of Every Map | Mirrorfen/world proof; reach Ironfrost Hold | Frostward hub and trail |
| pr_q036 | S | Before the Snow | assemble Warmth Kit and expedition provisions | expedition tutorial |
| pr_q037 | S | Hides in the Wind | track or fight Snow Prowler and tan Frosthide | insulated armor recipe |
| pr_q038 | S | A Shard in the Glacier | gather Frost Crystal from authorized site, defeat Glacier Crawler | ice cutting recipe |
| pr_q039 | S | The Long Return | send one provisioned expedition; collect returned cargo once | Expedition Hall blueprint |
| pr_q040 | S | Climb without Haste | complete expedition using appropriate gear; recover Windthread | expedition gear option |
| pr_q041 | S | The Hold's Hearth | deliver steel, food and warm supplies for local outpost | Ironfrost camp license |
| pr_q042 | M | The Whitefang Crown | q035 plus cold prep; defeat Whitefang Regent | realm first-clear, Regent Fang, trophy |
| pr_q043 | M | The Door in Starlight | Frostward/world proof; discover Starlit Nexus | Astralis, Archive and Engineworks |
| pr_q044 | S | The Hollow Archive | recover Archive Vellum, catalog research | full Artificing unlock and initial recipe |
| pr_q045 | S | Machines That Remember | make Aether Gear/Orbitspring assembly, calibrate machine | Artificing advanced blueprint |
| pr_q046 | S | Thread of the Stars | collect Star Silk, refine Astral Crystal | arcane armor pattern |
| pr_q047 | S | A Shard of Every World | deliver alloy, timber, lens and crystal to civic project | Grand Observatory contribution |
| pr_q048 | S | The Longest Route | automate one quota-limited cargo loop with no stock breach | portal tier 5 capability |
| pr_q049 | S | Resonance of the Crown | craft Crown Resonator after obtaining component proofs | final project recipe |
| pr_q050 | M | The Nexus Archon | q043, research and prep; defeat Nexus Archon | realm first-clear, Archon Prism, trophy |

Note: the three bridge skill quests grant skill unlock/tutorial or links to the actual unlock without requiring the very skill they unlock; test circular-dependency absence. q010 requires q018/026/034/042/050, not a release of a sixth world.

## 3. Permanent achievements (30)

IDs `pr_a001`–`pr_a030`. Trigger counters survive Ascension where appropriate, reset only by explicit full-progress reset. Rewards default title/emblem/cosmetic/trophy-display unlock; no unreviewed XP multiplier and no repeat claim.

| ID | Name | Proposed measurable trigger |
|---|---|---|
| pr_a001 | Beyond the Hearth | complete first portal return home |
| pr_a002 | Freehold Founder | complete Freehold Charter and own 12 plots |
| pr_a003 | A Proper Supply Chain | 25 distinct successfully delivered shipments, excluding retries |
| pr_a004 | City of Possibilities | complete City charter and own 18 plots |
| pr_a005 | The World Remembers | finish all five first clears and Unwritten Crown trial |
| pr_a006 | First Heat | discover Cinderwake Foundry |
| pr_a007 | Steel in the Ash | craft 100 Ember Steel |
| pr_a008 | A Furnace Never Sleeps | complete 50 paid Emberforge shifts |
| pr_a009 | Forged in Fire | defeat four ordinary Emberforge species and catalog all five |
| pr_a010 | Furnacebreaker | first Crucible Warden clear |
| pr_a011 | Living Forest | discover Greenheart Commune |
| pr_a012 | Trail Reader | 100 successful Hunts across at least 3 targets |
| pr_a013 | Second Skin | craft 25 distinct eligible Leatherworking patterns |
| pr_a014 | Steward of Greenheart | complete 50 sustainable harvests and an outpost project |
| pr_a015 | Root and Crown | first Greenheart Colossus clear |
| pr_a016 | Lantern Traveler | discover Lantern Quay |
| pr_a017 | A Merchant's Measure | complete 25 legitimate regional contracts |
| pr_a018 | Through the Glass | craft Mirror Lens and use it in a project |
| pr_a019 | Beneath the Water | recover 100 valid salvage items |
| pr_a020 | Truth in the Mire | first Quay Oracle clear |
| pr_a021 | A Cold Welcome | discover Ironfrost Hold |
| pr_a022 | Winter Ready | craft and use a Warmth Kit and complete an expedition |
| pr_a023 | Shards of Winter | gather 100 Frost Crystal |
| pr_a024 | Northbound | finish 25 distinct provisioned expeditions |
| pr_a025 | Crown of Snow | first Whitefang Regent clear |
| pr_a026 | Light of the Nexus | discover Starlit Nexus |
| pr_a027 | Mechanist | craft 25 distinct Artificing components or approved recipes |
| pr_a028 | Keeper of the Archive | complete 10 unique research projects |
| pr_a029 | Three Worlds at Work | run 3 distinct qualified outposts and deliver materials from each |
| pr_a030 | Shattered System | first Nexus Archon clear |

Achievement quantities provisional. During M3–M8 verify that enough unique patterns/research targets exist; if not, adjust trigger before release without changing count. Collection checks use stable registry IDs, not display strings; four ordinary + boss for catalog achievement.

## 4. Inventory catalog (200 named concepts)

Budget by type exactly preserves the earlier runbook's category totals. Equipment uses supported existing slots only; "kit" means an inventory consumable/component when specified, not a promised new gear slot. New slot types require a separate balance/schema approval. All names below are reserved concepts, not exact live registry IDs; suggested IDs `pr_<batch>_<slug>`. A reclaimed existing ID, if already implemented, stays that ID. Tome learns an approved ability once; duplicates have a bounded salvage/vendor sink, no double learning. Valuables can be donated or sold once; gold value is audited. Each named equipment item has ordinary crafting/loot path and use as equipment or later salvage. All consumables consume on use, one bounded effect, never permanent stack. Assets match registered names/categories and no misc emoji replacements.

| Batch | Equipment | Resources | Tomes | Valuables | Potions | Food | Total |
|---|---:|---:|---:|---:|---:|---:|---:|
| Bridge | 15 | 10 | 5 | 10 | 5 | 5 | 50 |
| Emberforge | 12 | 10 | 3 | 2 | 2 | 1 | 30 |
| Verdantia | 12 | 10 | 3 | 2 | 1 | 2 | 30 |
| Mirrorfen | 12 | 10 | 3 | 2 | 2 | 1 | 30 |
| Frostward | 12 | 10 | 3 | 2 | 1 | 2 | 30 |
| Astralis | 12 | 10 | 3 | 2 | 2 | 1 | 30 |
| **Total** | **75** | **60** | **20** | **20** | **13** | **12** | **200** |

### Bridge — 50

Equipment (15) — unlock early advanced craft pathways from old skill products, starter hunt hides and appropriate realm proofs, then use or salvage for components: Surveyor's Blade; Hearthguard Mace; Trailwalker Bow; Wayfarer Staff; Archivist Wand; Portal Guard Helm; Trail Jerkin; Guild Apron; Surveyor Gloves; Hearthward Boots; Waymark Pendant; Cargo Ring; Emberward Cloak; Tanner's Hood; Journeyman Trousers.

Resources (10) — exact proposed source → use:
- Portal Essence: intro reward, bounded anomaly/contracts → shipment and portal tier projects.
- Hedge Pelt: bridge hunt practice after Verdantia unlock → Trail Leather.
- Trail Leather: Hedge Pelt + existing herbs → bridge armor and expedition provisions.
- Stitching Cord: existing fiber/resource + hide sinew → leather recipes.
- Bronze Fitting: existing bars → warehouse and tools.
- Charter Seal: civic work order → one-time district charter or building.
- Survey Stakes: existing logs + Bronze Fitting → world survey and outpost build.
- Caravan Frame: processed steel + timber + fitting → Caravan Depot capacity upgrade.
- Packing Crate: existing logs + cord → cargo reservation supplies.
- Attuned Keystone: Portal Essence + rune material → portal tier project.

Tomes (5) — bridge quest/craft path and alternate recipe after appropriate proof; effect families to bind to actual Strike/Guard/Utility slots: Tome of Waymark (utility); Tome of Measured Cut (strike); Tome of Bracework (guard); Tome of Trail Focus (utility); Tome of Hearthward (guard).

Valuables (10) — exploration/contract rewards, collection donation or bounded sale: Old Survey Coin; Charter Ribbon; Hearthwick Trade Seal; Forgotten Compass; Guild Ledger Page; Brass Passkey; Carved Hearthstone; Wanderer's Brooch; Ancient Route Token; Fractured Portal Medallion.

Potions (5) — crafted Alchemy recipes with existing reagents and bridge materials, consumed for distinct short effects: Scout's Draught; Steady Hand Tonic; Traveller's Antidote; Worker Stamina Phial; Hearthward Elixir.

Food (5) — existing Cooking + basic farm/hunt products, consumed as combat food/work provisions: Trail Ration; Guild Stew; Packed Grain Roll; Hunter's Jerky; Caravan Biscuit.

### Emberforge — 30

Equipment (12) — Smithing/LW/Artificing recipes, ore/alloy and Warden proof for higher pieces: Cindersteel Sword; Basalt Hammer; Brassbolt Bow; Furnace Staff; Forge Spark Wand; Crucible Helm; Smelter Coat; Basalt Legguards; Riveted Gloves; Ashstep Boots; Ember Loop; Coalheart Pendant.

Resources (10):
- Cinder Iron: basalt mining and Cinder Mite/Basalt Shell drops → Ember Steel.
- Ember Steel: Cinder Iron + existing fuel/bars + Smelter Flux → foundry gear, Caravan Frame and Interrealm Road.
- Basalt Plate: Basalt Shell or basalt survey → armor/heatproof workbench.
- Slag Pearl: Mite/Wraith salvage → coolant potion.
- Heatstone: ore survey or Wraith → heatproof workbench and forge attachments.
- Brass Cog: Brass Jackal / crafted from existing bars → industrial tools and cargo equipment.
- Smelter Flux: mineral refinement / Jackal → Ember Steel.
- Furnace Glass: smelt silica/mineral with existing fuel → industrial lenses and heatguard gear.
- Warden Core: boss drop after first-clear proof (rare repeatable or one-time project allocation) → Ashglass Stabilizer/unique gear, never consume proof itself.
- Ashglass Stabilizer: Furnace Glass + Heatstone + Warden Core or repeatable equivalent after boss proof → portal research/project component and high-tier crafting.

Tomes (3): Tome of Furnace Strike; Tome of Heat Ward; Tome of Tempered Resolve.  
Valuables (2): Cinderwake Insignia; Founder’s Crucible Token.  
Potions (2): Crucible Coolant; Ashward Tonic.  
Food (1): Forgehand Skillet.

### Verdantia — 30

Equipment (12) — Hunting and Leatherworking, timber, hide, sinew; higher gear needs Greenheart proof: Heartwood Spear; Briarblade; Canopy Longbow; Greenheart Staff; Thornwood Wand; Stagcrest Hood; Groveweave Vest; Mossback Leggings; Sinew Grips; Leafstep Boots; Seedstone Ring; Verdant Amulet.

Resources (10):
- Ancient Timber: sustainable grove work / Colossus drop → construction, Caravan Frame, tool handles.
- Verdant Resin: resin harvest / Serpent → adhesives, alchemy, laminated armor.
- Mossback Pelt: hunts and Hare/Lynx/Thornstag drops → Verdant Leather.
- Thorn Antler: Thornstag hunt/combat → tools and weapon recipes.
- Silk Sinew: Serpent/Lynx hunts → Stitching Cord, bowstrings and advanced gear.
- Wild Berries: berry patch and Hare → food and draughts.
- Heartseed: Colossus drop / earned grove project permit → cultivation and Greenheart project; proof not consumed.
- Verdant Leather: tan pelt + resin → specialist gear, cargo straps.
- Moonroot Fiber: cultivate after habitat discovery → wraps and clothing.
- Grove Preserves: process Wild Berries + existing crops → caravan provisions/recipes (resource, not edible directly).

Tomes (3): Tome of Thornlash; Tome of Barkskin Guard; Tome of Verdant Renewal.  
Valuables (2): Greenheart Amber; Carved Grove Emblem.  
Potions (1): Greenbloom Infusion.  
Food (2): Woodland Feast; Berryseed Bread.

### Mirrorfen — 30

Equipment (12) — Fen salvage, leather, optics; all classes supported: Reflection Rapier; Quaybreaker Mace; Glassfin Bow; Oracle Staff; Mistglass Wand; Lantern Mask; Fenweave Coat; Reedguard Leggings; Siltgrip Gloves; Mirewalker Boots; Pearl Ring; Echo Pendant.

Resources (10):
- Moonleaf: fen garden → Moonleaf Extract.
- Moonleaf Extract: Moonleaf + Marsh Salt → medicines, Mirrorfen export, Arcane Academy.
- Lens Glass: Skimmer/Echo salvage or glass craft → Mirror Lens.
- Marsh Salt: mineral flats / Skimmer → extraction, food preservation.
- Eel Oil: Lantern Eel → machine lubricant and potion.
- Mire Pearl: Eel/salvage → jewelry and regional contract.
- Silt Clay: Siltbound / shoreline → ceramic tools and construction.
- Salvaged Fitting: Siltbound/vault → Cargo Depot and workbench.
- Reflection Shard: Echo Mimic / post-proof salvage → Mirror Lens.
- Mirror Lens: Lens Glass + Reflection Shard + alloy; Oracle Sigil gates advanced design → portal optics, Grand Observatory.

Tomes (3): Tome of Mist Step; Tome of Reflective Guard; Tome of Quay Hex.  
Valuables (2): Oracle Sigil; Lantern Merchant Medallion.  
Potions (2): Reflection Clarifier; Moonleaf Remedy.  
Food (1): Quayside Eel Roast.

### Frostward — 30

Equipment (12) — defensive/cold-prep recipes; alternatives for every supported archetype: Glacier Edge; Icebound Maul; Windhunter Bow; Winter Staff; Frostsight Wand; Whitefang Helm; Frosthide Coat; Glacier Legguards; Snowbound Gloves; Ironfrost Boots; Winterbloom Ring; Regent's Charm.

Resources (10):
- Frosthide: Snow Prowler/Grazer hunts or combat → insulated gear, Warmth Kit.
- Frost Crystal: ice shelf mining / Crawler and Regent → research, gear, Observatory.
- Snowmint: trail foraging/Prowler → warming recipe.
- Tundra Horn: Grazer → handles and instrument components.
- Ice Carapace: Crawler/Revenant → armor plates.
- Windthread: Revenant or expedition → reinforced clothing and insulation.
- Regent Fang: repeatable Regent drop / one-time allocated clear reward → high-end gear; not proof itself.
- Warmth Kit: Frosthide (or imported common leather starter alternate) + Snowmint + existing cloth/fuel → consumable expedition preparation material.
- Iceforged Plate: Ember Steel + Frost Crystal + Ice Carapace → defensive equipment and civic construction.
- Trail Beacon: Bronze Fitting + Frost Crystal + fuel → expedition post and route upgrade.

Tomes (3): Tome of Glacial Strike; Tome of Winter Bulwark; Tome of Northern Resolve.  
Valuables (2): Ironfrost Medal; Frozen Compass.  
Potions (1): Warming Philter.  
Food (2): Tundra Broth; Expedition Pie.

### Astralis — 30

Equipment (12) — major crafting from allied realms, research, class-agnostic gear: Starlance; Orrery Maul; Lumenstring Bow; Nexus Staff; Prism Wand; Archive Circlet; Celestial Cuirass; Orbitplate Legguards; Aetherweave Grips; Voidstep Boots; Archon Loop; Crown Resonance Pendant.

Resources (10):
- Astral Crystal: crystal site / Lumen Drone and Star Moth → research, enchanting and machinery.
- Lumen Wire: Drone or copper/metal craft → Orbitspring Assembly, tool attachments.
- Archive Vellum: Sentinel/archive research → schematics and study projects.
- Aether Gear: Sentinel/Knight and alloy machining → Orbitspring Assembly.
- Star Silk: Star Moth / research-enabled source → late equipment.
- Orbitspring: Knight or machining → Orbitspring Assembly.
- Archon Prism: Nexus Archon repeatable/allocated drop → Crown Resonator and endgame gear; proof durable separately.
- Crown Fragment: Nexus Archon or final project allocation → Crown Resonator/capstone.
- Orbitspring Assembly: Orbitspring + Lumen Wire + Aether Gear + Ember Steel → automated routes, Observatory and machinery.
- Crown Resonator: Archon Prism + Crown Fragment + Mirror Lens + Frost Crystal + Ashglass Stabilizer (and Ancient Timber structure in project) → Unwritten Crown project, legendary crafting; repeatable substitutes after boss proof if recipe needs multiples.

Tomes (3): Tome of Lumen Beam; Tome of Orbit Guard; Tome of Resonant Recall.  
Valuables (2): Archive Master's Seal; Shard of the Unwritten Crown.  
Potions (2): Aether Stabilizer; Astral Clarity Draught.  
Food (1): Stargrain Supper.

**Recipe safeguards:** Fresh entry does not require an item locked behind its own quest/boss. Frostward initial Warmth Kit has an imported alternate before local hide access. Mirror Lens base recipe precedes the Oracle; only advanced design gated. Artificing's initial workshop prototypes use available component recipes and never require the future full Artificing unlock. Every tome needs a concrete canonical ability effect, class eligibility and alternate acquisition recipe before it ships. "Crown Fragment" and "Shard of the Unwritten Crown" are distinct names/types, not duplicate quest proof. Rare repeatable drops or explicit alternative recipes ensure consumed components never make a future project impossible.

## 5. Release-time catalog gates

- 10 bridge + 5×8 quests, 5 bridge + 5×5 achievements; 50 bridge + 5×30 items; 5×5 enemies. Validate actual registry diff (not prose count), every namespace globally unique, names checked against prior draft and live IDs, no missing or inaccessible quest targets.
- Verify equipment slots and rarity in existing schema; no new slots by implication. Vendor values/rewards audited against acquisition cost and all global multipliers. Recipe source, input, output, skill level, action time, XP, value and ingredient sink explicitly specified in content data; simulate alternative acquisition.
- All first-clear records remain true after Ascension and do not repay. Track one-time quest reward IDs server-side where appropriate, no silent regrant. If a region is not enabled, related quests/items are not purchasable/drop-reachable and cannot trap the Journal.
- Add registry-to-asset manifest check: each new ID has exact approved icon/actor/scene mapping or explicit development-only fallback; full release requires approved visual pack.
- The catalog is an authoring specification, not an executable balance model. Do not claim exact drop odds, item stats, animation completion or tested reachability until data is implemented and validated.
