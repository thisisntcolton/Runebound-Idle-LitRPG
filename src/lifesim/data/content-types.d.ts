export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';
export type Stage = 'Baby' | 'Child' | 'Teen' | 'Adult' | 'Elder';
export type Effect = 'money' | 'health' | 'happiness' | 'smarts' | 'looks' | 'strain';
export type EventTrigger = 'random' | 'scheduled' | 'player' | 'npc' | 'world';
export type NpcRole = 'Parent' | 'Sibling' | 'Child' | 'Friend' | 'Partner' | 'Spouse' | 'Ex-spouse' | 'Story contact';
export type Effects = Partial<Record<Effect, number>>;

export interface Outcome {
  effects?: Effects;
  log?: string;
  setFlag?: string;
  addChild?: boolean;
  startCommitment?: string;
  schedule?: { id: string; after: number; window?: number };
}

export interface Choice extends Outcome {
  label: string;
  hint?: string;
  risk?: { chance: number; pass: Outcome; fail: Outcome };
}

export interface EventDefinition {
  id: string;
  title: string;
  prompt: string;
  choices: Choice[];
  category?: string;
  stages?: Stage[];
  seasons?: Season[];
  minAge?: number;
  maxAge?: number;
  bgId?: string;
  reqFlag?: string;
  notFlag?: string;
  reqGeneration?: number;
  once?: boolean;
  cooldown?: number;
  weight?: number;
  trigger?: EventTrigger;
  pointCost?: 0 | 1 | 2;
  actionLabel?: string;
  requirements?: {
    job?: string;
    credential?: string;
    npcRole?: NpcRole;
    traits?: string[];
    flags?: string[];
    minMoney?: number;
    maxMoney?: number;
    minHealth?: number;
    maxHealth?: number;
  };
}

export interface ActivityDefinition {
  id: string;
  stages: Stage[];
  seasons?: Season[];
  icon: string;
  name: string;
  desc: string;
  tag: string;
  cost: 0 | 1 | 2;
  effects?: Effects;
  strain?: number;
  minMoney?: number;
  maxPerYear?: number;
  progress?: Partial<Record<'career' | 'school' | 'social' | 'hustle', number>>;
}

export interface CommitmentDefinition {
  label: string;
  duration: number;
  minAge: number;
  progress: number;
  seasonalCost?: number;
  seasonalDebt?: number;
  requiresCredential?: string;
  credential?: string;
  investment?: 1 | 2;
  rewardSkill?: string;
  rewardXP?: number;
}

export interface CareerDefinition {
  field: string;
  credential: string;
  min: number;
  max: number;
  skill: string;
  titles: [string, string, string, string];
  experience: number;
}
