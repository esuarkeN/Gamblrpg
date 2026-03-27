import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useGameSession } from "../state/GameSessionContext";

export function CharacterPage() {
  const navigate = useNavigate();
  const {
    checkpointHistory,
    checkpoints,
    exportCheckpointHistory,
    importCheckpointHistory,
    runMode,
    runSeed,
  } = useGameSession();

  const [exportMessage, setExportMessage] = useState("");
  const [importMessage, setImportMessage] = useState("");
  const [importPayload, setImportPayload] = useState("");
  const [replayRunId, setReplayRunId] = useState("");
  const [replayStepIndex, setReplayStepIndex] = useState(0);

  useEffect(() => {
    if (checkpointHistory.length === 0) {
      setReplayRunId("");
      setReplayStepIndex(0);
      return;
    }
    if (!checkpointHistory.some((run) => run.runId === replayRunId)) {
      setReplayRunId(checkpointHistory[0].runId);
      setReplayStepIndex(0);
    }
  }, [checkpointHistory, replayRunId]);

  const replayRun = checkpointHistory.find((run) => run.runId === replayRunId) ?? null;
  const replaySteps = replayRun?.checkpoints ?? [];
  const replayStep =
    replaySteps.length > 0 ? replaySteps[Math.min(replayStepIndex, replaySteps.length - 1)] : null;

  async function copyCheckpointJson(): Promise<void> {
    const payload = exportCheckpointHistory();
    if (!navigator.clipboard?.writeText) {
      setExportMessage("Clipboard is unavailable in this browser context.");
      return;
    }

    try {
      await navigator.clipboard.writeText(payload);
      setExportMessage("Checkpoint JSON copied to clipboard.");
    } catch {
      setExportMessage("Failed to copy checkpoint JSON.");
    }
  }

  function downloadCheckpointJson(): void {
    const payload = exportCheckpointHistory();
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    link.href = url;
    link.download = `gamblrpg-checkpoints-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportMessage("Checkpoint JSON downloaded.");
  }

  function importFromTextarea(): void {
    const result = importCheckpointHistory(importPayload);
    setImportMessage(result.message);
    if (result.ok) {
      setImportPayload("");
    }
  }

  async function importFromFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const raw = await file.text();
      const result = importCheckpointHistory(raw);
      setImportMessage(result.message);
    } catch {
      setImportMessage("Failed to read selected file.");
    } finally {
      event.target.value = "";
    }
  }

  return (
    <section className="character-grid">
      <section className="panel">
        <div className="panel-header">
          <p className="section-kicker">Archive</p>
          <h2>Chronicle Replay</h2>
          <p>
            Store, import, and inspect completed checkpoint runs here. The live adventurer sheet
            now lives inside the run shell.
          </p>
        </div>

        <div className="selection-box">
          <p>
            <strong>Archive mode:</strong> {runMode === "chaos" ? "Chaos" : "Checkpoint"}
          </p>
          <p>
            <strong>Current seed:</strong> {runSeed}
          </p>
          <p>
            <strong>Stored checkpoint runs:</strong> {checkpointHistory.length}
          </p>
          <p>
            <strong>Current run checkpoints:</strong> {checkpoints.length}
          </p>
        </div>

        <div className="selection-box">
          <p>
            <strong>Import or export checkpoint history</strong>
          </p>
          <div className="button-row">
            <button type="button" className="btn ghost" onClick={() => void copyCheckpointJson()}>
              Copy Checkpoints JSON
            </button>
            <button type="button" className="btn ghost" onClick={downloadCheckpointJson}>
              Download Checkpoints JSON
            </button>
          </div>
          {exportMessage && <p>{exportMessage}</p>}

          <p>
            <strong>Import checkpoint JSON</strong>
          </p>
          <textarea
            rows={4}
            value={importPayload}
            onChange={(event) => setImportPayload(event.target.value)}
            placeholder="Paste exported checkpoint JSON here..."
          />
          <div className="button-row">
            <button
              type="button"
              className="btn ghost"
              onClick={importFromTextarea}
              disabled={!importPayload.trim()}
            >
              Import From Text
            </button>
            <label className="btn ghost">
              Import From File
              <input type="file" accept="application/json" onChange={importFromFile} hidden />
            </label>
          </div>
          {importMessage && <p>{importMessage}</p>}
        </div>

        <div className="button-row">
          <button type="button" className="btn primary" onClick={() => navigate("/run/character")}>
            Open Live Sheet
          </button>
          <button type="button" className="btn ghost" onClick={() => navigate("/run/result")}>
            Review Last Result
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <p className="section-kicker">Replay</p>
          <h2>Checkpoint Viewer</h2>
          <p>Load a finished run and step through its stored checkpoints.</p>
        </div>

        {checkpointHistory.length === 0 ? (
          <div className="selection-box">
            <p>No checkpoint runs loaded yet.</p>
          </div>
        ) : (
          <>
            <div className="selection-box">
              <p>
                <strong>Selected run</strong>
              </p>
              <select
                value={replayRunId}
                onChange={(event) => {
                  setReplayRunId(event.target.value);
                  setReplayStepIndex(0);
                }}
              >
                {checkpointHistory.map((run) => (
                  <option key={run.runId} value={run.runId}>
                    {run.startedAt} | seed {run.runSeed} | {run.checkpoints.length} steps
                  </option>
                ))}
              </select>
              {replayRun && (
                <>
                  <p>
                    <strong>Started:</strong> {replayRun.startedAt}
                  </p>
                  <p>
                    <strong>Ended:</strong> {replayRun.endedAt ?? "In progress/unknown"}
                  </p>
                  <p>
                    <strong>Mode:</strong> {replayRun.mode}
                  </p>
                </>
              )}
            </div>

            <div className="selection-box">
              {replayStep ? (
                <>
                  <p>
                    <strong>Step {replayStepIndex + 1}</strong> / {replaySteps.length}
                  </p>
                  <p>
                    <strong>Turn:</strong> {replayStep.turn}
                  </p>
                  <p>
                    <strong>Location:</strong> {replayStep.locationId}
                  </p>
                  <p>
                    <strong>Action:</strong> {replayStep.actionId}
                  </p>
                  <p>
                    <strong>Outcome:</strong> {replayStep.outcomeId}
                  </p>
                  <p>
                    <strong>Checkpoint seed:</strong> {replayStep.checkpointSeed}
                  </p>
                  <div className="button-row">
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => setReplayStepIndex((index) => Math.max(0, index - 1))}
                      disabled={replayStepIndex <= 0}
                    >
                      Previous Step
                    </button>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() =>
                        setReplayStepIndex((index) => Math.min(replaySteps.length - 1, index + 1))
                      }
                      disabled={replayStepIndex >= replaySteps.length - 1}
                    >
                      Next Step
                    </button>
                  </div>
                </>
              ) : (
                <p>This run has no checkpoints yet.</p>
              )}
            </div>
          </>
        )}
      </section>
    </section>
  );
}
