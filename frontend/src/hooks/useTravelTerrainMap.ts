import { useEffect, useState } from "react";
import type { TravelTerrainMap } from "../domain/game";
import { fetchTravelTerrainMap } from "../lib/travelMapApi";

interface TravelTerrainState {
  terrainMap: TravelTerrainMap | null;
  terrainLoading: boolean;
  terrainError: string | null;
}

export function useTravelTerrainMap(runSeed: number): TravelTerrainState {
  const [terrainMap, setTerrainMap] = useState<TravelTerrainMap | null>(null);
  const [terrainLoading, setTerrainLoading] = useState(false);
  const [terrainError, setTerrainError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    setTerrainLoading(true);
    setTerrainError(null);
    setTerrainMap(null);

    fetchTravelTerrainMap(runSeed, controller.signal)
      .then((nextTerrainMap) => {
        setTerrainMap(nextTerrainMap);
        setTerrainLoading(false);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setTerrainLoading(false);
        setTerrainError(error instanceof Error ? error.message : "Map request failed.");
      });

    return () => controller.abort();
  }, [runSeed]);

  return {
    terrainMap,
    terrainLoading,
    terrainError,
  };
}
