import type { CharacterAttributeKey, GrowthDoctrineDef, GrowthDoctrineId, GameState } from "../types";
import { CORE_GROWTH_POOL, SPECIAL_GROWTH_POOL } from "./constants";
import { randomIndex } from "./rng";

const GROWTH_DOCTRINES: ReadonlyArray<GrowthDoctrineDef> = [
  {
    id: "balanced",
    name: "Balanced",
    description: "Let the road distribute your growth across the whole board.",
    primaryAttributes: [...CORE_GROWTH_POOL],
    secondaryAttributes: [...SPECIAL_GROWTH_POOL],
  },
  {
    id: "bruiser",
    name: "Bruiser",
    description: "Bias growth toward raw force, staying power, and punishing finishers.",
    primaryAttributes: ["strength", "constitution", "dexterity"],
    secondaryAttributes: ["armor", "critDamage", "resolve"],
  },
  {
    id: "broker",
    name: "Broker",
    description: "Lean into social leverage, clean reads, and profitable angles.",
    primaryAttributes: ["charisma", "intelligence", "wisdom"],
    secondaryAttributes: ["bargaining", "perception", "critChance"],
  },
  {
    id: "occultist",
    name: "Occultist",
    description: "Favor arcane control, wardcraft, and volatile study.",
    primaryAttributes: ["intelligence", "wisdom", "charisma"],
    secondaryAttributes: ["spellDamage", "spellShield", "resolve"],
  },
  {
    id: "survivor",
    name: "Survivor",
    description: "Steer growth toward safer routes, scouting, and layered defenses.",
    primaryAttributes: ["constitution", "dexterity", "wisdom"],
    secondaryAttributes: ["evasion", "perception", "armor"],
  },
];

const GROWTH_DOCTRINE_INDEX: Record<GrowthDoctrineId, GrowthDoctrineDef> = Object.fromEntries(
  GROWTH_DOCTRINES.map((doctrine) => [doctrine.id, doctrine]),
) as Record<GrowthDoctrineId, GrowthDoctrineDef>;

function pickAttribute(
  state: GameState,
  preferred: readonly CharacterAttributeKey[],
  fallback: readonly CharacterAttributeKey[],
): CharacterAttributeKey {
  const pool = preferred.length > 0 ? preferred : fallback;
  return pool[randomIndex(state, pool.length)];
}

export function getGrowthDoctrines(): ReadonlyArray<GrowthDoctrineDef> {
  return GROWTH_DOCTRINES;
}

export function getGrowthDoctrine(doctrineId: GrowthDoctrineId): GrowthDoctrineDef {
  return GROWTH_DOCTRINE_INDEX[doctrineId] ?? GROWTH_DOCTRINE_INDEX.balanced;
}

export function rollDoctrineGrowth(
  state: GameState,
  doctrineId: GrowthDoctrineId,
): {
  primary: CharacterAttributeKey;
  secondary: CharacterAttributeKey;
} {
  const doctrine = getGrowthDoctrine(doctrineId);
  return {
    primary: pickAttribute(state, doctrine.primaryAttributes, CORE_GROWTH_POOL),
    secondary: pickAttribute(state, doctrine.secondaryAttributes, SPECIAL_GROWTH_POOL),
  };
}
