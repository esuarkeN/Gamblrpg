import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { CHARACTER_ATTRIBUTE_DEFS, GameEngine } from "../../domain/game";
import { LogList } from "../../components/character/LogList";
import { RelicList } from "../../components/character/RelicList";
import { useGameSession } from "../../state/GameSessionContext";

export function RunCharacterPage() {
  const navigate = useNavigate();
  const {
    gameState,
    currentLocation,
    selectedActionOption,
    relics,
    logs,
    resultHeadline,
    runMode,
    runSeed,
    lastEvent,
    setGrowthDoctrine,
  } = useGameSession();
  const storyForecast = useMemo(() => GameEngine.getStoryForecast(gameState), [gameState]);
  const storyGoals = useMemo(() => GameEngine.getStoryGoals(gameState), [gameState]);
  const activeMutator = useMemo(() => GameEngine.getRunMutators(gameState)[0] ?? null, [gameState]);
  const activeSynergies = useMemo(
    () => GameEngine.getActiveRelicSynergies(gameState),
    [gameState],
  );
  const doctrines = useMemo(() => GameEngine.getGrowthDoctrines(), []);
  const selectedDoctrine = doctrines.find((doctrine) => doctrine.id === gameState.growthDoctrineId);

  const locationLabel = currentLocation
    ? `${currentLocation.name} (${currentLocation.biome})`
    : "No location pinned";

  return (
    <section className="character-grid run-character-grid">
      <section className="panel">
        <div className="panel-header">
          <p className="section-kicker">Adventurer Sheet</p>
          <h2>{gameState.status === "running" ? "Current Run" : "Run Paused"}</h2>
          <p>Live character state, inventory, and the last beat that shaped the road.</p>
        </div>

        <div className="selection-box">
          <p>
            <strong>Status:</strong> {gameState.status}
          </p>
          <p>
            <strong>Mode:</strong> {runMode === "chaos" ? "Chaos" : "Checkpoint"}
          </p>
          <p>
            <strong>Seed:</strong> {runSeed}
          </p>
          <p>
            <strong>Turn:</strong> {gameState.turn}
          </p>
          <p>
            <strong>Location:</strong> {locationLabel}
          </p>
          <p>
            <strong>Current HP:</strong> {gameState.hp}/{gameState.maxHp}
          </p>
          <p>
            <strong>Gold:</strong> {gameState.gold}
          </p>
          <p>
            <strong>Luck:</strong> {gameState.luck}
          </p>
          <p>
            <strong>XP:</strong> {gameState.xp}/{gameState.xpToLevel}
          </p>
          <p>
            <strong>Growth doctrine:</strong> {selectedDoctrine?.name ?? "Balanced"}
          </p>
          <p>
            <strong>Free push credits:</strong> {gameState.meta.freeLuckPushCredits}
          </p>
          <p>
            <strong>Relic cap:</strong> {4 + gameState.meta.relicCapacityBonus}
          </p>
          <p>
            <strong>Story pressure:</strong>{" "}
            {storyForecast.length > 0 ? storyForecast.join(" | ") : "Quiet for now."}
          </p>
          {activeMutator && (
            <>
              <p>
                <strong>Run mutator:</strong> {activeMutator.name}
              </p>
              <p>{activeMutator.description}</p>
            </>
          )}
          <p>
            <strong>Last beat:</strong> {lastEvent ? `${lastEvent.outcomeLabel} at ${lastEvent.locationName}` : resultHeadline}
          </p>
          {selectedActionOption && (
            <p>
              <strong>Locked action:</strong> {selectedActionOption.name}
            </p>
          )}
          {gameState.ending && (
            <>
              <p>
                <strong>Ending:</strong> {gameState.ending.title}
              </p>
              <p>{gameState.ending.epilogue}</p>
            </>
          )}
        </div>

        <div className="selection-box">
          <p>
            <strong>Doctrine control</strong>
          </p>
          <div className="button-row">
            {doctrines.map((doctrine) => (
              <button
                key={doctrine.id}
                type="button"
                className={`btn ghost ${
                  doctrine.id === gameState.growthDoctrineId ? "active-luck-push" : ""
                }`}
                disabled={gameState.turn > 0 || gameState.status !== "running"}
                onClick={() => setGrowthDoctrine(doctrine.id)}
              >
                {doctrine.name}
              </button>
            ))}
          </div>
          <p>{selectedDoctrine?.description}</p>
        </div>

        <div className="selection-box">
          <p>
            <strong>Active story goals</strong>
          </p>
          {storyGoals.length === 0 ? (
            <p>No loud pressure yet. Keep pushing the route.</p>
          ) : (
            storyGoals.map((goal) => (
              <div key={goal.id}>
                <p>
                  <strong>{goal.title}</strong>
                </p>
                <p>{goal.pressureLabel}</p>
                <p>{goal.targetLabel}</p>
                <p>
                  <strong>Progress:</strong> {goal.progressLabel}
                </p>
                <p>
                  <strong>Reward:</strong> {goal.rewardPreview}
                </p>
                <p>
                  <strong>Recommended:</strong> {goal.recommendedLocations.join(" | ")}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="attribute-grid">
          {CHARACTER_ATTRIBUTE_DEFS.map((attribute) => (
            <article key={attribute.key} className="attribute-card">
              <p className="attribute-label">{attribute.label}</p>
              <p className="attribute-value">{gameState.attributes[attribute.key]}</p>
              <p className="attribute-desc">{attribute.description}</p>
            </article>
          ))}
        </div>

        <div className="button-row">
          <button type="button" className="btn primary" onClick={() => navigate("/run")}>
            Back To Map
          </button>
          <button type="button" className="btn ghost" onClick={() => navigate("/run/result")}>
            View Result
          </button>
          <button type="button" className="btn ghost" onClick={() => navigate("/character")}>
            Open Chronicle
          </button>
          <button type="button" className="btn ghost" onClick={() => navigate("/meta")}>
            Return To Meta
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <p className="section-kicker">Satchel</p>
          <h2>Relics And Chronicle</h2>
          <p>Everything carried forward from the current pilgrimage.</p>
        </div>

        <RelicList relics={relics} synergies={activeSynergies} />
        <LogList logs={logs} />
      </section>
    </section>
  );
}
