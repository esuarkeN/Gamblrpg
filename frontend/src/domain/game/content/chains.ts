import type { OutcomeDef } from "../types";

export interface ChainTriggerDef {
  id: string;
  sourceOutcomeIds: string[];
  chance: number;
  delayTurns: number;
  outcomes: OutcomeDef[];
}

export const CHAIN_TRIGGERS: ChainTriggerDef[] = [
  {
    id: "artifact_echo",
    sourceOutcomeIds: ["discount_relic", "odd_artifact", "relic_room", "decapitation_bonus"],
    chance: 0.55,
    delayTurns: 1,
    outcomes: [
      {
        id: "artifact_boon",
        label: "Artifact Resonance",
        weight: 24,
        tone: "good",
        narrative: "Your relic hums and spills useful arcane charge.",
        narrativeVariants: [
          "The relic stabilizes and feeds your wards.",
          "A hidden rune in the relic grants battle insight.",
        ],
        effects: { ward: 12, xp: 8, attributes: { spellShield: 1, wisdom: 1 } },
      },
      {
        id: "artifact_backlash",
        label: "Artifact Backlash",
        weight: 18,
        tone: "disaster",
        narrative: "The relic wakes up hungry and takes payment in blood.",
        effects: { hp: -12, corruption: 10, xp: 8 },
      },
      {
        id: "artifact_flip",
        label: "Artifact Flip",
        weight: 20,
        tone: "mixed",
        narrative: "You unload the relic to a collector at suspicious speed.",
        effects: { gold: 32, corruption: 6, xp: 7, attributes: { bargaining: 1 } },
      },
    ],
  },
  {
    id: "debt_collectors",
    sourceOutcomeIds: ["house_rake", "trade_meltdown", "crowd_turns", "crew_deserts"],
    chance: 0.48,
    delayTurns: 2,
    outcomes: [
      {
        id: "collector_shakedown",
        label: "Collector Shakedown",
        weight: 22,
        tone: "bad",
        narrative: "Debt collectors find you and charge premium interest.",
        effects: { gold: -16, hp: -6, xp: 6 },
      },
      {
        id: "collector_deal",
        label: "Collector Deal",
        weight: 18,
        tone: "good",
        narrative: "You negotiate a brutal deal and come out ahead anyway.",
        effects: { gold: 24, xp: 8, attributes: { bargaining: 1, resolve: 1 } },
      },
      {
        id: "collector_hit",
        label: "Collector Hit Squad",
        weight: 14,
        tone: "disaster",
        narrative: "A collector hit squad corners you in a dead corridor.",
        effects: { hp: -16, gold: -10, xp: 10 },
      },
    ],
  },
  {
    id: "crowd_aftermath",
    sourceOutcomeIds: ["underdog_clean", "showmatch_payday", "fan_frenzy", "ogre_duelist"],
    chance: 0.52,
    delayTurns: 1,
    outcomes: [
      {
        id: "crowd_gift",
        label: "Fan Tribute",
        weight: 24,
        tone: "good",
        narrative: "Your performance goes viral across taverns and betting pits.",
        effects: { gold: 30, luck: 1, xp: 9, attributes: { charisma: 1 } },
      },
      {
        id: "copycat_rival",
        label: "Copycat Rival",
        weight: 18,
        tone: "mixed",
        narrative: "A copycat rival steals your gimmick and drags you into feud.",
        effects: { hp: -6, gold: 18, xp: 10, attributes: { critChance: 1 } },
      },
      {
        id: "jealous_hit",
        label: "Jealous Hit",
        weight: 16,
        tone: "bad",
        narrative: "Rival handlers set an ambush outside the arena lights.",
        effects: { hp: -12, xp: 8 },
      },
    ],
  },
  {
    id: "recon_strand",
    sourceOutcomeIds: ["vale_route", "mira_whispers", "nyx_manifesto"],
    chance: 0.5,
    delayTurns: 1,
    outcomes: [
      {
        id: "recon_promise",
        label: "Recon Promise",
        weight: 24,
        tone: "good",
        narrative: "A contact keeps a promise and shares safe coordinates.",
        effects: { luck: 1, xp: 10, attributes: { perception: 1 } },
      },
      {
        id: "recon_backlash",
        label: "Recon Backlash",
        weight: 18,
        tone: "mixed",
        narrative: "The same contact double-crosses you for a small fee.",
        effects: { hp: -8, gold: 12, xp: 8 },
      },
      {
        id: "recon_pursuit",
        label: "Recon Pursuit",
        weight: 18,
        tone: "bad",
        narrative: "Shadowed scouts stalk you and force a battle.",
        effects: { hp: -12, xp: 10 },
      },
    ],
  },
  {
    id: "arcane_crack",
    sourceOutcomeIds: ["crystal_breach", "trader_mirage", "mothlight_shift"],
    chance: 0.42,
    delayTurns: 2,
    outcomes: [
      {
        id: "arcane_pulse",
        label: "Arcane Pulse",
        weight: 20,
        tone: "good",
        narrative: "The lattice hums and adds ward to your veins.",
        effects: { ward: 10, xp: 10, attributes: { spellShield: 1 } },
      },
      {
        id: "arcane_residue",
        label: "Arcane Residue",
        weight: 18,
        tone: "mixed",
        narrative: "Residual shards cling to you and demand sacrifice.",
        effects: { hp: -6, corruption: 4, xp: 8 },
      },
      {
        id: "arcane_fracture",
        label: "Arcane Fracture",
        weight: 16,
        tone: "disaster",
        narrative: "The crystal shudders and your shield cracks.",
        effects: { hp: -16, xp: 12, corruption: 8 },
      },
    ],
  },
  {
    id: "blood_archive_aftershock",
    sourceOutcomeIds: [
      "ledger_bloodlet",
      "blood_tithe",
      "shard_tax",
      "bone_lancers",
      "grave_curse",
      "grave_knight",
      "crypt_champion",
      "broken_rib",
      "ambush",
      "orc_patrol",
      "chasm_reaver",
    ],
    chance: 0.5,
    delayTurns: 1,
    outcomes: [
      {
        id: "blood_scab",
        label: "Blood Scab",
        weight: 22,
        tone: "bad",
        narrative: "The archive scabs over and pulls a newer wound into the open.",
        effects: { hp: -10, corruption: 4, xp: 8 },
      },
      {
        id: "blood_archive_payout",
        label: "Archive Payout",
        weight: 20,
        tone: "good",
        narrative:
          "You squeeze leverage out of the wound and turn it into a cleaner payday.",
        effects: { gold: 26, xp: 10, attributes: { strength: 1, bargaining: 1 } },
      },
      {
        id: "archive_ledger",
        label: "Archive Ledger",
        weight: 18,
        tone: "mixed",
        narrative: "The archive reopens a ledger entry and bills you for a future fight.",
        effects: { gold: -12, hp: -6, xp: 8 },
      },
    ],
  },
  {
    id: "ossuary_lottery_aftershock",
    sourceOutcomeIds: [
      "bone_dividend",
      "mourner_rune",
      "ledger_snag",
      "grave_interest",
      "sealed_rune",
      "ossuary_lantern",
      "dusty_archive",
      "relic_room",
    ],
    chance: 0.46,
    delayTurns: 2,
    outcomes: [
      {
        id: "ossuary_blessing",
        label: "Ossuary Blessing",
        weight: 24,
        tone: "good",
        narrative:
          "The dead bless your ticket and thicken the ward around your next mistake.",
        effects: { ward: 10, xp: 10, attributes: { wisdom: 1, resolve: 1 } },
      },
      {
        id: "ossuary_recall",
        label: "Ossuary Recall",
        weight: 18,
        tone: "mixed",
        narrative:
          "A previous winner reappears in the accounting and demands a cut.",
        effects: { hp: -8, gold: 16, xp: 8, corruption: 4 },
      },
      {
        id: "ossuary_forfeit",
        label: "Ossuary Forfeit",
        weight: 16,
        tone: "disaster",
        narrative:
          "The lottery draws an unpaid tomb and leaves you carrying the debt in bone.",
        effects: { hp: -14, corruption: 8, xp: 10 },
      },
    ],
  },
  {
    id: "grave_interest_chain",
    sourceOutcomeIds: [
      "grave_interest",
      "ledger_snag",
      "ledger_bloodlet",
      "mimic_tax",
      "house_rake",
      "trade_meltdown",
      "collector_shakedown",
      "collector_deal",
      "collector_hit",
      "bone_dividend",
    ],
    chance: 0.44,
    delayTurns: 1,
    outcomes: [
      {
        id: "grave_interest_collected",
        label: "Collected By The Grave",
        weight: 22,
        tone: "bad",
        narrative:
          "Collectors arrive in funeral cloth and take an extra cut from your route.",
        effects: { gold: -16, hp: -6, xp: 8 },
      },
      {
        id: "grave_interest_settlement",
        label: "Settlement In Bone",
        weight: 18,
        tone: "good",
        narrative:
          "You settle the balance with a rough prayer and walk away with leverage.",
        effects: { gold: 22, xp: 10, attributes: { bargaining: 1, wisdom: 1 } },
      },
      {
        id: "grave_interest_repossessed",
        label: "Repossessed Coffin",
        weight: 14,
        tone: "disaster",
        narrative:
          "The house repossesses the air around you and leaves a coffin-shaped debt.",
        effects: { gold: -10, hp: -12, corruption: 4, xp: 10 },
      },
    ],
  },
  {
    id: "catacomb_echo",
    sourceOutcomeIds: [
      "shard_tax",
      "mothlight_shift",
      "shifting_mosaic",
      "fallen_emissary",
      "crystal_breach",
      "rift_shiver",
      "lithic_brood",
      "soul_shard",
      "sealed_rune",
      "mourner_rune",
      "arcane_pulse",
      "arcane_residue",
    ],
    chance: 0.42,
    delayTurns: 2,
    outcomes: [
      {
        id: "catacomb_resonance",
        label: "Catacomb Resonance",
        weight: 24,
        tone: "good",
        narrative:
          "The lattice teaches your wards to ring before a blow lands.",
        effects: { ward: 10, xp: 10, attributes: { spellShield: 1, wisdom: 1 } },
      },
      {
        id: "catacomb_fracture",
        label: "Catacomb Fracture",
        weight: 18,
        tone: "bad",
        narrative:
          "The same resonance cracks your skin and calls it payment.",
        effects: { hp: -12, corruption: 6, xp: 8 },
      },
      {
        id: "catacomb_mirage",
        label: "Catacomb Mirage",
        weight: 16,
        tone: "mixed",
        narrative:
          "You sell the echo before it breaks and keep the silvered afterimage.",
        effects: { gold: 24, xp: 8, attributes: { perception: 1, intelligence: 1 } },
      },
    ],
  },
];
