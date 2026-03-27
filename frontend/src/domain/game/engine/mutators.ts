import type { GameState, RunMutatorDef, RunMutatorId, Tone } from "../types";

const RUN_MUTATORS: ReadonlyArray<RunMutatorDef> = [
  {
    id: "high_stakes",
    name: "High Stakes",
    summary: "Big wins and ugly misses both get louder.",
    description: "The wheel sharpens at both ends. Jackpot dreams and disaster breaks both arrive more often than comfort would like.",
    effectList: ["Jackpot weights up", "Disaster weights up", "Mixed weights down"],
    toneBias: { jackpot: 1.18, disaster: 1.2, mixed: 0.86 },
  },
  {
    id: "pilgrims_ward",
    name: "Pilgrim's Ward",
    summary: "Start protected, then let ward-heavy routes pay off harder.",
    description: "A faded blessing wraps the run in warding. It steadies the opening turns and makes protective routes more tempting.",
    effectList: ["Start with +10 ward", "Forest routes favored", "Good outcomes slightly up"],
    startState: { ward: 10 },
    routeBias: { forest: 2 },
    toneBias: { good: 1.08, disaster: 0.94 },
  },
  {
    id: "lean_purse",
    name: "Lean Purse",
    summary: "Start poor, chase city routes, and make every payout matter.",
    description: "The run opens underfunded. City routes and clean scores become more attractive when the purse starts nearly empty.",
    effectList: ["Start with -15 gold", "City routes favored", "Good outcomes slightly up"],
    startState: { gold: -15 },
    routeBias: { city: 3 },
    toneBias: { good: 1.08, bad: 0.96 },
  },
  {
    id: "blood_price",
    name: "Blood Price",
    summary: "Safer lines fade. The brutal lines promise faster progress.",
    description: "The table wants payment in bruises. Violent beats hit harder, but decisive payouts rise with them.",
    effectList: ["Start with -8 HP", "Good and bad outcomes both rise", "Forest routes cool off"],
    startState: { hp: -8, maxHp: -8 },
    routeBias: { forest: -1, dungeon: 1 },
    toneBias: { good: 1.1, bad: 1.12, mixed: 0.9 },
  },
  {
    id: "scout_charter",
    name: "Scout Charter",
    summary: "Safer scouting lines and lower-variance routing.",
    description: "Quiet scouts mark cleaner paths. The run steadies, but the truly wild highs become rarer.",
    effectList: ["Forest routes favored", "Disaster weights down", "Jackpot weights down slightly"],
    routeBias: { forest: 3, dungeon: -1 },
    toneBias: { disaster: 0.82, jackpot: 0.92, mixed: 1.08 },
  },
  {
    id: "grave_wind",
    name: "Grave Wind",
    summary: "Dungeon routes call louder and arcane pressure climbs with them.",
    description: "The lower roads breathe first. Crypts, sewers, and dungeon routes feel closer than they should.",
    effectList: ["Start with +4 ward", "Dungeon routes favored", "Mixed and bad outcomes slightly up"],
    startState: { ward: 4 },
    routeBias: { dungeon: 3, city: -1 },
    toneBias: { mixed: 1.08, bad: 1.06 },
  },
  {
    id: "loaded_crowd",
    name: "Loaded Crowd",
    summary: "City routes get louder and swingier under a hungry audience.",
    description: "Crowds nudge every scene toward spectacle. The city opens up, and the odds stop pretending to be subtle.",
    effectList: ["Start with +1 luck", "City routes favored", "Good and bad outcomes both rise"],
    startState: { luck: 1 },
    routeBias: { city: 2 },
    toneBias: { good: 1.1, bad: 1.1, mixed: 0.92 },
  },
];

const RUN_MUTATOR_INDEX: Record<RunMutatorId, RunMutatorDef> = Object.fromEntries(
  RUN_MUTATORS.map((mutator) => [mutator.id, mutator]),
) as Record<RunMutatorId, RunMutatorDef>;

function hashSeed(seed: number): number {
  let value = seed >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return value >>> 0;
}

export function pickRunMutators(seed: number): RunMutatorId[] {
  const index = hashSeed(seed) % RUN_MUTATORS.length;
  return [RUN_MUTATORS[index].id];
}

export function getRunMutator(id: RunMutatorId): RunMutatorDef {
  return RUN_MUTATOR_INDEX[id];
}

export function getRunMutatorDefs(state: GameState): RunMutatorDef[] {
  return state.activeMutatorIds.map(getRunMutator).filter(Boolean);
}

export function applyMutatorStartState(state: GameState): void {
  for (const mutator of getRunMutatorDefs(state)) {
    if (!mutator.startState) {
      continue;
    }

    state.maxHp = Math.max(40, state.maxHp + (mutator.startState.maxHp ?? 0));
    state.hp = Math.max(1, Math.min(state.maxHp, state.hp + (mutator.startState.hp ?? 0)));
    state.gold = Math.max(0, state.gold + (mutator.startState.gold ?? 0));
    state.luck = Math.max(0, Math.min(12, state.luck + (mutator.startState.luck ?? 0)));
    state.effects.ward = Math.max(0, state.effects.ward + (mutator.startState.ward ?? 0));
    state.corruption = Math.max(
      0,
      Math.min(120, state.corruption + (mutator.startState.corruption ?? 0)),
    );
  }
}

export function applyMutatorRouteBias(
  state: GameState,
  biome: "city" | "forest" | "dungeon",
  baseWeight: number,
): number {
  return getRunMutatorDefs(state).reduce(
    (weight, mutator) => weight + (mutator.routeBias?.[biome] ?? 0),
    baseWeight,
  );
}

export function getMutatorToneBias(state: GameState): Partial<Record<Tone, number>> {
  const combined: Partial<Record<Tone, number>> = {};

  for (const mutator of getRunMutatorDefs(state)) {
    for (const tone of ["jackpot", "good", "mixed", "bad", "disaster"] as const) {
      const value = mutator.toneBias?.[tone];
      if (!value) {
        continue;
      }
      combined[tone] = (combined[tone] ?? 1) * value;
    }
  }

  return combined;
}
