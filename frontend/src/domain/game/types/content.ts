import type { Cost, Tone } from "./resources";
import type {
  CharacterAttributeDelta,
  CharacterAttributeKey,
} from "./attributes";

export type AttributeRequirements = Partial<Record<CharacterAttributeKey, number>>;

export type OutcomeWeightScaling = Partial<Record<CharacterAttributeKey, number>>;

export type RelicTag =
  | "fortune"
  | "grave"
  | "saint"
  | "arcane"
  | "shadow"
  | "gutter";

export interface Relic {
  id: string;
  name: string;
  description: string;
  tags: RelicTag[];
}

export interface ActiveRelicSynergy {
  id: string;
  tag: RelicTag;
  name: string;
  tier: 2 | 3;
  activeCount: number;
  description: string;
}

export interface OutcomeEffects {
  gold?: number;
  hp?: number;
  luck?: number;
  xp?: number;
  corruption?: number;
  floors?: number;
  ward?: number;
  relic?: boolean;
  attributes?: CharacterAttributeDelta;
}

export type EncounterTier = "low" | "mid" | "high" | "boss";
export type EncounterHPTier = "scout" | "renegade" | "champion" | "nightmare";
export type CombatChoiceId = "pressure" | "guard" | "feint" | "channel";

export interface EncounterMetadata {
  plotTags?: string[];
  npcId?: string;
  enemyId?: string;
  encounterTier?: EncounterTier;
  hpTier?: EncounterHPTier;
  notes?: string[];
}

export interface OutcomeDef {
  id: string;
  label: string;
  weight: number;
  tone: Tone;
  narrative: string;
  narrativeVariants?: string[];
  effects: OutcomeEffects;
  weightScaling?: OutcomeWeightScaling;
  metadata?: EncounterMetadata;
}

export interface ActionDef {
  id: string;
  name: string;
  description: string;
  cost: Cost;
  requirements?: AttributeRequirements;
  outcomes: OutcomeDef[];
  metadata?: EncounterMetadata;
}

export interface LocationDef {
  id: string;
  name: string;
  flavor: string;
  actions: ActionDef[];
}

export interface CombatHelperEffects {
  strike?: number;
  block?: number;
  ward?: number;
  luck?: number;
  focus?: number;
}

export interface CombatHelperDef {
  id: string;
  name: string;
  title: string;
  description: string;
  weight: number;
  preferredChoices?: CombatChoiceId[];
  enemyTags?: string[];
  effects: CombatHelperEffects;
}
