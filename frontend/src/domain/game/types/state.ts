import type { Cost, GameStatus, Tone } from "./resources";
import type { CharacterAttributeDelta, CharacterAttributes } from "./attributes";
import type { CombatChoiceId, EncounterHPTier, EncounterTier } from "./content";
import type { GrowthDoctrineId } from "./growth";
import type { RunMutatorId } from "./mutators";

export type StoryThreadKey = "fortune" | "fame" | "arcana" | "blood" | "debt" | "chaos";

export type StoryThreads = Record<StoryThreadKey, number>;

export interface EndingProfile {
  id: string;
  title: string;
  tone: Tone;
  epilogue: string;
}

export interface PendingChainEvent {
  id: string;
  triggerId: string;
  sourceOutcomeId: string;
  outcomeId: string;
  dueTurn: number;
}

export interface CombatLedger {
  gold: number;
  hp: number;
  luck: number;
  xp: number;
  corruption: number;
  ward: number;
  floors: number;
  attributes: CharacterAttributeDelta;
}

export interface CombatHelperState {
  helperId: string;
  helperName: string;
  helperTitle: string;
  description: string;
  roundsRemaining: number;
  strikeBonus: number;
  blockBonus: number;
  wardBonus: number;
  luckBonus: number;
  focusBonus: number;
}

export interface CombatRoundRecord {
  round: number;
  choiceId: CombatChoiceId;
  outcomeId: string;
  outcomeTone: Tone;
  helperId: string | null;
  enemyHpAfter: number;
  playerHpAfter: number;
}

export interface CombatState {
  active: boolean;
  locationId: string;
  locationName: string;
  actionId: string;
  actionName: string;
  enemyId: string;
  enemyName: string;
  enemyRole: string;
  enemyThreat: string;
  encounterTier?: EncounterTier;
  hpTier?: EncounterHPTier;
  openingNarrative: string;
  round: number;
  maxRounds: number;
  levelAtStart: number;
  enemyHp: number;
  enemyMaxHp: number;
  playerGuard: number;
  enemyGuard: number;
  focus: number;
  exposed: number;
  paid: Cost;
  luckPushTotal: number;
  accumulatedDelta: CombatLedger;
  notes: string[];
  activeHelper: CombatHelperState | null;
  helperIdsSeen: string[];
  history: CombatRoundRecord[];
}

export interface GameState {
  seed: number;
  rngState: number;
  status: GameStatus;
  endReason: string;
  ending: EndingProfile | null;
  turn: number;
  floor: number;
  hp: number;
  maxHp: number;
  gold: number;
  luck: number;
  level: number;
  xp: number;
  xpToLevel: number;
  corruption: number;
  growthDoctrineId: GrowthDoctrineId;
  attributes: CharacterAttributes;
  effects: {
    ward: number;
  };
  meta: {
    freeLuckPushCredits: number;
    relicCapacityBonus: number;
    oracleGlass: boolean;
  };
  relics: string[];
  activeMutatorIds: RunMutatorId[];
  storyThreads: StoryThreads;
  claimedStoryGoalIds: string[];
  chainSequence: number;
  pendingChainEvents: PendingChainEvent[];
  combat: CombatState | null;
  currentLocationId: string;
  visitedLocationIds: string[];
  routeChoices: string[];
  score: number;
}
