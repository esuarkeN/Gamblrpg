import { RELICS } from "../content";
import {
  ATTRIBUTE_BASELINE,
  CHARACTER_ATTRIBUTE_BOUNDS,
  CHARACTER_ATTRIBUTE_KEYS,
} from "../types";
import type {
  CharacterAttributeDelta,
  CharacterAttributeKey,
  GameState,
  OutcomeDef,
  OutcomeDelta,
} from "../types";
import { rollDoctrineGrowth } from "./growth";
import { findNewSynergyActivations, getRelicSynergyModifiers } from "./relicSynergies";
import { randomIndex } from "./rng";
import { resolveEnding } from "./story";

export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function hasRelic(state: GameState, relicId: string): boolean {
  return state.relics.includes(relicId);
}

function gainGold(state: GameState, amount: number): number {
  let finalAmount = amount;
  if (hasRelic(state, "loaded_dice")) {
    finalAmount = Math.ceil(finalAmount * 1.2);
  }
  const bargainingBoost = Math.max(0, state.attributes.bargaining - ATTRIBUTE_BASELINE);
  if (bargainingBoost > 0) {
    finalAmount = Math.max(1, Math.round(finalAmount * (1 + bargainingBoost * 0.015)));
  }
  finalAmount = Math.max(1, Math.round(finalAmount * getRelicSynergyModifiers(state).goldGainMult));
  state.gold += finalAmount;
  return finalAmount;
}

function loseGold(state: GameState, amount: number): number {
  let finalAmount = amount;
  if (hasRelic(state, "void_pocket")) {
    finalAmount = Math.max(1, Math.floor(finalAmount * 0.7));
  }
  const bargainingDiscount = Math.min(
    0.25,
    Math.max(0, state.attributes.bargaining - ATTRIBUTE_BASELINE) * 0.01,
  );
  if (bargainingDiscount > 0) {
    finalAmount = Math.max(1, Math.round(finalAmount * (1 - bargainingDiscount)));
  }
  finalAmount = Math.max(
    1,
    Math.round(finalAmount * getRelicSynergyModifiers(state).goldLossMult),
  );
  finalAmount = Math.min(finalAmount, state.gold);
  state.gold -= finalAmount;
  return finalAmount;
}

function gainHp(state: GameState, amount: number): number {
  const before = state.hp;
  state.hp = Math.min(state.maxHp, state.hp + amount);
  return state.hp - before;
}

function loseHp(state: GameState, amount: number): number {
  let finalAmount = amount;
  const armorBlock = Math.floor(state.attributes.armor / 6);
  const evasionBlock = Math.floor(state.attributes.evasion / 10);
  const spellShieldBlock = Math.floor(state.attributes.spellShield / 6);
  finalAmount = Math.max(0, finalAmount - armorBlock - evasionBlock - spellShieldBlock);

  if (hasRelic(state, "guardian_coin") && finalAmount > 0) {
    finalAmount = Math.max(1, finalAmount - 3);
  }
  if (state.effects.ward > 0) {
    const blocked = Math.min(finalAmount, state.effects.ward);
    state.effects.ward -= blocked;
    finalAmount -= blocked;
  }
  finalAmount = Math.max(0, finalAmount - getRelicSynergyModifiers(state).hpLossFlat);

  state.hp = Math.max(0, state.hp - finalAmount);
  return finalAmount;
}

function addLuck(state: GameState, amount: number): number {
  const before = state.luck;
  state.luck = clamp(state.luck + amount, 0, 12);
  return state.luck - before;
}

function addXp(state: GameState, amount: number): number {
  let finalAmount = amount;
  if (hasRelic(state, "soul_magnet")) {
    finalAmount += 2;
  }

  const intelligenceBonus = Math.max(
    0,
    Math.floor((state.attributes.intelligence - ATTRIBUTE_BASELINE) / 4),
  );
  const spellBonus = Math.max(0, Math.floor((state.attributes.spellDamage - ATTRIBUTE_BASELINE) / 6));
  finalAmount += intelligenceBonus + spellBonus;
  finalAmount += getRelicSynergyModifiers(state).xpFlat;

  state.xp += finalAmount;
  while (state.xp >= state.xpToLevel) {
    state.xp -= state.xpToLevel;
    state.level += 1;
    state.maxHp += 10;
    state.hp = Math.min(state.maxHp, state.hp + 10);
    state.luck = clamp(state.luck + 1, 0, 12);
    state.xpToLevel = Math.floor(state.xpToLevel * 1.35);
  }

  return finalAmount;
}

function addCorruption(state: GameState, amount: number): number {
  const before = state.corruption;
  state.corruption = clamp(
    state.corruption + amount + getRelicSynergyModifiers(state).corruptionFlat,
    0,
    120,
  );
  return state.corruption - before;
}

function addAttribute(
  state: GameState,
  attribute: CharacterAttributeKey,
  amount: number,
): number {
  const bounds = CHARACTER_ATTRIBUTE_BOUNDS[attribute];
  const before = state.attributes[attribute];
  const after = clamp(before + amount, bounds.min, bounds.max);
  state.attributes[attribute] = after;
  return after - before;
}

export function mergeAttributeDelta(
  target: CharacterAttributeDelta,
  incoming: CharacterAttributeDelta,
): void {
  for (const attribute of CHARACTER_ATTRIBUTE_KEYS) {
    const amount = incoming[attribute];
    if (!amount) {
      continue;
    }
    target[attribute] = (target[attribute] ?? 0) + amount;
  }
}

function bumpAttributeDelta(
  state: GameState,
  delta: CharacterAttributeDelta,
  attribute: CharacterAttributeKey,
  amount: number,
): void {
  const applied = addAttribute(state, attribute, amount);
  if (applied !== 0) {
    delta[attribute] = (delta[attribute] ?? 0) + applied;
  }
}

export function applyLevelAttributeGrowth(
  state: GameState,
  levelUps: number,
): CharacterAttributeDelta {
  const growth: CharacterAttributeDelta = {};

  for (let i = 0; i < levelUps; i += 1) {
    const roll = rollDoctrineGrowth(state, state.growthDoctrineId);
    bumpAttributeDelta(state, growth, roll.primary, 1);
    bumpAttributeDelta(state, growth, roll.secondary, 1);
  }

  return growth;
}

function grantRelic(
  state: GameState,
): { relicId: string | null; bonusGold: number; notes: string[] } {
  const available = RELICS.filter((relic) => !state.relics.includes(relic.id));
  const relicCap = 4 + state.meta.relicCapacityBonus;
  if (state.relics.length >= relicCap || available.length === 0) {
    const bonus = gainGold(state, 20);
    return { relicId: null, bonusGold: bonus, notes: [] };
  }

  const relic = available[randomIndex(state, available.length)];
  const previousRelics = [...state.relics];
  state.relics.push(relic.id);
  if (relic.id === "thorn_sigil") {
    gainHp(state, 6);
  }
  if (relic.id === "loaded_dice") {
    gainGold(state, 6);
  }

  return {
    relicId: relic.id,
    bonusGold: 0,
    notes: findNewSynergyActivations(previousRelics, state.relics),
  };
}

function emptyDelta(): OutcomeDelta {
  return {
    gold: 0,
    hp: 0,
    luck: 0,
    xp: 0,
    corruption: 0,
    ward: 0,
    floors: 0,
    attributes: {},
  };
}

export function applyOutcome(
  state: GameState,
  outcome: OutcomeDef,
): { delta: OutcomeDelta; newRelics: string[]; notes: string[] } {
  const delta = emptyDelta();
  const notes: string[] = [];
  const newRelics: string[] = [];

  if (outcome.effects.gold) {
    if (outcome.effects.gold > 0) {
      delta.gold += gainGold(state, outcome.effects.gold);
    } else {
      delta.gold -= loseGold(state, Math.abs(outcome.effects.gold));
    }
  }

  if (outcome.effects.hp) {
    if (outcome.effects.hp > 0) {
      delta.hp += gainHp(state, outcome.effects.hp);
    } else {
      const hpLost = loseHp(state, Math.abs(outcome.effects.hp));
      delta.hp -= hpLost;
      if (hpLost > 0) {
        let retaliationXp = 0;
        if (hasRelic(state, "thorn_sigil")) {
          retaliationXp += 2;
        }
        retaliationXp += getRelicSynergyModifiers(state).xpOnHpLoss;
        if (retaliationXp > 0) {
          const thornXp = addXp(state, retaliationXp);
          delta.xp += thornXp;
        }
      }
    }
  }

  if (outcome.effects.luck) {
    delta.luck += addLuck(state, outcome.effects.luck);
  }

  if (outcome.effects.xp) {
    delta.xp += addXp(state, outcome.effects.xp);
  }

  if (outcome.effects.corruption) {
    delta.corruption += addCorruption(state, outcome.effects.corruption);
  }

  if (outcome.effects.ward) {
    const wardBonus =
      outcome.effects.ward > 0
        ? Math.max(0, Math.floor((state.attributes.spellShield - ATTRIBUTE_BASELINE) / 3))
        : 0;
    const wardDelta =
      outcome.effects.ward > 0
        ? outcome.effects.ward + wardBonus + getRelicSynergyModifiers(state).wardFlat
        : outcome.effects.ward;
    const beforeWard = state.effects.ward;
    state.effects.ward = Math.max(0, state.effects.ward + wardDelta);
    delta.ward += state.effects.ward - beforeWard;
  }

  if (outcome.effects.attributes) {
    for (const attribute of CHARACTER_ATTRIBUTE_KEYS) {
      const amount = outcome.effects.attributes[attribute];
      if (!amount) {
        continue;
      }
      const applied = addAttribute(state, attribute, amount);
      if (applied !== 0) {
        delta.attributes[attribute] = (delta.attributes[attribute] ?? 0) + applied;
      }
    }
  }

  if (outcome.effects.floors) {
    delta.floors += outcome.effects.floors;
  }

  if (outcome.effects.relic) {
    const relicResult = grantRelic(state);
    if (relicResult.relicId) {
      newRelics.push(relicResult.relicId);
      notes.push(...relicResult.notes);
    } else {
      delta.gold += relicResult.bonusGold;
      notes.push("Relic inventory full, converted to gold bonus.");
    }
  }

  return { delta, newRelics, notes };
}

export function evaluateRunState(state: GameState): void {
  if (state.hp <= 0) {
    state.status = "lost";
    state.ending = resolveEnding(state, "hp");
    state.endReason = state.ending.epilogue;
    return;
  }
  if (state.corruption >= 100 && state.status === "running") {
    state.status = "lost";
    state.ending = resolveEnding(state, "corruption");
    state.endReason = state.ending.epilogue;
    return;
  }
  if (
    state.status === "running" &&
    state.turn >= 6 &&
    state.gold <= 0 &&
    state.storyThreads.debt >= 12
  ) {
    state.status = "lost";
    state.ending = resolveEnding(state, "debt");
    state.endReason = state.ending.epilogue;
    return;
  }
  if (state.floor >= 15 && state.status === "running") {
    const vaultGold = gainGold(state, 80);
    state.status = "won";
    state.ending = resolveEnding(state, "vault", { vaultGold });
    state.endReason = state.ending.epilogue;
  }
}

export function computeScore(state: GameState): number {
  const attributePower = CHARACTER_ATTRIBUTE_KEYS.reduce(
    (sum, attribute) => sum + state.attributes[attribute],
    0,
  );

  return Math.max(
    0,
    Math.floor(
      state.gold +
        state.level * 22 +
        state.floor * 11 +
        state.relics.length * 25 +
        attributePower * 0.9 -
        state.corruption * 0.8,
    ),
  );
}
