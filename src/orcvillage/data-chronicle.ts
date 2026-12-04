// Authored text is copied from the preserved library; conditions refer to existing game facts.
export type ChronicleCondition = {kind:'quest'|'hall'|'fire'|'scout'|'relic'|'urga'|'population'|'skill'|'dialogue'|'building'|'region'|'boss'|'goblinKing'|'well'|'farm'|'irrigation'|'granary'|'campaign'|'discovery';value:string};
export interface ChronicleEntry {id:string;title:string;text:string;condition:ChronicleCondition}
export interface ChronicleContext {quests:Record<string,{status:string}>;hall:number;fire:boolean;scout:boolean;relic:boolean;urga:boolean;population:number;skills:Record<string,number>;dialogues:Record<string,boolean>;discoveries:string[];buildings:string[];regions:number[];boss:boolean;goblinKing:boolean;well:boolean;farm:boolean;irrigation:boolean;granary:boolean;campaign:boolean}
export const chronicleLore:ChronicleEntry[] = [
  {
    "id": "lore.001",
    "title": "The timber road",
    "text": "Blackroot's trade depended on the road as much as the forest. A felled tree earned nothing until someone could move it.",
    "condition": {
      "kind": "quest",
      "value": "quests.004"
    }
  },
  {
    "id": "lore.003",
    "title": "The old hall",
    "text": "The hall served as a meeting place and shelter. Its importance lay in the people who could gather there.",
    "condition": {
      "kind": "hall",
      "value": "1"
    }
  },
  {
    "id": "lore.004",
    "title": "The fire",
    "text": "Blackroot burned months before Gruk returned. The surviving accounts do not establish who ordered the attack.",
    "condition": {
      "kind": "fire",
      "value": "1"
    }
  },
  {
    "id": "lore.005",
    "title": "The missing scout",
    "text": "A missing scout is not confirmed dead. The distinction matters to those still searching.",
    "condition": {
      "kind": "scout",
      "value": "1"
    }
  },
  {
    "id": "lore.006",
    "title": "The recovered relic",
    "text": "The relic was recovered from Goblin Territory. Its original purpose and the reason for its theft remain unresolved.",
    "condition": {
      "kind": "relic",
      "value": "1"
    }
  },
  {
    "id": "lore.007",
    "title": "The first ember",
    "text": "Gruk's restored fire marked the beginning of rebuilding, not the end of mourning.",
    "condition": {
      "kind": "fire",
      "value": "1"
    }
  },
  {
    "id": "lore.008",
    "title": "Urga's return",
    "text": "Urga brought knowledge of safe foraging and the first familiar voice to the rebuilt settlement.",
    "condition": {
      "kind": "urga",
      "value": "1"
    }
  },
  {
    "id": "lore.009",
    "title": "The new village",
    "text": "Not every resident of rebuilt Blackroot need have belonged to the old tribe. A home can be made as well as inherited.",
    "condition": {
      "kind": "population",
      "value": "3"
    }
  },
  {
    "id": "lore.010",
    "title": "A hundred residents",
    "text": "A hundred people require more than a hundred beds. They require trust, food and ways to settle disagreements.",
    "condition": {
      "kind": "population",
      "value": "100"
    }
  },
  {
    "id": "lore.011",
    "title": "Straight grain",
    "text": "Blackroot builders prize straight-grained timber for handles and beams. Attractive knots are better left for decorative boards.",
    "condition": {
      "kind": "skill",
      "value": "Woodcutting"
    }
  },
  {
    "id": "lore.012",
    "title": "The measuring cord",
    "text": "A cord marked at regular intervals lets builders agree on dimensions without owning identical tools.",
    "condition": {
      "kind": "skill",
      "value": "Construction"
    }
  },
  {
    "id": "lore.013",
    "title": "The spare wedge",
    "text": "A wedge costs little to make and can save a poorly fitted joint. Experienced builders keep several.",
    "condition": {
      "kind": "skill",
      "value": "Construction"
    }
  },
  {
    "id": "lore.014",
    "title": "Seasoned wood",
    "text": "Fresh timber shrinks as it dries. Patient builders allow for the movement rather than blaming the tree.",
    "condition": {
      "kind": "skill",
      "value": "Woodcutting"
    }
  },
  {
    "id": "lore.015",
    "title": "Roof pitch",
    "text": "A steep roof sheds rain more readily. A good roof also needs sound joints and regular inspection.",
    "condition": {
      "kind": "hall",
      "value": "1"
    }
  },
  {
    "id": "lore.016",
    "title": "Stone foundations",
    "text": "Stone keeps timber away from damp earth. It does not make careless construction sound.",
    "condition": {
      "kind": "skill",
      "value": "Construction"
    }
  },
  {
    "id": "lore.018",
    "title": "Tool marks",
    "text": "The marks left by a blade can reveal how a board was worked. They rarely identify the worker by themselves.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.027"
    }
  },
  {
    "id": "lore.019",
    "title": "The mill",
    "text": "A mill frees hands for other tasks, but someone must still maintain it. Machinery does not abolish responsibility.",
    "condition": {
      "kind": "building",
      "value": "mill"
    }
  },
  {
    "id": "lore.020",
    "title": "The quarry",
    "text": "A useful quarry is judged by the stone it supplies and the safety of those who work there.",
    "condition": {
      "kind": "building",
      "value": "quarry"
    }
  },
  {
    "id": "lore.021",
    "title": "Ironwood's canopy",
    "text": "The dense canopy shelters travelers from light rain while hiding distant landmarks.",
    "condition": {
      "kind": "region",
      "value": "1"
    }
  },
  {
    "id": "lore.022",
    "title": "Forest renewal",
    "text": "Leaving young trees and seed-bearing stands helps ensure timber remains available to later generations.",
    "condition": {
      "kind": "skill",
      "value": "Woodcutting"
    }
  },
  {
    "id": "lore.024",
    "title": "The forest path",
    "text": "A narrow maintained path is often more useful than a broad clearing. It costs less effort to keep open.",
    "condition": {
      "kind": "region",
      "value": "1"
    }
  },
  {
    "id": "lore.025",
    "title": "Woodland silence",
    "text": "A sudden absence of birdsong may warrant attention. It is not proof of a lurking enemy.",
    "condition": {
      "kind": "region",
      "value": "1"
    }
  },
  {
    "id": "lore.026",
    "title": "Forager's rule",
    "text": "An unfamiliar plant is left alone until someone knowledgeable identifies it. Hunger is a poor botanist.",
    "condition": {
      "kind": "dialogue",
      "value": "urga.003"
    }
  },
  {
    "id": "lore.028",
    "title": "Trail markers",
    "text": "A practical marker should be recognizable on the return journey. Too many marks defeat their purpose.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.130"
    }
  },
  {
    "id": "lore.029",
    "title": "Fallen trees",
    "text": "A fallen trunk can shelter small animals and enrich the soil. Not every piece of timber needs collecting.",
    "condition": {
      "kind": "region",
      "value": "1"
    }
  },
  {
    "id": "lore.030",
    "title": "The old forest",
    "text": "The age of Ironwood's trees is easier to observe than the age of its legends.",
    "condition": {
      "kind": "region",
      "value": "1"
    }
  },
  {
    "id": "lore.031",
    "title": "Ashen Peaks",
    "text": "The peaks offer stone and iron, but their exposed ground makes weather a constant consideration.",
    "condition": {
      "kind": "region",
      "value": "0"
    }
  },
  {
    "id": "lore.034",
    "title": "Highland water",
    "text": "A clear mountain stream is not automatically safe to drink. Travelers still need care.",
    "condition": {
      "kind": "region",
      "value": "0"
    }
  },
  {
    "id": "lore.036",
    "title": "The abandoned mine",
    "text": "Old workings preserve evidence of labor but can also conceal damaged supports and unstable ground.",
    "condition": {
      "kind": "region",
      "value": "6"
    }
  },
  {
    "id": "lore.039",
    "title": "Ore and stone",
    "text": "Iron-bearing rock is valuable only when people have the knowledge and tools to work it.",
    "condition": {
      "kind": "skill",
      "value": "Mining"
    }
  },
  {
    "id": "lore.040",
    "title": "The smith's lesson",
    "text": "A tool should be judged by the work it does, not the shine it carries.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.046"
    }
  },
  {
    "id": "lore.041",
    "title": "Riverbend",
    "text": "Riverbend links Blackroot's wider region with Riverhaven to the east. Its water is both resource and route.",
    "condition": {
      "kind": "region",
      "value": "5"
    }
  },
  {
    "id": "lore.043",
    "title": "Fishing knots",
    "text": "A secure knot is worth more than a boast about the size of one's last catch.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.063"
    }
  },
  {
    "id": "lore.044",
    "title": "The quiet angler",
    "text": "Stillness helps an angler notice changes in the water. It is a skill rather than a lack of activity.",
    "condition": {
      "kind": "skill",
      "value": "Fishing"
    }
  },
  {
    "id": "lore.045",
    "title": "Old Whiskers",
    "text": "Reed speaks of a particularly elusive fish. Its size and habits remain matters of lively disagreement.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.127"
    }
  },
  {
    "id": "lore.046",
    "title": "The common catch",
    "text": "Ordinary fish feed more households than legendary catches. A reliable supper has its own distinction.",
    "condition": {
      "kind": "skill",
      "value": "Fishing"
    }
  },
  {
    "id": "lore.047",
    "title": "The fish crate",
    "text": "Good handling protects a catch from damage. Agatha's concern with crates is practical, not merely fussy.",
    "condition": {
      "kind": "dialogue",
      "value": "agatha.intro"
    }
  },
  {
    "id": "lore.048",
    "title": "Salt and time",
    "text": "Salt can preserve food when used properly. It cannot restore freshness to spoiled food.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.056"
    }
  },
  {
    "id": "lore.050",
    "title": "The eastern road",
    "text": "Riverhaven lies east of Riverbend. The road is a natural place for news to travel between communities.",
    "condition": {
      "kind": "region",
      "value": "9"
    }
  },
  {
    "id": "lore.051",
    "title": "Riverhaven",
    "text": "A human settlement with merchants, docks and permanent residents, Riverhaven offers Gruk contact with a wider society.",
    "condition": {
      "kind": "region",
      "value": "9"
    }
  },
  {
    "id": "lore.052",
    "title": "Barnaby's ovens",
    "text": "Barnaby Crumbs bakes bread. His occupation makes him a natural contact for discussions of food and trade.",
    "condition": {
      "kind": "dialogue",
      "value": "barnaby.intro"
    }
  },
  {
    "id": "lore.053",
    "title": "Garrick's forge",
    "text": "Garrick Iron-Thumb works as a blacksmith. His knowledge of tools may help interpret recovered objects.",
    "condition": {
      "kind": "dialogue",
      "value": "garrick.intro"
    }
  },
  {
    "id": "lore.054",
    "title": "Agatha's market",
    "text": "Agatha Salt-Pinch sells fish and understands the practical concerns of a river market.",
    "condition": {
      "kind": "dialogue",
      "value": "agatha.intro"
    }
  },
  {
    "id": "lore.055",
    "title": "Grognar's flowers",
    "text": "Grognar the Mild-Mannered is an Orc with an interest in flowers. His presence challenges simple assumptions about occupations and peoples.",
    "condition": {
      "kind": "dialogue",
      "value": "grognar.intro"
    }
  },
  {
    "id": "lore.056",
    "title": "Greta's doorway",
    "text": "Greta Turnip-Chucker works as a tavern bouncer. Her position gives her reason to notice travelers.",
    "condition": {
      "kind": "dialogue",
      "value": "greta.intro"
    }
  },
  {
    "id": "lore.057",
    "title": "Reed's bank",
    "text": "Old Man River-Reed is an angler. His stories should be distinguished from independently confirmed history.",
    "condition": {
      "kind": "dialogue",
      "value": "reed.intro"
    }
  },
  {
    "id": "lore.058",
    "title": "Market courtesy",
    "text": "A merchant who states a price clearly saves both parties an argument. Buyers owe the same clarity in return.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.040"
    }
  },
  {
    "id": "lore.060",
    "title": "Trade promises",
    "text": "Reliable small deliveries build trust more effectively than impressive promises that cannot be kept.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.047"
    }
  },
  {
    "id": "lore.061",
    "title": "Hunter's Glade",
    "text": "The glade is home to wildlife and the Rabbit King. Its peaceful appearance should not be mistaken for safety.",
    "condition": {
      "kind": "region",
      "value": "3"
    }
  },
  {
    "id": "lore.062",
    "title": "The Rabbit King",
    "text": "The creature is an established challenge for Gruk. The precise wording of his eventual account may be less dignified than he prefers.",
    "condition": {
      "kind": "boss",
      "value": "1"
    }
  },
  {
    "id": "lore.063",
    "title": "Tracks",
    "text": "Tracks can reveal direction and approximate size. They do not reveal whether an animal bears a grudge.",
    "condition": {
      "kind": "skill",
      "value": "Hunting"
    }
  },
  {
    "id": "lore.064",
    "title": "The hunter's restraint",
    "text": "A hunter who takes only what is needed leaves more for future hunts.",
    "condition": {
      "kind": "skill",
      "value": "Hunting"
    }
  },
  {
    "id": "lore.066",
    "title": "Goblin Territory",
    "text": "The region contains goblin enemies and the stolen clan relic. That evidence does not establish collective responsibility for the fire.",
    "condition": {
      "kind": "relic",
      "value": "1"
    }
  },
  {
    "id": "lore.067",
    "title": "The Goblin King",
    "text": "The Goblin King is an established adversary. His full role in Blackroot's destruction remains undecided.",
    "condition": {
      "kind": "goblinKing",
      "value": "1"
    }
  },
  {
    "id": "lore.069",
    "title": "The stolen memory",
    "text": "Recovering a cultural object can restore a sense of continuity without resolving the circumstances of its loss.",
    "condition": {
      "kind": "relic",
      "value": "1"
    }
  },
  {
    "id": "lore.070",
    "title": "Evidence and rumor",
    "text": "A witness's observation is different from a conclusion drawn from it. Both should be recorded separately.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.108"
    }
  },
  {
    "id": "lore.071",
    "title": "Outer Woods",
    "text": "The woods provide resources and possible shelter. The identities of any additional survivors remain open for development.",
    "condition": {
      "kind": "region",
      "value": "7"
    }
  },
  {
    "id": "lore.074",
    "title": "Bandit Camp",
    "text": "Bandits are established enemies. No general connection between them and the destruction of Blackroot has been confirmed.",
    "condition": {
      "kind": "region",
      "value": "8"
    }
  },
  {
    "id": "lore.076",
    "title": "The road watch",
    "text": "A watch exists to notice danger and help travelers. Its success is measured partly by trouble that never occurs.",
    "condition": {
      "kind": "building",
      "value": "tower"
    }
  },
  {
    "id": "lore.077",
    "title": "The gate latch",
    "text": "A sound latch is an unremarkable thing until it fails. Maintenance is part of protection.",
    "condition": {
      "kind": "building",
      "value": "fortress"
    }
  },
  {
    "id": "lore.079",
    "title": "The night shift",
    "text": "A watchkeeper needs rest as much as anyone. Exhaustion makes poor protection.",
    "condition": {
      "kind": "building",
      "value": "tower"
    }
  },
  {
    "id": "lore.080",
    "title": "The fortress",
    "text": "Blackroot's fortress represents the village's ability to defend what it has rebuilt.",
    "condition": {
      "kind": "building",
      "value": "fortress"
    }
  },
  {
    "id": "lore.081",
    "title": "The well",
    "text": "A dependable water source reduces the burden of carrying water and supports settlement growth.",
    "condition": {
      "kind": "well",
      "value": "1"
    }
  },
  {
    "id": "lore.082",
    "title": "The potato plot",
    "text": "A potato crop offers a modest but valuable sign that Blackroot can sustain itself.",
    "condition": {
      "kind": "farm",
      "value": "1"
    }
  },
  {
    "id": "lore.083",
    "title": "Irrigation",
    "text": "Moving water to crops makes food production less dependent on individual trips with a bucket.",
    "condition": {
      "kind": "irrigation",
      "value": "1"
    }
  },
  {
    "id": "lore.084",
    "title": "The granary",
    "text": "Stored food helps a village endure interruptions in production. The store needs inspection as well as filling.",
    "condition": {
      "kind": "granary",
      "value": "1"
    }
  },
  {
    "id": "lore.085",
    "title": "The shared meal",
    "text": "A communal meal gives residents time to learn one another's names without calling a formal meeting.",
    "condition": {
      "kind": "quest",
      "value": "quests.047"
    }
  },
  {
    "id": "lore.088",
    "title": "The blank name",
    "text": "Leaving space for an unknown name is more accurate than inventing one. Incomplete records can still be valuable.",
    "condition": {
      "kind": "dialogue",
      "value": "urga.023"
    }
  },
  {
    "id": "lore.089",
    "title": "The oral account",
    "text": "A remembered story may contain truth and uncertainty together. A careful chronicler preserves both.",
    "condition": {
      "kind": "dialogue",
      "value": "riverhaven.135"
    }
  },
  {
    "id": "lore.094",
    "title": "The newcomer",
    "text": "A resident's contribution need not depend on ancestry. Rebuilding offers a reason to welcome useful skills and willing hands.",
    "condition": {
      "kind": "population",
      "value": "3"
    }
  },
  {
    "id": "lore.097",
    "title": "The unfinished hall",
    "text": "A hall can be useful before its final expansion. Community need not wait for perfect buildings.",
    "condition": {
      "kind": "hall",
      "value": "1"
    }
  },
  {
    "id": "lore.098",
    "title": "The open gate",
    "text": "Protection and hospitality need not be opposites. A gate can be guarded and still welcome guests.",
    "condition": {
      "kind": "building",
      "value": "fortress"
    }
  },
  {
    "id": "lore.100",
    "title": "Blackroot lives",
    "text": "The campaign's final milestone is a level-five hall and one hundred residents. The story of their future remains open.",
    "condition": {
      "kind": "campaign",
      "value": "1"
    }
  }
];
chronicleLore.push(...[
  {
    "id": "lore.023",
    "title": "The boundary post",
    "text": "Old timber boundaries may survive after their owners are gone. Their presence does not settle modern ownership.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.011"
    }
  },
  {
    "id": "lore.027",
    "title": "The sheltered camp",
    "text": "A camp placed out of the wind needs less fuel. A dry bed matters more than a splendid view.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.006"
    }
  },
  {
    "id": "lore.032",
    "title": "Mountain cairns",
    "text": "A cairn may mark a route or a boundary. Its meaning should be checked before adding to it.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.025"
    }
  },
  {
    "id": "lore.033",
    "title": "The singing rock",
    "text": "Wind through a hollow can produce a remarkable sound without the assistance of magic.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.024"
    }
  },
  {
    "id": "lore.037",
    "title": "Miner's tally",
    "text": "A shift tally records work rather than the lives of workers. Both deserve remembering.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.021"
    }
  },
  {
    "id": "lore.038",
    "title": "The lantern hook",
    "text": "A hook worn smooth by use is evidence of a familiar routine, even when the routine's owner is unknown.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.022"
    }
  },
  {
    "id": "lore.049",
    "title": "The river ledger",
    "text": "Cargo records may help establish trade connections, but a cargo mark alone does not identify every traveler.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.030"
    }
  },
  {
    "id": "lore.065",
    "title": "The lost snare",
    "text": "An abandoned snare can harm animals and travelers long after its maker has left.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.017"
    }
  },
  {
    "id": "lore.068",
    "title": "Broken emblems",
    "text": "A damaged emblem may be a clue, but its owner and meaning require corroboration.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.012"
    }
  },
  {
    "id": "lore.072",
    "title": "The hidden camp",
    "text": "A well-made shelter can indicate skill without revealing the identity of its builder.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.006"
    }
  },
  {
    "id": "lore.075",
    "title": "The unsent letter",
    "text": "A letter without a recipient may reveal regret but cannot establish who was wronged.",
    "condition": {
      "kind": "discovery",
      "value": "discoveries.027"
    }
  }
] as ChronicleEntry[]);
chronicleLore.push(...[{"id":"lore.091","title":"The apprentice","text":"An apprentice learns through supervised mistakes. A ruined board is cheaper than an injured worker.","condition":{"kind":"dialogue","value":"riverhaven.035"}},{"id":"lore.096","title":"The chieftain's burden","text":"Leadership means making decisions whose consequences fall on others. Gruk's intended journey makes that responsibility central.","condition":{"kind":"population","value":"5"}},{"id":"lore.099","title":"The next generation","text":"The rebuilt village will be judged by what its children inherit, not merely by what its founders recover.","condition":{"kind":"campaign","value":"1"}}] as ChronicleEntry[]);
export function loreEligible(e:ChronicleEntry,c:ChronicleContext):boolean {const {kind,value}=e.condition;switch(kind){case 'quest':return c.quests[value]?.status==='claimed';case 'hall':return c.hall>=Number(value);case 'population':return c.population>=Number(value);case 'skill':return (c.skills[value]??0)>0;case 'dialogue':return !!c.dialogues[value];case 'discovery':return c.discoveries.includes(value);case 'building':return c.buildings.includes(value);case 'region':return c.regions.includes(Number(value));case 'fire':case 'scout':case 'relic':case 'urga':case 'boss':case 'goblinKing':case 'well':case 'farm':case 'irrigation':case 'granary':case 'campaign':return c[kind];}}
export function unlockedLore(existing:string[],c:ChronicleContext):string[]{return [...new Set([...existing,...chronicleLore.filter(e=>loreEligible(e,c)).map(e=>e.id)])];}

export interface NarrativeDiscovery {id:string;region:number;title:string;text:string;x:number;y:number}
export const narrativeDiscoveries:NarrativeDiscovery[] = [
  {
    "id": "discoveries.001",
    "region": 4,
    "title": "Scorched carving",
    "text": "A small wooden figure has lost its face to the fire. Its base still bears a child's uneven initials.",
    "x": 80,
    "y": 205
  },
  {
    "id": "discoveries.002",
    "region": 4,
    "title": "Old firepit",
    "text": "Someone repaired a cracked stone with a careful wedge. Gruk recognizes good work when he sees it.",
    "x": 175,
    "y": 310
  },
  {
    "id": "discoveries.003",
    "region": 4,
    "title": "Bent nail",
    "text": "The nail has been straightened twice before. Blackroot's builders wasted little.",
    "x": 275,
    "y": 210
  },
  {
    "id": "discoveries.004",
    "region": 4,
    "title": "Letter fragment",
    "text": "Only the words “back before winter” remain. There is no signature.",
    "x": 90,
    "y": 370
  },
  {
    "id": "discoveries.005",
    "region": 4,
    "title": "Hall foundation",
    "text": "The old foundation is wider than Gruk remembers. He measures it rather than trusting memory.",
    "x": 270,
    "y": 370
  },
  {
    "id": "discoveries.006",
    "region": 7,
    "title": "Survivor camp",
    "text": "A shelter of branches faces away from the wind. Whoever made it understood the woods.",
    "x": 80,
    "y": 205
  },
  {
    "id": "discoveries.007",
    "region": 7,
    "title": "Marked bundle",
    "text": "A strip of cloth ties a bundle to a branch. Its owner may have intended to return.",
    "x": 175,
    "y": 310
  },
  {
    "id": "discoveries.008",
    "region": 7,
    "title": "Split trail",
    "text": "Two sets of old tracks diverge. Neither can be followed far enough to establish a destination.",
    "x": 275,
    "y": 210
  },
  {
    "id": "discoveries.009",
    "region": 1,
    "title": "Carved stone",
    "text": "Three shallow marks resemble the clan symbol, though weathering makes certainty impossible.",
    "x": 80,
    "y": 205
  },
  {
    "id": "discoveries.010",
    "region": 1,
    "title": "Old stump",
    "text": "The rings show decades of growth before the axe fell. Gruk leaves the nearby sapling untouched.",
    "x": 175,
    "y": 310
  },
  {
    "id": "discoveries.011",
    "region": 1,
    "title": "Boundary post",
    "text": "A worn post marks a former timber boundary. The forest has reclaimed both sides.",
    "x": 275,
    "y": 210
  },
  {
    "id": "discoveries.012",
    "region": 2,
    "title": "Broken banner",
    "text": "The cloth bears a damaged emblem. It proves that a banner was here, nothing more.",
    "x": 80,
    "y": 205
  },
  {
    "id": "discoveries.013",
    "region": 2,
    "title": "Empty crate",
    "text": "The crate has a familiar timber joint. Its contents are long gone.",
    "x": 175,
    "y": 310
  },
  {
    "id": "discoveries.014",
    "region": 2,
    "title": "Discarded tally",
    "text": "A series of scratches records quantities without naming what was counted.",
    "x": 275,
    "y": 210
  },
  {
    "id": "discoveries.015",
    "region": 3,
    "title": "Gnawed stake",
    "text": "Something has chewed through a sturdy stake. Gruk suspects a rabbit with ambitions.",
    "x": 80,
    "y": 205
  },
  {
    "id": "discoveries.016",
    "region": 3,
    "title": "Hunter's marker",
    "text": "A notch points toward a sheltered path. It is practical rather than decorative.",
    "x": 175,
    "y": 310
  },
  {
    "id": "discoveries.017",
    "region": 3,
    "title": "Lost snare",
    "text": "An abandoned snare lies tangled and empty. Gruk marks it as a hazard.",
    "x": 275,
    "y": 210
  },
  {
    "id": "discoveries.018",
    "region": 5,
    "title": "Abandoned wagon",
    "text": "A broken axle rests beside a weathered ledger. The wagon's fate may have been ordinary misfortune.",
    "x": 80,
    "y": 205
  },
  {
    "id": "discoveries.019",
    "region": 5,
    "title": "Trade marker",
    "text": "A faded arrow points toward Riverhaven. The road has outlasted its painter.",
    "x": 175,
    "y": 310
  },
  {
    "id": "discoveries.020",
    "region": 5,
    "title": "Washed-up board",
    "text": "A board bears two old initials. The river offers no explanation.",
    "x": 275,
    "y": 210
  },
  {
    "id": "discoveries.021",
    "region": 6,
    "title": "Miner's tally",
    "text": "Rows of marks record shifts. The final row is unfinished.",
    "x": 80,
    "y": 205
  },
  {
    "id": "discoveries.022",
    "region": 6,
    "title": "Old lantern",
    "text": "Its glass is cracked but its handle is sound. Someone carried it for years.",
    "x": 175,
    "y": 310
  },
  {
    "id": "discoveries.023",
    "region": 6,
    "title": "Support beam",
    "text": "A split beam warns against trusting abandoned workings.",
    "x": 275,
    "y": 210
  },
  {
    "id": "discoveries.024",
    "region": 0,
    "title": "Hollow rock",
    "text": "Wind passes through a narrow opening and produces a low whistle.",
    "x": 80,
    "y": 205
  },
  {
    "id": "discoveries.025",
    "region": 0,
    "title": "Cairn",
    "text": "A stack of stones marks a sheltered route. Its maker is unknown.",
    "x": 175,
    "y": 310
  },
  {
    "id": "discoveries.026",
    "region": 0,
    "title": "Frozen buckle",
    "text": "A buckle lies in a crevice. Gruk cannot tell how long it has been there.",
    "x": 275,
    "y": 210
  },
  {
    "id": "discoveries.027",
    "region": 8,
    "title": "Unsent apology",
    "text": "A damp note begins with an apology and ends before naming its recipient.",
    "x": 80,
    "y": 205
  },
  {
    "id": "discoveries.028",
    "region": 8,
    "title": "Discarded purse",
    "text": "An empty purse has been repaired with careful stitches. Its owner once valued it.",
    "x": 175,
    "y": 310
  },
  {
    "id": "discoveries.029",
    "region": 8,
    "title": "Road sketch",
    "text": "A rough sketch shows a crossing but no reliable scale.",
    "x": 275,
    "y": 210
  },
  {
    "id": "discoveries.030",
    "region": 9,
    "title": "Dock tally",
    "text": "A worn board lists cargo marks. One resembles Blackroot's old trading symbol.",
    "x": 80,
    "y": 205
  }
];

narrativeDiscoveries.push(...[{"id":"ironwood.discovery.01","region":1,"title":"Rings of the Ancients","text":"Countless seasons etched into a fallen trunk.","x":169,"y":321},{"id":"ironwood.discovery.02","region":1,"title":"The Last Hunt","text":"A journal describes a hunter who never returned.","x":68,"y":232},{"id":"ironwood.discovery.03","region":1,"title":"Old Oath","text":"A weathered carving records a promise to protect the forest.","x":180,"y":243},{"id":"ironwood.discovery.04","region":1,"title":"Silver Curtain","text":"A hidden pool behind the falling water.","x":101,"y":126},{"id":"ironwood.discovery.05","region":1,"title":"Rooted Trails","text":"Boar tracks reveal a natural gathering route.","x":65,"y":354},{"id":"ironwood.discovery.06","region":1,"title":"Silken Warning","text":"Webs mark the boundary of a spider territory.","x":292,"y":326},{"id":"ironwood.discovery.07","region":1,"title":"White Tracks","text":"Unusually large pawprints lead north.","x":292,"y":226},{"id":"ironwood.discovery.08","region":1,"title":"Cold Embers","text":"A campfire recently abandoned by a traveler.","x":68,"y":399},{"id":"ironwood.discovery.09","region":1,"title":"Blackened Sap","text":"Dark sap seeps from a twisted tree.","x":180,"y":137},{"id":"ironwood.discovery.10","region":1,"title":"The White Fang","text":"Discover the northern hunting grounds.","x":284,"y":115}]);

narrativeDiscoveries.push(...[{"id":"ironwood.secret.01","region":1,"title":"Loose floorboard","text":"Inspect a damaged floorboard for a one-time cache.","x":84,"y":244},{"id":"ironwood.secret.02","region":1,"title":"Behind the falls","text":"Follow a visible side trail to a secluded fishing spot.","x":117,"y":138},{"id":"ironwood.secret.03","region":1,"title":"Moss-covered inscription","text":"Inspect the back of the shrine for optional lore.","x":196,"y":255},{"id":"ironwood.secret.04","region":1,"title":"Fairy ring","text":"Find a rare fungus cluster at night, if time conditions are supported.","x":286,"y":433},{"id":"ironwood.secret.05","region":1,"title":"Hollow root","text":"Inspect a hollow root for a one-time collectible.","x":185,"y":333}]);

narrativeDiscoveries.push({id:"bog.discovery.01",region:10,title:"Quiet Waters",text:"Still pools reflect the wetland canopy.",x:100,y:270},{id:"bog.discovery.02",region:10,title:"Reed Path",text:"A narrow route crosses the wet ground.",x:260,y:400});
