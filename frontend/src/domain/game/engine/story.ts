import type {
  EndingProfile,
  GameState,
  OutcomeDef,
  OutcomeDelta,
  StoryGoalPreview,
  StoryThreadKey,
  StoryThreads,
  Tone,
} from "../types";

export type StorySource = "action" | "travel" | "chain";

export type EndingCause = "vault" | "cash_out" | "hp" | "corruption" | "debt";

interface EndingContext {
  vaultGold?: number;
  cashOutBonus?: number;
}

export interface StoryGoalResolutionContext {
  locationId: string;
  metadataTags: string[];
  delta: OutcomeDelta;
  newRelics: number;
  resolvedChains: number;
  hasEnemy: boolean;
}

export interface StoryGoalClaim {
  id: string;
  title: string;
  narrative: string;
  rewardLabel: string;
  reward: OutcomeDef;
}

const STORY_THREAD_KEYS: ReadonlyArray<StoryThreadKey> = [
  "fortune",
  "fame",
  "arcana",
  "blood",
  "debt",
  "chaos",
];

const TONE_THREAD_DELTA: Record<Tone, Partial<StoryThreads>> = {
  jackpot: { fortune: 3, fame: 1 },
  good: { fortune: 2 },
  mixed: { chaos: 1, arcana: 1 },
  bad: { debt: 2, blood: 1 },
  disaster: { chaos: 3, blood: 2, debt: 2 },
};

const OUTCOME_ID_THREAD_MATCHERS: Array<{
  pattern: RegExp;
  delta: Partial<StoryThreads>;
}> = [
  {
    pattern: /(artifact|relic|sigil|crypt|shrine|rune|soul|ward|void|ossuary|catacomb|sepulcher|phylactery|eulogy|sarcophagus)/,
    delta: { arcana: 2 },
  },
  {
    pattern: /(crowd|fan|champion|showmatch|sponsor|arena|duelist|taunt)/,
    delta: { fame: 2 },
  },
  {
    pattern: /(collector|debt|rake|trade|house|ticket|fee|tax|melt|shakedown|ledger|mortgage|interest|ransom|audit|collateral)/,
    delta: { debt: 2 },
  },
  {
    pattern: /(blood|duel|execution|decapitation|lion|hit|riot|broken|ambush|pit|ogre|grave|tomb|bone|scar|wound|tithe)/,
    delta: { blood: 2 },
  },
  {
    pattern: /(chaos|flip|backlash|curse|corrupt|jealous|dirty|rigged|shard|mirror|echo|fracture|moth|shiver|veil|rift|hollow|lattice)/,
    delta: { chaos: 2 },
  },
];

const FORECAST_LABELS: Record<StoryThreadKey, string> = {
  fortune: "Coin winds are turning in your favor.",
  fame: "Too many eyes are learning your name.",
  arcana: "Old relic magic is starting to answer back.",
  blood: "Violence keeps orbiting your route.",
  debt: "Creditors are beginning to map your footsteps.",
  chaos: "Fate around you no longer behaves linearly.",
};

const PRESSURE_COMBINATIONS: Array<{
  keys: [StoryThreadKey, StoryThreadKey];
  label: string;
}> = [
  {
    keys: ["arcana", "blood"],
    label: "The dead and the spellwork are negotiating your route.",
  },
  {
    keys: ["fortune", "debt"],
    label: "Your lucky streak is starting to look like collateral.",
  },
  {
    keys: ["fame", "chaos"],
    label: "The crowd is learning the wrong version of you.",
  },
  {
    keys: ["blood", "debt"],
    label: "Every fresh wound arrives with a bill.",
  },
  {
    keys: ["arcana", "chaos"],
    label: "The relics have begun to answer with the wrong voice.",
  },
];

function clampThread(value: number): number {
  return Math.max(0, Math.min(99, Math.floor(value)));
}

function applyThreadDelta(state: GameState, delta: Partial<StoryThreads>): void {
  for (const thread of STORY_THREAD_KEYS) {
    const amount = delta[thread];
    if (!amount) {
      continue;
    }
    state.storyThreads[thread] = clampThread(state.storyThreads[thread] + amount);
  }
}

function buildContextDelta(
  delta: OutcomeDelta,
  newRelics: number,
  source: StorySource,
): Partial<StoryThreads> {
  const threadDelta: Partial<StoryThreads> = {};

  if (delta.gold >= 40) {
    threadDelta.fortune = (threadDelta.fortune ?? 0) + 3;
  } else if (delta.gold >= 15) {
    threadDelta.fortune = (threadDelta.fortune ?? 0) + 1;
  }
  if (delta.gold <= -12) {
    threadDelta.debt = (threadDelta.debt ?? 0) + 3;
  }

  if (delta.hp <= -12) {
    threadDelta.blood = (threadDelta.blood ?? 0) + 3;
  } else if (delta.hp <= -6) {
    threadDelta.blood = (threadDelta.blood ?? 0) + 1;
  }

  if (delta.corruption >= 10) {
    threadDelta.chaos = (threadDelta.chaos ?? 0) + 3;
    threadDelta.arcana = (threadDelta.arcana ?? 0) + 1;
  } else if (delta.corruption >= 4) {
    threadDelta.chaos = (threadDelta.chaos ?? 0) + 1;
  }

  if (delta.ward >= 8) {
    threadDelta.arcana = (threadDelta.arcana ?? 0) + 1;
  }

  if (newRelics > 0) {
    threadDelta.arcana = (threadDelta.arcana ?? 0) + 2 * newRelics;
    threadDelta.fame = (threadDelta.fame ?? 0) + newRelics;
  }

  if (source === "travel") {
    threadDelta.fortune = (threadDelta.fortune ?? 0) + 1;
  }

  if (source === "chain") {
    threadDelta.chaos = (threadDelta.chaos ?? 0) + 1;
  }

  return threadDelta;
}

export function createInitialStoryThreads(): StoryThreads {
  return {
    fortune: 0,
    fame: 0,
    arcana: 0,
    blood: 0,
    debt: 0,
    chaos: 0,
  };
}

export function applyOutcomeStoryImpact(
  state: GameState,
  params: {
    outcomeId: string;
    tone: Tone;
    delta: OutcomeDelta;
    newRelics: number;
    source: StorySource;
  },
): void {
  applyThreadDelta(state, TONE_THREAD_DELTA[params.tone]);

  const normalizedOutcomeId = params.outcomeId.toLowerCase();
  for (const matcher of OUTCOME_ID_THREAD_MATCHERS) {
    if (matcher.pattern.test(normalizedOutcomeId)) {
      applyThreadDelta(state, matcher.delta);
    }
  }

  const contextDelta = buildContextDelta(params.delta, params.newRelics, params.source);
  applyThreadDelta(state, contextDelta);
}

function dominantThread(threads: StoryThreads): StoryThreadKey {
  return STORY_THREAD_KEYS.reduce((best, candidate) =>
    threads[candidate] > threads[best] ? candidate : best,
  );
}

function buildRewardOutcome(
  id: string,
  label: string,
  narrative: string,
  effects: OutcomeDef["effects"],
): OutcomeDef {
  return {
    id,
    label,
    weight: 1,
    tone: "good",
    narrative,
    effects,
  };
}

function buildThreadGoalPreview(state: GameState, thread: StoryThreadKey): StoryGoalPreview | null {
  const value = state.storyThreads[thread];
  if (value < 4) {
    return null;
  }

  switch (thread) {
    case "fortune":
      return {
        id: "goal_thread_fortune",
        title: "Press The Lucky Edge",
        pressureLabel: FORECAST_LABELS.fortune,
        targetLabel: "Reach fortune pressure 8 and close a beat with positive gold.",
        progressLabel: `${Math.min(value, 8)}/8 fortune pressure`,
        rewardPreview: "+18 gold, +1 luck",
        recommendedTags: ["fortune", "market", "trade"],
        recommendedLocations: ["Market", "Tavern", "Arena"],
      };
    case "fame":
      return {
        id: "goal_thread_fame",
        title: "Own The Room",
        pressureLabel: FORECAST_LABELS.fame,
        targetLabel: "Reach fame pressure 8 and resolve a public or hostile beat.",
        progressLabel: `${Math.min(value, 8)}/8 fame pressure`,
        rewardPreview: "+10 XP, +1 charisma",
        recommendedTags: ["fame", "crowd", "arena"],
        recommendedLocations: ["Arena", "Tavern"],
      };
    case "arcana":
      return {
        id: "goal_thread_arcana",
        title: "Answer The Relics",
        pressureLabel: FORECAST_LABELS.arcana,
        targetLabel: "Reach arcana pressure 8 and gain ward or a relic.",
        progressLabel: `${Math.min(value, 8)}/8 arcana pressure`,
        rewardPreview: "+8 ward, +1 spell shield",
        recommendedTags: ["arcana", "shrine", "crypt"],
        recommendedLocations: ["Shrine", "Crypt", "Dungeon"],
      };
    case "blood":
      return {
        id: "goal_thread_blood",
        title: "Walk It Off",
        pressureLabel: FORECAST_LABELS.blood,
        targetLabel: "Reach blood pressure 8 and survive a beat with real HP loss.",
        progressLabel: `${Math.min(value, 8)}/8 blood pressure`,
        rewardPreview: "+12 XP, +1 strength",
        recommendedTags: ["blood", "duel", "ambush"],
        recommendedLocations: ["Arena", "Dungeon", "Sewers"],
      };
    case "debt":
      return {
        id: "goal_thread_debt",
        title: "Stay Ahead Of The Ledger",
        pressureLabel: FORECAST_LABELS.debt,
        targetLabel: "Reach debt pressure 8 and end a beat with gold still in hand.",
        progressLabel: `${Math.min(value, 8)}/8 debt pressure`,
        rewardPreview: "+12 gold, +1 bargaining",
        recommendedTags: ["debt", "collector", "trade"],
        recommendedLocations: ["Market", "Crypt", "Tavern"],
      };
    case "chaos":
      return {
        id: "goal_thread_chaos",
        title: "Surf The Fracture",
        pressureLabel: FORECAST_LABELS.chaos,
        targetLabel: "Reach chaos pressure 8 and resolve a chain or corruption beat.",
        progressLabel: `${Math.min(value, 8)}/8 chaos pressure`,
        rewardPreview: "+1 luck, -4 corruption",
        recommendedTags: ["chaos", "rift", "relic"],
        recommendedLocations: ["Shrine", "Dungeon", "Crypt"],
      };
  }
}

function getComboRewardPreview(key: string): string {
  switch (key) {
    case "arcana_blood":
      return "+12 XP, +1 spell damage";
    case "fortune_debt":
      return "+22 gold, +1 bargaining";
    case "fame_chaos":
      return "+1 charisma, +1 luck";
    case "blood_debt":
      return "+14 XP, +1 resolve";
    case "arcana_chaos":
      return "+10 ward, -4 corruption";
    default:
      return "+12 XP, +1 resolve";
  }
}

function buildComboGoalPreview(state: GameState): StoryGoalPreview | null {
  const candidate = [...PRESSURE_COMBINATIONS]
    .map((combination) => ({
      ...combination,
      score:
        state.storyThreads[combination.keys[0]] + state.storyThreads[combination.keys[1]],
    }))
    .filter(
      (combination) =>
        state.storyThreads[combination.keys[0]] >= 6 &&
        state.storyThreads[combination.keys[1]] >= 6,
    )
    .sort((left, right) => right.score - left.score)[0];

  if (!candidate) {
    return null;
  }

  const key = `${candidate.keys[0]}_${candidate.keys[1]}`;
  return {
    id: `goal_combo_${key}`,
    title: "Pressure Crossfire",
    pressureLabel: candidate.label,
    targetLabel: `Push ${candidate.keys[0]} and ${candidate.keys[1]} pressure to 8 in the same run.`,
    progressLabel: `${Math.min(state.storyThreads[candidate.keys[0]], 8)}/8 and ${Math.min(
      state.storyThreads[candidate.keys[1]],
      8,
    )}/8 combo pressure`,
    rewardPreview: getComboRewardPreview(key),
    recommendedTags: [...candidate.keys],
    recommendedLocations:
      key === "fortune_debt"
        ? ["Market", "Tavern", "Crypt"]
        : key === "fame_chaos"
          ? ["Arena", "Tavern", "Shrine"]
          : key === "blood_debt"
            ? ["Dungeon", "Arena", "Crypt"]
            : ["Shrine", "Crypt", "Dungeon"],
  };
}

function buildThreadGoalClaim(
  state: GameState,
  thread: StoryThreadKey,
  context: StoryGoalResolutionContext,
): StoryGoalClaim | null {
  if (state.storyThreads[thread] < 8) {
    return null;
  }

  switch (thread) {
    case "fortune":
      if (context.delta.gold <= 0) {
        return null;
      }
      return {
        id: "goal_thread_fortune",
        title: "Press The Lucky Edge",
        narrative: "Your hot streak pays out exactly when the route starts believing in it.",
        rewardLabel: "+18 gold, +1 luck",
        reward: buildRewardOutcome("goal_reward_fortune", "Lucky Edge", "The route leans into your payout.", {
          gold: 18,
          luck: 1,
        }),
      };
    case "fame":
      if (!context.hasEnemy && !context.metadataTags.some((tag) => /(fame|crowd|arena)/.test(tag))) {
        return null;
      }
      return {
        id: "goal_thread_fame",
        title: "Own The Room",
        narrative: "The room starts calling your shots before you take them.",
        rewardLabel: "+10 XP, +1 charisma",
        reward: buildRewardOutcome("goal_reward_fame", "Own The Room", "The crowd sharpens your timing.", {
          xp: 10,
          attributes: { charisma: 1 },
        }),
      };
    case "arcana":
      if (context.delta.ward <= 0 && context.newRelics <= 0) {
        return null;
      }
      return {
        id: "goal_thread_arcana",
        title: "Answer The Relics",
        narrative: "The old wards stop whispering and finally answer cleanly.",
        rewardLabel: "+8 ward, +1 spell shield",
        reward: buildRewardOutcome(
          "goal_reward_arcana",
          "Answered Relics",
          "A steadier ward settles around your next mistake.",
          {
            ward: 8,
            attributes: { spellShield: 1 },
          },
        ),
      };
    case "blood":
      if (context.delta.hp > -6) {
        return null;
      }
      return {
        id: "goal_thread_blood",
        title: "Walk It Off",
        narrative: "Pain turns into leverage instead of panic.",
        rewardLabel: "+12 XP, +1 strength",
        reward: buildRewardOutcome("goal_reward_blood", "Walk It Off", "The wound hardens your line.", {
          xp: 12,
          attributes: { strength: 1 },
        }),
      };
    case "debt":
      if (state.gold <= 0) {
        return null;
      }
      return {
        id: "goal_thread_debt",
        title: "Stay Ahead Of The Ledger",
        narrative: "You stay one page ahead of the collectors for once.",
        rewardLabel: "+12 gold, +1 bargaining",
        reward: buildRewardOutcome(
          "goal_reward_debt",
          "Ledger Slip",
          "A collector loses your place in the stack.",
          {
            gold: 12,
            attributes: { bargaining: 1 },
          },
        ),
      };
    case "chaos":
      if (context.delta.corruption <= 0 && context.resolvedChains <= 0) {
        return null;
      }
      return {
        id: "goal_thread_chaos",
        title: "Surf The Fracture",
        narrative: "You ride the break cleanly enough to keep the pieces.",
        rewardLabel: "+1 luck, -4 corruption",
        reward: buildRewardOutcome("goal_reward_chaos", "Surf The Fracture", "The fracture yields instead of biting.", {
          luck: 1,
          corruption: -4,
        }),
      };
  }
}

function buildComboGoalClaim(
  state: GameState,
  context: StoryGoalResolutionContext,
): StoryGoalClaim | null {
  if (
    state.storyThreads.arcana >= 8 &&
    state.storyThreads.blood >= 8 &&
    (context.delta.ward > 0 || context.delta.hp < 0)
  ) {
    return {
      id: "goal_combo_arcana_blood",
      title: "Blood Sigil",
      narrative: "The wound and the ward finally speak the same language.",
      rewardLabel: "+12 XP, +1 spell damage",
      reward: buildRewardOutcome(
        "goal_reward_combo_arcana_blood",
        "Blood Sigil",
        "Pain and spellwork align into something useful.",
        {
          xp: 12,
          attributes: { spellDamage: 1 },
        },
      ),
    };
  }
  if (state.storyThreads.fortune >= 8 && state.storyThreads.debt >= 8 && state.gold > 0) {
    return {
      id: "goal_combo_fortune_debt",
      title: "Collateral Bloom",
      narrative: "Your lucky run finally outruns the bill attached to it.",
      rewardLabel: "+22 gold, +1 bargaining",
      reward: buildRewardOutcome(
        "goal_reward_combo_fortune_debt",
        "Collateral Bloom",
        "The ledger misprices your momentum.",
        {
          gold: 22,
          attributes: { bargaining: 1 },
        },
      ),
    };
  }
  if (
    state.storyThreads.fame >= 8 &&
    state.storyThreads.chaos >= 8 &&
    (context.hasEnemy || context.resolvedChains > 0)
  ) {
    return {
      id: "goal_combo_fame_chaos",
      title: "Wrong Legend",
      narrative: "The crowd starts believing the dangerous version of your story.",
      rewardLabel: "+1 charisma, +1 luck",
      reward: buildRewardOutcome(
        "goal_reward_combo_fame_chaos",
        "Wrong Legend",
        "A louder myth buys you better timing.",
        {
          luck: 1,
          attributes: { charisma: 1 },
        },
      ),
    };
  }
  if (
    state.storyThreads.blood >= 8 &&
    state.storyThreads.debt >= 8 &&
    context.delta.hp < 0
  ) {
    return {
      id: "goal_combo_blood_debt",
      title: "Interest In Blood",
      narrative: "You turn a wound and a bill into the same weapon.",
      rewardLabel: "+14 XP, +1 resolve",
      reward: buildRewardOutcome(
        "goal_reward_combo_blood_debt",
        "Interest In Blood",
        "The bill sharpens your focus instead of breaking it.",
        {
          xp: 14,
          attributes: { resolve: 1 },
        },
      ),
    };
  }
  if (
    state.storyThreads.arcana >= 8 &&
    state.storyThreads.chaos >= 8 &&
    (context.delta.ward > 0 || context.delta.corruption > 0 || context.resolvedChains > 0)
  ) {
    return {
      id: "goal_combo_arcana_chaos",
      title: "Loud Geometry",
      narrative: "The route's worst frequencies finally harmonize around you.",
      rewardLabel: "+10 ward, -4 corruption",
      reward: buildRewardOutcome(
        "goal_reward_combo_arcana_chaos",
        "Loud Geometry",
        "The lattice settles into a useful shape for once.",
        {
          ward: 10,
          corruption: -4,
        },
      ),
    };
  }
  return null;
}

export function describeStoryPressure(state: GameState): string[] {
  const ranked = [...STORY_THREAD_KEYS].sort(
    (left, right) => state.storyThreads[right] - state.storyThreads[left],
  );
  const active = ranked.filter((key) => state.storyThreads[key] >= 6).slice(0, 2);
  const pressureLine = PRESSURE_COMBINATIONS.find(
    ({ keys }) => state.storyThreads[keys[0]] >= 8 && state.storyThreads[keys[1]] >= 8,
  );

  if (!pressureLine) {
    return active.map((key) => FORECAST_LABELS[key]);
  }

  const mapped = active.map((key) => FORECAST_LABELS[key]);
  if (mapped.length === 0) {
    return [pressureLine.label];
  }

  return [mapped[0], pressureLine.label, ...mapped.slice(1)].slice(0, 3);
}

export function buildStoryGoals(state: GameState): StoryGoalPreview[] {
  const goals: StoryGoalPreview[] = [];
  const primary = buildThreadGoalPreview(state, dominantThread(state.storyThreads));
  if (primary && !state.claimedStoryGoalIds.includes(primary.id)) {
    goals.push(primary);
  }

  const combo = buildComboGoalPreview(state);
  if (combo && !state.claimedStoryGoalIds.includes(combo.id)) {
    goals.push(combo);
  }

  return goals.slice(0, 2);
}

export function resolveStoryGoalClaims(
  state: GameState,
  context: StoryGoalResolutionContext,
): StoryGoalClaim[] {
  const claims: StoryGoalClaim[] = [];
  const primaryClaim = buildThreadGoalClaim(state, dominantThread(state.storyThreads), context);
  if (primaryClaim && !state.claimedStoryGoalIds.includes(primaryClaim.id)) {
    claims.push(primaryClaim);
  }

  const comboClaim = buildComboGoalClaim(state, context);
  if (comboClaim && !state.claimedStoryGoalIds.includes(comboClaim.id)) {
    claims.push(comboClaim);
  }

  return claims;
}

export function resolveEnding(
  state: GameState,
  cause: EndingCause,
  context: EndingContext = {},
): EndingProfile {
  const { storyThreads } = state;
  const strongest = dominantThread(storyThreads);

  if (cause === "vault") {
    if (storyThreads.arcana >= 14 && storyThreads.blood >= 12) {
      return {
        id: "red_vault",
        title: "Red Vault",
        tone: "mixed",
        epilogue:
          "The Grand Vault opens on a seal of blood and old wagers. You leave rich, but every relic in your pack now feels like it knows your pulse.",
      };
    }
    if (storyThreads.fame >= 14) {
      return {
        id: "arena_constellation",
        title: "Arena Constellation",
        tone: "jackpot",
        epilogue:
          "The Grand Vault opens to a roaring chorus. Your name leaves as a star map others bet on.",
      };
    }
    if (storyThreads.arcana >= 14 && state.relics.length >= 3) {
      return {
        id: "relic_coronation",
        title: "Relic Coronation",
        tone: "good",
        epilogue:
          "You crack the Grand Vault and depart with relics arguing softly in your satchel.",
      };
    }
    if (storyThreads.chaos >= 16) {
      return {
        id: "chaos_heir",
        title: "Heir Of Noise",
        tone: "mixed",
        epilogue:
          "You clear the Grand Vault, but probability never stabilizes around you again.",
      };
    }
    return {
      id: "vault_escape",
      title: "Vault Escape",
      tone: "good",
      epilogue: `You reached the Grand Vault and escaped with +${context.vaultGold ?? 0} gold bonus.`,
    };
  }

  if (cause === "cash_out") {
    if (storyThreads.debt >= 14 && storyThreads.arcana >= 10) {
      return {
        id: "mortgaged_hex",
        title: "Mortgaged Hex",
        tone: "bad",
        epilogue:
          "You cash out cleanly, but the house keeps the spellbook and the note. Your winnings will be collected from the people you become next.",
      };
    }
    if (storyThreads.fortune >= 12 && state.corruption <= 35) {
      return {
        id: "quiet_tycoon",
        title: "Quiet Tycoon",
        tone: "good",
        epilogue: `You stepped away at the exact right moment and banked +${context.cashOutBonus ?? 0} gold.`,
      };
    }
    if (storyThreads.fame >= 12) {
      return {
        id: "crowd_retirement",
        title: "Curtain Call",
        tone: "mixed",
        epilogue:
          "You cash out while the crowd still chants, then vanish before they can demand an encore.",
      };
    }
    if (storyThreads.chaos >= 12) {
      return {
        id: "smoke_exit",
        title: "Smoke Exit",
        tone: "mixed",
        epilogue:
          "You take the payout and leave through the wrong door, which somehow leads outside anyway.",
      };
    }
    return {
      id: "prudent_exit",
      title: "Prudent Exit",
      tone: "good",
      epilogue: `You cashed out safely and banked +${context.cashOutBonus ?? 0} gold.`,
    };
  }

  if (cause === "corruption") {
    if (storyThreads.arcana >= 12 && storyThreads.blood >= 12) {
      return {
        id: "ossuary_apotheosis",
        title: "Ossuary Apotheosis",
        tone: "disaster",
        epilogue:
          "Corruption crowns you in bone and candle smoke. The dungeon does not kill you; it archives you.",
      };
    }
    if (storyThreads.arcana + storyThreads.chaos >= 24 || state.relics.length >= 4) {
      return {
        id: "obsidian_apotheosis",
        title: "Obsidian Apotheosis",
        tone: "disaster",
        epilogue:
          "Corruption crowns you instead of killing you. The dungeon keeps your body and your signature.",
      };
    }
    if (storyThreads.fame >= 10) {
      return {
        id: "fallen_idol",
        title: "Fallen Idol",
        tone: "bad",
        epilogue:
          "The crowd gets one final glimpse before corruption closes the stage lights for good.",
      };
    }
    return {
      id: "wallpaper_saint",
      title: "Wallpaper Saint",
      tone: "bad",
      epilogue: "Corruption reached 100. You become part of the wallpaper.",
    };
  }

  if (cause === "debt") {
    if (storyThreads.fame >= 10 && storyThreads.debt >= 18) {
      return {
        id: "auctioned_legend",
        title: "Auctioned Legend",
        tone: "mixed",
        epilogue:
          "You survive the call by letting the crowd buy your name back. The debt remains, now with an audience.",
      };
    }
    if (state.attributes.bargaining >= 15 && state.storyThreads.debt >= 18) {
      return {
        id: "interest_servitude",
        title: "Indenture Of Interest",
        tone: "bad",
        epilogue:
          "You survive by signing terms that outlive dynasties. Every future win already has an owner.",
      };
    }
    if (storyThreads.arcana >= 12 && storyThreads.debt >= 16) {
      return {
        id: "ledger_necromancy",
        title: "Ledger Necromancy",
        tone: "bad",
        epilogue:
          "You outlive the collectors by turning the debt into a haunting. The account stays open, but only your name can collect it.",
      };
    }
    return {
      id: "seized_by_house",
      title: "Seized By The House",
      tone: "disaster",
      epilogue:
        "Your debts mature mid-run. Collectors lock the exits and inventory what remains of you.",
    };
  }

  if (storyThreads.arcana >= 12 && storyThreads.debt >= 12) {
    return {
      id: "mortgaged_hex",
      title: "Mortgaged Hex",
      tone: "mixed",
      epilogue:
        "You go down owing the wrong kind of magic. Even death wants a payment plan.",
    };
  }
  if (storyThreads.blood >= 14) {
    if (storyThreads.chaos >= 10) {
      return {
        id: "open_wound",
        title: "Open Wound",
        tone: "disaster",
        epilogue:
          "You do not fall cleanly. The route keeps bleeding through you long after the run should be over.",
      };
    }
    return {
      id: "last_round",
      title: "Last Round",
      tone: "disaster",
      epilogue:
        "You go down with your fists up and your odds exhausted. The arena floor remembers.",
    };
  }
  if (storyThreads.debt >= 12) {
    return {
      id: "collector_feast",
      title: "Collector Feast",
      tone: "bad",
      epilogue:
        "You collapse before the dungeon does. Ledger-men arrive first, medics second.",
    };
  }
  if (storyThreads.fame >= 12) {
    return {
      id: "stage_collapse",
      title: "Stage Collapse",
      tone: "bad",
      epilogue:
        "The audience gets tragedy instead of victory, and still calls it a classic.",
    };
  }
  return {
    id: `fallen_${strongest}`,
    title: "Bad Beat",
    tone: "bad",
    epilogue: "You reached 0 HP. The dungeon keeps your gear.",
  };
}
