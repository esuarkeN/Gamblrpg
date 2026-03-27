import { RELIC_INDEX } from "./constants";
import type { ActiveRelicSynergy, GameState, RelicTag } from "../types";

interface RelicSynergyDef {
  tag: RelicTag;
  name: string;
  tiers: Array<{
    threshold: 2 | 3;
    description: string;
  }>;
}

interface RelicSynergyModifiers {
  goldGainMult: number;
  goldLossMult: number;
  hpLossFlat: number;
  xpFlat: number;
  xpOnHpLoss: number;
  corruptionFlat: number;
  wardFlat: number;
}

const RELIC_TAG_LABELS: Record<RelicTag, string> = {
  fortune: "Fortune",
  grave: "Grave",
  saint: "Saint",
  arcane: "Arcane",
  shadow: "Shadow",
  gutter: "Gutter",
};

const RELIC_SYNERGIES: ReadonlyArray<RelicSynergyDef> = [
  {
    tag: "fortune",
    name: "Fortune Circuit",
    tiers: [
      { threshold: 2, description: "Gold gains are 10% higher." },
      { threshold: 3, description: "Gold losses are 10% lower." },
    ],
  },
  {
    tag: "grave",
    name: "Grave Debt",
    tiers: [
      { threshold: 2, description: "Losing HP grants +1 extra XP." },
      { threshold: 3, description: "Incoming HP loss is reduced by 1." },
    ],
  },
  {
    tag: "saint",
    name: "Saint's Shelter",
    tiers: [
      { threshold: 2, description: "Corruption gains are reduced by 1." },
      { threshold: 3, description: "Positive ward gains gain +3 extra ward." },
    ],
  },
  {
    tag: "arcane",
    name: "Arcane Chorus",
    tiers: [
      { threshold: 2, description: "All XP gains grant +1 extra XP." },
      { threshold: 3, description: "Positive ward gains gain +2 extra ward." },
    ],
  },
];

function emptyTagCounts(): Record<RelicTag, number> {
  return {
    fortune: 0,
    grave: 0,
    saint: 0,
    arcane: 0,
    shadow: 0,
    gutter: 0,
  };
}

export function formatRelicTag(tag: RelicTag): string {
  return RELIC_TAG_LABELS[tag];
}

export function countRelicTags(relicIds: string[]): Record<RelicTag, number> {
  const counts = emptyTagCounts();

  for (const relicId of relicIds) {
    const relic = RELIC_INDEX[relicId];
    if (!relic) {
      continue;
    }

    for (const tag of relic.tags) {
      counts[tag] += 1;
    }
  }

  return counts;
}

export function listActiveRelicSynergies(state: GameState): ActiveRelicSynergy[] {
  const counts = countRelicTags(state.relics);
  const active: ActiveRelicSynergy[] = [];

  for (const synergy of RELIC_SYNERGIES) {
    const activeCount = counts[synergy.tag];
    for (const tier of synergy.tiers) {
      if (activeCount < tier.threshold) {
        continue;
      }
      active.push({
        id: `${synergy.tag}_${tier.threshold}`,
        tag: synergy.tag,
        name: synergy.name,
        tier: tier.threshold,
        activeCount,
        description: tier.description,
      });
    }
  }

  return active;
}

export function getRelicSynergyModifiers(state: GameState): RelicSynergyModifiers {
  const counts = countRelicTags(state.relics);

  return {
    goldGainMult: counts.fortune >= 2 ? 1.1 : 1,
    goldLossMult: counts.fortune >= 3 ? 0.9 : 1,
    hpLossFlat: counts.grave >= 3 ? 1 : 0,
    xpFlat: counts.arcane >= 2 ? 1 : 0,
    xpOnHpLoss: counts.grave >= 2 ? 1 : 0,
    corruptionFlat: counts.saint >= 2 ? -1 : 0,
    wardFlat: (counts.saint >= 3 ? 3 : 0) + (counts.arcane >= 3 ? 2 : 0),
  };
}

export function findNewSynergyActivations(
  beforeRelicIds: string[],
  afterRelicIds: string[],
): string[] {
  const beforeState = {
    activeMutatorIds: [],
    attributes: {} as GameState["attributes"],
    chainSequence: 0,
    claimedStoryGoalIds: [],
    combat: null,
    corruption: 0,
    currentLocationId: "",
    effects: { ward: 0 },
    endReason: "",
    ending: null,
    floor: 0,
    gold: 0,
    growthDoctrineId: "balanced",
    hp: 0,
    level: 0,
    luck: 0,
    maxHp: 0,
    meta: { freeLuckPushCredits: 0, relicCapacityBonus: 0, oracleGlass: false },
    pendingChainEvents: [],
    relics: beforeRelicIds,
    rngState: 0,
    routeChoices: [],
    score: 0,
    seed: 0,
    status: "running",
    storyThreads: { fortune: 0, fame: 0, arcana: 0, blood: 0, debt: 0, chaos: 0 },
    turn: 0,
    visitedLocationIds: [],
    xp: 0,
    xpToLevel: 0,
  } satisfies GameState;
  const afterState = { ...beforeState, relics: afterRelicIds };
  const beforeIds = new Set(listActiveRelicSynergies(beforeState).map((synergy) => synergy.id));

  return listActiveRelicSynergies(afterState)
    .filter((synergy) => !beforeIds.has(synergy.id))
    .map(
      (synergy) =>
        `Relic synergy online: ${synergy.name} (${formatRelicTag(synergy.tag)} x${synergy.activeCount}) ${synergy.description}`,
    );
}
