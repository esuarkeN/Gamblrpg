import type { CombatHelperDef } from "../types";

export const HELPERS: CombatHelperDef[] = [
  {
    id: "helper_brass_rat",
    name: "Brass Rat",
    title: "Pocket Shield",
    description: "A coin-fed rat skitters in to foul ankles and cover your retreat.",
    weight: 16,
    preferredChoices: ["guard", "pressure"],
    enemyTags: ["enemy_ledger_reaver", "enemy_reckless_ledger"],
    effects: {
      strike: 3,
      block: 5,
      ward: 1,
    },
  },
  {
    id: "helper_moth_lantern",
    name: "Moth Lantern",
    title: "Hex Beacon",
    description: "A lantern of pale moths reveals weak seams in the dark.",
    weight: 14,
    preferredChoices: ["channel", "feint"],
    enemyTags: ["enemy_abyssal_crystal", "enemy_woods_stalker"],
    effects: {
      strike: 2,
      ward: 3,
      focus: 4,
    },
  },
  {
    id: "helper_grin_croupier",
    name: "Grin Croupier",
    title: "House Runner",
    description: "A laughing dealer palms a marked chip into your hand at just the right moment.",
    weight: 15,
    preferredChoices: ["pressure", "feint"],
    effects: {
      strike: 5,
      luck: 1,
    },
  },
  {
    id: "helper_ash_veteran",
    name: "Ash Veteran",
    title: "Camp Irregular",
    description: "A scarred irregular steps through the smoke to hold the line with you.",
    weight: 12,
    preferredChoices: ["guard", "pressure"],
    enemyTags: ["enemy_woods_stalker"],
    effects: {
      strike: 4,
      block: 4,
      focus: 2,
    },
  },
  {
    id: "helper_whisper_imp",
    name: "Whisper Imp",
    title: "Debt Spoiler",
    description: "A tiny imp hisses the house's next move before it happens.",
    weight: 13,
    preferredChoices: ["feint", "channel"],
    enemyTags: ["enemy_ledger_reaver", "enemy_reckless_ledger"],
    effects: {
      block: 2,
      ward: 2,
      luck: 1,
      focus: 3,
    },
  },
];

export const HELPERS_BY_ID = Object.fromEntries(HELPERS.map((helper) => [helper.id, helper]));
