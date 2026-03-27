import { INITIAL_CHARACTER_ATTRIBUTES } from "./types";
import type {
  ActionEvent,
  ActiveRelicSynergy,
  ActionOption,
  ChainResolution,
  CombatChoice,
  CombatRoundResult,
  CombatStartResult,
  Cost,
  EncounterMetadata,
  EventMetadata,
  GameState,
  GameStatus,
  GrowthDoctrineDef,
  GrowthDoctrineId,
  OutcomeDef,
  OutcomeDelta,
  Relic,
  ResolvedStoryGoal,
  ResolveResult,
  RouteLocation,
  StoryGoalPreview,
  Tone,
} from "./types";
import { LOCATION_INDEX, RELIC_INDEX } from "./engine/constants";
import { getGrowthDoctrines } from "./engine/growth";
import {
  formatAttributeDelta as formatAttributeDeltaText,
  formatAttributeRequirements as formatRequirementsLabel,
  formatCost as formatCostLabel,
  getMissingRequirements,
  canAfford,
  payCost,
} from "./engine/requirements";
import {
  buildWheelSegments,
  chooseWeightedIndex,
  computeOutcomeWeight,
  createLuckPushBias,
  pickOutcomeNarrative,
} from "./engine/outcomes";
import {
  buildCombatChoices as buildCombatChoicesForState,
  createCombatState,
  isCombatAction,
  resolveCombatRound,
} from "./engine/combat";
import { resolveDueChains, scheduleChainsFromOutcome } from "./engine/chains";
import { getRunMutatorDefs, pickRunMutators, applyMutatorStartState } from "./engine/mutators";
import { listActiveRelicSynergies } from "./engine/relicSynergies";
import {
  applyOutcomeStoryImpact,
  buildStoryGoals,
  createInitialStoryThreads,
  describeStoryPressure,
  resolveEnding,
  resolveStoryGoalClaims,
  type StoryGoalResolutionContext,
} from "./engine/story";
import {
  applyLevelAttributeGrowth,
  applyOutcome,
  cloneState,
  computeScore,
  evaluateRunState,
  mergeAttributeDelta,
} from "./engine/state";
import {
  buildTravelMap,
  buildRouteChoices,
  getMapColumns,
  getMapRows,
  rollRouteChoices,
} from "./engine/map";
import { buildTravelOutcomes } from "./engine/travel";

export { TONE_COLORS } from "./engine/constants";

interface InitialStateBonuses {
  freeLevels?: number;
  bonusGold?: number;
  bonusLuck?: number;
  bonusWard?: number;
  freeLuckPushCredits?: number;
  relicCapacityBonus?: number;
  oracleGlass?: boolean;
}

interface LuckPushOptions {
  luckPush?: number;
}

function clampLuckPush(value: number | undefined): number {
  return Math.max(0, Math.min(3, Math.floor(value ?? 0)));
}

function getEffectiveLuckPushCost(state: GameState, requestedLuckPush: number): number {
  return Math.max(0, requestedLuckPush - state.meta.freeLuckPushCredits);
}

function spendLuckPush(
  state: GameState,
  requestedLuckPush: number,
  paid: Cost,
  notes: string[],
): number {
  const discounted = Math.min(requestedLuckPush, state.meta.freeLuckPushCredits);
  const finalCost = Math.max(0, requestedLuckPush - discounted);

  if (discounted > 0) {
    state.meta.freeLuckPushCredits -= discounted;
    notes.push(
      `Omen credit: absorbed ${discounted} luck from this push.`,
    );
  }
  if (finalCost > 0) {
    state.luck -= finalCost;
    paid.luck = (paid.luck ?? 0) + finalCost;
  }

  return finalCost;
}

function mergeEncounterMetadata(
  actionMeta?: EncounterMetadata,
  outcomeMeta?: EncounterMetadata,
): EventMetadata {
  const plotSources = [...(actionMeta?.plotTags ?? []), ...(outcomeMeta?.plotTags ?? [])];
  const notes = [...(actionMeta?.notes ?? []), ...(outcomeMeta?.notes ?? [])];
  return {
    plotTags: plotSources.length > 0 ? Array.from(new Set(plotSources)) : undefined,
    npcId: outcomeMeta?.npcId ?? actionMeta?.npcId,
    enemyId: outcomeMeta?.enemyId ?? actionMeta?.enemyId,
    encounterTier: outcomeMeta?.encounterTier ?? actionMeta?.encounterTier,
    hpTier: outcomeMeta?.hpTier ?? actionMeta?.hpTier,
    notes: notes.length > 0 ? notes : undefined,
  };
}

function formatDeltaSummary(delta: OutcomeDelta, newRelics: string[]): string {
  const parts: string[] = [];

  if (delta.gold) {
    parts.push(`${delta.gold > 0 ? "+" : ""}${delta.gold} gold`);
  }
  if (delta.hp) {
    parts.push(`${delta.hp > 0 ? "+" : ""}${delta.hp} HP`);
  }
  if (delta.luck) {
    parts.push(`${delta.luck > 0 ? "+" : ""}${delta.luck} luck`);
  }
  if (delta.xp) {
    parts.push(`${delta.xp > 0 ? "+" : ""}${delta.xp} XP`);
  }
  if (delta.corruption) {
    parts.push(`${delta.corruption > 0 ? "+" : ""}${delta.corruption} corruption`);
  }
  if (delta.ward) {
    parts.push(`${delta.ward > 0 ? "+" : ""}${delta.ward} ward`);
  }
  if (delta.floors) {
    parts.push(`${delta.floors > 0 ? "+" : ""}${delta.floors} floor${Math.abs(delta.floors) === 1 ? "" : "s"}`);
  }
  if (newRelics.length > 0) {
    parts.push(`${newRelics.length} relic${newRelics.length === 1 ? "" : "s"}`);
  }

  return parts.length > 0 ? parts.join(", ") : "no direct swing";
}

function buildFlowNote(
  prefix: string,
  subject: string,
  delta: OutcomeDelta,
  newRelics: string[],
  statusAfter: GameStatus,
): string {
  const summary = formatDeltaSummary(delta, newRelics);
  const endingText =
    statusAfter === "won"
      ? " and ended the run in victory"
      : statusAfter === "lost"
        ? " and ended the run in defeat"
        : "";

  if (summary === "no direct swing") {
    return `${prefix}: ${subject} left no direct swing${endingText}.`;
  }

  return `${prefix}: ${subject} delivered ${summary}${endingText}.`;
}

function emptyOutcomeDelta(): OutcomeDelta {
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

function mergeOutcomeDelta(target: OutcomeDelta, incoming: OutcomeDelta): void {
  target.gold += incoming.gold;
  target.hp += incoming.hp;
  target.luck += incoming.luck;
  target.xp += incoming.xp;
  target.corruption += incoming.corruption;
  target.ward += incoming.ward;
  target.floors += incoming.floors;
  mergeAttributeDelta(target.attributes, incoming.attributes);
}

function buildCombatBias(result: "victory" | "defeat" | "timeout") {
  if (result === "victory") {
    return {
      jackpot: 1.25,
      good: 1.18,
      mixed: 1,
      bad: 0.8,
      disaster: 0.55,
    } as const;
  }
  if (result === "timeout") {
    return {
      jackpot: 0.8,
      good: 0.9,
      mixed: 1.15,
      bad: 1.1,
      disaster: 1.05,
    } as const;
  }
  return {
    jackpot: 0.45,
    good: 0.6,
    mixed: 0.95,
    bad: 1.3,
    disaster: 1.55,
  } as const;
}

interface TravelPreviewOutcome {
  id: string;
  label: string;
  tone: Tone;
  chance: number;
}

interface TravelPreviewSummary {
  outcomes: TravelPreviewOutcome[];
  toneChances: Record<Tone, number>;
  positiveChance: number;
  riskyChance: number;
  mostLikelyOutcome: TravelPreviewOutcome;
  summary: string;
}

function buildTravelPreview(state: GameState, destination: RouteLocation): TravelPreviewSummary {
  const travelOutcomes: OutcomeDef[] = buildTravelOutcomes(destination);
  const weights = travelOutcomes.map((outcome) => computeOutcomeWeight(state, outcome));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const toneChances: Record<Tone, number> = {
    jackpot: 0,
    good: 0,
    mixed: 0,
    bad: 0,
    disaster: 0,
  };

  const outcomes = travelOutcomes.map((outcome, index) => {
    const chance = weights[index] / totalWeight;
    toneChances[outcome.tone] += chance;
    const previewOutcome: TravelPreviewOutcome = {
      id: outcome.id,
      label: outcome.label,
      tone: outcome.tone,
      chance,
    };
    return previewOutcome;
  });

  const mostLikelyOutcome =
    outcomes.length > 0
      ? outcomes.reduce((best, current) => (current.chance > best.chance ? current : best))
      : {
          id: "travel_unknown",
          label: "Unknown Road",
          tone: "mixed" as Tone,
          chance: 0,
        };
  const positiveChance = toneChances.good + toneChances.jackpot;
  const riskyChance = toneChances.bad + toneChances.disaster;

  return {
    outcomes,
    toneChances,
    positiveChance,
    riskyChance,
    mostLikelyOutcome,
    summary: `About ${Math.round(positiveChance * 100)}% positive, ${Math.round(toneChances.mixed * 100)}% mixed, and ${Math.round(riskyChance * 100)}% rough.`,
  };
}

function resolveStoryGoalsForEvent(
  state: GameState,
  context: StoryGoalResolutionContext,
  aggregateDelta: OutcomeDelta,
): ResolvedStoryGoal[] {
  const claims = resolveStoryGoalClaims(state, context);
  const resolved: ResolvedStoryGoal[] = [];

  for (const claim of claims) {
    if (state.claimedStoryGoalIds.includes(claim.id)) {
      continue;
    }

    const applied = applyOutcome(state, claim.reward);
    state.claimedStoryGoalIds.push(claim.id);
    mergeOutcomeDelta(aggregateDelta, applied.delta);

    resolved.push({
      id: claim.id,
      title: claim.title,
      narrative: claim.narrative,
      rewardLabel: claim.rewardLabel,
      delta: applied.delta,
    });
  }

  return resolved;
}

export class GameEngine {
  static createInitialState(
    seed = Math.floor(Math.random() * 0xffffffff),
    bonuses: InitialStateBonuses = {},
  ): GameState {
    const state: GameState = {
      seed: seed >>> 0,
      rngState: seed >>> 0,
      status: "running",
      endReason: "",
      ending: null,
      turn: 0,
      floor: 1,
      hp: 100,
      maxHp: 100,
      gold: 35,
      luck: 2,
      level: 1,
      xp: 0,
      xpToLevel: 25,
      corruption: 0,
      growthDoctrineId: "balanced",
      attributes: { ...INITIAL_CHARACTER_ATTRIBUTES },
      effects: { ward: 0 },
      meta: {
        freeLuckPushCredits: 0,
        relicCapacityBonus: 0,
        oracleGlass: false,
      },
      relics: [],
      activeMutatorIds: pickRunMutators(seed >>> 0),
      storyThreads: createInitialStoryThreads(),
      claimedStoryGoalIds: [],
      chainSequence: 0,
      pendingChainEvents: [],
      combat: null,
      currentLocationId: "camp",
      visitedLocationIds: ["camp"],
      routeChoices: [],
      score: 0,
    };

    this.applyInitialBonuses(state, bonuses);
    applyMutatorStartState(state);
    state.routeChoices = rollRouteChoices(state);
    state.score = computeScore(state);
    return state;
  }

  private static applyInitialBonuses(state: GameState, bonuses: InitialStateBonuses): void {
    const bonusGold = Math.max(0, Math.floor(bonuses.bonusGold ?? 0));
    const bonusLuck = Math.max(0, Math.floor(bonuses.bonusLuck ?? 0));
    const bonusWard = Math.max(0, Math.floor(bonuses.bonusWard ?? 0));
    const freeLevels = Math.max(0, Math.floor(bonuses.freeLevels ?? 0));
    const freeLuckPushCredits = Math.max(0, Math.floor(bonuses.freeLuckPushCredits ?? 0));
    const relicCapacityBonus = Math.max(0, Math.floor(bonuses.relicCapacityBonus ?? 0));

    state.gold += bonusGold;
    state.luck = Math.min(12, state.luck + bonusLuck);
    state.effects.ward += bonusWard;
    state.meta.freeLuckPushCredits += freeLuckPushCredits;
    state.meta.relicCapacityBonus += relicCapacityBonus;
    state.meta.oracleGlass = Boolean(bonuses.oracleGlass);

    for (let i = 0; i < freeLevels; i += 1) {
      state.level += 1;
      state.maxHp += 10;
      state.hp = Math.min(state.maxHp, state.hp + 10);
      state.luck = Math.min(12, state.luck + 1);
      state.xpToLevel = Math.floor(state.xpToLevel * 1.35);
    }
  }

  static formatCost(cost: Cost): string {
    return formatCostLabel(cost);
  }

  static getMapColumns(): number {
    return getMapColumns();
  }

  static getMapRows(): number {
    return getMapRows();
  }

  static getTravelMap(state: GameState): RouteLocation[] {
    return buildTravelMap(state);
  }

  static getTravelPreview(state: GameState, destination: RouteLocation): TravelPreviewSummary {
    return buildTravelPreview(state, destination);
  }

  static getCurrentLocation(state: GameState): RouteLocation | null {
    return buildTravelMap(state).find((location) => location.current) ?? null;
  }

  static getRouteLocations(state: GameState): RouteLocation[] {
    return buildRouteChoices(state);
  }

  static getGrowthDoctrines(): ReadonlyArray<GrowthDoctrineDef> {
    return getGrowthDoctrines();
  }

  static setGrowthDoctrine(state: GameState, doctrineId: GrowthDoctrineId): GameState {
    if (state.status !== "running" || state.turn > 0) {
      return cloneState(state);
    }
    const nextState = cloneState(state);
    nextState.growthDoctrineId = doctrineId;
    return nextState;
  }

  static getActiveRelicSynergies(state: GameState): ActiveRelicSynergy[] {
    return listActiveRelicSynergies(state);
  }

  static getRunMutators(state: GameState) {
    return getRunMutatorDefs(state);
  }

  static getStoryGoals(state: GameState): StoryGoalPreview[] {
    return buildStoryGoals(state);
  }

  static resolveTravel(state: GameState, locationId: string): ResolveResult {
    if (state.status !== "running") {
      return { ok: false, error: "Run already ended. Start a new run." };
    }
    if (state.combat) {
      return { ok: false, error: "Finish the current combat encounter first." };
    }
    if (!state.routeChoices.includes(locationId)) {
      return { ok: false, error: "Location is not currently available." };
    }

    const destination = buildRouteChoices(state).find((location) => location.id === locationId);
    if (!destination) {
      return { ok: false, error: "Unknown location." };
    }

    const nextState = cloneState(state);
    const previousLevel = nextState.level;
    const travelOutcomes = buildTravelOutcomes(destination);
    const winningIndex = chooseWeightedIndex(nextState, travelOutcomes);
    const winningOutcome = travelOutcomes[winningIndex];
    const narrative = pickOutcomeNarrative(nextState, winningOutcome);
    const { delta, newRelics, notes } = applyOutcome(nextState, winningOutcome);
    const metadata = mergeEncounterMetadata(undefined, winningOutcome.metadata);

    applyOutcomeStoryImpact(nextState, {
      outcomeId: winningOutcome.id,
      tone: winningOutcome.tone,
      delta,
      newRelics: newRelics.length,
      source: "travel",
    });

    nextState.currentLocationId = locationId;
    if (!nextState.visitedLocationIds.includes(locationId)) {
      nextState.visitedLocationIds.push(locationId);
    }

    notes.push(
      `Route note: ${destination.distance} tile${destination.distance === 1 ? "" : "s"} through ${destination.biome} ground.`,
    );

    evaluateRunState(nextState);
    let resolvedStoryGoals: ResolvedStoryGoal[] = [];
    if (nextState.status === "running") {
      resolvedStoryGoals = resolveStoryGoalsForEvent(
        nextState,
        {
          locationId,
          metadataTags: metadata.plotTags ?? [],
          delta,
          newRelics: newRelics.length,
          resolvedChains: 0,
          hasEnemy: Boolean(metadata.enemyId),
        },
        delta,
      );
      if (resolvedStoryGoals.length > 0) {
        notes.push(
          ...resolvedStoryGoals.map((goal) => `Story goal cleared: ${goal.title}. ${goal.rewardLabel}.`),
        );
      }
      evaluateRunState(nextState);
    }

    const levelUps = nextState.level - previousLevel;
    if (levelUps > 0) {
      const levelGrowth = applyLevelAttributeGrowth(nextState, levelUps);
      mergeAttributeDelta(delta.attributes, levelGrowth);
      const growthText = formatAttributeDeltaText(levelGrowth);
      if (growthText) {
        notes.push(`Travel training (${nextState.growthDoctrineId}): ${growthText}.`);
      }
    }
    notes.unshift(
      buildFlowNote("Travel beat", winningOutcome.label, delta, newRelics, nextState.status),
    );
    nextState.routeChoices = nextState.status === "running" ? rollRouteChoices(nextState) : [];
    nextState.score = computeScore(nextState);

    return {
      ok: true,
      state: nextState,
      event: {
        eventKind: "travel",
        locationId,
        locationName: destination.name,
        actionId: "travel",
        actionName: `Travel to ${destination.name}`,
        outcomeId: winningOutcome.id,
        outcomeLabel: winningOutcome.label,
        outcomeTone: winningOutcome.tone,
        narrative,
        wheelSegments: [],
        winningIndex,
        luckPush: 0,
        paid: {},
        delta,
        levelUps,
        newRelics,
        statusAfter: nextState.status,
        endReason: nextState.endReason,
        notes,
        scheduledChains: [],
        resolvedChains: [],
        resolvedStoryGoals,
        metadata,
      },
    };
  }

  static getActionsForLocation(
    state: GameState,
    locationId: string,
    options: LuckPushOptions = {},
  ): ActionOption[] {
    const location = LOCATION_INDEX[locationId];
    if (!location) {
      return [];
    }

    const luckPush = clampLuckPush(options.luckPush);
    const toneBias = createLuckPushBias(luckPush);
    const effectiveLuckPushCost = getEffectiveLuckPushCost(state, luckPush);

    return location.actions.map((action) => {
      const requirementsLabel = formatRequirementsLabel(action.requirements);
      const missingRequirements = getMissingRequirements(state, action.requirements);
      const requirementsMet = missingRequirements.length === 0;
      const affordable = canAfford(state, action.cost);
      const luckPushAffordable = state.luck >= effectiveLuckPushCost;
      const available = requirementsMet && affordable && luckPushAffordable;

      let blockedReason: string | null = null;
      if (!requirementsMet) {
        blockedReason = `Missing ${missingRequirements.join(", ")}.`;
      } else if (!affordable) {
        blockedReason = "Not enough resources for this gamble.";
      } else if (!luckPushAffordable) {
        blockedReason = `Need ${effectiveLuckPushCost} luck for the selected luck push.`;
      }

      return {
        id: action.id,
        name: action.name,
        description: action.description,
        cost: { ...action.cost },
        costLabel: formatCostLabel(action.cost),
        affordable,
        requirementsLabel,
        available,
        blockedReason,
        wheelSegments: buildWheelSegments(action.outcomes, state, toneBias),
        metadata: mergeEncounterMetadata(action.metadata),
      };
    });
  }

  static getRelicDetails(state: GameState): Relic[] {
    return state.relics
      .map((relicId) => RELIC_INDEX[relicId])
      .filter((relic): relic is Relic => Boolean(relic));
  }

  static getStoryForecast(state: GameState): string[] {
    return describeStoryPressure(state);
  }

  static beginCombat(
    state: GameState,
    locationId: string,
    actionId: string,
  ): CombatStartResult {
    if (state.status !== "running") {
      return { ok: false, error: "Run already ended. Start a new run." };
    }
    if (state.combat) {
      return { ok: false, error: "A combat encounter is already active." };
    }
    if (locationId !== state.currentLocationId) {
      return { ok: false, error: "Location is not currently available." };
    }

    const location = LOCATION_INDEX[locationId];
    if (!location) {
      return { ok: false, error: "Unknown location." };
    }

    const action = location.actions.find((candidate) => candidate.id === actionId);
    if (!action) {
      return { ok: false, error: "Unknown action." };
    }
    if (!isCombatAction(action)) {
      return { ok: false, error: "This action does not start a combat encounter." };
    }

    const missingRequirements = getMissingRequirements(state, action.requirements);
    if (missingRequirements.length > 0) {
      return {
        ok: false,
        error: `Requirements not met: ${missingRequirements.join(", ")}.`,
      };
    }
    if (!canAfford(state, action.cost)) {
      return { ok: false, error: "Not enough resources for that gamble." };
    }

    const nextState = cloneState(state);
    const paid = payCost(nextState, action.cost);
    nextState.combat = createCombatState(nextState, locationId, location.name, action, paid);
    nextState.score = computeScore(nextState);

    return {
      ok: true,
      state: nextState,
      combat: nextState.combat!,
      choices: buildCombatChoicesForState(nextState),
    };
  }

  static getCombatChoices(
    state: GameState,
    options: LuckPushOptions = {},
  ): CombatChoice[] {
    return buildCombatChoicesForState(state, clampLuckPush(options.luckPush));
  }

  static resolveCombatChoice(
    state: GameState,
    choiceId: CombatChoice["id"],
    options: LuckPushOptions = {},
  ): CombatRoundResult {
    const roundResult = resolveCombatRound(state, choiceId, clampLuckPush(options.luckPush));
    if (!roundResult.ok) {
      return roundResult;
    }

    if (roundResult.resolution === "continue") {
      roundResult.state.score = computeScore(roundResult.state);
      return {
        ok: true,
        finished: false,
        state: roundResult.state,
        combat: roundResult.combat,
        round: roundResult.round,
        choices: buildCombatChoicesForState(roundResult.state),
      };
    }

    const combat = roundResult.state.combat;
    if (!combat) {
      return { ok: false, error: "Combat state disappeared before resolution." };
    }

    const location = LOCATION_INDEX[combat.locationId];
    if (!location) {
      return { ok: false, error: "Combat location is no longer available." };
    }

    const action = location.actions.find((candidate) => candidate.id === combat.actionId);
    if (!action) {
      return { ok: false, error: "Combat action is no longer available." };
    }

    const nextState = roundResult.state;
    const paid = { ...combat.paid };
    const delta = emptyOutcomeDelta();
    mergeOutcomeDelta(delta, combat.accumulatedDelta);
    const notes = [...combat.notes];
    const resolution = roundResult.resolution;
    const bias = buildCombatBias(resolution);
    let newRelics: string[] = [];
    let scheduledChains: string[] = [];
    let resolvedChains: ChainResolution[] = [];
    let resolvedStoryGoals: ResolvedStoryGoal[] = [];
    let winningIndex = 0;
    let outcomeId = `combat_${resolution}`;
    let outcomeLabel = resolution === "victory" ? "Combat Win" : resolution === "timeout" ? "Combat Timeout" : "Combat Loss";
    let outcomeTone: Tone = resolution === "victory" ? "good" : resolution === "timeout" ? "mixed" : "bad";
    let narrative =
      resolution === "victory"
        ? `${combat.enemyName} folds after ${combat.history.length} rounds and the wager finally resolves.`
        : resolution === "timeout"
          ? `${combat.enemyName} survives the final exchange, and the wager resolves under pressure.`
          : `${combat.enemyName} drags the wager into a losing break.`;
    let wheelSegments = buildWheelSegments(action.outcomes, nextState, bias);
    let metadata = mergeEncounterMetadata(action.metadata);

    if (!(resolution === "defeat" && nextState.hp <= 0)) {
      winningIndex = chooseWeightedIndex(nextState, action.outcomes, bias);
      const winningOutcome = action.outcomes[winningIndex];
      const outcomeNarrative = pickOutcomeNarrative(nextState, winningOutcome);
      const applied = applyOutcome(nextState, winningOutcome);
      mergeOutcomeDelta(delta, applied.delta);
      newRelics = applied.newRelics;
      notes.push(...applied.notes);
      outcomeId = winningOutcome.id;
      outcomeLabel = winningOutcome.label;
      outcomeTone = winningOutcome.tone;
      narrative = `${combat.openingNarrative} ${outcomeNarrative}`;
      metadata = mergeEncounterMetadata(action.metadata, winningOutcome.metadata);
    } else {
      wheelSegments = [];
      outcomeTone = "disaster";
      outcomeLabel = `${combat.enemyName} Collects`;
      narrative = `${combat.openingNarrative} ${combat.enemyName} breaks you before the wager can pay out.`;
    }

    applyOutcomeStoryImpact(nextState, {
      outcomeId,
      tone: outcomeTone,
      delta,
      newRelics: newRelics.length,
      source: "action",
    });

    nextState.turn += 1;
    nextState.floor += 1 + Math.max(0, delta.floors);
    delta.floors = 1 + Math.max(0, delta.floors);
    nextState.combat = null;

    evaluateRunState(nextState);
    if (nextState.status === "running" && outcomeId.startsWith("combat_") === false) {
      scheduledChains = scheduleChainsFromOutcome(nextState, outcomeId);
      resolvedChains = resolveDueChains(nextState);
      if (scheduledChains.length > 0) {
        notes.push(
          `Chain note: ${scheduledChains.length} delayed consequence${scheduledChains.length === 1 ? "" : "s"} queued.`,
        );
      }
      if (resolvedChains.length > 0) {
        notes.push(
          `Chain note: ${resolvedChains.length} delayed consequence${resolvedChains.length === 1 ? "" : "s"} resolved.`,
        );
      }
      evaluateRunState(nextState);
      if (nextState.status === "running") {
        resolvedStoryGoals = resolveStoryGoalsForEvent(
          nextState,
          {
            locationId: combat.locationId,
            metadataTags: metadata.plotTags ?? [],
            delta,
            newRelics: newRelics.length,
            resolvedChains: resolvedChains.length,
            hasEnemy: true,
          },
          delta,
        );
        if (resolvedStoryGoals.length > 0) {
          notes.push(
            ...resolvedStoryGoals.map(
              (goal) => `Story goal cleared: ${goal.title}. ${goal.rewardLabel}.`,
            ),
          );
        }
        evaluateRunState(nextState);
      }
    }

    const levelUps = nextState.level - combat.levelAtStart;
    if (levelUps > 0) {
      const levelGrowth = applyLevelAttributeGrowth(nextState, levelUps);
      mergeAttributeDelta(delta.attributes, levelGrowth);
      const growthText = formatAttributeDeltaText(levelGrowth);
      if (growthText) {
        notes.push(`Level training (${nextState.growthDoctrineId}): ${growthText}.`);
      }
    }

    notes.unshift(
      `Combat result: ${combat.enemyName} ${resolution === "victory" ? "goes down." : resolution === "timeout" ? "survives the final round." : "wins the exchange."}`,
    );
    notes.unshift(buildFlowNote("Action beat", outcomeLabel, delta, newRelics, nextState.status));

    nextState.routeChoices = nextState.status === "running" ? rollRouteChoices(nextState) : [];
    nextState.score = computeScore(nextState);

    return {
      ok: true,
      finished: true,
      state: nextState,
      round: roundResult.round,
      event: {
        eventKind: "action",
        locationId: combat.locationId,
        locationName: combat.locationName,
        actionId: combat.actionId,
        actionName: combat.actionName,
        outcomeId,
        outcomeLabel,
        outcomeTone,
        narrative,
        wheelSegments,
        winningIndex,
        luckPush: combat.luckPushTotal,
        paid,
        delta,
        levelUps,
        newRelics,
        statusAfter: nextState.status,
        endReason: nextState.endReason,
        notes,
        scheduledChains,
        resolvedChains,
        resolvedStoryGoals,
        metadata,
        combat: {
          enemyId: combat.enemyId,
          enemyName: combat.enemyName,
          rounds: combat.history.length,
          result: resolution,
          choices: combat.history.map((entry: (typeof combat.history)[number]) => entry.choiceId),
          helperIds: combat.helperIdsSeen,
        },
      },
    };
  }

  static resolveAction(
    state: GameState,
    locationId: string,
    actionId: string,
    options: LuckPushOptions = {},
  ): ResolveResult {
    if (state.status !== "running") {
      return { ok: false, error: "Run already ended. Start a new run." };
    }
    if (state.combat) {
      return { ok: false, error: "Finish the current combat encounter first." };
    }
    if (locationId !== state.currentLocationId) {
      return { ok: false, error: "Location is not currently available." };
    }

    const location = LOCATION_INDEX[locationId];
    if (!location) {
      return { ok: false, error: "Unknown location." };
    }

    const action = location.actions.find((candidate) => candidate.id === actionId);
    if (!action) {
      return { ok: false, error: "Unknown action." };
    }

    const missingRequirements = getMissingRequirements(state, action.requirements);
    if (missingRequirements.length > 0) {
      return {
        ok: false,
        error: `Requirements not met: ${missingRequirements.join(", ")}.`,
      };
    }

    if (!canAfford(state, action.cost)) {
      return { ok: false, error: "Not enough resources for that gamble." };
    }

    if (isCombatAction(action)) {
      return {
        ok: false,
        error: "This action starts a combat encounter. Use beginCombat instead.",
      };
    }

    const luckPush = clampLuckPush(options.luckPush);
    const effectiveLuckPushCost = getEffectiveLuckPushCost(state, luckPush);
    if (state.luck < effectiveLuckPushCost) {
      return { ok: false, error: `Need ${effectiveLuckPushCost} luck for this luck push.` };
    }

    const nextState = cloneState(state);
    const previousLevel = nextState.level;
    const toneBias = createLuckPushBias(luckPush);

    const paid = payCost(nextState, action.cost);
    const notes: string[] = [];
    const spentLuckPush = spendLuckPush(nextState, luckPush, paid, notes);
    if (luckPush > 0) {
      notes.push(`Luck push spent: ${spentLuckPush}. Odds tilted toward positive outcomes.`);
    }

    const wheelSegments = buildWheelSegments(action.outcomes, nextState, toneBias);
    const winningIndex = chooseWeightedIndex(nextState, action.outcomes, toneBias);
    const winningOutcome = action.outcomes[winningIndex];
    const outcomeNarrative = pickOutcomeNarrative(nextState, winningOutcome);
    const applied = applyOutcome(nextState, winningOutcome);
    const delta = applied.delta;
    const newRelics = applied.newRelics;
    notes.push(...applied.notes);
    applyOutcomeStoryImpact(nextState, {
      outcomeId: winningOutcome.id,
      tone: winningOutcome.tone,
      delta,
      newRelics: newRelics.length,
      source: "action",
    });

    nextState.turn += 1;
    nextState.floor += 1 + Math.max(0, delta.floors);
    delta.floors = 1 + Math.max(0, delta.floors);

    evaluateRunState(nextState);
    let scheduledChains: string[] = [];
    let resolvedChains: ChainResolution[] = [];
    let resolvedStoryGoals: ResolvedStoryGoal[] = [];
    if (nextState.status === "running") {
      scheduledChains = scheduleChainsFromOutcome(nextState, winningOutcome.id);
      resolvedChains = resolveDueChains(nextState);
      if (scheduledChains.length > 0) {
        notes.push(
          `Chain note: ${scheduledChains.length} delayed consequence${scheduledChains.length === 1 ? "" : "s"} queued.`,
        );
      }
      if (resolvedChains.length > 0) {
        notes.push(
          `Chain note: ${resolvedChains.length} delayed consequence${resolvedChains.length === 1 ? "" : "s"} resolved.`,
        );
      }
      evaluateRunState(nextState);
      if (nextState.status === "running") {
        const metadata = mergeEncounterMetadata(action.metadata, winningOutcome.metadata);
        resolvedStoryGoals = resolveStoryGoalsForEvent(
          nextState,
          {
            locationId,
            metadataTags: metadata.plotTags ?? [],
            delta,
            newRelics: newRelics.length,
            resolvedChains: resolvedChains.length,
            hasEnemy: Boolean(metadata.enemyId),
          },
          delta,
        );
        if (resolvedStoryGoals.length > 0) {
          notes.push(
            ...resolvedStoryGoals.map(
              (goal) => `Story goal cleared: ${goal.title}. ${goal.rewardLabel}.`,
            ),
          );
        }
        evaluateRunState(nextState);
      }
    }

    const levelUps = nextState.level - previousLevel;
    if (levelUps > 0) {
      const levelGrowth = applyLevelAttributeGrowth(nextState, levelUps);
      mergeAttributeDelta(delta.attributes, levelGrowth);
      const growthText = formatAttributeDeltaText(levelGrowth);
      if (growthText) {
        notes.push(`Level training (${nextState.growthDoctrineId}): ${growthText}.`);
      }
    }

    notes.unshift(
      buildFlowNote("Action beat", winningOutcome.label, delta, newRelics, nextState.status),
    );

    if (nextState.status === "running") {
      nextState.routeChoices = rollRouteChoices(nextState);
    } else {
      nextState.routeChoices = [];
    }
    nextState.score = computeScore(nextState);

    const metadata = mergeEncounterMetadata(action.metadata, winningOutcome.metadata);

    const event: ActionEvent = {
      eventKind: "action",
      locationId,
      locationName: location.name,
      actionId: action.id,
      actionName: action.name,
      outcomeId: winningOutcome.id,
      outcomeLabel: winningOutcome.label,
      outcomeTone: winningOutcome.tone,
      narrative: outcomeNarrative,
      wheelSegments,
      winningIndex,
      luckPush: spentLuckPush,
      paid,
      delta,
      levelUps,
      newRelics,
      statusAfter: nextState.status,
      endReason: nextState.endReason,
      notes,
      scheduledChains,
      resolvedChains,
      resolvedStoryGoals,
      metadata,
    };

    return { ok: true, state: nextState, event };
  }

  static cashOut(state: GameState): ResolveResult {
    if (state.status !== "running") {
      return { ok: false, error: "Run already ended." };
    }
    if (state.combat) {
      return { ok: false, error: "Finish the current combat encounter first." };
    }

    const nextState = cloneState(state);
    const bonus = Math.floor(nextState.floor * 4 + nextState.level * 6);
    nextState.gold += bonus;
    nextState.status = "won";
    nextState.ending = resolveEnding(nextState, "cash_out", { cashOutBonus: bonus });
    nextState.endReason = nextState.ending.epilogue;
    nextState.routeChoices = [];
    nextState.score = computeScore(nextState);

    return {
      ok: true,
      state: nextState,
      event: {
        eventKind: "system",
        locationId: "cash_out",
        locationName: "Safe Exit",
        actionId: "cash_out",
        actionName: "Cash Out",
        outcomeId: "cash_out",
        outcomeLabel: "Cashed Out",
        outcomeTone: "good",
        narrative: nextState.endReason,
        wheelSegments: [],
        winningIndex: 0,
        luckPush: 0,
        paid: {},
        delta: {
          gold: bonus,
          hp: 0,
          luck: 0,
          xp: 0,
          corruption: 0,
          ward: 0,
          floors: 0,
          attributes: {},
        },
        levelUps: 0,
        newRelics: [],
        statusAfter: nextState.status,
        endReason: nextState.endReason,
        notes: [
          `Cash-out beat: banked +${bonus} gold.`,
          `Ending beat: ${nextState.ending.title}.`,
        ],
        scheduledChains: [],
        resolvedChains: [],
        resolvedStoryGoals: [],
        metadata: mergeEncounterMetadata(),
      },
    };
  }
}
