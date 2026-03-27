import { CHAIN_TRIGGERS, type ChainTriggerDef } from "../content/chains";
import type { ChainResolution, GameState, OutcomeDef, PendingChainEvent } from "../types";
import { chooseWeightedIndex, pickOutcomeNarrative } from "./outcomes";
import { formatAttributeDelta } from "./requirements";
import { nextRandom } from "./rng";
import { applyOutcomeStoryImpact } from "./story";
import { applyLevelAttributeGrowth, applyOutcome, mergeAttributeDelta } from "./state";

const CHAIN_TRIGGER_INDEX: Record<string, ChainTriggerDef> = Object.fromEntries(
  CHAIN_TRIGGERS.map((trigger) => [trigger.id, trigger]),
);

const CHAIN_FORESHADOWING: Record<string, string[]> = {
  artifact_echo: [
    "Metal in your bag rings once, though nothing touched it.",
    "A thin blue spark crawls across your relic, then vanishes.",
    "You hear glass singing where there is no glass.",
  ],
  debt_collectors: [
    "Coin marks appear on your doorframe before dawn.",
    "Someone keeps pace with you in reflections, never in hallways.",
    "A sealed note arrives with no name and no ink.",
  ],
  crowd_aftermath: [
    "Your name returns from distant rooms in the wrong voice.",
    "A cheer follows you long after the arena goes silent.",
    "Strangers nod like they already know the ending.",
  ],
};

const CHAIN_AFTERSHOCK_NARRATIVE: Record<string, string[]> = {
  artifact_echo: [
    "The relic answers a question you never asked.",
    "A buried sigil blinks awake and claims old interest.",
    "Power leaks through your gloves and chooses its own direction.",
  ],
  debt_collectors: [
    "A forgotten debt finds your exact position.",
    "Bootsteps stop outside your door and do not knock.",
    "Your ledger updates itself with a darker balance.",
  ],
  crowd_aftermath: [
    "Applause curdles into consequence.",
    "The crowd remembers, and memory comes armed.",
    "Your last performance circles back wearing a mask.",
  ],
};

const TONE_VEIL: Record<ChainResolution["tone"], string> = {
  jackpot: "When the dust settles, fortune is somehow heavier in your pocket.",
  good: "You keep moving, with luck leaning your way for now.",
  mixed: "You gain ground, but the floor still shifts beneath you.",
  bad: "You pay more than you planned, and move anyway.",
  disaster: "Something in the dark writes your name in red.",
};

function hashText(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function pickCrypticLine(lines: string[], seedText: string): string {
  if (lines.length === 0) {
    return "You feel a delayed consequence taking shape.";
  }
  return lines[hashText(seedText) % lines.length];
}

function getForeshadowingText(triggerId: string, chainId: string): string {
  const options = CHAIN_FORESHADOWING[triggerId];
  if (!options) {
    return "A quiet omen settles in behind your last choice.";
  }
  return pickCrypticLine(options, `${triggerId}:${chainId}:foreshadow`);
}

function getAftershockText(triggerId: string, chainId: string): string {
  const options = CHAIN_AFTERSHOCK_NARRATIVE[triggerId];
  if (!options) {
    return "An old choice wakes up and demands to be felt.";
  }
  return pickCrypticLine(options, `${triggerId}:${chainId}:aftershock`);
}

function createPendingChainEvent(
  state: GameState,
  trigger: ChainTriggerDef,
  sourceOutcomeId: string,
  outcome: OutcomeDef,
): PendingChainEvent {
  state.chainSequence += 1;
  const delayTurns = Math.max(0, Math.floor(trigger.delayTurns));

  return {
    id: `chain_${state.chainSequence}`,
    triggerId: trigger.id,
    sourceOutcomeId,
    outcomeId: outcome.id,
    dueTurn: state.turn + delayTurns,
  };
}

export function scheduleChainsFromOutcome(
  state: GameState,
  sourceOutcomeId: string,
): string[] {
  const scheduled: string[] = [];

  for (const trigger of CHAIN_TRIGGERS) {
    if (!trigger.sourceOutcomeIds.includes(sourceOutcomeId)) {
      continue;
    }
    if (nextRandom(state) > trigger.chance) {
      continue;
    }

    const outcomeIndex = chooseWeightedIndex(state, trigger.outcomes);
    const outcome = trigger.outcomes[outcomeIndex];
    const pending = createPendingChainEvent(state, trigger, sourceOutcomeId, outcome);
    state.pendingChainEvents.push(pending);
    scheduled.push(getForeshadowingText(trigger.id, pending.id));
  }

  return scheduled;
}

function resolvePendingChain(state: GameState, pending: PendingChainEvent): ChainResolution | null {
  const trigger = CHAIN_TRIGGER_INDEX[pending.triggerId];
  if (!trigger) {
    return null;
  }

  const outcome = trigger.outcomes.find((candidate) => candidate.id === pending.outcomeId);
  if (!outcome) {
    return null;
  }

  const previousLevel = state.level;
  const baseNarrative = pickOutcomeNarrative(state, outcome);
  const crypticNarrative = `${getAftershockText(trigger.id, pending.id)} ${TONE_VEIL[outcome.tone]}`;
  const { delta, newRelics, notes } = applyOutcome(state, outcome);
  applyOutcomeStoryImpact(state, {
    outcomeId: outcome.id,
    tone: outcome.tone,
    delta,
    newRelics: newRelics.length,
    source: "chain",
  });
  const levelUps = state.level - previousLevel;

  if (levelUps > 0) {
    const levelGrowth = applyLevelAttributeGrowth(state, levelUps);
    mergeAttributeDelta(delta.attributes, levelGrowth);
    const growthText = formatAttributeDelta(levelGrowth);
    if (growthText) {
      notes.push(`Level training: ${growthText}.`);
    }
  }

  if (delta.floors !== 0) {
    const floorDelta = Math.max(0, delta.floors);
    state.floor += floorDelta;
    delta.floors = floorDelta;
  }

  notes.unshift("An earlier choice finishes unfolding.");
  notes.push(`Behind the veil: ${baseNarrative}`);

  return {
    id: pending.id,
    sourceOutcomeId: pending.sourceOutcomeId,
    outcomeId: outcome.id,
    label: outcome.label,
    tone: outcome.tone,
    narrative: crypticNarrative,
    delta,
    levelUps,
    newRelics,
    notes,
  };
}

export function resolveDueChains(state: GameState): ChainResolution[] {
  if (state.pendingChainEvents.length === 0) {
    return [];
  }

  const dueChains: PendingChainEvent[] = [];
  const remainingChains: PendingChainEvent[] = [];

  for (const pending of state.pendingChainEvents) {
    if (pending.dueTurn <= state.turn) {
      dueChains.push(pending);
    } else {
      remainingChains.push(pending);
    }
  }
  state.pendingChainEvents = remainingChains;

  const resolvedChains: ChainResolution[] = [];
  for (const pending of dueChains) {
    const resolved = resolvePendingChain(state, pending);
    if (resolved) {
      resolvedChains.push(resolved);
    }
  }

  return resolvedChains;
}
