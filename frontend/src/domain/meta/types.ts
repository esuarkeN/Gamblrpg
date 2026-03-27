export type MetaUpgradeId =
  | "head_start"
  | "gold_stash"
  | "lucky_break"
  | "warding_sigil"
  | "omen_credit"
  | "relic_satchel"
  | "oracle_glass";

export interface RunStartBonuses {
  freeLevels: number;
  bonusGold: number;
  bonusLuck: number;
  bonusWard: number;
  freeLuckPushCredits: number;
  relicCapacityBonus: number;
  oracleGlass: boolean;
}

export type MetaUpgradeCategory = "starting" | "tools" | "intel";

export const META_UPGRADE_CATEGORY_LABELS: Record<MetaUpgradeCategory, string> = {
  starting: "Starting Blessings",
  tools: "Run Tools",
  intel: "Intel",
};

export interface MetaUpgradeEffectSummary {
  label: string;
  perRank: string;
}

export interface MetaUpgradeDef {
  id: MetaUpgradeId;
  name: string;
  description: string;
  maxRank: number;
  weight: number;
  category: MetaUpgradeCategory;
  effectSummary: MetaUpgradeEffectSummary;
}

export type MetaUpgradeRanks = Record<MetaUpgradeId, number>;

export interface MetaProfile {
  soulOrbs: number;
  upgrades: MetaUpgradeRanks;
  lifetimeRuns: number;
  lifetimeWins: number;
  lifetimeOrbsEarned: number;
}

export interface MetaGambleResult {
  success: boolean;
  message: string;
  cost: number;
  upgradeId: MetaUpgradeId | null;
  previousRank: number;
  newRank: number;
}
