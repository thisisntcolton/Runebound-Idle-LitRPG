// Narrative only: objective and reward authority remains in the existing campaign systems.
export interface CampaignNarrative {id:string;title:string;opening:string;completion:string;track:'sequential'|'milestone';index:number}
export interface CampaignNarrativeContext {quest:number;done:number[];scout:boolean;relic:boolean;urga:boolean;hall:number;population:number;fullyEquipped:boolean;regions:number[]}
export const campaignNarratives:CampaignNarrative[] = [
  {
    "id": "campaign.001",
    "title": "A Flicker in Ashes",
    "opening": "Gruk cleared the old firepit. The stones were still sound, which was more than could be said for the village.",
    "completion": "The flame caught. “Well. That's one thing the rain hasn't won.”",
    "track": "sequential",
    "index": 0
  },
  {
    "id": "campaign.002",
    "title": "Last Lumberjack",
    "opening": "He tested the axe against a fallen branch. His hands remembered what the rest of him wished to forget.",
    "completion": "The timber pile grew. For once, counting something did not make him sad.",
    "track": "sequential",
    "index": 1
  },
  {
    "id": "campaign.003",
    "title": "Shelter from the Rain",
    "opening": "The clouds looked particularly interested in his lack of a roof.",
    "completion": "He stood inside the hut. It leaned slightly. He decided to lean the other way.",
    "track": "sequential",
    "index": 2
  },
  {
    "id": "campaign.004",
    "title": "Stone and Sweat",
    "opening": "Wood had failed Blackroot once. Stone deserved a chance.",
    "completion": "He set the last stone down and considered the considerable distance between a good idea and a finished wall.",
    "track": "sequential",
    "index": 3
  },
  {
    "id": "campaign.005",
    "title": "Missing Scout",
    "opening": "A discarded pack bore the clan mark. Gruk stopped thinking about timber.",
    "completion": "There was no body beside it. Until he knew otherwise, that was good news.",
    "track": "sequential",
    "index": 4
  },
  {
    "id": "campaign.006",
    "title": "Lumber Yard",
    "opening": "One axe could rebuild a hut. A yard could rebuild a village.",
    "completion": "The first timber was stacked under cover. Gruk had begun building for people he had not yet found.",
    "track": "sequential",
    "index": 5
  },
  {
    "id": "campaign.007",
    "title": "Shadows in the Woods",
    "opening": "The signs of goblins troubled him. Signs were not proof, however, and he meant to learn the difference.",
    "completion": "He returned with more questions than answers, but at least they were better questions.",
    "track": "sequential",
    "index": 6
  },
  {
    "id": "campaign.008",
    "title": "Raising the Great Hall",
    "opening": "He marked the old foundations. The hall had once belonged to everyone.",
    "completion": "The first beams stood. Gruk found himself leaving room for a long table.",
    "track": "sequential",
    "index": 7
  },
  {
    "id": "campaign.009",
    "title": "Truth of the Fire",
    "opening": "The clan relic had no business being in goblin hands.",
    "completion": "He wiped soot from the mark. Recovering it explained where it had gone, not why it had been taken.",
    "track": "sequential",
    "index": 8
  },
  {
    "id": "campaign.010",
    "title": "Blackroot Reborn",
    "opening": "A village was not a collection of roofs. It was the people beneath them.",
    "completion": "Voices carried across the yard. Gruk stopped work long enough to listen.",
    "track": "sequential",
    "index": 9
  },
  {
    "id": "campaign.011",
    "title": "A Place at the Fire",
    "opening": "Urga held a scorched carving. “We need somewhere safe for things like this.”",
    "completion": "The chest closed with a reassuring click. Some things could be kept even when they could not be repaired.",
    "track": "milestone",
    "index": 0
  },
  {
    "id": "campaign.012",
    "title": "The River Provides",
    "opening": "“A fish,” Gruk said, “is a meal that ought to require less running.”",
    "completion": "He returned with supper and a considerably improved opinion of sitting still.",
    "track": "milestone",
    "index": 1
  },
  {
    "id": "campaign.013",
    "title": "Seeds in the Ashes",
    "opening": "Urga pressed a seed into the soil. Gruk wondered whether it knew what had happened here.",
    "completion": "The potatoes emerged. Apparently the earth had decided to get on with things.",
    "track": "milestone",
    "index": 2
  },
  {
    "id": "campaign.014",
    "title": "The Beast of Hunter’s Glade",
    "opening": "Gruk had heard of dangerous beasts. He had not expected one with ears like that.",
    "completion": "“We shall call it a difficult hunt,” he said. “No need to specify the animal.”",
    "track": "milestone",
    "index": 3
  },
  {
    "id": "campaign.015",
    "title": "Dressed for Trouble",
    "opening": "A good weapon was useful. So was not having holes in oneself.",
    "completion": "He tightened the final strap. For the first time, he felt equipped to bring someone else home.",
    "track": "milestone",
    "index": 4
  },
  {
    "id": "campaign.016",
    "title": "Beyond the Blackened Trees",
    "opening": "The old paths led farther than he remembered. He intended to follow them.",
    "completion": "Nine regions, countless trails, and not nearly enough answers. Still, he knew where to look now.",
    "track": "milestone",
    "index": 5
  },
  {
    "id": "campaign.017",
    "title": "The Stolen Memory",
    "opening": "The recovered relic deserved a closer look, not another invented victory.",
    "completion": "Its mark was familiar. Its journey was not. Gruk resolved to ask those who remembered the old trade roads.",
    "track": "milestone",
    "index": 6
  },
  {
    "id": "campaign.018",
    "title": "Bread for the Clan",
    "opening": "A hungry builder was a poor builder. A hungry child was something he refused to accept.",
    "completion": "The stores were ready. Tomorrow's supper no longer depended entirely on tomorrow's luck.",
    "track": "milestone",
    "index": 7
  },
  {
    "id": "campaign.019",
    "title": "A Hall Worth Returning To",
    "opening": "Fifteen people needed more than orders and a place to sleep.",
    "completion": "The hall filled with arguments about benches. Gruk had never heard a more welcome sound.",
    "track": "milestone",
    "index": 8
  },
  {
    "id": "campaign.020",
    "title": "Walls Against the Dark",
    "opening": "He wanted walls that kept danger out without making friends feel unwelcome.",
    "completion": "The gates closed at dusk. Inside, someone was singing badly. Nobody complained.",
    "track": "milestone",
    "index": 9
  },
  {
    "id": "campaign.021",
    "title": "Blackroot Lives Again",
    "opening": "A hundred lives now depended on decisions that once concerned only one.",
    "completion": "Gruk looked at the hall, then at the people. “Right,” he said. “Who needs a hand?”",
    "track": "milestone",
    "index": 10
  }
];
// The carving in campaign.011 has no authoritative ownership/placement state.
export function campaignOpening(e:CampaignNarrative,c:CampaignNarrativeContext):string|undefined {
 if(e.id==='campaign.011'||e.id==='campaign.013')return undefined;
 if(e.id==='campaign.014'&&!c.regions.includes(3))return undefined;
 if(e.id==='campaign.005'&&!c.scout||e.id==='campaign.009'&&!c.relic||e.id==='campaign.017'&&!c.relic||e.id==='campaign.021'&&c.population<100)return undefined;
 if(e.track==='sequential')return c.quest===e.index?e.opening:undefined;
 if(c.done.includes(e.index))return undefined;
 return ['campaign.012','campaign.014','campaign.015','campaign.016','campaign.017','campaign.018','campaign.020','campaign.021'].includes(e.id)?e.opening:undefined;
}
export function campaignCompletion(e:CampaignNarrative,c:CampaignNarrativeContext):string|undefined {
 if(e.id==='campaign.011')return undefined;
 if(e.track==='sequential' ? c.quest<=e.index : !c.done.includes(e.index))return undefined;
 if(e.id==='campaign.004'&&c.hall<1||e.id==='campaign.015'&&!c.fullyEquipped)return undefined;
 return e.completion;
}
