import type { Cost, GameStatus, Tone } from "./resources";
import type { CombatChoiceId, EncounterHPTier, EncounterTier } from "./content";
import type { CharacterAttributeDelta } from "./attributes";
import type { CombatState, GameState } from "./state";

export type MapBiome = "city" | "forest" | "dungeon";
export type RunEventKind = "travel" | "action" | "system";

export interface WheelSegment {
  id: string;
  label: string;
  tone: Tone;
  weight: number;
  chance: number;
  color: string;
  startDeg: number;
  endDeg: number;
}

export interface OutcomeDelta {
  gold: number;
  hp: number;
  luck: number;
  xp: number;
  corruption: number;
  ward: number;
  floors: number;
  attributes: CharacterAttributeDelta;
}

export interface RouteLocation {
  id: string;
  name: string;
  flavor: string;
  x: number;
  y: number;
  biome: MapBiome;
  spriteSrc: string;
  distance: number;
  travelDanger: number;
  travelHint: string;
  reachable: boolean;
  current: boolean;
  visited: boolean;
}

export interface ActionOption {
  id: string;
  name: string;
  description: string;
  cost: Cost;
  costLabel: string;
  affordable: boolean;
  requirementsLabel: string;
  available: boolean;
  blockedReason: string | null;
  wheelSegments: WheelSegment[];
  metadata: EventMetadata;
}

export interface CombatChoice {
  id: CombatChoiceId;
  name: string;
  description: string;
  riskLabel: string;
  available: boolean;
  blockedReason: string | null;
  wheelSegments: WheelSegment[];
  helperHint: string;
}

export interface CombatRoundDelta {
  hp: number;
  luck: number;
  ward: number;
  xp: number;
  corruption: number;
  enemyHp: number;
  playerGuard: number;
  enemyGuard: number;
  focus: number;
  exposed: number;
}

export interface CombatRoundEvent {
  round: number;
  choiceId: CombatChoiceId;
  choiceName: string;
  outcomeId: string;
  outcomeLabel: string;
  outcomeTone: Tone;
  narrative: string;
  luckPush: number;
  helperId: string | null;
  helperName: string | null;
  notes: string[];
  delta: CombatRoundDelta;
  enemyHpAfter: number;
  playerHpAfter: number;
  statusAfter: GameStatus;
}

export interface ChainResolution {
  id: string;
  sourceOutcomeId: string;
  outcomeId: string;
  label: string;
  tone: Tone;
  narrative: string;
  delta: OutcomeDelta;
  levelUps: number;
  newRelics: string[];
  notes: string[];
}

export interface StoryGoalPreview {
  id: string;
  title: string;
  pressureLabel: string;
  targetLabel: string;
  progressLabel: string;
  rewardPreview: string;
  recommendedTags: string[];
  recommendedLocations: string[];
}

export interface ResolvedStoryGoal {
  id: string;
  title: string;
  narrative: string;
  rewardLabel: string;
  delta: OutcomeDelta;
}

export interface EventMetadata {
  plotTags?: string[];
  npcId?: string;
  enemyId?: string;
  encounterTier?: EncounterTier;
  hpTier?: EncounterHPTier;
  notes?: string[];
}

export interface CombatEventSummary {
  enemyId: string;
  enemyName: string;
  rounds: number;
  result: "victory" | "defeat" | "timeout";
  choices: CombatChoiceId[];
  helperIds: string[];
}

export interface ActionEvent {
  eventKind: RunEventKind;
  locationId: string;
  locationName: string;
  actionId: string;
  actionName: string;
  outcomeId: string;
  outcomeLabel: string;
  outcomeTone: Tone;
  narrative: string;
  wheelSegments: WheelSegment[];
  winningIndex: number;
  luckPush: number;
  paid: Cost;
  delta: OutcomeDelta;
  levelUps: number;
  newRelics: string[];
  statusAfter: GameStatus;
  endReason: string;
  notes: string[];
  scheduledChains: string[];
  resolvedChains: ChainResolution[];
  resolvedStoryGoals: ResolvedStoryGoal[];
  metadata: EventMetadata;
  combat?: CombatEventSummary | null;
}

export interface CombatErrorResult {
  ok: false;
  error: string;
}

export interface CombatStartSuccess {
  ok: true;
  state: GameState;
  combat: CombatState;
  choices: CombatChoice[];
}

export type CombatStartResult = CombatErrorResult | CombatStartSuccess;

export interface CombatRoundContinueSuccess {
  ok: true;
  finished: false;
  state: GameState;
  combat: CombatState;
  round: CombatRoundEvent;
  choices: CombatChoice[];
}

export interface CombatRoundFinishedSuccess {
  ok: true;
  finished: true;
  state: GameState;
  round: CombatRoundEvent;
  event: ActionEvent;
}

export type CombatRoundResult =
  | CombatErrorResult
  | CombatRoundContinueSuccess
  | CombatRoundFinishedSuccess;
