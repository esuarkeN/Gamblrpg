import { ENEMIES_BY_ID, HELPERS } from "../content";
import type {
  ActionDef,
  CombatChoice,
  CombatChoiceId,
  CombatHelperDef,
  CombatHelperState,
  CombatLedger,
  CombatRoundEvent,
  CombatRoundResult,
  CombatState,
  GameState,
  OutcomeDef,
  OutcomeEffects,
} from "../types";
import { buildWheelSegments, chooseWeightedIndex, createLuckPushBias } from "./outcomes";
import { nextRandom } from "./rng";
import { applyOutcome, cloneState, mergeAttributeDelta } from "./state";

type Resolution = "continue" | "victory" | "defeat" | "timeout";

interface Payload {
  hit: number;
  risk: number;
  guard: number;
  enemyGuard: number;
  focus: number;
  expose: number;
  spendFocus: number;
  spendExpose: number;
  helper: number;
}

interface Profile {
  outcome: OutcomeDef;
  payload: Payload;
}

interface CombatRoundEngineSuccess {
  ok: true;
  state: GameState;
  combat: CombatState;
  round: CombatRoundEvent;
  resolution: Resolution;
}

export type CombatRoundEngineResult = Extract<CombatRoundResult, { ok: false }> | CombatRoundEngineSuccess;

const CHOICES: Record<CombatChoiceId, { name: string; description: string; riskLabel: string; helperHint: string }> = {
  pressure: {
    name: "Pressure",
    description: "Push damage now and cash stored openings.",
    riskLabel: "High swing",
    helperHint: "Best burst when focus or exposure is already stacked.",
  },
  guard: {
    name: "Guard",
    description: "Soak the exchange and keep the wheel from turning against you.",
    riskLabel: "Low swing",
    helperHint: "Safest line and a stable place for support helpers.",
  },
  feint: {
    name: "Feint",
    description: "Bait a bad reaction and open the enemy up for later.",
    riskLabel: "Setup swing",
    helperHint: "Strongest helper odds and best at exposing the enemy.",
  },
  channel: {
    name: "Channel",
    description: "Bank focus, ward, and arcane leverage for later bursts.",
    riskLabel: "Arcane swing",
    helperHint: "Good helper odds and the cleanest way to build focus.",
  },
};

function ledger(): CombatLedger {
  return { gold: 0, hp: 0, luck: 0, xp: 0, corruption: 0, ward: 0, floors: 0, attributes: {} };
}

function mergeLedger(target: CombatLedger, incoming: CombatLedger): void {
  target.gold += incoming.gold;
  target.hp += incoming.hp;
  target.luck += incoming.luck;
  target.xp += incoming.xp;
  target.corruption += incoming.corruption;
  target.ward += incoming.ward;
  target.floors += incoming.floors;
  mergeAttributeDelta(target.attributes, incoming.attributes);
}

function effectOutcome(id: string, label: string, tone: OutcomeDef["tone"], narrative: string, effects: OutcomeEffects): OutcomeDef {
  return { id, label, weight: 1, tone, narrative, effects };
}

function enemyHp(hpTier: CombatState["hpTier"], encounterTier: CombatState["encounterTier"], level: number): number {
  const base = hpTier === "scout" ? 24 : hpTier === "renegade" ? 34 : hpTier === "champion" ? 48 : 62;
  const tier = encounterTier === "low" ? 0 : encounterTier === "mid" ? 6 : encounterTier === "high" ? 12 : 18;
  return base + tier + Math.max(0, level - 1) * 2;
}

function enemyAttack(combat: CombatState): number {
  const hp = combat.hpTier === "scout" ? 5 : combat.hpTier === "renegade" ? 7 : combat.hpTier === "champion" ? 10 : 13;
  const tier = combat.encounterTier === "low" ? 0 : combat.encounterTier === "mid" ? 1 : combat.encounterTier === "high" ? 3 : 5;
  return hp + tier;
}

function build(id: string, label: string, tone: OutcomeDef["tone"], effects: OutcomeEffects, payload: Payload, weightScaling: OutcomeDef["weightScaling"], narrative: string): Profile {
  return {
    outcome: { id, label, weight: tone === "jackpot" ? 12 : tone === "good" ? 24 : tone === "mixed" ? 24 : tone === "bad" ? 18 : 10, tone, narrative, effects, weightScaling },
    payload,
  };
}

function getEffectiveLuckPushCost(state: GameState, requestedLuckPush: number): number {
  return Math.max(0, requestedLuckPush - state.meta.freeLuckPushCredits);
}

function spendLuckPush(
  state: GameState,
  combat: CombatState,
  requestedLuckPush: number,
  notes: string[],
): number {
  const discounted = Math.min(requestedLuckPush, state.meta.freeLuckPushCredits);
  const finalCost = Math.max(0, requestedLuckPush - discounted);

  if (discounted > 0) {
    state.meta.freeLuckPushCredits -= discounted;
    notes.push(`Omen credit: absorbed ${discounted} luck from this combat push.`);
  }
  if (finalCost > 0) {
    state.luck -= finalCost;
    combat.paid.luck = (combat.paid.luck ?? 0) + finalCost;
    combat.luckPushTotal += finalCost;
  }

  return finalCost;
}

function profiles(choiceId: CombatChoiceId): Profile[] {
  if (choiceId === "pressure") {
    return [
      build("pressure_break", "Break Point", "jackpot", { luck: 1, xp: 3 }, { hit: 14, risk: 1, guard: 1, enemyGuard: -4, focus: 0, expose: 0, spendFocus: 6, spendExpose: 8, helper: 0.08 }, { strength: 0.45, dexterity: 0.3, critChance: 0.05, critDamage: 0.02 }, "You catch the rhythm clean and break the exchange."),
      build("pressure_drive", "Drive the Pot", "good", { xp: 2 }, { hit: 10, risk: 3, guard: 0, enemyGuard: -2, focus: 0, expose: 0, spendFocus: 5, spendExpose: 6, helper: 0.08 }, { strength: 0.4, dexterity: 0.25, resolve: 0.15 }, "You keep the pressure on and force bad cover."),
      build("pressure_trade", "Hard Trade", "mixed", {}, { hit: 8, risk: 6, guard: 0, enemyGuard: -1, focus: 0, expose: 0, spendFocus: 4, spendExpose: 5, helper: 0.06 }, { strength: 0.3, resolve: 0.15 }, "You land a shot, but the enemy lands one too."),
      build("pressure_punished", "Punished Bet", "bad", { luck: -1, corruption: 1 }, { hit: 3, risk: 10, guard: -1, enemyGuard: 2, focus: -1, expose: 0, spendFocus: 2, spendExpose: 0, helper: 0.03 }, { resolve: 0.08, armor: 0.02 }, "The enemy reads your all-in and taxes you for it."),
    ];
  }
  if (choiceId === "guard") {
    return [
      build("guard_lock", "Lock the Wheel", "jackpot", { ward: 4, xp: 2 }, { hit: 7, risk: 0, guard: 10, enemyGuard: -2, focus: 1, expose: 0, spendFocus: 2, spendExpose: 2, helper: 0.1 }, { constitution: 0.3, resolve: 0.25, armor: 0.05, spellShield: 0.05 }, "You jam the tempo and counter off a perfect brace."),
      build("guard_hold", "Hold the Line", "good", { ward: 2, xp: 1 }, { hit: 4, risk: 1, guard: 8, enemyGuard: -1, focus: 1, expose: 0, spendFocus: 1, spendExpose: 1, helper: 0.1 }, { constitution: 0.3, resolve: 0.25, armor: 0.04 }, "You catch the worst of the hit and answer with control."),
      build("guard_stall", "Stall the House", "mixed", { ward: 1 }, { hit: 2, risk: 3, guard: 6, enemyGuard: 0, focus: 1, expose: 0, spendFocus: 0, spendExpose: 1, helper: 0.08 }, { constitution: 0.2, resolve: 0.15, spellShield: 0.03 }, "You buy time and keep the wager from snowballing."),
      build("guard_shatter", "Shattered Brace", "bad", { luck: -1 }, { hit: 0, risk: 8, guard: 2, enemyGuard: 2, focus: -1, expose: 0, spendFocus: 0, spendExpose: 0, helper: 0.04 }, { resolve: 0.05, armor: 0.01 }, "The brace buckles and you still pay to stay upright."),
    ];
  }
  if (choiceId === "feint") {
    return [
      build("feint_read", "Perfect Read", "jackpot", { luck: 1, xp: 3 }, { hit: 10, risk: 0, guard: 1, enemyGuard: -4, focus: 1, expose: 8, spendFocus: 2, spendExpose: 0, helper: 0.18 }, { dexterity: 0.25, perception: 0.35, stealth: 0.25, charisma: 0.15 }, "You bait the lunge and leave the enemy fully exposed."),
      build("feint_cutaway", "Cutaway", "good", { xp: 2 }, { hit: 7, risk: 2, guard: 0, enemyGuard: -3, focus: 1, expose: 5, spendFocus: 1, spendExpose: 0, helper: 0.16 }, { dexterity: 0.2, perception: 0.25, stealth: 0.2 }, "The fake lands and the enemy moves wrong."),
      build("feint_glance", "Glancing Fake", "mixed", {}, { hit: 5, risk: 4, guard: 0, enemyGuard: -1, focus: 0, expose: 3, spendFocus: 1, spendExpose: 0, helper: 0.12 }, { dexterity: 0.15, perception: 0.18, stealth: 0.15 }, "You get part of the read and part of the bruising."),
      build("feint_snared", "Snared Tell", "bad", { luck: -1, corruption: 1 }, { hit: 1, risk: 9, guard: -1, enemyGuard: 2, focus: -1, expose: 0, spendFocus: 0, spendExpose: 0, helper: 0.05 }, { perception: 0.05, resolve: 0.05 }, "The enemy reads your misdirection first."),
    ];
  }
  return [
    build("channel_surge", "Loaded Surge", "jackpot", { ward: 4, luck: 1, xp: 3 }, { hit: 11, risk: 1, guard: 1, enemyGuard: -2, focus: 5, expose: 1, spendFocus: 2, spendExpose: 2, helper: 0.16 }, { intelligence: 0.25, wisdom: 0.25, spellDamage: 0.05, resolve: 0.15 }, "The charge catches in your favor and floods the duel."),
    build("channel_weave", "Safe Weave", "good", { ward: 3, xp: 2 }, { hit: 6, risk: 2, guard: 1, enemyGuard: -1, focus: 6, expose: 1, spendFocus: 1, spendExpose: 1, helper: 0.14 }, { intelligence: 0.2, wisdom: 0.2, spellShield: 0.04, resolve: 0.12 }, "You keep the weave tidy and bank real pressure."),
    build("channel_bank", "Bank the Charge", "mixed", { ward: 2, xp: 1 }, { hit: 3, risk: 4, guard: 0, enemyGuard: 0, focus: 7, expose: 0, spendFocus: 0, spendExpose: 0, helper: 0.12 }, { intelligence: 0.15, wisdom: 0.18, spellShield: 0.03 }, "You mostly build future leverage."),
    build("channel_backlash", "Backlash Arc", "bad", { luck: -1, corruption: 1 }, { hit: 0, risk: 9, guard: -1, enemyGuard: 2, focus: 2, expose: 0, spendFocus: 0, spendExpose: 0, helper: 0.05 }, { resolve: 0.05, spellShield: 0.02 }, "The charge bites back as the enemy steps through it."),
  ];
}

function strikeRating(state: GameState, choiceId: CombatChoiceId): number {
  if (choiceId === "pressure") return state.attributes.strength * 0.45 + state.attributes.dexterity * 0.25 + state.attributes.critChance * 0.05 + state.attributes.critDamage * 0.02;
  if (choiceId === "guard") return state.attributes.constitution * 0.18 + state.attributes.resolve * 0.18 + state.attributes.armor * 0.03;
  if (choiceId === "feint") return state.attributes.dexterity * 0.2 + state.attributes.perception * 0.28 + state.attributes.stealth * 0.22 + state.attributes.charisma * 0.12;
  return state.attributes.intelligence * 0.18 + state.attributes.wisdom * 0.2 + state.attributes.spellDamage * 0.04 + state.attributes.resolve * 0.1;
}

function defenseRating(state: GameState, choiceId: CombatChoiceId): number {
  const base = state.attributes.constitution * 0.16 + state.attributes.resolve * 0.18 + state.attributes.armor * 0.03 + state.attributes.evasion * 0.03 + state.attributes.spellShield * 0.03;
  return choiceId === "guard" ? base + 3 : choiceId === "feint" ? base + 1 : base;
}

function pickHelper(state: GameState, combat: CombatState, choiceId: CombatChoiceId, chance: number): CombatHelperDef | null {
  if (combat.activeHelper) return null;
  const scaled = Math.max(0.03, Math.min(0.45, chance + Math.max(0, state.luck - 2) * 0.015 + Math.max(0, state.attributes.charisma - 10) * 0.004));
  if (nextRandom(state) > scaled) return null;
  const weighted = HELPERS.map((helper) => ({ helper, weight: helper.weight + (helper.preferredChoices?.includes(choiceId) ? 8 : 0) + (helper.enemyTags?.includes(combat.enemyId) ? 10 : 0) }));
  const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = nextRandom(state) * total;
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) return entry.helper;
  }
  return weighted[weighted.length - 1]?.helper ?? null;
}

function helperState(helper: CombatHelperDef): CombatHelperState {
  return {
    helperId: helper.id,
    helperName: helper.name,
    helperTitle: helper.title,
    description: helper.description,
    roundsRemaining: 2,
    strikeBonus: helper.effects.strike ?? 0,
    blockBonus: helper.effects.block ?? 0,
    wardBonus: helper.effects.ward ?? 0,
    luckBonus: helper.effects.luck ?? 0,
    focusBonus: helper.effects.focus ?? 0,
  };
}

function applyHelper(state: GameState, combat: CombatState, helper: CombatHelperState, notes: string[], roundLedger: CombatLedger): number {
  combat.playerGuard += helper.blockBonus;
  combat.focus += helper.focusBonus;
  if (helper.wardBonus || helper.luckBonus) {
    const { delta } = applyOutcome(state, effectOutcome(`support_${helper.helperId}`, helper.helperName, "good", helper.description, { ward: helper.wardBonus || undefined, luck: helper.luckBonus || undefined }));
    mergeLedger(roundLedger, { ...delta, attributes: { ...delta.attributes } });
  }
  notes.push(`Helper beat: ${helper.helperName} backs your line for this exchange.`);
  return helper.strikeBonus;
}

export function isCombatAction(action: ActionDef): boolean {
  return Boolean(action.metadata?.enemyId);
}

export function createCombatState(state: GameState, locationId: string, locationName: string, action: ActionDef, paid: ActionDef["cost"]): CombatState {
  const enemyId = action.metadata?.enemyId ?? "enemy_unknown";
  const enemy = ENEMIES_BY_ID[enemyId];
  const hpTier = action.metadata?.hpTier ?? enemy?.hpTier ?? "renegade";
  const encounterTier = action.metadata?.encounterTier ?? "mid";
  const maxHp = enemyHp(hpTier, encounterTier, state.level);
  return {
    active: true,
    locationId,
    locationName,
    actionId: action.id,
    actionName: action.name,
    enemyId,
    enemyName: enemy?.name ?? "Unknown Foe",
    enemyRole: enemy?.role ?? "Hostile challenger",
    enemyThreat: enemy?.threat ?? "Bad odds wrapped in steel",
    encounterTier,
    hpTier,
    openingNarrative: enemy?.flavor ?? `${action.name} turns into a live wager against a waiting enemy.`,
    round: 1,
    maxRounds: encounterTier === "boss" ? 6 : hpTier === "nightmare" || encounterTier === "high" ? 5 : 4,
    levelAtStart: state.level,
    enemyHp: maxHp,
    enemyMaxHp: maxHp,
    playerGuard: Math.max(0, Math.floor((state.attributes.constitution + state.attributes.resolve - 18) / 5)),
    enemyGuard: hpTier === "scout" ? 1 : hpTier === "renegade" ? 3 : hpTier === "champion" ? 5 : 7,
    focus: 0,
    exposed: 0,
    paid: { ...paid },
    luckPushTotal: 0,
    accumulatedDelta: ledger(),
    notes: [`Combat beat: ${action.name} becomes a live encounter with ${enemy?.name ?? "an enemy"}.`, enemy?.flavor ?? "The room turns hostile before the wheel can settle."],
    activeHelper: null,
    helperIdsSeen: [],
    history: [],
  };
}

export function buildCombatChoices(state: GameState, luckPush = 0): CombatChoice[] {
  if (!state.combat) return [];
  const toneBias = createLuckPushBias(Math.max(0, Math.min(3, Math.floor(luckPush))));
  const effectiveCost = getEffectiveLuckPushCost(
    state,
    Math.max(0, Math.min(3, Math.floor(luckPush))),
  );
  return (Object.keys(CHOICES) as CombatChoiceId[]).map((choiceId) => ({
    id: choiceId,
    name: CHOICES[choiceId].name,
    description: CHOICES[choiceId].description,
    riskLabel: CHOICES[choiceId].riskLabel,
    available: state.luck >= effectiveCost,
    blockedReason:
      state.luck >= effectiveCost
        ? null
        : `Need ${effectiveCost} luck for this combat push.`,
    wheelSegments: buildWheelSegments(profiles(choiceId).map((profile) => profile.outcome), state, toneBias),
    helperHint: state.combat?.activeHelper ? `${state.combat.activeHelper.helperName} is active for ${state.combat.activeHelper.roundsRemaining} more round${state.combat.activeHelper.roundsRemaining === 1 ? "" : "s"}.` : CHOICES[choiceId].helperHint,
  }));
}

export function resolveCombatRound(state: GameState, choiceId: CombatChoiceId, luckPush = 0): CombatRoundEngineResult {
  if (state.status !== "running") return { ok: false, error: "Run already ended. Start a new run." };
  if (!state.combat) return { ok: false, error: "No combat encounter is active." };
  const push = Math.max(0, Math.min(3, Math.floor(luckPush)));
  const effectiveCost = getEffectiveLuckPushCost(state, push);
  if (state.luck < effectiveCost) {
    return { ok: false, error: `Need ${effectiveCost} luck for this combat push.` };
  }

  const nextState = cloneState(state);
  const combat = nextState.combat;
  if (!combat) return { ok: false, error: "No combat encounter is active." };

  const startGuard = combat.playerGuard;
  const startEnemyGuard = combat.enemyGuard;
  const startFocus = combat.focus;
  const startExpose = combat.exposed;
  const roundNo = combat.round;
  const roundLedger = ledger();
  const notes: string[] = [];

  if (push > 0) {
    const spentPush = spendLuckPush(nextState, combat, push, notes);
    notes.push(`Luck push spent: ${spentPush}. The round tilts toward cleaner rolls.`);
  }

  let helperId: string | null = combat.activeHelper?.helperId ?? null;
  let helperName: string | null = combat.activeHelper?.helperName ?? null;
  let helperStrike = 0;
  if (combat.activeHelper) helperStrike += applyHelper(nextState, combat, combat.activeHelper, notes, roundLedger);

  const pool = profiles(choiceId);
  const profile = pool[chooseWeightedIndex(nextState, pool.map((entry) => entry.outcome), createLuckPushBias(push))];
  const rolledHelper = pickHelper(nextState, combat, choiceId, profile.payload.helper);
  if (rolledHelper) {
    combat.activeHelper = helperState(rolledHelper);
    helperId = combat.activeHelper.helperId;
    helperName = combat.activeHelper.helperName;
    if (!combat.helperIdsSeen.includes(helperId)) combat.helperIdsSeen.push(helperId);
    notes.push(`Helper roll: ${helperName} joins the fight.`);
    helperStrike += applyHelper(nextState, combat, combat.activeHelper, notes, roundLedger);
  }

  const focusSpend = Math.min(combat.focus, profile.payload.spendFocus);
  const exposeSpend = Math.min(combat.exposed, profile.payload.spendExpose);
  const enemyDamage = Math.max(0, Math.round(profile.payload.hit + strikeRating(nextState, choiceId) + helperStrike + focusSpend * (choiceId === "channel" ? 0.45 : 0.75) + exposeSpend * (choiceId === "feint" ? 0.5 : 0.8)) - Math.floor(combat.enemyGuard * 0.6));
  const incoming = Math.max(0, Math.round(enemyAttack(combat) + profile.payload.risk + Math.max(0, roundNo - 1) - defenseRating(nextState, choiceId)));
  const hpLoss = Math.max(0, incoming - combat.playerGuard);
  const consumedGuard = Math.min(combat.playerGuard, incoming);

  const { delta } = applyOutcome(nextState, effectOutcome(`combat_${choiceId}_${profile.outcome.id}`, profile.outcome.label, profile.outcome.tone, profile.outcome.narrative, { ...profile.outcome.effects, hp: (profile.outcome.effects.hp ?? 0) - hpLoss }));
  mergeLedger(roundLedger, { ...delta, attributes: { ...delta.attributes } });

  combat.enemyHp = Math.max(0, combat.enemyHp - enemyDamage);
  combat.playerGuard = Math.max(0, combat.playerGuard - consumedGuard + profile.payload.guard - 1);
  combat.enemyGuard = Math.max(0, combat.enemyGuard + profile.payload.enemyGuard - Math.floor(enemyDamage / 8) - 1);
  combat.focus = Math.max(0, combat.focus - focusSpend + profile.payload.focus);
  combat.exposed = Math.max(0, combat.exposed - exposeSpend + profile.payload.expose);
  mergeLedger(combat.accumulatedDelta, roundLedger);

  if (combat.activeHelper) {
    combat.activeHelper.roundsRemaining -= 1;
    if (combat.activeHelper.roundsRemaining <= 0) {
      notes.push(`Helper beat: ${combat.activeHelper.helperName} slips back out of the wager.`);
      combat.activeHelper = null;
    }
  }

  let resolution: Resolution = "continue";
  if (nextState.hp <= 0) resolution = "defeat";
  else if (combat.enemyHp <= 0) resolution = "victory";
  else if (roundNo >= combat.maxRounds) resolution = combat.enemyHp <= Math.ceil(combat.enemyMaxHp * 0.2) ? "victory" : "timeout";
  if (resolution === "continue") combat.round += 1;

  combat.history.push({ round: roundNo, choiceId, outcomeId: profile.outcome.id, outcomeTone: profile.outcome.tone, helperId, enemyHpAfter: combat.enemyHp, playerHpAfter: nextState.hp });
  combat.notes.push(`Round ${roundNo}: ${profile.outcome.label}.`);
  combat.notes.push(...notes);

  return {
    ok: true,
    state: nextState,
    combat,
    round: {
      round: roundNo,
      choiceId,
      choiceName: CHOICES[choiceId].name,
      outcomeId: profile.outcome.id,
      outcomeLabel: profile.outcome.label,
      outcomeTone: profile.outcome.tone,
      narrative: profile.outcome.narrative,
      luckPush: push > 0 ? getEffectiveLuckPushCost(state, push) : 0,
      helperId,
      helperName,
      notes,
      delta: {
        hp: roundLedger.hp,
        luck: roundLedger.luck,
        ward: roundLedger.ward,
        xp: roundLedger.xp,
        corruption: roundLedger.corruption,
        enemyHp: -enemyDamage,
        playerGuard: combat.playerGuard - startGuard,
        enemyGuard: combat.enemyGuard - startEnemyGuard,
        focus: combat.focus - startFocus,
        exposed: combat.exposed - startExpose,
      },
      enemyHpAfter: combat.enemyHp,
      playerHpAfter: nextState.hp,
      statusAfter: nextState.status,
    },
    resolution,
  };
}
