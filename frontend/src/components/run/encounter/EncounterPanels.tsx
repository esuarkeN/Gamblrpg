import {
  type ActionEvent,
  type ActionOption,
  type GameState,
  type RouteLocation,
  type Tone,
  type WheelSegment,
} from "../../../domain/game";
import { RunEventCard } from "../RunEventCard";
import { NpcChatPanel } from "../NpcChatPanel";
import { WheelActionCard } from "../../wheel/WheelActionCard";
import { formatPercent } from "../../../pages/run/flowUtils";
import { formatTag, formatTier } from "./encounterText";

type EncounterNpc = {
  npcId: string;
  npcName: string;
  npcRole?: string;
};

type EncounterEnemy = {
  id: string;
  name: string;
  role: string;
  threat: string;
  hpTier: string;
  flavor: string;
};

type ChanceSummary = Record<Tone, number>;

interface EncounterArrivalPanelProps {
  currentLocation: RouteLocation;
  locationLabel: string;
  locationDescription: string;
  arrivalEvent: ActionEvent | null;
  openExits: string;
  activePlotTags: string[];
  locationNpcs: EncounterNpc[];
  locationEnemies: EncounterEnemy[];
  selectedActionName: string | null;
  sceneDescription: string;
  onGoToDialogue: () => void;
  onGoToDecision: () => void;
}

export function EncounterArrivalPanel({
  currentLocation,
  locationLabel,
  locationDescription,
  arrivalEvent,
  openExits,
  activePlotTags,
  locationNpcs,
  locationEnemies,
  selectedActionName,
  sceneDescription,
  onGoToDialogue,
  onGoToDecision,
}: EncounterArrivalPanelProps) {
  const arrivalTitle =
    arrivalEvent && (arrivalEvent.outcomeTone === "bad" || arrivalEvent.outcomeTone === "disaster")
      ? "Roadside encounter"
      : "Arrival";

  return (
    <section className="panel encounter-stage-panel">
      <div className="panel-header">
        <p className="section-kicker">{locationLabel}</p>
        <h2>{currentLocation.name}</h2>
        <p>{currentLocation.flavor}</p>
        <p className="location-scene-copy">{locationDescription}</p>
      </div>

      <div className="selection-box">
        <p>
          <strong>Travel hint:</strong> {currentLocation.travelHint}
        </p>
        <p>
          <strong>Open exits:</strong> {openExits || "None"}
        </p>
        <p>
          <strong>Selected scene:</strong> {selectedActionName ?? "No action locked in"}
        </p>
        <p>{sceneDescription}</p>
      </div>

      <div className="location-scene-strip">
        {locationNpcs.map((npc) => (
          <span key={npc.npcId} className="scene-chip">
            NPC: {npc.npcName}
          </span>
        ))}
        {locationEnemies.map((enemy) => (
          <span key={enemy.id} className="scene-chip danger">
            Threat: {enemy.name}
          </span>
        ))}
        {activePlotTags.map((tag) => (
          <span key={tag} className="scene-chip muted">
            {formatTag(tag)}
          </span>
        ))}
      </div>

      {arrivalEvent && <RunEventCard event={arrivalEvent} title={arrivalTitle} />}

      <div className="button-row">
        <button
          type="button"
          className="btn ghost"
          onClick={onGoToDialogue}
          disabled={locationNpcs.length === 0}
        >
          Enter Dialogue
        </button>
        <button type="button" className="btn primary" onClick={onGoToDecision}>
          Plan the Next Move
        </button>
      </div>
    </section>
  );
}

interface EncounterDialoguePanelProps {
  currentLocation: RouteLocation;
  locationFlavor: string;
  runSummary: string;
  locationNpcs: EncounterNpc[];
  onInteraction: (npcId: string, message: string) => void;
  conversationEcho: string | null;
  onGoToDecision: () => void;
}

export function EncounterDialoguePanel({
  currentLocation,
  locationFlavor,
  runSummary,
  locationNpcs,
  onInteraction,
  conversationEcho,
  onGoToDecision,
}: EncounterDialoguePanelProps) {
  if (locationNpcs.length === 0) {
    return (
      <section className="panel encounter-stage-panel">
        <div className="panel-header">
          <p className="section-kicker">Dialogue</p>
          <h2>No one to talk to</h2>
          <p>This node is all danger and no friendly fireside counsel.</p>
        </div>
        <div className="selection-box">
          <p>Travel to Camp, Tavern, or Market to open a live conversation inside the run.</p>
        </div>
        <div className="button-row">
          <button type="button" className="btn primary" onClick={onGoToDecision}>
            Go to Decision
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="encounter-stage-panel">
      <NpcChatPanel
        locationId={currentLocation.id}
        locationName={currentLocation.name}
        locationFlavor={locationFlavor}
        runSummary={runSummary}
        npcs={locationNpcs}
        onInteraction={onInteraction}
      />
      {conversationEcho && (
        <div className="selection-box">
          <p>
            <strong>Latest whisper:</strong> {conversationEcho}
          </p>
        </div>
      )}
      <div className="button-row">
        <button type="button" className="btn primary" onClick={onGoToDecision}>
          Plan the Next Move
        </button>
      </div>
    </section>
  );
}

interface EncounterDecisionPanelProps {
  actionOptions: ActionOption[];
  selectedActionId: string | null;
  selectedActionOption: ActionOption | null;
  selectAction: (actionId: string) => void;
  spinning: boolean;
  gameState: GameState;
  recommendation: { action: ActionOption; score: number } | null;
  sceneNpc: { name: string; role: string } | null;
  sceneEnemy: { name: string; threat: string } | null;
  activePlotTags: string[];
  locationEnemies: EncounterEnemy[];
  onGoToResolve: () => void;
}

export function EncounterDecisionPanel({
  actionOptions,
  selectedActionId,
  selectedActionOption,
  selectAction,
  spinning,
  gameState,
  recommendation,
  sceneNpc,
  sceneEnemy,
  activePlotTags,
  locationEnemies,
  onGoToResolve,
}: EncounterDecisionPanelProps) {
  return (
    <section className="panel encounter-stage-panel">
      <div className="panel-header">
        <p className="section-kicker">Decision</p>
        <h2>Scene Deck</h2>
        <p>Choose the move, then hand the outcome to fate.</p>
      </div>

      {actionOptions.length === 0 ? (
        <div className="selection-box">
          <p>No actions are available at this node.</p>
        </div>
      ) : (
        <div className="action-list">
          {actionOptions.map((action) => (
            <WheelActionCard
              key={action.id}
              action={action}
              selected={action.id === selectedActionId}
              onSelect={selectAction}
              disabled={spinning || gameState.status !== "running"}
            />
          ))}
        </div>
      )}

      <div className="selection-box">
        <p>
          <strong>Selected action:</strong> {selectedActionOption?.name ?? "None"}
        </p>
        <p>
          <strong>Cost:</strong> {selectedActionOption?.costLabel ?? "None"}
        </p>
        <p>
          <strong>Requirements:</strong> {selectedActionOption?.requirementsLabel ?? "None"}
        </p>
        <p>
          <strong>Ready:</strong>{" "}
          {selectedActionOption
            ? selectedActionOption.available
              ? "Yes"
              : selectedActionOption.blockedReason ?? "No"
            : "Choose an action"}
        </p>
        {sceneNpc && (
          <p>
            <strong>NPC lead:</strong> {sceneNpc.name} - {sceneNpc.role}
          </p>
        )}
        {sceneEnemy && (
          <p>
            <strong>Pressure target:</strong> {sceneEnemy.name} - {sceneEnemy.threat}
          </p>
        )}
        {(selectedActionOption?.metadata.encounterTier || selectedActionOption?.metadata.hpTier) && (
          <p>
            <strong>Threat profile:</strong> {formatTier(selectedActionOption?.metadata.encounterTier) ?? "unknown"} stakes /{" "}
            {formatTier(selectedActionOption?.metadata.hpTier) ?? "unknown"} health
          </p>
        )}
        {recommendation && (
          <p>
            <strong>Flow assist:</strong> {recommendation.action.name} has the strongest weighted upside right now.
          </p>
        )}
        {activePlotTags.length > 0 && (
          <p>
            <strong>Plot threads:</strong> {activePlotTags.map(formatTag).join(", ")}
          </p>
        )}
      </div>

      <section className="selection-box pressure-watch">
        <p>
          <strong>Pressure watch:</strong>{" "}
          {locationEnemies.length > 0 ? "Named threats are active." : "No loud plot threads yet."}
        </p>
        {locationEnemies.length > 0 ? (
          <div className="scene-watch-list">
            {locationEnemies.map((enemy) => (
              <article key={enemy.id} className="scene-watch-card">
                <p>
                  <strong>{enemy.name}</strong> - {enemy.role}
                </p>
                <p>{enemy.threat}</p>
                <p>
                  {formatTier(enemy.hpTier) ?? "unknown"} health pressure. {enemy.flavor}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p>This node is lighter on named threats, so the variance is coming from the wheel.</p>
        )}
      </section>

      <div className="button-row">
        <button type="button" className="btn primary" onClick={onGoToResolve} disabled={!selectedActionOption}>
          Prepare the Roll
        </button>
      </div>
    </section>
  );
}

interface EncounterResolvePanelProps {
  selectedActionOption: ActionOption | null;
  chanceSummary: ChanceSummary;
  luckPush: number;
  setLuckPush: (value: number) => void;
  spinning: boolean;
  gameState: GameState;
  topSegments: WheelSegment[];
  onResolve: () => void;
  onBackToDecision: () => void;
}

export function EncounterResolvePanel({
  selectedActionOption,
  chanceSummary,
  luckPush,
  setLuckPush,
  spinning,
  gameState,
  topSegments,
  onResolve,
  onBackToDecision,
}: EncounterResolvePanelProps) {
  return (
    <section className="panel encounter-stage-panel">
      <div className="panel-header">
        <p className="section-kicker">Resolving</p>
        <h2>Turn the Wheel</h2>
        <p>The wheel resolves off-screen here so the page can stay focused on the scene.</p>
      </div>

      <div className="selection-box">
        <p>
          <strong>Selected action:</strong> {selectedActionOption?.name ?? "None"}
        </p>
        <p>{selectedActionOption?.description ?? "Choose an action before resolving."}</p>
      </div>

      {selectedActionOption && (
        <div className="chance-grid chance-grid-hero">
          <span className="chance-chip tone-jackpot">Jackpot {formatPercent(chanceSummary.jackpot)}</span>
          <span className="chance-chip tone-good">Good {formatPercent(chanceSummary.good)}</span>
          <span className="chance-chip tone-mixed">Mixed {formatPercent(chanceSummary.mixed)}</span>
          <span className="chance-chip tone-bad">Bad {formatPercent(chanceSummary.bad)}</span>
          <span className="chance-chip tone-disaster">Disaster {formatPercent(chanceSummary.disaster)}</span>
        </div>
      )}

      <div className="selection-box lottery-control-box">
        <p>
          <strong>Luck Push:</strong> {luckPush}{" "}
          {luckPush > 0 ? `(cost ${luckPush} luck per gamble)` : "(off)"}
        </p>
        <div className="button-row">
          {[0, 1, 2, 3].map((value) => (
            <button
              key={value}
              type="button"
              className={`btn ghost ${luckPush === value ? "active-luck-push" : ""}`}
              disabled={spinning || gameState.status !== "running" || gameState.luck < value}
              onClick={() => setLuckPush(value)}
            >
              {value === 0 ? "Push Off" : `Push ${value}`}
            </button>
          ))}
        </div>
      </div>

      {topSegments.length > 0 && (
        <div className="lottery-odds-ticker">
          {topSegments.map((segment) => (
            <span key={segment.id} className={`lottery-odds-chip tone-${segment.tone}`}>
              {segment.label} {formatPercent(segment.chance)}
            </span>
          ))}
        </div>
      )}

      <div className="selection-box">
        <p>
          <strong>Resolution note:</strong> the final result will be shown on the dedicated result screen.
        </p>
      </div>

      <div className="button-row">
        <button type="button" className="btn ghost" onClick={onBackToDecision}>
          Back to Decision
        </button>
        <button type="button" className="btn primary" disabled={!selectedActionOption || spinning} onClick={onResolve}>
          {spinning ? "Resolving..." : "Turn the Wheel"}
        </button>
      </div>
    </section>
  );
}
