import type { ActionEvent, Tone } from "../game/types";

export interface LogEntry {
  id: number;
  title: string;
  text: string;
  tone: Tone;
}

export interface RunNotice {
  id: string;
  title: string;
  text: string;
  tone: Tone;
}

export interface CombatantSnapshot {
  name: string;
  hp: number | null;
  maxHp: number | null;
  ward: number | null;
  pressure: string | null;
  note: string | null;
}

export interface CombatChoiceSnapshot {
  id: string;
  label: string;
  description: string;
  tone: Tone;
  available: boolean;
  disabledReason: string | null;
  oddsLabel: string | null;
  riskLabel: string | null;
  assistLabel: string | null;
  luckDelta: number | null;
  tags: string[];
}

export interface CombatSnapshot {
  active: boolean;
  round: number | null;
  enemyId: string | null;
  enemyName: string;
  actionId: string | null;
  actionName: string;
  statusLabel: string;
  summary: string;
  notes: string[];
  player: CombatantSnapshot;
  enemy: CombatantSnapshot;
  helper: CombatantSnapshot | null;
  canRetreat: boolean;
}

export type RunMode = "chaos" | "checkpoint";

export type RunPhase =
  | "map"
  | "arrival"
  | "dialogue"
  | "decision"
  | "combat"
  | "resolving"
  | "result"
  | "ended";

export interface RunResultSnapshot {
  event: ActionEvent;
  soulReward: number | null;
  runEnded: boolean;
}

export interface RunCheckpoint {
  turn: number;
  locationId: string;
  actionId: string;
  outcomeId: string;
  checkpointSeed: number;
}

export interface CheckpointRunRecord {
  runId: string;
  mode: RunMode;
  runSeed: number;
  startedAt: string;
  endedAt?: string;
  checkpoints: RunCheckpoint[];
}
