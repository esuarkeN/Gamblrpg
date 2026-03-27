import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ENEMIES_BY_ID, GameEngine } from "../domain/game";
import type {
  ActionEvent,
  ActionOption,
  GameState,
  GrowthDoctrineId,
  Relic,
  RouteLocation,
  Tone,
  WheelSegment,
} from "../domain/game";
import {
  applyRunCompletionMeta,
  computeRunSoulOrbReward,
  gambleSoulOrbs,
  getRunStartBonuses,
  loadMetaProfile,
  saveMetaProfile,
} from "../domain/meta";
import type {
  MetaGambleResult,
  MetaProfile,
  RunStartBonuses,
} from "../domain/meta";
import {
  buildCheckpointExport,
  loadCheckpointRuns,
  normalizeCheckpointRuns,
  parseCheckpointImport,
  saveCheckpointRuns,
} from "../domain/session/checkpointStorage";
import { INITIAL_LOG, buildLogEntry, formatDelta } from "../domain/session/logging";
import type {
  CombatChoiceSnapshot,
  CombatSnapshot,
  CombatantSnapshot,
  CheckpointRunRecord,
  LogEntry,
  RunNotice,
  RunCheckpoint,
  RunMode,
  RunPhase,
  RunResultSnapshot,
} from "../domain/session/types";
import { CaseSpinnerAnimator } from "../lib/CaseSpinnerAnimator";
import { WheelAnimator } from "../lib/WheelAnimator";
import { randomUint32 } from "../lib/random";

interface GameSessionContextValue {
  gameState: GameState;
  travelMap: RouteLocation[];
  routeLocations: RouteLocation[];
  currentLocation: RouteLocation | null;
  actionOptions: ActionOption[];
  selectedLocationId: string | null;
  selectedActionId: string | null;
  selectedActionOption: ActionOption | null;
  wheelSegments: WheelSegment[];
  relics: Relic[];
  logs: LogEntry[];
  notices: RunNotice[];
  lastEvent: ActionEvent | null;
  combat: CombatSnapshot | null;
  combatChoices: CombatChoiceSnapshot[];
  runPhase: RunPhase;
  runResult: RunResultSnapshot | null;
  resultHeadline: string;
  spinning: boolean;
  canTravel: boolean;
  canSpin: boolean;
  metaProfile: MetaProfile;
  runStartBonuses: RunStartBonuses;
  soulOrbs: number;
  lastRunSoulReward: number | null;
  lastMetaGamble: MetaGambleResult | null;
  runMode: RunMode;
  runSeed: number;
  checkpoints: RunCheckpoint[];
  checkpointHistory: CheckpointRunRecord[];
  luckPush: number;
  exportCheckpointHistory: () => string;
  importCheckpointHistory: (raw: string) => { ok: boolean; message: string };
  setGrowthDoctrine: (doctrineId: GrowthDoctrineId) => void;
  setLuckPush: (value: number) => void;
  pushNotice: (notice: Omit<RunNotice, "id">) => void;
  dismissNotice: (noticeId: string) => void;
  setRunPhase: (phase: RunPhase) => void;
  selectLocation: (locationId: string) => void;
  travelToLocation: (locationId: string) => boolean;
  travelToSelectedLocation: () => boolean;
  selectAction: (actionId: string) => void;
  beginCombat: () => {
    ok: boolean;
    combatStarted: boolean;
    resolved: boolean;
    showResult: boolean;
  };
  resolveCombatChoice: (
    choiceId: string,
  ) => { ok: boolean; combatEnded: boolean; runEnded: boolean; showResult: boolean };
  spinCurrentAction: (targets?: SpinAnimationTargets) => Promise<boolean>;
  cashOutRun: () => void;
  startRun: (wheelEl?: HTMLDivElement | null, mode?: RunMode) => void;
  resetRun: (wheelEl?: HTMLDivElement | null) => void;
  gambleMetaUpgrade: () => void;
}

interface SpinAnimationTargets {
  wheelEl?: HTMLDivElement | null;
  caseSpinnerTrackEl?: HTMLDivElement | null;
}

const GameSessionContext = createContext<GameSessionContextValue | undefined>(undefined);

interface MetaState {
  profile: MetaProfile;
  lastGamble: MetaGambleResult | null;
}

interface GameEngineCombatApi {
  beginCombat?: (...args: unknown[]) => unknown;
  getCombatChoices?: (...args: unknown[]) => unknown;
  resolveCombatChoice?: (...args: unknown[]) => unknown;
}

interface EngineResultLike {
  ok: boolean;
  state?: GameState;
  event?: ActionEvent | null;
  error?: string;
  headline?: string;
  summary?: string;
}

const COMBAT_RESULT_STATES = new Set(["ended", "resolved", "complete", "inactive"]);
const combatEngine = GameEngine as typeof GameEngine & GameEngineCombatApi;

function describeBonuses(bonuses: RunStartBonuses): string {
  const parts: string[] = [];
  if (bonuses.freeLevels > 0) {
    parts.push(`+${bonuses.freeLevels} level`);
  }
  if (bonuses.bonusGold > 0) {
    parts.push(`+${bonuses.bonusGold} gold`);
  }
  if (bonuses.bonusLuck > 0) {
    parts.push(`+${bonuses.bonusLuck} luck`);
  }
  if (bonuses.bonusWard > 0) {
    parts.push(`+${bonuses.bonusWard} ward`);
  }
  if (bonuses.freeLuckPushCredits > 0) {
    parts.push(`${bonuses.freeLuckPushCredits} omen credit`);
  }
  if (bonuses.relicCapacityBonus > 0) {
    parts.push(`+${bonuses.relicCapacityBonus} relic slot`);
  }
  if (bonuses.oracleGlass) {
    parts.push("oracle route reading");
  }
  return parts.length > 0 ? `Meta buffs applied: ${parts.join(", ")}.` : "No meta buffs active.";
}

function createRunSeed(): number {
  return randomUint32();
}

function formatRunMode(mode: RunMode): string {
  return mode === "chaos" ? "Chaos" : "Checkpoint";
}

function formatNoticeTitle(event: ActionEvent): string {
  if (event.eventKind === "travel") {
    return `Road to ${event.locationName}`;
  }
  if (event.eventKind === "system") {
    return event.outcomeLabel;
  }
  return `${event.actionName}: ${event.outcomeLabel}`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function readStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(readString).filter((entry): entry is string => Boolean(entry)) : [];
}

function pickFirstString(...values: unknown[]): string | null {
  for (const value of values) {
    const candidate = readString(value);
    if (candidate) {
      return candidate;
    }
  }

  return null;
}

function normalizeTone(value: unknown): Tone {
  const tone = readString(value);
  if (
    tone === "jackpot" ||
    tone === "good" ||
    tone === "mixed" ||
    tone === "bad" ||
    tone === "disaster"
  ) {
    return tone;
  }

  return "mixed";
}

function isActionEvent(value: unknown): value is ActionEvent {
  const record = asRecord(value);
  return Boolean(
    record &&
      readString(record.eventKind) &&
      readString(record.locationId) &&
      readString(record.locationName) &&
      readString(record.actionId) &&
      readString(record.actionName) &&
      readString(record.outcomeId) &&
      readString(record.outcomeLabel),
  );
}

function readEngineResult(value: unknown): EngineResultLike | null {
  const record = asRecord(value);
  if (!record || typeof record.ok !== "boolean") {
    return null;
  }

  return {
    ok: record.ok,
    state: record.state as GameState | undefined,
    event: isActionEvent(record.event) ? record.event : null,
    error: readString(record.error) ?? undefined,
    headline: pickFirstString(record.headline, record.message) ?? undefined,
    summary: pickFirstString(record.summary, record.narrative) ?? undefined,
  };
}

function buildCombatantSnapshot(
  raw: unknown,
  fallbackName: string,
): CombatantSnapshot {
  const record = asRecord(raw);
  const name = pickFirstString(record?.name, record?.label, record?.title) ?? fallbackName;

  return {
    name,
    hp: readNumber(record?.hp) ?? readNumber(record?.currentHp) ?? readNumber(record?.health),
    maxHp:
      readNumber(record?.maxHp) ??
      readNumber(record?.maximumHp) ??
      readNumber(record?.maxHealth),
    ward: readNumber(record?.ward) ?? readNumber(record?.shield),
    pressure: pickFirstString(record?.intent, record?.intentLabel, record?.stance, record?.role),
    note: pickFirstString(record?.summary, record?.description, record?.note),
  };
}

function buildCombatSnapshot(params: {
  gameState: GameState;
  selectedActionOption: ActionOption | null;
  lastEvent: ActionEvent | null;
}): CombatSnapshot | null {
  const rawCombat = asRecord(params.gameState.combat);
  if (!rawCombat) {
    return null;
  }

  const statusKey = pickFirstString(rawCombat.status, rawCombat.phase, rawCombat.state);
  const enemyId =
    pickFirstString(
      rawCombat.enemyId,
      rawCombat.foeId,
      asRecord(rawCombat.enemy)?.id,
      params.selectedActionOption?.metadata.enemyId,
      params.lastEvent?.metadata.enemyId,
    ) ?? null;
  const enemyName =
    pickFirstString(
      rawCombat.enemyName,
      asRecord(rawCombat.enemy)?.name,
      enemyId ? ENEMIES_BY_ID[enemyId]?.name : null,
    ) ?? "Unknown foe";
  const helper = asRecord(
    rawCombat.helper ?? rawCombat.assist ?? rawCombat.companion ?? rawCombat.activeHelper,
  );
  const helperSnapshot = helper
    ? buildCombatantSnapshot(
        {
          name:
            pickFirstString(helper.helperName, helper.name, helper.label) ?? "Quiet ally",
          title: pickFirstString(helper.helperTitle, helper.title),
          ward: readNumber(helper.ward) ?? readNumber(helper.wardBonus),
          intent:
            pickFirstString(helper.intent, helper.helperTitle) ??
            (readNumber(helper.roundsRemaining) !== null
              ? `${readNumber(helper.roundsRemaining)} rounds of support`
              : null),
          note: pickFirstString(helper.note, helper.description),
        },
        pickFirstString(helper.helperName, helper.name, helper.label) ?? "Quiet ally",
      )
    : null;
  const active =
    readBoolean(rawCombat.active) ??
    !COMBAT_RESULT_STATES.has((statusKey ?? "").toLowerCase());
  const round =
    readNumber(rawCombat.round) ??
    readNumber(rawCombat.roundNumber) ??
    readNumber(rawCombat.turn);
  const maxRounds = readNumber(rawCombat.maxRounds);
  const focus = readNumber(rawCombat.focus);
  const exposed = readNumber(rawCombat.exposed);
  const enemyHp = readNumber(rawCombat.enemyHp);
  const enemyMaxHp = readNumber(rawCombat.enemyMaxHp);
  const enemyThreat = pickFirstString(rawCombat.enemyThreat, rawCombat.enemyRole);
  const playerSnapshot = buildCombatantSnapshot(
    rawCombat.player ?? {
      name: "You",
      hp: params.gameState.hp,
      maxHp: params.gameState.maxHp,
      ward: params.gameState.effects.ward,
      intent: `Guard ${readNumber(rawCombat.playerGuard) ?? 0} | Focus ${focus ?? 0}`,
      note:
        (exposed ?? 0) > 0
          ? `Exposure banked: ${exposed}.`
          : pickFirstString(rawCombat.openingNarrative),
    },
    "You",
  );
  const enemySnapshot = buildCombatantSnapshot(
    rawCombat.enemy ?? {
      id: enemyId ?? undefined,
      name: enemyName,
      hp: enemyHp,
      maxHp: enemyMaxHp,
      ward: readNumber(rawCombat.enemyGuard),
      intent: enemyThreat,
      note:
        typeof enemyHp === "number" && typeof enemyMaxHp === "number"
          ? enemyHp <= Math.ceil(enemyMaxHp * 0.3)
            ? "Looks close to folding."
            : enemyHp >= enemyMaxHp - 6
              ? "Still fresh at the table."
              : "Worn down but dangerous."
          : pickFirstString(rawCombat.openingNarrative),
    },
    enemyName,
  );
  const fallbackSummaryParts = [
    enemyThreat ? `${enemyThreat}.` : `Facing ${enemyName}.`,
    typeof enemyHp === "number" && typeof enemyMaxHp === "number"
      ? `${enemyHp}/${enemyMaxHp} HP remain.`
      : null,
    typeof focus === "number" || typeof exposed === "number"
      ? `Focus ${focus ?? 0}, exposure ${exposed ?? 0}.`
      : null,
  ].filter((part): part is string => Boolean(part));

  return {
    active,
    round,
    enemyId,
    enemyName,
    actionId:
      pickFirstString(rawCombat.actionId, rawCombat.sourceActionId, params.lastEvent?.actionId) ?? null,
    actionName:
      pickFirstString(
        rawCombat.actionName,
        rawCombat.sourceActionName,
        params.selectedActionOption?.name,
        params.lastEvent?.actionName,
      ) ?? "Combat gamble",
    statusLabel:
      pickFirstString(rawCombat.statusLabel, rawCombat.phaseLabel, statusKey) ??
      (round && maxRounds ? `Round ${round} / ${maxRounds}` : "Combat live"),
    summary:
      pickFirstString(
        rawCombat.summary,
        rawCombat.prompt,
        rawCombat.roundSummary,
        rawCombat.narrative,
      ) ?? fallbackSummaryParts.join(" "),
    notes: readStringArray(rawCombat.notes ?? rawCombat.log ?? rawCombat.highlights),
    player: playerSnapshot,
    enemy: enemySnapshot,
    helper: helperSnapshot,
    canRetreat:
      readBoolean(rawCombat.canRetreat) ??
      Boolean(pickFirstString(rawCombat.retreatChoiceId, rawCombat.escapeChoiceId)),
  };
}

function buildCombatChoiceSnapshot(raw: unknown): CombatChoiceSnapshot | null {
  const record = asRecord(raw);
  if (!record) {
    return null;
  }

  const id = pickFirstString(record.id, record.choiceId, record.key);
  const label = pickFirstString(record.label, record.name, record.title);
  if (!id || !label) {
    return null;
  }

  const disabled = readBoolean(record.disabled) ?? false;
  const available = readBoolean(record.available) ?? !disabled;
  const luckCost =
    readNumber(record.luckDelta) ??
    readNumber(record.luckCost) ??
    readNumber(record.pushCost);
  const rawSegments = Array.isArray(record.wheelSegments)
    ? record.wheelSegments.map((segment) => asRecord(segment)).filter((segment) => Boolean(segment))
    : [];
  const strongestSegment =
    rawSegments.length > 0
      ? rawSegments.reduce((best, current) => {
          const bestChance = readNumber(best?.chance) ?? 0;
          const currentChance = readNumber(current?.chance) ?? 0;
          return currentChance > bestChance ? current : best;
        })
      : null;
  const positiveChance = rawSegments.reduce((sum, segment) => {
    const tone = normalizeTone(segment?.tone);
    return tone === "good" || tone === "jackpot"
      ? sum + (readNumber(segment?.chance) ?? 0)
      : sum;
  }, 0);
  const riskyChance = rawSegments.reduce((sum, segment) => {
    const tone = normalizeTone(segment?.tone);
    return tone === "bad" || tone === "disaster"
      ? sum + (readNumber(segment?.chance) ?? 0)
      : sum;
  }, 0);
  const derivedTags = rawSegments
    .map((segment) => pickFirstString(segment?.label))
    .filter((segment): segment is string => Boolean(segment))
    .slice(0, 2);

  return {
    id,
    label,
    description:
      pickFirstString(record.description, record.summary, record.text, record.prompt) ??
      "Take this tactical line and let the odds settle.",
    tone: normalizeTone(
      record.tone ?? record.outcomeTone ?? record.riskTone ?? strongestSegment?.tone,
    ),
    available,
    disabledReason:
      pickFirstString(record.disabledReason, record.blockedReason, record.requirementsLabel) ?? null,
    oddsLabel:
      pickFirstString(record.oddsLabel, record.odds, record.payoffLabel) ??
      (rawSegments.length > 0
        ? `${Math.round(positiveChance * 100)}% up / ${Math.round(riskyChance * 100)}% punish`
        : null),
    riskLabel: pickFirstString(record.riskLabel, record.risk, record.intentLabel),
    assistLabel:
      pickFirstString(
        record.assistLabel,
        record.helperLabel,
        record.companionLabel,
        record.helperHint,
      ) ?? null,
    luckDelta: typeof luckCost === "number" && luckCost > 0 ? -luckCost : luckCost,
    tags:
      readStringArray(record.tags ?? record.traits ?? record.keywords).length > 0
        ? readStringArray(record.tags ?? record.traits ?? record.keywords)
        : derivedTags,
  };
}

function getDefaultLocationPhase(
  currentLocationId: string | null,
  lastEvent: ActionEvent | null,
): RunPhase {
  if (
    currentLocationId &&
    lastEvent?.eventKind === "travel" &&
    lastEvent.locationId === currentLocationId
  ) {
    return "arrival";
  }

  return "decision";
}

export function GameSessionProvider({ children }: { children: React.ReactNode }) {
  const [initialSession] = useState(() => {
    const profile = loadMetaProfile();
    const checkpointHistory = loadCheckpointRuns();
    const initialMode: RunMode = "chaos";
    const initialSeed = createRunSeed();
    return {
      metaState: {
        profile,
        lastGamble: null as MetaGambleResult | null,
      },
      runMode: initialMode,
      runSeed: initialSeed,
      checkpoints: [] as RunCheckpoint[],
      checkpointHistory,
      activeCheckpointRunId: null as string | null,
      gameState: GameEngine.createInitialState(initialSeed, getRunStartBonuses(profile)),
    };
  });

  const [metaState, setMetaState] = useState<MetaState>(initialSession.metaState);
  const [runMode, setRunMode] = useState<RunMode>(initialSession.runMode);
  const [runSeed, setRunSeed] = useState<number>(initialSession.runSeed);
  const [checkpoints, setCheckpoints] = useState<RunCheckpoint[]>(initialSession.checkpoints);
  const [checkpointHistory, setCheckpointHistory] = useState<CheckpointRunRecord[]>(
    initialSession.checkpointHistory,
  );
  const [activeCheckpointRunId, setActiveCheckpointRunId] = useState<string | null>(
    initialSession.activeCheckpointRunId,
  );

  const [gameState, setGameState] = useState<GameState>(initialSession.gameState);
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [resultHeadline, setResultHeadline] = useState(
    "Chaos mode active. Choose your gamble.",
  );
  const [logs, setLogs] = useState<LogEntry[]>([INITIAL_LOG]);
  const [notices, setNotices] = useState<RunNotice[]>([]);
  const [lastEvent, setLastEvent] = useState<ActionEvent | null>(null);
  const [runPhase, setRunPhaseState] = useState<RunPhase>("map");
  const [runResult, setRunResult] = useState<RunResultSnapshot | null>(null);
  const [wheelSegments, setWheelSegments] = useState<WheelSegment[]>([]);
  const [lastRunSoulReward, setLastRunSoulReward] = useState<number | null>(null);
  const [luckPush, setLuckPushState] = useState(0);

  const logIdRef = useRef(1);
  const noticeIdRef = useRef(1);
  const wheelAnimatorRef = useRef(new WheelAnimator());
  const caseSpinnerAnimatorRef = useRef(new CaseSpinnerAnimator());

  const travelMap = useMemo(() => GameEngine.getTravelMap(gameState), [gameState]);
  const routeLocations = useMemo(
    () => GameEngine.getRouteLocations(gameState),
    [gameState],
  );
  const currentLocation = useMemo(
    () => travelMap.find((location) => location.current) ?? null,
    [travelMap],
  );

  const runStartBonuses = useMemo(
    () => getRunStartBonuses(metaState.profile),
    [metaState.profile],
  );

  const setRunPhase = useCallback(
    (phase: RunPhase) => {
      if (gameState.status !== "running") {
        setRunPhaseState("ended");
        return;
      }

      setRunPhaseState(phase);
    },
    [gameState.status],
  );

  useEffect(() => {
    saveMetaProfile(metaState.profile);
  }, [metaState.profile]);

  useEffect(() => {
    if (gameState.status !== "running") {
      setRunPhaseState("ended");
    }
  }, [gameState.status]);

  useEffect(() => {
    if (
      !selectedLocationId ||
      !routeLocations.some((location) => location.id === selectedLocationId)
    ) {
      setSelectedLocationId(routeLocations[0]?.id ?? null);
    }
  }, [routeLocations, selectedLocationId]);

  const actionOptions = useMemo(
    () =>
      currentLocation
        ? GameEngine.getActionsForLocation(gameState, currentLocation.id, { luckPush })
        : [],
    [currentLocation, gameState, luckPush],
  );

  useEffect(() => {
    if (!actionOptions.some((action) => action.id === selectedActionId)) {
      const fallback =
        actionOptions.find((action) => action.available)?.id ??
        actionOptions[0]?.id ??
        null;
      setSelectedActionId(fallback);
    }
  }, [actionOptions, selectedActionId]);

  const selectedActionOption = useMemo(
    () => actionOptions.find((action) => action.id === selectedActionId) ?? null,
    [actionOptions, selectedActionId],
  );
  const combat = useMemo(
    () => buildCombatSnapshot({ gameState, selectedActionOption, lastEvent }),
    [gameState, lastEvent, selectedActionOption],
  );
  const combatChoices = useMemo(() => {
    if (!combat?.active || typeof combatEngine.getCombatChoices !== "function") {
      return [];
    }

    const rawChoices = combatEngine.getCombatChoices(gameState, { luckPush });
    return Array.isArray(rawChoices)
      ? rawChoices
          .map((choice) => buildCombatChoiceSnapshot(choice))
          .filter((choice): choice is CombatChoiceSnapshot => Boolean(choice))
      : [];
  }, [combat?.active, gameState, luckPush]);
  const combatReadyAction =
    gameState.status === "running" &&
    Boolean(selectedActionOption?.available && selectedActionOption.metadata.enemyId);

  useEffect(() => {
    if (gameState.status !== "running") {
      return;
    }

    if (combat?.active) {
      setRunPhaseState((prev) => (prev === "resolving" ? prev : "combat"));
      return;
    }

    if (runPhase === "combat") {
      setRunPhaseState("decision");
    }
  }, [combat?.active, gameState.status, runPhase]);

  useEffect(() => {
    if (!spinning) {
      setWheelSegments(combat?.active ? [] : selectedActionOption?.wheelSegments ?? []);
    }
  }, [combat?.active, selectedActionOption, spinning]);

  const relics = useMemo(() => GameEngine.getRelicDetails(gameState), [gameState]);

  const canTravel =
    gameState.status === "running" &&
    !spinning &&
    !combat?.active &&
    Boolean(selectedLocationId) &&
    routeLocations.some((location) => location.id === selectedLocationId);

  const canSpin =
    gameState.status === "running" &&
    !spinning &&
    !combat?.active &&
    Boolean(currentLocation) &&
    Boolean(selectedActionOption) &&
    Boolean(selectedActionOption?.available);

  const setLuckPush = useCallback((value: number) => {
    setLuckPushState(Math.max(0, Math.min(3, Math.floor(value))));
  }, []);

  const setGrowthDoctrine = useCallback((doctrineId: GrowthDoctrineId) => {
    setGameState((prev) => GameEngine.setGrowthDoctrine(prev, doctrineId));
  }, []);

  const pushLog = useCallback((event: ActionEvent) => {
    setLogs((prev) => {
      const next = buildLogEntry(logIdRef.current, event);
      logIdRef.current += 1;
      return [next, ...prev].slice(0, 24);
    });
  }, []);

  const dismissNotice = useCallback((noticeId: string) => {
    setNotices((prev) => prev.filter((notice) => notice.id !== noticeId));
  }, []);

  const pushNotices = useCallback((entries: Array<Omit<RunNotice, "id">>) => {
    if (entries.length === 0) {
      return;
    }

    setNotices((prev) => {
      const next = entries.map((entry) => ({
        ...entry,
        id: `notice-${noticeIdRef.current++}`,
      }));
      return [...next, ...prev].slice(0, 6);
    });
  }, []);

  const pushNotice = useCallback((notice: Omit<RunNotice, "id">) => {
    pushNotices([notice]);
  }, [pushNotices]);

  const queueEventNotices = useCallback((event: ActionEvent) => {
    const entries: Array<Omit<RunNotice, "id">> = [
      {
        title: formatNoticeTitle(event),
        text: `${event.narrative} ${formatDelta(event.delta)}`,
        tone: event.outcomeTone,
      },
    ];

    if (event.levelUps > 0) {
      entries.push({
        title: `Level gained x${event.levelUps}`,
        text: "Your character hardens for the next stretch of the run.",
        tone: "good",
      });
    }

    if (event.newRelics.length > 0) {
      entries.push({
        title: "Relic claimed",
        text: event.newRelics.join(", "),
        tone: "jackpot",
      });
    }

    if (event.resolvedChains.length > 0) {
      entries.push({
        title: "Aftershock",
        text: event.resolvedChains.map((chain) => chain.narrative).join(" "),
        tone: "mixed",
      });
    }
    if (event.resolvedStoryGoals.length > 0) {
      entries.push(
        ...event.resolvedStoryGoals.map((goal) => ({
          title: `Story goal: ${goal.title}`,
          text: `${goal.narrative} ${formatDelta(goal.delta)}`,
          tone: "good" as const,
        })),
      );
    }

    pushNotices(entries);
  }, [pushNotices]);

  const applyRunMetaRewards = useCallback((endedState: GameState): number => {
    const reward = computeRunSoulOrbReward(endedState);
    setMetaState((prev) => ({
      ...prev,
      profile: applyRunCompletionMeta(prev.profile, endedState).profile,
    }));
    setLastRunSoulReward(reward);
    return reward;
  }, []);

  const recordCheckpoint = useCallback(
    (checkpoint: RunCheckpoint, status: GameState["status"]) => {
      if (runMode !== "checkpoint") {
        return;
      }

      setCheckpoints((prev) => [...prev, checkpoint]);

      if (!activeCheckpointRunId) {
        return;
      }

      const endedAt = status === "running" ? undefined : new Date().toISOString();
      setCheckpointHistory((prev) => {
        const next = normalizeCheckpointRuns(
          prev.map((run) =>
            run.runId === activeCheckpointRunId
              ? {
                  ...run,
                  checkpoints: [...run.checkpoints, checkpoint],
                  endedAt: endedAt ?? run.endedAt,
                }
              : run,
          ),
        );
        saveCheckpointRuns(next);
        return next;
      });
    },
    [activeCheckpointRunId, runMode],
  );

  const selectLocation = useCallback(
    (locationId: string) => {
      if (
        spinning ||
        combat?.active ||
        gameState.status !== "running" ||
        !routeLocations.some((location) => location.id === locationId)
      ) {
        return;
      }
      setSelectedLocationId(locationId);
    },
    [combat?.active, spinning, gameState.status, routeLocations],
  );

  const travelToLocation = useCallback((locationId: string) => {
    const result = GameEngine.resolveTravel(gameState, locationId);
    if (!result.ok) {
      setResultHeadline(result.error);
      return false;
    }

    let completionReward = 0;
    if (result.state.status !== "running") {
      completionReward = applyRunMetaRewards(result.state);
    }

    setGameState(result.state);
    setLastEvent(result.event);
    pushLog(result.event);
    setSelectedActionId(null);
    setRunResult(
      result.state.status === "running"
        ? null
        : {
            event: result.event,
            soulReward: completionReward,
            runEnded: true,
          },
    );
    setRunPhaseState(
      result.state.status === "running"
        ? getDefaultLocationPhase(result.state.currentLocationId, result.event)
        : "ended",
    );
    setWheelSegments([]);
    setResultHeadline(
      result.state.status === "running"
        ? `${result.event.locationName}: ${result.event.outcomeLabel}. ${result.event.narrative}`
        : `${result.event.endReason} (+${completionReward} soul orbs)`,
    );
    queueEventNotices(result.event);
    return result.state.status === "running";
  }, [
    applyRunMetaRewards,
    gameState,
    pushLog,
    queueEventNotices,
  ]);

  const travelToSelectedLocation = useCallback(() => {
    if (!selectedLocationId) {
      setResultHeadline("Pick a destination tile first.");
      return false;
    }

    return travelToLocation(selectedLocationId);
  }, [selectedLocationId, travelToLocation]);

  const selectAction = useCallback(
    (actionId: string) => {
      if (spinning || combat?.active || gameState.status !== "running") {
        return;
      }
      setSelectedActionId(actionId);
      setRunPhaseState("decision");
    },
    [combat?.active, spinning, gameState.status],
  );

  const spinCurrentAction = useCallback(
    async (targets: SpinAnimationTargets = {}) => {
      if (!currentLocation || !selectedActionId) {
        setResultHeadline("Travel to a location and pick an action first.");
        return false;
      }
      if (combatReadyAction) {
        setResultHeadline("This hostile beat opens combat. Deal in from the combat table.");
        return false;
      }

      const checkpointSeed = createRunSeed();
      const resolutionState: GameState = { ...gameState, rngState: checkpointSeed };
      const result = GameEngine.resolveAction(
        resolutionState,
        currentLocation.id,
        selectedActionId,
        { luckPush },
      );
      if (!result.ok) {
        setResultHeadline(result.error);
        return false;
      }

      setSpinning(true);
      setRunPhaseState("resolving");
      setRunResult(null);
      setWheelSegments(result.event.wheelSegments);
      setResultHeadline(`Spinning: ${result.event.actionName}`);

      try {
        if (result.event.wheelSegments.length > 0) {
          const winner = result.event.wheelSegments[result.event.winningIndex];
          await Promise.allSettled([
            wheelAnimatorRef.current.spinToSegment(targets.wheelEl ?? null, winner),
            caseSpinnerAnimatorRef.current.spinToSegment(
              targets.caseSpinnerTrackEl ?? null,
              winner,
            ),
          ]);
        }

        recordCheckpoint(
          {
            turn: result.state.turn,
            locationId: currentLocation.id,
            actionId: selectedActionId,
            outcomeId: result.event.outcomeId,
            checkpointSeed,
          },
          result.state.status,
        );

        let completionReward = 0;
        if (result.state.status !== "running") {
          completionReward = applyRunMetaRewards(result.state);
        }

        setGameState(result.state);
        setLastEvent(result.event);
        pushLog(result.event);
        setRunResult({
          event: result.event,
          soulReward: result.state.status === "running" ? null : completionReward,
          runEnded: result.state.status !== "running",
        });
        setRunPhaseState(result.state.status === "running" ? "result" : "ended");
        setResultHeadline(
          result.state.status === "running"
            ? `${result.event.outcomeLabel}: ${result.event.narrative}`
            : `${result.event.endReason} (+${completionReward} soul orbs)`,
        );
        queueEventNotices(result.event);
        return true;
      } finally {
        setSpinning(false);
      }
    },
    [
      applyRunMetaRewards,
      combatReadyAction,
      gameState,
      pushLog,
      queueEventNotices,
      luckPush,
      currentLocation,
      recordCheckpoint,
      selectedActionId,
    ],
  );

  const beginCombat = useCallback(() => {
    if (!currentLocation || !selectedActionId || !selectedActionOption) {
      setResultHeadline("Travel to a location and lock a hostile action first.");
      return { ok: false, combatStarted: false, resolved: false, showResult: false };
    }

    if (combat?.active) {
      setRunPhaseState("combat");
      return { ok: true, combatStarted: true, resolved: false, showResult: false };
    }

    if (!combatReadyAction) {
      setResultHeadline("Pick a combat-ready action before dealing into a fight.");
      return { ok: false, combatStarted: false, resolved: false, showResult: false };
    }

    if (typeof combatEngine.beginCombat !== "function") {
      setResultHeadline("Combat is not available from the engine yet. Resolve this beat normally.");
      return { ok: false, combatStarted: false, resolved: false, showResult: false };
    }

    const checkpointSeed = createRunSeed();
    const resolutionState: GameState = { ...gameState, rngState: checkpointSeed };
    const result = readEngineResult(
      combatEngine.beginCombat(resolutionState, currentLocation.id, selectedActionId, { luckPush }),
    );

    if (!result) {
      setResultHeadline("Combat returned an unreadable engine response.");
      return { ok: false, combatStarted: false, resolved: false, showResult: false };
    }

    if (!result.ok || !result.state) {
      setResultHeadline(result.error ?? "Combat could not begin.");
      return { ok: false, combatStarted: false, resolved: false, showResult: false };
    }

    let completionReward = 0;
    if (result.state.status !== "running") {
      completionReward = applyRunMetaRewards(result.state);
    }

    setGameState(result.state);
    setWheelSegments([]);
    setRunResult(null);

    if (result.event) {
      setLastEvent(result.event);
      pushLog(result.event);
      queueEventNotices(result.event);
    }

    const nextCombat = buildCombatSnapshot({
      gameState: result.state,
      selectedActionOption,
      lastEvent: result.event ?? lastEvent,
    });

    if (nextCombat?.active) {
      setRunPhaseState("combat");
      setResultHeadline(
        result.headline ??
          nextCombat.summary ??
          `${nextCombat.enemyName} enters the chamber. Pick your line.`,
      );
      pushNotice({
        title: `${nextCombat.enemyName} engages`,
        text: nextCombat.helper
          ? `${nextCombat.helper.name} is close enough to help if the odds line up.`
          : "The table clears for a tactical exchange.",
        tone: "bad",
      });
      return { ok: true, combatStarted: true, resolved: false, showResult: false };
    }

    if (result.event) {
      recordCheckpoint(
        {
          turn: result.state.turn,
          locationId: currentLocation.id,
          actionId: selectedActionId,
          outcomeId: result.event.outcomeId,
          checkpointSeed,
        },
        result.state.status,
      );
      setRunResult({
        event: result.event,
        soulReward: result.state.status === "running" ? null : completionReward,
        runEnded: result.state.status !== "running",
      });
    }

    setRunPhaseState(result.state.status === "running" ? "result" : "ended");
    setResultHeadline(
      result.state.status === "running"
        ? result.headline ?? result.summary ?? "The hostile beat resolved without opening combat."
        : `${result.state.endReason} (+${completionReward} soul orbs)`,
    );

    return {
      ok: true,
      combatStarted: false,
      resolved: true,
      showResult: Boolean(result.event),
    };
  }, [
    applyRunMetaRewards,
    combat?.active,
    combatReadyAction,
    currentLocation,
    gameState,
    lastEvent,
    luckPush,
    pushLog,
    pushNotice,
    queueEventNotices,
    recordCheckpoint,
    selectedActionId,
    selectedActionOption,
  ]);

  const resolveCombatChoice = useCallback(
    (choiceId: string) => {
      if (!combat?.active) {
        setResultHeadline("There is no active combat to resolve.");
        return { ok: false, combatEnded: false, runEnded: false, showResult: false };
      }

      if (typeof combatEngine.resolveCombatChoice !== "function") {
        setResultHeadline("Combat resolution is not available from the engine yet.");
        return { ok: false, combatEnded: false, runEnded: false, showResult: false };
      }

      const checkpointSeed = createRunSeed();
      const resolutionState: GameState = { ...gameState, rngState: checkpointSeed };
      const result = readEngineResult(
        combatEngine.resolveCombatChoice(resolutionState, choiceId, { luckPush }),
      );

      if (!result) {
        setResultHeadline("Combat returned an unreadable engine response.");
        return { ok: false, combatEnded: false, runEnded: false, showResult: false };
      }

      if (!result.ok || !result.state) {
        setResultHeadline(result.error ?? "That tactical line failed to resolve.");
        return { ok: false, combatEnded: false, runEnded: false, showResult: false };
      }

      let completionReward = 0;
      if (result.state.status !== "running") {
        completionReward = applyRunMetaRewards(result.state);
      }

      setGameState(result.state);
      setWheelSegments([]);

      if (result.event) {
        setLastEvent(result.event);
        pushLog(result.event);
        queueEventNotices(result.event);
      }

      const nextCombat = buildCombatSnapshot({
        gameState: result.state,
        selectedActionOption,
        lastEvent: result.event ?? lastEvent,
      });
      const combatEnded = !nextCombat?.active;

      if (result.event && combatEnded && currentLocation) {
        recordCheckpoint(
          {
            turn: result.state.turn,
            locationId: currentLocation.id,
            actionId: result.event.actionId,
            outcomeId: result.event.outcomeId,
            checkpointSeed,
          },
          result.state.status,
        );
        setRunResult({
          event: result.event,
          soulReward: result.state.status === "running" ? null : completionReward,
          runEnded: result.state.status !== "running",
        });
      } else {
        setRunResult(null);
      }

      if (combatEnded) {
        setRunPhaseState(result.state.status === "running" ? "result" : "ended");
      } else {
        setRunPhaseState("combat");
      }

      if (!combatEnded) {
        setResultHeadline(
          result.headline ??
            nextCombat?.summary ??
            `${nextCombat?.enemyName ?? "The foe"} is still in the fight.`,
        );
      } else if (result.state.status !== "running") {
        setResultHeadline(`${result.state.endReason} (+${completionReward} soul orbs)`);
      } else {
        setResultHeadline(
          result.headline ?? result.summary ?? `${result.event?.outcomeLabel ?? "Combat settled"}.`,
        );
      }

      return {
        ok: true,
        combatEnded,
        runEnded: result.state.status !== "running",
        showResult: combatEnded && Boolean(result.event),
      };
    },
    [
      applyRunMetaRewards,
      combat?.active,
      currentLocation,
      gameState,
      lastEvent,
      luckPush,
      pushLog,
      queueEventNotices,
      recordCheckpoint,
      selectedActionOption,
    ],
  );

  const cashOutRun = useCallback(() => {
    const result = GameEngine.cashOut(gameState);
    if (!result.ok) {
      setResultHeadline(result.error);
      return;
    }

    const completionReward = applyRunMetaRewards(result.state);
    setGameState(result.state);
    setLastEvent(result.event);
    setRunResult({
      event: result.event,
      soulReward: completionReward,
      runEnded: true,
    });
    setRunPhaseState("ended");
    pushLog(result.event);
    if (runMode === "checkpoint" && activeCheckpointRunId) {
      const endedAt = new Date().toISOString();
      setCheckpointHistory((prev) => {
        const next = normalizeCheckpointRuns(
          prev.map((run) =>
            run.runId === activeCheckpointRunId && !run.endedAt
              ? { ...run, endedAt }
              : run,
          ),
        );
        saveCheckpointRuns(next);
        return next;
      });
    }
    setResultHeadline(`${result.event.narrative} (+${completionReward} soul orbs)`);
    queueEventNotices(result.event);
  }, [
    activeCheckpointRunId,
    applyRunMetaRewards,
    gameState,
    pushLog,
    queueEventNotices,
    runMode,
  ]);

  const startRun = useCallback(
    (wheelEl?: HTMLDivElement | null, mode: RunMode = runMode) => {
      const bonuses = getRunStartBonuses(metaState.profile);
      const nextSeed = createRunSeed();
      const startedAt = new Date().toISOString();
      const nextRunId =
        mode === "checkpoint"
          ? `${Date.now()}-${nextSeed.toString(16)}`
          : null;

      const nextHistory = normalizeCheckpointRuns(
        [
          ...checkpointHistory.map((run) =>
            run.runId === activeCheckpointRunId && !run.endedAt
              ? { ...run, endedAt: startedAt }
              : run,
          ),
          ...(nextRunId
            ? [
                {
                  runId: nextRunId,
                  mode,
                  runSeed: nextSeed,
                  startedAt,
                  checkpoints: [],
                } satisfies CheckpointRunRecord,
              ]
            : []),
        ],
      );
      setCheckpointHistory(nextHistory);
      saveCheckpointRuns(nextHistory);

      setRunMode(mode);
      setRunSeed(nextSeed);
      setCheckpoints([]);
      setLuckPushState(0);
      setActiveCheckpointRunId(nextRunId);
      const startedState = GameEngine.createInitialState(nextSeed, bonuses);
      setGameState(startedState);
      setSelectedLocationId(null);
      setSelectedActionId(null);
      setRunPhaseState("map");
      setRunResult(null);
      setSpinning(false);
      setResultHeadline(
        `New ${formatRunMode(mode)} run started at Campfire. ${describeBonuses(bonuses)}${
          mode === "checkpoint" ? ` Run seed: ${nextSeed}.` : ""
        }`,
      );
      setLogs([INITIAL_LOG]);
      setNotices([
        {
          id: "notice-0",
          title: `New ${formatRunMode(mode)} run`,
          text: `The campfire is lit. ${describeBonuses(bonuses)} Mutator: ${
            GameEngine.getRunMutators(startedState)[0]?.name ?? "None"
          }.`,
          tone: "good",
        },
      ]);
      setLastEvent(null);
      setWheelSegments([]);
      logIdRef.current = 1;
      noticeIdRef.current = 1;
      wheelAnimatorRef.current.reset(wheelEl ?? null);
    },
    [activeCheckpointRunId, checkpointHistory, metaState.profile, runMode],
  );

  const resetRun = useCallback((wheelEl?: HTMLDivElement | null) => {
    startRun(wheelEl, runMode);
  }, [runMode, startRun]);

  const gambleMetaUpgrade = useCallback(() => {
    setMetaState((prev) => {
      const rolled = gambleSoulOrbs(prev.profile);
      return {
        profile: rolled.profile,
        lastGamble: rolled.result,
      };
    });
  }, []);

  const exportCheckpointHistory = useCallback(
    () => buildCheckpointExport(checkpointHistory),
    [checkpointHistory],
  );

  const importCheckpointHistory = useCallback(
    (raw: string) => {
      const parsed = parseCheckpointImport(raw);
      if (!parsed.ok) {
        return { ok: false, message: parsed.error };
      }

      const existingById = new Map(
        checkpointHistory.map((run) => [run.runId, run] as const),
      );
      for (const run of parsed.runs) {
        existingById.set(run.runId, run);
      }
      const merged = normalizeCheckpointRuns(Array.from(existingById.values()));
      setCheckpointHistory(merged);
      saveCheckpointRuns(merged);
      return {
        ok: true,
        message: `Imported ${parsed.runs.length} checkpoint run(s).`,
      };
    },
    [checkpointHistory],
  );

  const value = useMemo<GameSessionContextValue>(
    () => ({
      gameState,
      travelMap,
      routeLocations,
      currentLocation,
      actionOptions,
      selectedLocationId,
      selectedActionId,
      selectedActionOption,
      wheelSegments,
      relics,
      logs,
      notices,
      lastEvent,
      combat,
      combatChoices,
      runPhase,
      runResult,
      resultHeadline,
      spinning,
      canTravel,
      canSpin,
      metaProfile: metaState.profile,
      runStartBonuses,
      soulOrbs: metaState.profile.soulOrbs,
      lastRunSoulReward,
      lastMetaGamble: metaState.lastGamble,
      runMode,
      runSeed,
      checkpoints,
      checkpointHistory,
      luckPush,
      exportCheckpointHistory,
      importCheckpointHistory,
      setGrowthDoctrine,
      setLuckPush,
      pushNotice,
      dismissNotice,
      setRunPhase,
      selectLocation,
      travelToLocation,
      travelToSelectedLocation,
      selectAction,
      beginCombat,
      resolveCombatChoice,
      spinCurrentAction,
      cashOutRun,
      startRun,
      resetRun,
      gambleMetaUpgrade,
    }),
    [
      actionOptions,
      beginCombat,
      canTravel,
      canSpin,
      cashOutRun,
      combat,
      combatChoices,
      checkpoints,
      currentLocation,
      gambleMetaUpgrade,
      gameState,
      exportCheckpointHistory,
      importCheckpointHistory,
      luckPush,
      lastEvent,
      runPhase,
      runResult,
      lastRunSoulReward,
      logs,
      notices,
      metaState.lastGamble,
      metaState.profile,
      dismissNotice,
      pushNotice,
      resolveCombatChoice,
      relics,
      resetRun,
      resultHeadline,
      routeLocations,
      runMode,
      runSeed,
      runStartBonuses,
      setGrowthDoctrine,
      setLuckPush,
      setRunPhase,
      selectAction,
      selectLocation,
      selectedActionId,
      selectedActionOption,
      selectedLocationId,
      spinCurrentAction,
      spinning,
      startRun,
      travelMap,
      travelToLocation,
      travelToSelectedLocation,
      wheelSegments,
    ],
  );

  return <GameSessionContext.Provider value={value}>{children}</GameSessionContext.Provider>;
}

export function useGameSession() {
  const context = useContext(GameSessionContext);
  if (!context) {
    throw new Error("useGameSession must be used inside GameSessionProvider.");
  }
  return context;
}
