const test = require("node:test");
const assert = require("node:assert/strict");

const { GameEngine } = require("../.test-dist/src/GameEngine.js");
const {
  scheduleChainsFromOutcome,
} = require("../.test-dist/src/engine/chains.js");
const {
  applyOutcomeStoryImpact,
  resolveEnding,
} = require("../.test-dist/src/engine/story.js");
const { applyOutcome, evaluateRunState } = require("../.test-dist/src/engine/state.js");

function pickDeterministicAction(state) {
  const locationId = state.currentLocationId;
  const action = GameEngine.getActionsForLocation(state, locationId).find(
    (candidate) => candidate.available,
  );

  assert.ok(action, `expected at least one available action at ${locationId}`);
  return { locationId, actionId: action.id };
}

test("createInitialState is deterministic for seed + bonuses", () => {
  const seed = 1337;
  const bonuses = {
    freeLevels: 2,
    bonusGold: 30,
    bonusLuck: 20,
    bonusWard: 4,
  };

  const stateA = GameEngine.createInitialState(seed, bonuses);
  const stateB = GameEngine.createInitialState(seed, bonuses);

  assert.deepStrictEqual(stateA, stateB);
  assert.equal(stateA.level, 3);
  assert.equal(stateA.gold, 65);
  assert.equal(stateA.luck, 12);
  assert.equal(stateA.effects.ward, 4);
  assert.equal(stateA.xpToLevel, 44);
  assert.equal(stateA.currentLocationId, "camp");
  assert.deepStrictEqual(stateA.visitedLocationIds, ["camp"]);
  assert.equal(stateA.routeChoices.length, 3);
});

test("resolveTravel is deterministic for the same seed and destination", () => {
  const seed = 4512;
  const stateA = GameEngine.createInitialState(seed);
  const destinationId = stateA.routeChoices[0];

  const resultA = GameEngine.resolveTravel(stateA, destinationId);
  assert.equal(resultA.ok, true, resultA.ok ? undefined : resultA.error);

  const stateB = GameEngine.createInitialState(seed);
  const resultB = GameEngine.resolveTravel(stateB, destinationId);
  assert.equal(resultB.ok, true, resultB.ok ? undefined : resultB.error);

  assert.deepStrictEqual(resultA, resultB);
  assert.ok(
    resultA.event.notes.some((line) => line.startsWith("Travel beat: ")),
    "expected travel summary note",
  );
  assert.ok(
    resultA.event.notes.some((line) => line.startsWith("Route note: ")),
    "expected route detail note",
  );
});

test("resolveTravel advances the run to the selected location without ending the encounter flow", () => {
  const state = GameEngine.createInitialState(6042);
  const destinationId = state.routeChoices[0];
  const originId = state.currentLocationId;

  const result = GameEngine.resolveTravel(state, destinationId);
  assert.equal(result.ok, true, result.ok ? undefined : result.error);
  if (!result.ok) {
    return;
  }

  assert.equal(result.event.eventKind, "travel");
  assert.equal(result.state.currentLocationId, destinationId);
  assert.equal(result.state.currentLocationId === originId, false);
  assert.ok(result.state.visitedLocationIds.includes(originId));
  assert.ok(result.state.visitedLocationIds.includes(destinationId));
  assert.equal(result.state.routeChoices.length, result.state.status === "running" ? 3 : 0);
  assert.equal(result.event.actionId, "travel");
});

test("resolveAction is deterministic for same seed and action path", () => {
  const seed = 94721;
  const stateA = GameEngine.createInitialState(seed);
  const { locationId, actionId } = pickDeterministicAction(stateA);

  const resultA = GameEngine.resolveAction(stateA, locationId, actionId);
  assert.equal(resultA.ok, true, resultA.ok ? undefined : resultA.error);

  const stateB = GameEngine.createInitialState(seed);
  const resultB = GameEngine.resolveAction(stateB, locationId, actionId);
  assert.equal(resultB.ok, true, resultB.ok ? undefined : resultB.error);

  assert.deepStrictEqual(resultA, resultB);
  assert.ok(
    resultA.event.notes.some((line) => line.startsWith("Action beat: ")),
    "expected action summary note",
  );
});

test("resolveAction keeps encounter metadata alive", () => {
  const state = GameEngine.createInitialState(2021);
  const result = GameEngine.resolveAction(state, "camp", "scout_council");
  assert.equal(result.ok, true, result.ok ? undefined : result.error);
  if (!result.ok) {
    return;
  }
  assert.equal(result.event.metadata.npcId, "npc_vale_graze");
  assert.ok(Array.isArray(result.event.metadata.plotTags));
  assert.ok(result.event.metadata.plotTags.includes("fortune"));
  assert.ok(result.event.metadata.plotTags.includes("recon"));
});

test("resolveAction resolves in place and advances the run state", () => {
  const state = GameEngine.createInitialState(13331);
  const originLocationId = state.currentLocationId;
  const { actionId } = pickDeterministicAction(state);

  const result = GameEngine.resolveAction(state, originLocationId, actionId);
  assert.equal(result.ok, true, result.ok ? undefined : result.error);
  if (!result.ok) {
    return;
  }

  assert.equal(result.event.eventKind, "action");
  assert.equal(result.state.currentLocationId, originLocationId);
  assert.equal(result.state.turn, state.turn + 1);
  assert.ok(result.state.floor >= state.floor + 1);
  assert.ok(result.event.wheelSegments.length > 0);
  assert.ok(result.event.notes[0].startsWith("Action beat: "));
  assert.equal(result.state.routeChoices.length, result.state.status === "running" ? 3 : 0);
});

test("resolveAction rejects unavailable location", () => {
  const state = GameEngine.createInitialState(77);
  const result = GameEngine.resolveAction(state, "not_a_real_location", "any_action");

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error, "Location is not currently available.");
  }
});

test("cashOut applies expected safe-exit gold bonus and ends run", () => {
  const state = GameEngine.createInitialState(99);
  state.floor = 5;
  state.level = 3;
  state.gold = 50;

  const result = GameEngine.cashOut(state);
  assert.equal(result.ok, true, result.ok ? undefined : result.error);
  if (!result.ok) {
    return;
  }

  const expectedBonus = Math.floor(5 * 4 + 3 * 6);
  assert.equal(result.state.status, "won");
  assert.equal(result.state.gold, 50 + expectedBonus);
  assert.equal(result.event.delta.gold, expectedBonus);
  assert.deepStrictEqual(result.event.notes, [
    `Cash-out beat: banked +${expectedBonus} gold.`,
    `Ending beat: ${result.state.ending.title}.`,
  ]);
});

test("ended runs reject further travel and action resolution", () => {
  const state = GameEngine.createInitialState(42);
  const cashOut = GameEngine.cashOut(state);
  assert.equal(cashOut.ok, true, cashOut.ok ? undefined : cashOut.error);
  if (!cashOut.ok) {
    return;
  }

  const travelResult = GameEngine.resolveTravel(cashOut.state, cashOut.state.routeChoices[0] ?? "camp");
  assert.equal(travelResult.ok, false);
  if (!travelResult.ok) {
    assert.equal(travelResult.error, "Run already ended. Start a new run.");
  }

  const actionResult = GameEngine.resolveAction(cashOut.state, "camp", "scout_council");
  assert.equal(actionResult.ok, false);
  if (!actionResult.ok) {
    assert.equal(actionResult.error, "Run already ended. Start a new run.");
  }
});

test("relic and mitigation effects are applied consistently", () => {
  const state = GameEngine.createInitialState(2024);
  state.hp = 50;
  state.effects.ward = 2;
  state.relics.push("loaded_dice", "guardian_coin", "thorn_sigil");

  const outcome = {
    id: "test_relic_outcome",
    label: "Test Relic Outcome",
    weight: 1,
    tone: "mixed",
    narrative: "Test outcome for deterministic relic behavior.",
    effects: {
      gold: 10,
      hp: -10,
    },
  };

  const { delta } = applyOutcome(state, outcome);

  assert.equal(delta.gold, 13);
  assert.equal(delta.hp, -4);
  assert.equal(delta.xp, 2);
  assert.equal(state.hp, 46);
  assert.equal(state.effects.ward, 0);
});

test("growth doctrine keeps level growth deterministic and build-shaped", () => {
  function prepareState(doctrineId) {
    const baseState = GameEngine.createInitialState(7331);
    const state = GameEngine.setGrowthDoctrine(baseState, doctrineId);
    state.xp = state.xpToLevel - 1;
    return state;
  }

  const resultA = GameEngine.resolveAction(prepareState("broker"), "camp", "scout_council");
  const resultB = GameEngine.resolveAction(prepareState("broker"), "camp", "scout_council");
  const resultC = GameEngine.resolveAction(prepareState("bruiser"), "camp", "scout_council");

  assert.equal(resultA.ok, true, resultA.ok ? undefined : resultA.error);
  assert.equal(resultB.ok, true, resultB.ok ? undefined : resultB.error);
  assert.equal(resultC.ok, true, resultC.ok ? undefined : resultC.error);
  if (!resultA.ok || !resultB.ok || !resultC.ok) {
    return;
  }

  assert.deepStrictEqual(resultA, resultB);
  assert.equal(resultA.event.levelUps > 0, true);
  assert.notDeepStrictEqual(resultA.event.delta.attributes, resultC.event.delta.attributes);
});

test("seeded mutator roll is stable for the same run seed", () => {
  const stateA = GameEngine.createInitialState(1441);
  const stateB = GameEngine.createInitialState(1441);

  assert.deepStrictEqual(stateA.activeMutatorIds, stateB.activeMutatorIds);
  assert.deepStrictEqual(GameEngine.getRunMutators(stateA), GameEngine.getRunMutators(stateB));
});

test("omen credit discounts the first luck push without changing the odds selection path", () => {
  const state = GameEngine.createInitialState(2468, { freeLuckPushCredits: 1 });
  const result = GameEngine.resolveAction(state, "camp", "scout_council", { luckPush: 1 });

  assert.equal(result.ok, true, result.ok ? undefined : result.error);
  if (!result.ok) {
    return;
  }

  assert.equal(result.event.luckPush, 0);
  assert.equal(result.state.meta.freeLuckPushCredits, 0);
  assert.ok(result.event.notes.some((line) => line.includes("Omen credit")));
});

test("active relic synergies are derived from carried relic tags", () => {
  const state = GameEngine.createInitialState(4040);
  state.relics.push("loaded_dice", "guardian_coin", "void_pocket");

  const synergies = GameEngine.getActiveRelicSynergies(state);

  assert.ok(synergies.some((synergy) => synergy.id === "fortune_2"));
  assert.ok(synergies.some((synergy) => synergy.id === "fortune_3"));
});

test("evaluateRunState marks vault clear and grants vault bonus", () => {
  const state = GameEngine.createInitialState(8080);
  state.floor = 15;
  state.gold = 0;

  evaluateRunState(state);

  assert.equal(state.status, "won");
  assert.match(state.endReason, /Grand Vault/);
  assert.equal(state.gold, 80);
});

test("chain scheduling is deterministic for same rng state", () => {
  const sourceOutcomeId = "fan_frenzy";

  const stateA = GameEngine.createInitialState(314159);
  stateA.turn = 4;
  const scheduledA = scheduleChainsFromOutcome(stateA, sourceOutcomeId);
  const pendingA = structuredClone(stateA.pendingChainEvents);

  const stateB = GameEngine.createInitialState(314159);
  stateB.turn = 4;
  const scheduledB = scheduleChainsFromOutcome(stateB, sourceOutcomeId);
  const pendingB = structuredClone(stateB.pendingChainEvents);

  assert.deepStrictEqual(scheduledA, scheduledB);
  assert.deepStrictEqual(pendingA, pendingB);
});

test("resolveAction includes resolved chain events when due", () => {
  const state = GameEngine.createInitialState(5150);
  state.chainSequence = 1;
  state.pendingChainEvents.push({
    id: "chain_1",
    triggerId: "crowd_aftermath",
    sourceOutcomeId: "fan_frenzy",
    outcomeId: "crowd_gift",
    dueTurn: 1,
  });

  const { locationId, actionId } = pickDeterministicAction(state);
  const result = GameEngine.resolveAction(state, locationId, actionId);
  assert.equal(result.ok, true, result.ok ? undefined : result.error);
  if (!result.ok) {
    return;
  }

  assert.ok(
    result.event.resolvedChains.some((chain) => chain.id === "chain_1"),
    "expected due chain resolution in event payload",
  );
  assert.ok(
    result.state.pendingChainEvents.every((chain) => chain.id !== "chain_1"),
    "expected resolved chain to be removed from pending queue",
  );
  assert.ok(
    result.event.notes.some((line) => line === "Chain note: 1 delayed consequence resolved."),
    "expected resolved chain note in event payload",
  );
});

test("beginCombat opens a deterministic tactical encounter for hostile actions", () => {
  const state = GameEngine.createInitialState(3030);
  state.currentLocationId = "dungeon";
  state.attributes.intelligence = 12;

  const result = GameEngine.beginCombat(state, "dungeon", "crystal_subterfuge");
  assert.equal(result.ok, true, result.ok ? undefined : result.error);
  if (!result.ok) {
    return;
  }

  assert.equal(result.state.combat?.active, true);
  assert.equal(result.state.combat?.enemyId, "enemy_abyssal_crystal");
  assert.equal(result.state.combat?.actionId, "crystal_subterfuge");
  assert.equal(result.state.combat?.paid.hp, 6);
  assert.equal(result.choices.length, 4);
  assert.ok(result.choices.every((choice) => choice.wheelSegments.length > 0));
});

test("combat rounds resolve deterministically for the same seed and tactical choice", () => {
  function prepareCombatState() {
    const state = GameEngine.createInitialState(9090);
    state.currentLocationId = "dungeon";
    state.attributes.intelligence = 12;
    const started = GameEngine.beginCombat(state, "dungeon", "crystal_subterfuge");
    assert.equal(started.ok, true, started.ok ? undefined : started.error);
    return started.state;
  }

  const resultA = GameEngine.resolveCombatChoice(prepareCombatState(), "channel", {
    luckPush: 1,
  });
  const resultB = GameEngine.resolveCombatChoice(prepareCombatState(), "channel", {
    luckPush: 1,
  });

  assert.deepStrictEqual(resultA, resultB);
  assert.equal(resultA.ok, true, resultA.ok ? undefined : resultA.error);
  if (!resultA.ok) {
    return;
  }

  assert.equal(resultA.round.choiceId, "channel");
});

test("story impact updates thematic threads from outcomes", () => {
  const state = GameEngine.createInitialState(8118);

  applyOutcomeStoryImpact(state, {
    outcomeId: "fan_frenzy",
    tone: "jackpot",
    delta: {
      gold: 44,
      hp: 0,
      luck: 0,
      xp: 0,
      corruption: 0,
      ward: 0,
      floors: 0,
      attributes: {},
    },
    newRelics: 1,
    source: "action",
  });

  assert.ok(state.storyThreads.fame > 0);
  assert.ok(state.storyThreads.fortune > 0);
  assert.ok(state.storyThreads.arcana > 0);
});

test("story goals surface from pressure and disappear after being claimed", () => {
  const state = GameEngine.createInitialState(8181);
  state.storyThreads.fortune = 8;

  const activeGoals = GameEngine.getStoryGoals(state);
  assert.ok(activeGoals.some((goal) => goal.id === "goal_thread_fortune"));

  state.claimedStoryGoalIds.push("goal_thread_fortune");
  const hiddenGoals = GameEngine.getStoryGoals(state);
  assert.equal(hiddenGoals.some((goal) => goal.id === "goal_thread_fortune"), false);
});

test("resolveEnding picks crowd-legend vault ending when fame dominates", () => {
  const state = GameEngine.createInitialState(9191);
  state.storyThreads.fame = 16;

  const ending = resolveEnding(state, "vault", { vaultGold: 80 });
  assert.equal(ending.id, "arena_constellation");
});

test("evaluateRunState can fail the run via debt collapse", () => {
  const state = GameEngine.createInitialState(2026);
  state.turn = 8;
  state.gold = 0;
  state.storyThreads.debt = 13;

  evaluateRunState(state);

  assert.equal(state.status, "lost");
  assert.equal(state.ending?.id, "seized_by_house");
});
