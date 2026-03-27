import type { GameState } from "../game";
import type {
  MetaGambleResult,
  MetaProfile,
  MetaUpgradeDef,
  MetaUpgradeId,
  MetaUpgradeRanks,
  RunStartBonuses,
} from "./types";

const STORAGE_KEY = "gamblrpg.meta.v1";
export const META_GAMBLE_COST = 3;
const META_GAMBLE_SUCCESS_CHANCE = 0.68;

const DEFAULT_UPGRADES: MetaUpgradeRanks = {
  head_start: 0,
  gold_stash: 0,
  lucky_break: 0,
  warding_sigil: 0,
  omen_credit: 0,
  relic_satchel: 0,
  oracle_glass: 0,
};

export const META_UPGRADE_DEFS: Record<MetaUpgradeId, MetaUpgradeDef> = {
  head_start: {
    id: "head_start",
    name: "Head Start",
    description: "Start each run with +1 level per rank.",
    maxRank: 3,
    weight: 1.1,
    category: "starting",
    effectSummary: {
      label: "Opening levels",
      perRank: "+1 level",
    },
  },
  gold_stash: {
    id: "gold_stash",
    name: "Gold Stash",
    description: "Start each run with +15 gold per rank.",
    maxRank: 4,
    weight: 1.4,
    category: "starting",
    effectSummary: {
      label: "Opening gold",
      perRank: "+15 gold",
    },
  },
  lucky_break: {
    id: "lucky_break",
    name: "Lucky Break",
    description: "Start each run with +1 luck per rank.",
    maxRank: 3,
    weight: 1.0,
    category: "starting",
    effectSummary: {
      label: "Opening luck",
      perRank: "+1 luck",
    },
  },
  warding_sigil: {
    id: "warding_sigil",
    name: "Warding Sigil",
    description: "Start each run with +2 ward per rank.",
    maxRank: 4,
    weight: 1.2,
    category: "starting",
    effectSummary: {
      label: "Opening ward",
      perRank: "+2 ward",
    },
  },
  omen_credit: {
    id: "omen_credit",
    name: "Omen Credit",
    description: "Your first luck push each run is discounted by 1 per rank.",
    maxRank: 1,
    weight: 0.95,
    category: "tools",
    effectSummary: {
      label: "Free push credit",
      perRank: "First push discounted by 1",
    },
  },
  relic_satchel: {
    id: "relic_satchel",
    name: "Relic Satchel",
    description: "Increase relic capacity by 1.",
    maxRank: 1,
    weight: 0.9,
    category: "tools",
    effectSummary: {
      label: "Relic capacity",
      perRank: "+1 relic slot",
    },
  },
  oracle_glass: {
    id: "oracle_glass",
    name: "Oracle Glass",
    description: "Unlock comparative route readings on the map page.",
    maxRank: 1,
    weight: 0.85,
    category: "intel",
    effectSummary: {
      label: "Route readings",
      perRank: "Unlock route comparison",
    },
  },
};

function cloneRanks(ranks: MetaUpgradeRanks): MetaUpgradeRanks {
  return { ...ranks };
}

export function createInitialMetaProfile(): MetaProfile {
  return {
    soulOrbs: 0,
    upgrades: cloneRanks(DEFAULT_UPGRADES),
    lifetimeRuns: 0,
    lifetimeWins: 0,
    lifetimeOrbsEarned: 0,
  };
}

function parseMetaProfile(raw: unknown): MetaProfile | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const maybe = raw as Partial<MetaProfile>;
  const upgradeSource = maybe.upgrades as Partial<MetaUpgradeRanks> | undefined;
  const upgrades: MetaUpgradeRanks = {
    head_start: clampRank("head_start", upgradeSource?.head_start),
    gold_stash: clampRank("gold_stash", upgradeSource?.gold_stash),
    lucky_break: clampRank("lucky_break", upgradeSource?.lucky_break),
    warding_sigil: clampRank("warding_sigil", upgradeSource?.warding_sigil),
    omen_credit: clampRank("omen_credit", upgradeSource?.omen_credit),
    relic_satchel: clampRank("relic_satchel", upgradeSource?.relic_satchel),
    oracle_glass: clampRank("oracle_glass", upgradeSource?.oracle_glass),
  };

  return {
    soulOrbs: clampNumber(maybe.soulOrbs, 0, 999999),
    upgrades,
    lifetimeRuns: clampNumber(maybe.lifetimeRuns, 0, 999999),
    lifetimeWins: clampNumber(maybe.lifetimeWins, 0, 999999),
    lifetimeOrbsEarned: clampNumber(maybe.lifetimeOrbsEarned, 0, 999999),
  };
}

function clampNumber(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return min;
  }
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function clampRank(id: MetaUpgradeId, value: unknown): number {
  return clampNumber(value, 0, META_UPGRADE_DEFS[id].maxRank);
}

export function loadMetaProfile(): MetaProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialMetaProfile();
    }
    const parsed = parseMetaProfile(JSON.parse(raw));
    return parsed ?? createInitialMetaProfile();
  } catch {
    return createInitialMetaProfile();
  }
}

export function saveMetaProfile(profile: MetaProfile): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

export function computeRunSoulOrbReward(state: GameState): number {
  const floorReward = Math.floor(Math.max(0, state.floor - 1) / 2);
  const levelReward = Math.max(0, state.level - 1);
  const scoreReward = Math.floor(state.score / 180);
  const statusBonus = state.status === "won" ? 6 : 2;

  return Math.max(1, floorReward + levelReward + scoreReward + statusBonus);
}

export function getRunStartBonuses(profile: MetaProfile): RunStartBonuses {
  const { upgrades } = profile;
  return {
    freeLevels: upgrades.head_start,
    bonusGold: upgrades.gold_stash * 15,
    bonusLuck: upgrades.lucky_break,
    bonusWard: upgrades.warding_sigil * 2,
    freeLuckPushCredits: upgrades.omen_credit,
    relicCapacityBonus: upgrades.relic_satchel,
    oracleGlass: upgrades.oracle_glass > 0,
  };
}

function chooseUpgrade(
  upgrades: MetaUpgradeRanks,
  randomValue: number,
): MetaUpgradeId | null {
  const candidates = Object.values(META_UPGRADE_DEFS)
    .filter((def) => upgrades[def.id] < def.maxRank)
    .map((def) => ({
      id: def.id,
      weight: def.weight * (def.maxRank - upgrades[def.id]),
    }));

  if (candidates.length === 0) {
    return null;
  }

  const totalWeight = candidates.reduce((sum, candidate) => sum + candidate.weight, 0);
  let cursor = randomValue * totalWeight;
  for (const candidate of candidates) {
    cursor -= candidate.weight;
    if (cursor <= 0) {
      return candidate.id;
    }
  }
  return candidates[candidates.length - 1].id;
}

export function gambleSoulOrbs(
  profile: MetaProfile,
  randomFn: () => number = Math.random,
): { profile: MetaProfile; result: MetaGambleResult } {
  if (profile.soulOrbs < META_GAMBLE_COST) {
    return {
      profile,
      result: {
        success: false,
        message: `Need ${META_GAMBLE_COST} soul orbs to gamble.`,
        cost: 0,
        upgradeId: null,
        previousRank: 0,
        newRank: 0,
      },
    };
  }

  const nextProfile: MetaProfile = {
    ...profile,
    soulOrbs: profile.soulOrbs - META_GAMBLE_COST,
    upgrades: cloneRanks(profile.upgrades),
  };

  const successRoll = randomFn();
  if (successRoll > META_GAMBLE_SUCCESS_CHANCE) {
    return {
      profile: nextProfile,
      result: {
        success: false,
        message: "The shrine stays silent. No upgrade this time.",
        cost: META_GAMBLE_COST,
        upgradeId: null,
        previousRank: 0,
        newRank: 0,
      },
    };
  }

  const chosenUpgrade = chooseUpgrade(nextProfile.upgrades, randomFn());
  if (!chosenUpgrade) {
    const refund = 2;
    nextProfile.soulOrbs += refund;
    return {
      profile: nextProfile,
      result: {
        success: false,
        message: "All blessings are maxed. The shrine refunds 2 soul orbs.",
        cost: META_GAMBLE_COST - refund,
        upgradeId: null,
        previousRank: 0,
        newRank: 0,
      },
    };
  }

  const previousRank = nextProfile.upgrades[chosenUpgrade];
  nextProfile.upgrades[chosenUpgrade] += 1;
  const newRank = nextProfile.upgrades[chosenUpgrade];

  return {
    profile: nextProfile,
    result: {
      success: true,
      message: `${META_UPGRADE_DEFS[chosenUpgrade].name} increased to rank ${newRank}.`,
      cost: META_GAMBLE_COST,
      upgradeId: chosenUpgrade,
      previousRank,
      newRank,
    },
  };
}

export function applyRunCompletionMeta(
  profile: MetaProfile,
  state: GameState,
): { profile: MetaProfile; reward: number } {
  const reward = computeRunSoulOrbReward(state);
  return {
    reward,
    profile: {
      ...profile,
      soulOrbs: profile.soulOrbs + reward,
      lifetimeRuns: profile.lifetimeRuns + 1,
      lifetimeWins: profile.lifetimeWins + (state.status === "won" ? 1 : 0),
      lifetimeOrbsEarned: profile.lifetimeOrbsEarned + reward,
    },
  };
}
