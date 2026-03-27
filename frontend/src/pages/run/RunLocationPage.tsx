import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ENEMIES_BY_ID,
  ENEMIES_BY_LOCATION,
  GameEngine,
  LOCATIONS,
  NPCS_BY_ID,
  NPCS_BY_LOCATION,
  type OutcomeDef,
} from "../../domain/game";
import { CombatActionStrip } from "../../components/run/combat/CombatActionStrip";
import { CombatHud } from "../../components/run/combat/CombatHud";
import { EncounterPhaseRail } from "../../components/run/encounter/EncounterPhaseRail";
import {
  buildRunSummary,
  buildSceneDescription,
  formatTag,
  formatTier,
  type EncounterPhase as EncounterRailPhase,
} from "../../components/run/encounter/encounterText";
import { NpcChatPanel } from "../../components/run/NpcChatPanel";
import { RunEventCard } from "../../components/run/RunEventCard";
import { OutcomeCaseSpinner } from "../../components/wheel/OutcomeCaseSpinner";
import { OutcomeWheel } from "../../components/wheel/OutcomeWheel";
import { WheelActionCard } from "../../components/wheel/WheelActionCard";
import { useGameSession } from "../../state/GameSessionContext";
import {
  describeActionOdds,
  describeLuckPushDelta,
  describeOutcomeEffects,
  formatActionStakes,
  formatLuckPushPreview,
  formatPercent,
  sortByChanceDesc,
  summarizeChances,
} from "./flowUtils";

type EncounterPhase = "arrival" | "dialogue" | "decision" | "combat" | "resolve" | "aftermath";

function getActionOutcomes(locationId: string, actionId: string | null): OutcomeDef[] {
  if (!actionId) return [];
  const location = LOCATIONS.find((entry) => entry.id === locationId);
  return location?.actions.find((entry) => entry.id === actionId)?.outcomes ?? [];
}

function getEncounterPhase(runPhase: string, hasArrival: boolean, hasDialogue: boolean, hasCombat: boolean): EncounterPhase {
  if (runPhase === "combat" && hasCombat) return "combat";
  if (runPhase === "dialogue" && hasDialogue) return "dialogue";
  if (runPhase === "arrival" && hasArrival) return "arrival";
  if (runPhase === "resolving") return "resolve";
  if (runPhase === "result" || runPhase === "ended") return "aftermath";
  return "decision";
}

export function RunLocationPage() {
  const navigate = useNavigate();
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const caseSpinnerRef = useRef<HTMLDivElement | null>(null);
  const [conversationEcho, setConversationEcho] = useState<string | null>(null);
  const session = useGameSession();
  const {
    gameState,
    routeLocations,
    currentLocation,
    selectedActionId,
    selectedActionOption,
    actionOptions,
    selectAction,
    lastEvent,
    combat,
    combatChoices,
    runPhase,
    setRunPhase,
    wheelSegments,
    spinning,
    canSpin,
    luckPush,
    setLuckPush,
    pushNotice,
    beginCombat,
    resolveCombatChoice,
    spinCurrentAction,
  } = session;

  if (!currentLocation) {
    return <section className="run-page"><section className="panel"><div className="panel-header"><h2>No Active Location</h2><p>Travel from the map before opening an encounter.</p></div><div className="button-row"><button type="button" className="btn primary" onClick={() => navigate("/run")}>Back To Map</button></div></section></section>;
  }

  const arrivalEvent = lastEvent?.eventKind === "travel" && lastEvent.locationId === currentLocation.id ? lastEvent : null;
  const latestActionEvent = lastEvent?.eventKind === "action" && lastEvent.locationId === currentLocation.id ? lastEvent : null;
  const locationNpcs = NPCS_BY_LOCATION[currentLocation.id] ?? [];
  const locationEnemies = ENEMIES_BY_LOCATION[currentLocation.id] ?? [];
  const activePhase = getEncounterPhase(runPhase, Boolean(arrivalEvent), locationNpcs.length > 0, Boolean(combat?.active));
  const railPhase: EncounterRailPhase =
    activePhase === "arrival" || activePhase === "dialogue" ? activePhase : "decision";
  const sceneEnemyId = combat?.enemyId ?? selectedActionOption?.metadata.enemyId ?? null;
  const sceneEnemy = sceneEnemyId ? ENEMIES_BY_ID[sceneEnemyId] : null;
  const combatReadyAction = Boolean(selectedActionOption?.available && selectedActionOption.metadata.enemyId);
  const openExits = routeLocations.map((location) => location.name).join(" | ");
  const selectedActionOutcomes = useMemo(() => getActionOutcomes(currentLocation.id, selectedActionId), [currentLocation.id, selectedActionId]);
  const selectedOutcomeRows = useMemo(() => selectedActionOutcomes.map((outcome) => ({
    id: outcome.id,
    label: outcome.label,
    chance: selectedActionOption?.wheelSegments.find((segment) => segment.id === outcome.id)?.chance ?? 0,
    effectsLabel: describeOutcomeEffects(outcome.effects),
  })).sort((left, right) => right.chance - left.chance), [selectedActionOption, selectedActionOutcomes]);
  const chanceSummary = useMemo(() => summarizeChances(selectedActionOption), [selectedActionOption]);
  const topSegments = useMemo(() => sortByChanceDesc(wheelSegments).slice(0, 4), [wheelSegments]);
  const baseActionOption = useMemo(() => selectedActionId ? GameEngine.getActionsForLocation(gameState, currentLocation.id, { luckPush: 0 }).find((action) => action.id === selectedActionId) ?? null : null, [currentLocation.id, gameState, selectedActionId]);
  const luckPreview = formatLuckPushPreview(gameState.luck, luckPush);
  const luckDelta = describeLuckPushDelta(baseActionOption, selectedActionOption);
  const sceneTags = Array.from(new Set([...(selectedActionOption?.metadata.plotTags ?? []), ...(arrivalEvent?.metadata.plotTags ?? []), ...(latestActionEvent?.metadata.plotTags ?? [])]));
  const storyGoals = useMemo(() => GameEngine.getStoryGoals(gameState), [gameState]);
  const matchingStoryGoals = useMemo(
    () =>
      storyGoals.filter((goal) =>
        goal.recommendedTags.some((tag) => sceneTags.some((sceneTag) => sceneTag.includes(tag))),
      ),
    [sceneTags, storyGoals],
  );
  const runSummary = buildRunSummary({
    hp: gameState.hp,
    maxHp: gameState.maxHp,
    gold: gameState.gold,
    luck: gameState.luck,
    floor: gameState.floor,
    level: gameState.level,
    corruption: gameState.corruption,
    locationName: currentLocation.name,
    lastEventLabel: lastEvent ? `${lastEvent.outcomeLabel} at ${lastEvent.locationName}` : undefined,
  });

  async function handleResolve(): Promise<void> {
    if (combatReadyAction) {
      const result = beginCombat();
      if (result.showResult) navigate("/run/result");
      return;
    }
    const didResolve = await spinCurrentAction({ wheelEl: wheelRef.current, caseSpinnerTrackEl: caseSpinnerRef.current });
    if (didResolve) navigate("/run/result");
  }

  function handleCombatChoice(choiceId: string): void {
    const result = resolveCombatChoice(choiceId);
    if (result.showResult) navigate("/run/result");
  }

  function handlePhaseSelect(phase: EncounterRailPhase): void {
    if (phase === "arrival") return void setRunPhase(arrivalEvent ? "arrival" : combat?.active ? "combat" : "decision");
    if (phase === "dialogue") return void (locationNpcs.length > 0 && setRunPhase("dialogue"));
    setRunPhase(combat?.active ? "combat" : "decision");
  }

  const luckControls = <div className="selection-box lottery-control-box"><p><strong>Luck push:</strong> {luckPush > 0 ? `Spend ${luckPush} luck` : "Off"}</p><p>{luckPreview}</p><p>{luckPush > 0 ? `Odds shift vs no push: ${luckDelta}` : "No odds shift applied."}</p><p><strong>Free push credits:</strong> {gameState.meta.freeLuckPushCredits}</p><div className="button-row">{[0, 1, 2, 3].map((value) => <button key={value} type="button" className={`btn ghost ${luckPush === value ? "active-luck-push" : ""}`} disabled={spinning || gameState.status !== "running" || gameState.luck < Math.max(0, value - gameState.meta.freeLuckPushCredits)} onClick={() => setLuckPush(value)}>{value === 0 ? "No Push" : `Spend ${value}`}</button>)}</div></div>;

  return (
    <section className="run-page run-location-page">
      <section className={`panel run-page-banner location-banner location-banner-${currentLocation.biome} location-scene-hero`}>
        <div className="location-scene-hero-grid">
          <div className="panel-header">
            <p className="section-kicker">{currentLocation.name}</p>
            <h2>{combat?.active ? `${currentLocation.name}: combat live` : currentLocation.name}</h2>
            <p>{currentLocation.flavor}</p>
            <p>{buildSceneDescription(selectedActionOption?.metadata)}</p>
          </div>
          <div className="selection-box location-scene-summary">
            <p><strong>Run summary:</strong> {runSummary}</p>
            <p><strong>Open exits:</strong> {openExits || "None"}</p>
            <p><strong>Scene focus:</strong> {combat?.active ? combat.actionName : selectedActionOption?.name ?? "No action locked in"}</p>
            {conversationEcho && <p><strong>Latest whisper:</strong> {conversationEcho}</p>}
          </div>
        </div>
        <div className="location-scene-strip">
          {locationNpcs.map((npc) => <span key={npc.id} className="scene-chip">NPC: {npc.name}</span>)}
          {locationEnemies.map((enemy) => <span key={enemy.id} className="scene-chip danger">Threat: {enemy.name}</span>)}
          {sceneTags.map((tag) => <span key={tag} className="scene-chip muted">{formatTag(tag)}</span>)}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <p className="section-kicker">Encounter Flow</p>
          <h2>{combat?.active ? "Combat table" : "Encounter flow"}</h2>
          <p>{combat?.active ? "The hostile beat is locked. Choose one tactical gamble per round." : "Read the room, talk if needed, then resolve one action."}</p>
        </div>
        <EncounterPhaseRail phases={[
          { id: "arrival" as const, label: "Arrival", available: Boolean(arrivalEvent) },
          { id: "dialogue" as const, label: "Dialogue", available: locationNpcs.length > 0 },
          { id: "decision" as const, label: combat?.active ? "Combat" : "Decision", available: true },
        ]} activePhase={railPhase} onSelectPhase={handlePhaseSelect} />
      </section>

      {activePhase === "arrival" && arrivalEvent && <section className="panel"><RunEventCard event={arrivalEvent} title="Arrival" /><div className="button-row">{locationNpcs.length > 0 && <button type="button" className="btn ghost" onClick={() => setRunPhase("dialogue")}>Talk First</button>}<button type="button" className="btn primary" onClick={() => setRunPhase("decision")}>Choose An Action</button></div></section>}

      {activePhase === "dialogue" && locationNpcs.length > 0 && (
        <div className="run-location-phase-grid">
          <NpcChatPanel locationId={currentLocation.id} locationName={currentLocation.name} locationFlavor={currentLocation.flavor} runSummary={runSummary} npcs={locationNpcs.map((npc) => ({ npcId: npc.id, npcName: npc.name, npcRole: npc.role }))} onInteraction={(npcId, message) => { setConversationEcho(message); pushNotice({ title: `${NPCS_BY_ID[npcId]?.name ?? "Traveler"} replies`, text: message, tone: "mixed" }); }} />
          <section className="panel"><div className="panel-header"><h2>Dialogue Notes</h2><p>Keep leverage readable before you lock the action.</p></div><div className="selection-box"><p><strong>Pressure watch:</strong> {sceneTags.length > 0 ? sceneTags.map(formatTag).join(", ") : "Quiet for now."}</p><p><strong>Open exits:</strong> {openExits || "None"}</p></div><div className="button-row"><button type="button" className="btn primary" onClick={() => setRunPhase("decision")}>Lock An Action</button></div></section>
        </div>
      )}

      {combat?.active && activePhase === "combat" && (
        <div className="run-location-scene-grid">
          <section className="panel"><div className="panel-header"><h2>Locked Beat</h2><p>The action deck stays visible, but the fight owns the room now.</p></div><div className="action-list">{actionOptions.map((action) => <WheelActionCard key={action.id} action={action} selected={action.id === selectedActionId} onSelect={selectAction} disabled />)}</div></section>
          <section className="panel location-combat-stage"><div className="panel-header"><h2>Tactical Combat</h2><p>Compact round view, helper tells, and tactical gambling choices.</p></div><div className="combat-stage"><CombatHud combat={combat} headline={session.resultHeadline} />{luckControls}{combat.notes.length > 0 && <div className="selection-box"><p><strong>Round notes:</strong> {combat.notes.join(" ")}</p></div>}<CombatActionStrip choices={combatChoices} resolving={spinning} onChoose={handleCombatChoice} /></div></section>
          <section className="panel"><div className="panel-header"><h2>Combat Ledger</h2><p>Pressure and helper context stay visible beside the choices.</p></div><div className="selection-box"><p><strong>Enemy:</strong> {sceneEnemy?.name ?? combat.enemyName}</p><p><strong>Threat:</strong> {sceneEnemy?.threat ?? combat.summary}</p><p><strong>Plot threads:</strong> {sceneTags.length > 0 ? sceneTags.map(formatTag).join(", ") : "None loud yet."}</p></div>{storyGoals.length > 0 && <div className="selection-box"><p><strong>Story pressure</strong></p>{storyGoals.map((goal) => <p key={goal.id}><strong>{goal.title}</strong>: {goal.progressLabel} | {goal.rewardPreview}</p>)}</div>}{sceneEnemy && <div className="selection-box"><p><strong>{sceneEnemy.name}</strong> - {sceneEnemy.role}</p><p>{sceneEnemy.threat}</p><p>{formatTier(sceneEnemy.hpTier)} health pressure. {sceneEnemy.flavor}</p></div>}{combat.helper && <div className="selection-box"><p><strong>Helper:</strong> {combat.helper.name}</p><p>{combat.helper.pressure ?? "Waiting for the opening."}</p>{combat.helper.note && <p>{combat.helper.note}</p>}</div>}</section>
        </div>
      )}

      {!combat?.active && (activePhase === "decision" || activePhase === "resolve") && (
        <div className="run-location-scene-grid">
          <section className="panel"><div className="panel-header"><h2>Action Deck</h2><p>Pick one scene to resolve.</p></div><div className="action-list">{actionOptions.map((action) => <WheelActionCard key={action.id} action={action} selected={action.id === selectedActionId} onSelect={selectAction} disabled={spinning || gameState.status !== "running"} />)}</div><div className="selection-box"><p><strong>Selected action:</strong> {selectedActionOption?.name ?? "None"}</p><p><strong>Cost:</strong> {selectedActionOption?.costLabel ?? "None"}</p><p><strong>Stakes:</strong> {formatActionStakes(selectedActionOption?.metadata)}</p><p><strong>Odds:</strong> {describeActionOdds(selectedActionOption)}</p><p><strong>Requirements:</strong> {selectedActionOption?.requirementsLabel ?? "None"}</p><p><strong>Ready:</strong> {selectedActionOption ? selectedActionOption.available ? "Yes" : selectedActionOption.blockedReason ?? "No" : "Choose an action"}</p></div></section>
          <section className="panel location-resolve-stage"><div className="panel-header"><h2>{combatReadyAction ? "Combat Table" : "Wheel Of Fate"}</h2><p>{combatReadyAction ? "This hostile action opens combat instead of ending on one spin." : "Resolve the gamble cleanly here."}</p></div><div className="lottery-stage">{combatReadyAction ? <><div className="selection-box combat-primer"><p><strong>Enemy:</strong> {sceneEnemy?.name ?? "Unknown foe"}</p><p><strong>Threat read:</strong> {sceneEnemy?.threat ?? "Hostile exchange"}</p><p><strong>Combat note:</strong> Deal in to open the tactical round loop.</p></div>{luckControls}{selectedOutcomeRows.slice(0, 3).map((outcome) => <p key={outcome.id}><strong>{outcome.label}</strong> ({formatPercent(outcome.chance)}): {outcome.effectsLabel}</p>)}</> : <><div className="lottery-stage-lights" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <span key={index} className="lottery-stage-light" />)}</div>{selectedActionOption ? <div className="chance-grid chance-grid-hero"><span className="chance-chip tone-jackpot">Jackpot {formatPercent(chanceSummary.jackpot)}</span><span className="chance-chip tone-good">Good {formatPercent(chanceSummary.good)}</span><span className="chance-chip tone-mixed">Mixed {formatPercent(chanceSummary.mixed)}</span><span className="chance-chip tone-bad">Bad {formatPercent(chanceSummary.bad)}</span><span className="chance-chip tone-disaster">Disaster {formatPercent(chanceSummary.disaster)}</span></div> : <div className="selection-box"><p>Pick an action to see the omen board.</p></div>}{luckControls}{topSegments.length > 0 && <div className="lottery-odds-ticker">{topSegments.map((segment) => <span key={segment.id} className={`lottery-odds-chip tone-${segment.tone}`}>{segment.label} {formatPercent(segment.chance)}</span>)}</div>}<div className="flow-viz-frame lottery-stage-frame"><div className="wheel-stage-grid"><OutcomeWheel ref={wheelRef} segments={wheelSegments} /><OutcomeCaseSpinner ref={caseSpinnerRef} segments={wheelSegments} /></div></div></>}<div className="button-row"><button type="button" className="btn primary" disabled={!selectedActionOption || !selectedActionOption.available || (!combatReadyAction && !canSpin)} onClick={() => void handleResolve()}>{combatReadyAction ? "Deal In" : spinning ? "Resolving..." : "Turn The Wheel"}</button></div></div></section>
          <section className="panel"><div className="panel-header"><h2>Scene Ledger</h2><p>Keep the room readable.</p></div><div className="selection-box"><p><strong>Run summary:</strong> {runSummary}</p><p><strong>Scene focus:</strong> {buildSceneDescription(selectedActionOption?.metadata)}</p><p><strong>Plot threads:</strong> {sceneTags.length > 0 ? sceneTags.map(formatTag).join(", ") : "None loud yet."}</p><p><strong>Doctrine:</strong> {gameState.growthDoctrineId}</p></div>{storyGoals.length > 0 && <div className="selection-box"><p><strong>Story pressure</strong></p>{storyGoals.map((goal) => <p key={goal.id}><strong>{goal.title}</strong>: {goal.progressLabel} | reward {goal.rewardPreview}</p>)}{matchingStoryGoals.length > 0 && <p><strong>This scene advances:</strong> {matchingStoryGoals.map((goal) => goal.title).join(" | ")}</p>}</div>}{locationEnemies.length > 0 && <div className="scene-watch-list">{locationEnemies.map((enemy) => <article key={enemy.id} className="scene-watch-card"><p><strong>{enemy.name}</strong> - {enemy.role}</p><p>{enemy.threat}</p><p>{formatTier(enemy.hpTier)} health pressure. {enemy.flavor}</p></article>)}</div>}</section>
        </div>
      )}

      {activePhase === "aftermath" && <section className="panel"><div className="panel-header"><h2>Aftermath Ready</h2><p>The latest beat has resolved. Open the result page for the clean handoff.</p></div><div className="button-row"><button type="button" className="btn primary" onClick={() => navigate("/run/result")}>Open Result</button><button type="button" className="btn ghost" onClick={() => navigate("/run")}>Back To Map</button></div></section>}
    </section>
  );
}
