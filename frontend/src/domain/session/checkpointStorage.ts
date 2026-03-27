import type { CheckpointRunRecord } from "./types";

const STORAGE_KEY = "gamblrpg.checkpoints.v1";
const MAX_STORED_RUNS = 30;

function isValidRunRecord(value: unknown): value is CheckpointRunRecord {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<CheckpointRunRecord>;
  if (
    typeof candidate.runId !== "string" ||
    typeof candidate.mode !== "string" ||
    typeof candidate.runSeed !== "number" ||
    typeof candidate.startedAt !== "string" ||
    !Array.isArray(candidate.checkpoints)
  ) {
    return false;
  }

  return candidate.checkpoints.every((checkpoint) => {
    if (!checkpoint || typeof checkpoint !== "object") {
      return false;
    }
    const item = checkpoint as Partial<CheckpointRunRecord["checkpoints"][number]>;
    return (
      typeof item.turn === "number" &&
      typeof item.locationId === "string" &&
      typeof item.actionId === "string" &&
      typeof item.outcomeId === "string" &&
      typeof item.checkpointSeed === "number"
    );
  });
}

interface CheckpointImportEnvelope {
  version: number;
  exportedAt: string;
  runs: unknown;
}

export function normalizeCheckpointRuns(
  runs: CheckpointRunRecord[],
): CheckpointRunRecord[] {
  return runs
    .slice()
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, MAX_STORED_RUNS);
}

export function loadCheckpointRuns(): CheckpointRunRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return normalizeCheckpointRuns(parsed.filter(isValidRunRecord));
  } catch {
    return [];
  }
}

export function saveCheckpointRuns(runs: CheckpointRunRecord[]): void {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(normalizeCheckpointRuns(runs)),
  );
}

export function buildCheckpointExport(runs: CheckpointRunRecord[]): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      runs: normalizeCheckpointRuns(runs),
    },
    null,
    2,
  );
}

export function parseCheckpointImport(
  raw: string,
): { ok: true; runs: CheckpointRunRecord[] } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Invalid JSON payload." };
  }

  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "JSON root must be an object." };
  }

  const envelope = parsed as Partial<CheckpointImportEnvelope>;
  if (envelope.version !== 1) {
    return { ok: false, error: "Unsupported checkpoint export version." };
  }

  if (!Array.isArray(envelope.runs)) {
    return { ok: false, error: "Checkpoint payload is missing runs array." };
  }

  const runs = envelope.runs.filter(isValidRunRecord);
  if (runs.length === 0) {
    return { ok: false, error: "No valid checkpoint runs found in payload." };
  }

  return { ok: true, runs: normalizeCheckpointRuns(runs) };
}
