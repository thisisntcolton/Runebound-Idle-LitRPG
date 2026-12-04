// Adapted directly from the authored Riverhaven library. The library remains unchanged.
import type {DialogueCondition,DialogueDefinition} from './systems/Dialogue';
interface RiverhavenLine {id:string;npc:string;topic:string;opening:string;response:string;conditions:DialogueCondition[]}
const lines:RiverhavenLine[] = [
  {
    "id": "riverhaven.001",
    "npc": "1",
    "topic": "Welcome",
    "opening": "You look like a man who has walked past too many ovens.",
    "response": "I haven't walked past this one.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.002",
    "npc": "1",
    "topic": "Crust",
    "opening": "The crust is the best part, provided you retain your teeth.",
    "response": "A modest condition.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.003",
    "npc": "1",
    "topic": "Blackroot",
    "opening": "Your timber used to make excellent oven shelves.",
    "response": "Perhaps it will again.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.004",
    "npc": "1",
    "topic": "Flour",
    "opening": "Flour gets everywhere. I found some in my boots.",
    "response": "Try sawdust. It has ambitions.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.005",
    "npc": "1",
    "topic": "Burnt loaf",
    "opening": "That loaf is not burnt. It is exceptionally well defended.",
    "response": "Against eating, certainly.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.006",
    "npc": "1",
    "topic": "Wheat",
    "opening": "A farmer and a baker ought to be friends.",
    "response": "Especially around supper.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.007",
    "npc": "1",
    "topic": "Salt",
    "opening": "A pinch makes all the difference.",
    "response": "How large is your pinch?",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.008",
    "npc": "1",
    "topic": "Recipe",
    "opening": "I write recipes down because my memory favors the successful ones.",
    "response": "A useful habit for builders too.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.009",
    "npc": "1",
    "topic": "Customers",
    "opening": "Everyone wants the first loaf of the morning.",
    "response": "Build two ovens.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.010",
    "npc": "1",
    "topic": "Early rise",
    "opening": "I get up before the birds.",
    "response": "Have you considered letting them bake?",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.011",
    "npc": "1",
    "topic": "Trade",
    "opening": "Bring me reliable supplies and I'll remember your name.",
    "response": "Gruk. Best start now.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.012",
    "npc": "1",
    "topic": "Breadblade",
    "opening": "Garrick says he could put an edge on yesterday's batch.",
    "response": "I'd prefer you put butter on today's.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.013",
    "npc": "1",
    "topic": "Apprentice",
    "opening": "An apprentice must learn to wait for dough.",
    "response": "A skill I have yet to master.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.014",
    "npc": "1",
    "topic": "Oven",
    "opening": "The trick is even heat.",
    "response": "The trick with a roof is even rain. Outside.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.016",
    "npc": "1",
    "topic": "Travel",
    "opening": "Bread goes stale on long journeys.",
    "response": "Not when I'm carrying it.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.017",
    "npc": "1",
    "topic": "Memorial",
    "opening": "We could bake a loaf for those who never came back.",
    "response": "And share it with those who did.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.018",
    "npc": "1",
    "topic": "Second oven",
    "opening": "I've been thinking about another oven.",
    "response": "Thinking is cheaper than bricks.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.019",
    "npc": "1",
    "topic": "Market",
    "opening": "People buy with their noses before their purses.",
    "response": "That explains your open window.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.020",
    "npc": "1",
    "topic": "Rain",
    "opening": "Rain keeps customers away but not hunger.",
    "response": "Put a bench under your awning.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.021",
    "npc": "1",
    "topic": "Supper",
    "opening": "A good meal needs no speech.",
    "response": "At last, a custom I understand.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.022",
    "npc": "1",
    "topic": "Mistake",
    "opening": "I mixed up the salt and sugar.",
    "response": "Did anyone survive breakfast?",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.023",
    "npc": "1",
    "topic": "Festival",
    "opening": "I could bake for a village gathering.",
    "response": "We'd need to warn the village first.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.024",
    "npc": "1",
    "topic": "Friendship",
    "opening": "I keep a loaf aside when I see you coming.",
    "response": "That is a very sound basis for friendship.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      },
      {
        "kind": "relationship",
        "minimum": 20
      }
    ]
  },
  {
    "id": "riverhaven.025",
    "npc": "1",
    "topic": "Future",
    "opening": "One day I hope Blackroot smells of bread again.",
    "response": "That would be a fine improvement on smoke.",
    "conditions": [
      {
        "kind": "completed",
        "id": "barnaby.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.026",
    "npc": "3",
    "topic": "Welcome",
    "opening": "Put the axe here. Let me see the edge.",
    "response": "Try not to look disappointed.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.027",
    "npc": "3",
    "topic": "Handle",
    "opening": "A good blade on a bad handle is a poor tool.",
    "response": "I know a thing or two about handles.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.028",
    "npc": "3",
    "topic": "Iron",
    "opening": "Iron tells you when you've hurried.",
    "response": "Usually by breaking at the worst moment.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.029",
    "npc": "3",
    "topic": "Timber",
    "opening": "Blackroot wood made sturdy handles.",
    "response": "We intend to have more of it.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.030",
    "npc": "3",
    "topic": "Fire",
    "opening": "I heard about your village. I won't pretend I know what happened.",
    "response": "I appreciate that.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.031",
    "npc": "3",
    "topic": "Orders",
    "opening": "A large order is not evidence of wrongdoing by itself.",
    "response": "Then what would make it evidence?",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.032",
    "npc": "3",
    "topic": "Ledger",
    "opening": "I keep dates and marks, not guesses.",
    "response": "May I ask about the old entries?",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.033",
    "npc": "3",
    "topic": "Relic",
    "opening": "A maker's mark tells you who made a thing, not who last carried it.",
    "response": "That's a distinction worth keeping.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      },
      {
        "kind": "world",
        "field": "relic",
        "minimum": 1
      }
    ]
  },
  {
    "id": "riverhaven.034",
    "npc": "3",
    "topic": "Repair",
    "opening": "Repair costs less than replacement if you come early.",
    "response": "I shall try to arrive before disaster.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.035",
    "npc": "3",
    "topic": "Apprentice",
    "opening": "My apprentice wants to make swords before nails.",
    "response": "Give him a roof to build.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.036",
    "npc": "3",
    "topic": "Temper",
    "opening": "Heat it too much and you've wasted good steel.",
    "response": "Patience seems to be a trade requirement.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.037",
    "npc": "3",
    "topic": "Armor",
    "opening": "If you cannot bend in it, you cannot fight in it.",
    "response": "Or pick up anything useful.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.038",
    "npc": "3",
    "topic": "Coal",
    "opening": "The forge eats fuel like a hungry mule.",
    "response": "At least it doesn't kick.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.039",
    "npc": "3",
    "topic": "Rain",
    "opening": "Wet handles swell.",
    "response": "Mine has developed a personality.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.040",
    "npc": "3",
    "topic": "Payment",
    "opening": "Pay for work, not flattery.",
    "response": "Good. I'm short on flattery.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.041",
    "npc": "3",
    "topic": "Goblins",
    "opening": "I've sold tools to goblins. Tools aren't crimes.",
    "response": "Nor is being a goblin.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.042",
    "npc": "3",
    "topic": "Evidence",
    "opening": "Bring the object, not a description of it.",
    "response": "I'll see what can be carried.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.043",
    "npc": "3",
    "topic": "Old road",
    "opening": "The timber road was busy before the fire.",
    "response": "I remember the wheel ruts.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.044",
    "npc": "3",
    "topic": "Fortress",
    "opening": "A gate hinge matters more than a fancy crest.",
    "response": "I'll put that in the plans.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.045",
    "npc": "3",
    "topic": "Nails",
    "opening": "Nobody praises a nail until it fails.",
    "response": "Builders praise them quietly.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.046",
    "npc": "3",
    "topic": "Hammer",
    "opening": "My best hammer is the ugly one.",
    "response": "That is reassuring.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.047",
    "npc": "3",
    "topic": "Trade",
    "opening": "I'd rather have steady small orders than one grand promise.",
    "response": "So would my mill.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.049",
    "npc": "3",
    "topic": "Hall",
    "opening": "If you need brackets for a long table, ask.",
    "response": "I may need several long tables.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.050",
    "npc": "3",
    "topic": "Future",
    "opening": "A village that repairs its tools will outlast one that only buys them.",
    "response": "Then we'll teach the children to mend.",
    "conditions": [
      {
        "kind": "completed",
        "id": "garrick.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.051",
    "npc": "18",
    "topic": "Welcome",
    "opening": "Mind the crates. Fish don't improve when stepped on.",
    "response": "Neither do feet.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.052",
    "npc": "18",
    "topic": "Freshness",
    "opening": "Look at the eyes before you buy.",
    "response": "I generally avoid eye contact with supper.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.053",
    "npc": "18",
    "topic": "River",
    "opening": "The river changes its mind after rain.",
    "response": "So do most people.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.054",
    "npc": "18",
    "topic": "Bait",
    "opening": "A fish won't eat your confidence.",
    "response": "I've tested that theory.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.055",
    "npc": "18",
    "topic": "Crate",
    "opening": "Stack the heavy ones underneath.",
    "response": "Finally, advice I already know.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.056",
    "npc": "18",
    "topic": "Salt",
    "opening": "Salt buys time, not immortality.",
    "response": "I'll eat it promptly.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.057",
    "npc": "18",
    "topic": "Old Whiskers",
    "opening": "Reed claims the old fish knows his name.",
    "response": "Perhaps it owes him money.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.059",
    "npc": "18",
    "topic": "Small fish",
    "opening": "Put the little ones back when you can.",
    "response": "Let them grow into trouble.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.060",
    "npc": "18",
    "topic": "Big fish",
    "opening": "A large catch needs a large plan.",
    "response": "And a larger pan.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.061",
    "npc": "18",
    "topic": "Market",
    "opening": "Customers ask for bargains before asking what's fresh.",
    "response": "A curious order of priorities.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.062",
    "npc": "18",
    "topic": "Blackroot",
    "opening": "A village needs fish as much as timber.",
    "response": "Timber is less troublesome to store.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.063",
    "npc": "18",
    "topic": "Hooks",
    "opening": "Check the knot before blaming the fish.",
    "response": "That sounds personal.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.064",
    "npc": "18",
    "topic": "Net",
    "opening": "A net catches rubbish as well as dinner.",
    "response": "Then the river gets a cleaning.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.065",
    "npc": "18",
    "topic": "Flood",
    "opening": "Never trust a bank that has just been flooded.",
    "response": "I'll stand well back.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.066",
    "npc": "18",
    "topic": "Smoke",
    "opening": "Smoked fish travels nicely.",
    "response": "Provided I don't travel with it hungry.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.067",
    "npc": "18",
    "topic": "Recipe",
    "opening": "Cook it gently. It has already had a difficult day.",
    "response": "Fair point.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.068",
    "npc": "18",
    "topic": "Legend",
    "opening": "Not every strange splash is a monster.",
    "response": "Some are just me falling in.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.069",
    "npc": "18",
    "topic": "Trade",
    "opening": "Bring what you can spare, not what your village needs.",
    "response": "A sensible merchant.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.070",
    "npc": "18",
    "topic": "Weather",
    "opening": "Wind from the east makes the docks unpleasant.",
    "response": "The wind has no manners anywhere.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.071",
    "npc": "18",
    "topic": "Competition",
    "opening": "Reed and I disagree about almost every fish.",
    "response": "Do the fish get a vote?",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.072",
    "npc": "18",
    "topic": "Gift",
    "opening": "A good catch is worth sharing.",
    "response": "Urga will agree.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      },
      {
        "kind": "story",
        "field": "urga",
        "minimum": 1
      }
    ]
  },
  {
    "id": "riverhaven.073",
    "npc": "18",
    "topic": "Patience",
    "opening": "Sit still long enough and the river forgets you.",
    "response": "My knees are less forgiving.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.074",
    "npc": "18",
    "topic": "Friendship",
    "opening": "You listen better than most customers.",
    "response": "I have learned the cost of ignoring advice.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      },
      {
        "kind": "relationship",
        "minimum": 20
      }
    ]
  },
  {
    "id": "riverhaven.075",
    "npc": "18",
    "topic": "Future",
    "opening": "I'd like to see Blackroot's fish market someday.",
    "response": "I'll make sure the crates are stacked properly.",
    "conditions": [
      {
        "kind": "completed",
        "id": "agatha.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.076",
    "npc": "68",
    "topic": "Welcome",
    "opening": "Another Orc! Do try not to stand on the flowers.",
    "response": "I shall negotiate with my boots.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.077",
    "npc": "68",
    "topic": "Flowers",
    "opening": "People ask why an Orc grows flowers.",
    "response": "I was about to ask how you grow them.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.078",
    "npc": "68",
    "topic": "Thorns",
    "opening": "Roses defend themselves perfectly well.",
    "response": "A respectable arrangement.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.079",
    "npc": "68",
    "topic": "Soil",
    "opening": "Good soil takes years to make.",
    "response": "And minutes to trample, apparently.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.080",
    "npc": "68",
    "topic": "Blackroot",
    "opening": "I heard the news. I'm sorry, cousin.",
    "response": "Thank you. We are rebuilding.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.081",
    "npc": "68",
    "topic": "Seeds",
    "opening": "A seed doesn't care who plants it.",
    "response": "A useful quality in a neighbor.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.082",
    "npc": "68",
    "topic": "Humans",
    "opening": "Some were surprised to see me here.",
    "response": "Some are surprised to see me anywhere.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.083",
    "npc": "68",
    "topic": "Peace",
    "opening": "Peace is work, not the absence of it.",
    "response": "That sounds like building.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.084",
    "npc": "68",
    "topic": "Water",
    "opening": "Too much kindness with a watering can kills roots.",
    "response": "I'll remember that.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.085",
    "npc": "68",
    "topic": "Weeds",
    "opening": "A weed is often a flower in the wrong place.",
    "response": "Like a builder in a bakery.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.086",
    "npc": "68",
    "topic": "Memorial",
    "opening": "Plant something living for those you miss.",
    "response": "I think I can manage that.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.087",
    "npc": "68",
    "topic": "Color",
    "opening": "Your village could use a little color.",
    "response": "Brown is currently winning.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.088",
    "npc": "68",
    "topic": "Bees",
    "opening": "Leave the bees alone and they generally return the favor.",
    "response": "A sound treaty.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.089",
    "npc": "68",
    "topic": "Bouquet",
    "opening": "Flowers can say what people cannot.",
    "response": "Mine would probably say thank you.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.090",
    "npc": "68",
    "topic": "Roots",
    "opening": "Roots hold a plant up without being seen.",
    "response": "Like good foundations.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.091",
    "npc": "68",
    "topic": "Trade",
    "opening": "I exchange seeds with anyone who tends them well.",
    "response": "I'll ask Urga what grows at home.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      },
      {
        "kind": "story",
        "field": "urga",
        "minimum": 1
      }
    ]
  },
  {
    "id": "riverhaven.092",
    "npc": "68",
    "topic": "Winter",
    "opening": "Not every bare branch is dead.",
    "response": "A comforting thought.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.093",
    "npc": "68",
    "topic": "Home",
    "opening": "Home need not be the place you were born.",
    "response": "But it can be the place you build.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.094",
    "npc": "68",
    "topic": "Fence",
    "opening": "A low fence keeps feet out without hiding the garden.",
    "response": "I'll remember that for the village.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.095",
    "npc": "68",
    "topic": "Children",
    "opening": "Children ask the best questions about flowers.",
    "response": "Usually whether they can eat them.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.096",
    "npc": "68",
    "topic": "Patience",
    "opening": "You cannot hurry a blossom by shouting.",
    "response": "I've tried similar methods with timber.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.097",
    "npc": "68",
    "topic": "Grief",
    "opening": "Some days I garden because words are too much.",
    "response": "Some days I chop wood for the same reason.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.098",
    "npc": "68",
    "topic": "Visit",
    "opening": "Perhaps I'll see your village one day.",
    "response": "There will be a place at the fire.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.099",
    "npc": "68",
    "topic": "Friendship",
    "opening": "It is pleasant to talk without explaining my tusks.",
    "response": "Likewise.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      },
      {
        "kind": "relationship",
        "minimum": 20
      }
    ]
  },
  {
    "id": "riverhaven.100",
    "npc": "68",
    "topic": "Future",
    "opening": "Imagine flowers along the old timber road.",
    "response": "That would be a road worth walking.",
    "conditions": [
      {
        "kind": "completed",
        "id": "grognar.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.101",
    "npc": "8",
    "topic": "Welcome",
    "opening": "Axe off the table. Feet off the chairs.",
    "response": "Anything else before I sit?",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.102",
    "npc": "8",
    "topic": "Rules",
    "opening": "The rules apply to everyone.",
    "response": "Good. Saves remembering exceptions.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.103",
    "npc": "8",
    "topic": "Turnips",
    "opening": "No, I don't throw them at every customer.",
    "response": "A relief to customers and turnips alike.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.104",
    "npc": "8",
    "topic": "Trouble",
    "opening": "A loud man isn't necessarily a dangerous one.",
    "response": "Sometimes just a tired one.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.105",
    "npc": "8",
    "topic": "Blackroot",
    "opening": "People talked about the fire. Most knew nothing.",
    "response": "Then I'll listen carefully.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.106",
    "npc": "8",
    "topic": "Rumors",
    "opening": "A rumor gets bigger with every cup.",
    "response": "I'll ask before the second.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.107",
    "npc": "8",
    "topic": "Travelers",
    "opening": "I remember faces, but not every face has a story.",
    "response": "Fair enough.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.108",
    "npc": "8",
    "topic": "Witness",
    "opening": "Ask what someone saw, not what they think happened.",
    "response": "That's good advice.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.109",
    "npc": "8",
    "topic": "Debt",
    "opening": "A promise made at my table is still a promise.",
    "response": "Even after breakfast.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.110",
    "npc": "8",
    "topic": "Fight",
    "opening": "I prefer removing trouble to starting it.",
    "response": "So do I.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.111",
    "npc": "8",
    "topic": "Food",
    "opening": "Eat before you go looking for arguments.",
    "response": "A rule for village meetings too.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.112",
    "npc": "8",
    "topic": "Door",
    "opening": "Keep the doorway clear.",
    "response": "I build doors for a living. I approve.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.113",
    "npc": "8",
    "topic": "Weather",
    "opening": "Wet travelers are the grumpiest.",
    "response": "Wet roofs produce similar results.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.114",
    "npc": "8",
    "topic": "Merchant",
    "opening": "If a deal sounds too good, read it again.",
    "response": "And ask who wrote it.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.115",
    "npc": "8",
    "topic": "Goblins",
    "opening": "I've heard plenty of stories. Stories aren't verdicts.",
    "response": "Nor should they be.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.116",
    "npc": "8",
    "topic": "Quiet",
    "opening": "Some customers come here to be left alone.",
    "response": "A service worth offering.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.117",
    "npc": "8",
    "topic": "Lost",
    "opening": "Someone asking directions may be too proud to admit they're lost.",
    "response": "I have met that someone in a mirror.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.118",
    "npc": "8",
    "topic": "Guard",
    "opening": "A good watchman notices the quiet things.",
    "response": "A broken latch, for instance.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.120",
    "npc": "8",
    "topic": "Celebration",
    "opening": "A feast needs someone sober enough to count the plates.",
    "response": "I'll volunteer Urga, from a safe distance.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      },
      {
        "kind": "story",
        "field": "urga",
        "minimum": 1
      }
    ]
  },
  {
    "id": "riverhaven.121",
    "npc": "8",
    "topic": "Furniture",
    "opening": "That bench has survived worse than you.",
    "response": "I won't test it.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.122",
    "npc": "8",
    "topic": "Road",
    "opening": "Travel in daylight when you can.",
    "response": "The trees look friendlier then.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.123",
    "npc": "8",
    "topic": "Home",
    "opening": "People return where they feel safe.",
    "response": "That's what I'm building.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.124",
    "npc": "8",
    "topic": "Friendship",
    "opening": "You can sit here without buying anything today.",
    "response": "Then I'll buy something tomorrow.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      },
      {
        "kind": "relationship",
        "minimum": 20
      }
    ]
  },
  {
    "id": "riverhaven.125",
    "npc": "8",
    "topic": "Future",
    "opening": "If you build a tavern, make the tables sturdy.",
    "response": "I know just the person to inspect them.",
    "conditions": [
      {
        "kind": "completed",
        "id": "greta.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.126",
    "npc": "70",
    "topic": "Welcome",
    "opening": "Keep your shadow off the water.",
    "response": "I'll put it somewhere less offensive.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.127",
    "npc": "70",
    "topic": "Whiskers",
    "opening": "Old Whiskers has been avoiding me for years.",
    "response": "Perhaps he values his privacy.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.128",
    "npc": "70",
    "topic": "Patience",
    "opening": "A fish has no appointment with you.",
    "response": "Neither does a tree, but I manage.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.129",
    "npc": "70",
    "topic": "River",
    "opening": "Water remembers the shape of the land.",
    "response": "Does it remember who crossed it?",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.130",
    "npc": "70",
    "topic": "Road",
    "opening": "There were old paths along this bank.",
    "response": "I should like to find them.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.131",
    "npc": "70",
    "topic": "Flood",
    "opening": "The river takes what isn't tied down.",
    "response": "A lesson for timber merchants.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.132",
    "npc": "70",
    "topic": "Bait",
    "opening": "Sometimes the bait is wrong. Sometimes the day is wrong.",
    "response": "And sometimes the fisherman?",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.133",
    "npc": "70",
    "topic": "Silence",
    "opening": "You don't have to fill every quiet moment.",
    "response": "That's a pleasant rule.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.134",
    "npc": "70",
    "topic": "Blackroot",
    "opening": "I remember timber floating downstream.",
    "response": "We hope to send more someday.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.135",
    "npc": "70",
    "topic": "Memory",
    "opening": "Old stories change when people retell them.",
    "response": "Then I'll write down what you actually say.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.136",
    "npc": "70",
    "topic": "Stone",
    "opening": "A carved stone is not always a monument.",
    "response": "Sometimes it's a very old doorstep.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.137",
    "npc": "70",
    "topic": "Fish",
    "opening": "A fish caught twice is either foolish or unlucky.",
    "response": "I sympathize with both possibilities.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.138",
    "npc": "70",
    "topic": "Weather",
    "opening": "Watch the birds before the clouds.",
    "response": "They have a better view.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.139",
    "npc": "70",
    "topic": "Knot",
    "opening": "A knot should hold until you want it not to.",
    "response": "That is a remarkably precise requirement.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.140",
    "npc": "70",
    "topic": "Boat",
    "opening": "Never step into a boat with both feet at once.",
    "response": "I'll practice on dry land.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.141",
    "npc": "70",
    "topic": "Loss",
    "opening": "The river carries things away. It brings things too.",
    "response": "I am hoping for the second.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.142",
    "npc": "70",
    "topic": "Relic",
    "opening": "An old object has more than one history.",
    "response": "And not all of them are written.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      },
      {
        "kind": "world",
        "field": "relic",
        "minimum": 1
      }
    ]
  },
  {
    "id": "riverhaven.143",
    "npc": "70",
    "topic": "Map",
    "opening": "A map is useful until the river moves.",
    "response": "Then a fisherman is useful.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.144",
    "npc": "70",
    "topic": "Lunch",
    "opening": "I brought enough for two. The fish declined.",
    "response": "I accept on their behalf.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.145",
    "npc": "70",
    "topic": "Night",
    "opening": "The river sounds larger after dark.",
    "response": "Everything does when you're alone.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.146",
    "npc": "70",
    "topic": "Children",
    "opening": "Teach a child to fish and they'll ask a thousand questions.",
    "response": "Better than a thousand complaints.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.147",
    "npc": "70",
    "topic": "Legend",
    "opening": "A tale can be true without every detail being accurate.",
    "response": "I'll keep the details separate.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  },
  {
    "id": "riverhaven.148",
    "npc": "70",
    "topic": "Friendship",
    "opening": "You can sit beside me without talking.",
    "response": "That may be your finest offer.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      },
      {
        "kind": "relationship",
        "minimum": 20
      }
    ]
  },
  {
    "id": "riverhaven.149",
    "npc": "70",
    "topic": "Return",
    "opening": "You look less tired than last time.",
    "response": "The village has more hands now.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      },
      {
        "kind": "world",
        "field": "population",
        "minimum": 3
      }
    ]
  },
  {
    "id": "riverhaven.150",
    "npc": "70",
    "topic": "Future",
    "opening": "When Blackroot is finished, come fishing.",
    "response": "I suspect it will never be finished. I'll come anyway.",
    "conditions": [
      {
        "kind": "completed",
        "id": "reed.intro",
        "value": true
      }
    ]
  }
];
export const riverhavenTopics=lines.map(line=>({topic:line.topic,definition:{id:line.id,npc:line.npc,priority:0,once:true,entry:'opening',conditions:line.conditions,nodes:[{id:'opening',speaker:'npc',text:line.opening,responses:[{id:'reply',text:line.response,next:'reply'}]},{id:'reply',speaker:'gruk',text:line.response,responses:[{id:'finish',text:'Continue'}]}]} as DialogueDefinition}));
