import { useNavigate } from "react-router-dom";
import { RunEventCard } from "../../components/run/RunEventCard";
import { useGameSession } from "../../state/GameSessionContext";

function formatRunMode(mode: string): string {
  return mode === "checkpoint" ? "Checkpoint Chronicle" : "Chaos Pilgrimage";
}

export function RunResultPage() {
  const navigate = useNavigate();
  const {
    gameState,
    lastEvent,
    runResult,
    resultHeadline,
    lastRunSoulReward,
    runMode,
    runSeed,
    checkpointHistory,
    setRunPhase,
    startRun,
  } = useGameSession();

  const summaryEvent = runResult?.event ?? (gameState.status === "running" ? null : lastEvent);
  const hasEndedRun =
    runResult?.runEnded ?? (gameState.status !== "running" || Boolean(gameState.ending));
  const soulReward = runResult?.soulReward ?? lastRunSoulReward ?? null;
  const title = gameState.ending?.title ?? summaryEvent?.outcomeLabel ?? "Run result";
  const subtitle =
    gameState.ending?.epilogue ??
    summaryEvent?.narrative ??
    "The wheel has settled and the road is quiet for a moment.";

  return (
    <section className="run-page run-result-page">
      <header className="panel run-page-banner">
        <div className="panel-header">
          <p className="section-kicker">{hasEndedRun ? "Aftermath" : "Mid-run review"}</p>
          <h1>{title}</h1>
          <p>
            {hasEndedRun
              ? subtitle
              : summaryEvent
                ? `${subtitle} The run is still active, so this is the last resolved beat.`
                : "The run is still active. Resolve a scene to populate this page."}
          </p>
          <p className="muted">{resultHeadline}</p>
        </div>
      </header>

      <div className="run-result-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>Run Ledger</h2>
            <p>{hasEndedRun ? "What the run paid out and how it closed." : "What the last resolved beat has paid out so far."}</p>
          </div>
          <div className="selection-box">
            <p>
              <strong>Mode:</strong> {formatRunMode(runMode)}
            </p>
            <p>
              <strong>Seed:</strong> {runSeed}
            </p>
            <p>
              <strong>Status:</strong> {hasEndedRun ? "Closed" : "Still active"}
            </p>
            <p>
              <strong>Checkpoint runs stored:</strong> {checkpointHistory.length}
            </p>
            <p>
              <strong>Soul orb reward:</strong>{" "}
              {soulReward !== null ? `+${soulReward}` : "Pending until the run ends"}
            </p>
          </div>

          <div className="button-row">
            {hasEndedRun ? (
              <>
                <button type="button" className="btn primary" onClick={() => navigate("/meta")}>
                  Return To Meta
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => {
                    startRun();
                    navigate("/run");
                  }}
                >
                  New Pilgrimage
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => {
                    setRunPhase("map");
                    navigate("/run");
                  }}
                >
                  Back To Map
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => {
                    setRunPhase("decision");
                    navigate("/run/location");
                  }}
                >
                  Reopen Encounter
                </button>
              </>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>{hasEndedRun ? "Final Beat" : "Latest Beat"}</h2>
            <p>
              {hasEndedRun
                ? "The last resolved encounter is kept here so the outcome stays readable."
                : "The run is still active, so this is only the latest resolved encounter."}
            </p>
          </div>
          {summaryEvent ? (
            <RunEventCard
              event={summaryEvent}
              title={summaryEvent.eventKind === "action" ? "Resolved action" : "Resolved travel"}
            />
          ) : (
            <div className="selection-box">
              <p>No encounter has been resolved yet.</p>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
