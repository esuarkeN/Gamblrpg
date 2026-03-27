import type { TravelTerrainMap, TravelTerrainType } from "../domain/game";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";

function isTravelTerrainType(value: unknown): value is TravelTerrainType {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<TravelTerrainType>;
  return (
    typeof candidate.id === "number" &&
    typeof candidate.key === "string" &&
    typeof candidate.label === "string"
  );
}

function isTravelTerrainMap(value: unknown): value is TravelTerrainMap {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<TravelTerrainMap>;
  return (
    typeof candidate.seed === "number" &&
    typeof candidate.width === "number" &&
    typeof candidate.height === "number" &&
    typeof candidate.tileSize === "number" &&
    Array.isArray(candidate.ground) &&
    Array.isArray(candidate.water) &&
    Array.isArray(candidate.props) &&
    Array.isArray(candidate.terrainLegend) &&
    candidate.terrainLegend.every((entry) => isTravelTerrainType(entry))
  );
}

export async function fetchTravelTerrainMap(
  seed: number,
  signal?: AbortSignal,
): Promise<TravelTerrainMap> {
  const response = await fetch(
    `${API_BASE_URL}/maps/travel?seed=${seed}&width=18&height=12`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(`Map request failed with ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (!isTravelTerrainMap(payload)) {
    throw new Error("Map response shape is invalid.");
  }

  return payload;
}
