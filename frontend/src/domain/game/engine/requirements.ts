import { CHARACTER_ATTRIBUTE_KEYS, CHARACTER_ATTRIBUTE_LABELS } from "../types";
import type {
  AttributeRequirements,
  CharacterAttributeDelta,
  Cost,
  GameState,
} from "../types";

export function formatCost(cost: Cost): string {
  const parts: string[] = [];
  if (cost.gold) {
    parts.push(`${cost.gold} gold`);
  }
  if (cost.hp) {
    parts.push(`${cost.hp} HP`);
  }
  if (cost.luck) {
    parts.push(`${cost.luck} luck`);
  }
  return parts.length === 0 ? "No upfront cost" : parts.join(" + ");
}

export function getMissingRequirements(
  state: GameState,
  requirements?: AttributeRequirements,
): string[] {
  if (!requirements) {
    return [];
  }

  const missing: string[] = [];
  for (const attribute of CHARACTER_ATTRIBUTE_KEYS) {
    const minimum = requirements[attribute];
    if (!minimum) {
      continue;
    }
    const current = state.attributes[attribute];
    if (current < minimum) {
      missing.push(`${CHARACTER_ATTRIBUTE_LABELS[attribute]} ${minimum} (you: ${current})`);
    }
  }
  return missing;
}

export function formatAttributeRequirements(requirements?: AttributeRequirements): string {
  if (!requirements) {
    return "No attribute requirement";
  }

  const parts: string[] = [];
  for (const attribute of CHARACTER_ATTRIBUTE_KEYS) {
    const minimum = requirements[attribute];
    if (!minimum) {
      continue;
    }
    parts.push(`${CHARACTER_ATTRIBUTE_LABELS[attribute]} ${minimum}`);
  }
  return parts.length === 0 ? "No attribute requirement" : parts.join(", ");
}

export function canAfford(state: GameState, cost: Cost): boolean {
  if (cost.gold && state.gold < cost.gold) {
    return false;
  }
  if (cost.luck && state.luck < cost.luck) {
    return false;
  }
  if (cost.hp && state.hp <= cost.hp) {
    return false;
  }
  return true;
}

export function payCost(state: GameState, cost: Cost): Cost {
  const paid: Cost = {};
  if (cost.gold) {
    paid.gold = cost.gold;
    state.gold -= cost.gold;
  }
  if (cost.hp) {
    paid.hp = cost.hp;
    state.hp -= cost.hp;
  }
  if (cost.luck) {
    paid.luck = cost.luck;
    state.luck -= cost.luck;
  }
  return paid;
}

export function formatAttributeDelta(delta: CharacterAttributeDelta): string {
  const parts: string[] = [];
  for (const attribute of CHARACTER_ATTRIBUTE_KEYS) {
    const amount = delta[attribute];
    if (!amount) {
      continue;
    }
    parts.push(`${amount > 0 ? "+" : ""}${amount} ${CHARACTER_ATTRIBUTE_LABELS[attribute]}`);
  }
  return parts.join(", ");
}
