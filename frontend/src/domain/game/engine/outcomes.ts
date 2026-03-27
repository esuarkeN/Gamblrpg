import { ATTRIBUTE_BASELINE, CHARACTER_ATTRIBUTE_KEYS } from "../types";
import type { GameState, OutcomeDef, Tone, WheelSegment } from "../types";
import { TONE_COLORS } from "./constants";
import { getMutatorToneBias } from "./mutators";
import { nextRandom, randomIndex } from "./rng";

export type ToneWeightBias = Partial<Record<Tone, number>>;

export function createLuckPushBias(luckPush: number): ToneWeightBias {
  const push = Math.max(0, Math.min(3, Math.floor(luckPush)));
  if (push === 0) {
    return {};
  }

  return {
    jackpot: 1 + push * 0.18,
    good: 1 + push * 0.1,
    mixed: 1,
    bad: Math.max(0.45, 1 - push * 0.08),
    disaster: Math.max(0.35, 1 - push * 0.14),
  };
}

export function computeOutcomeWeight(
  state: GameState,
  outcome: OutcomeDef,
  toneBias?: ToneWeightBias,
): number {
  let adjustedWeight = outcome.weight;
  if (outcome.weightScaling) {
    for (const attribute of CHARACTER_ATTRIBUTE_KEYS) {
      const scaling = outcome.weightScaling[attribute];
      if (!scaling) {
        continue;
      }
      adjustedWeight += (state.attributes[attribute] - ATTRIBUTE_BASELINE) * scaling;
    }
  }

  const mutatorBias = getMutatorToneBias(state);
  const toneScale = (mutatorBias[outcome.tone] ?? 1) * (toneBias?.[outcome.tone] ?? 1);
  adjustedWeight *= Math.max(0.1, toneScale);

  return Math.max(1, adjustedWeight);
}

export function chooseWeightedIndex(
  state: GameState,
  outcomes: OutcomeDef[],
  toneBias?: ToneWeightBias,
): number {
  const weights = outcomes.map((outcome) => computeOutcomeWeight(state, outcome, toneBias));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const roll = nextRandom(state) * totalWeight;
  let cursor = 0;
  for (let i = 0; i < outcomes.length; i += 1) {
    cursor += weights[i];
    if (roll <= cursor) {
      return i;
    }
  }
  return outcomes.length - 1;
}

export function pickOutcomeNarrative(state: GameState, outcome: OutcomeDef): string {
  if (!outcome.narrativeVariants || outcome.narrativeVariants.length === 0) {
    return outcome.narrative;
  }
  const variants = [outcome.narrative, ...outcome.narrativeVariants];
  return variants[randomIndex(state, variants.length)];
}

export function buildWheelSegments(
  outcomes: OutcomeDef[],
  state?: GameState,
  toneBias?: ToneWeightBias,
): WheelSegment[] {
  const weights = outcomes.map((outcome) =>
    state ? computeOutcomeWeight(state, outcome, toneBias) : outcome.weight,
  );
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = 0;

  return outcomes.map((outcome, index) => {
    const sweep = (weights[index] / totalWeight) * 360;
    const segment: WheelSegment = {
      id: outcome.id,
      label: outcome.label,
      tone: outcome.tone,
      weight: weights[index],
      chance: weights[index] / totalWeight,
      color: TONE_COLORS[outcome.tone],
      startDeg: cursor,
      endDeg: cursor + sweep,
    };
    cursor += sweep;
    return segment;
  });
}
