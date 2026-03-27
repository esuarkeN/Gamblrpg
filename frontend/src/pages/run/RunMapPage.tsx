import { useNavigate } from "react-router-dom";
import { GameEngine } from "../../domain/game";
import { TravelMapBoard } from "../../components/map/TravelMapBoard";
import { useTravelTerrainMap } from "../../hooks/useTravelTerrainMap";
import { useGameSession } from "../../state/GameSessionContext";

export function RunMapPage() {
  const navigate = useNavigate();
  const {
    gameState,
    travelMap,
    routeLocations,
    currentLocation,
    selectedLocationId,
    selectLocation,
    setGrowthDoctrine,
    travelToSelectedLocation,
    canTravel,
    spinning,
    runSeed,
  } = useGameSession();
  const { terrainMap, terrainLoading, terrainError } = useTravelTerrainMap(runSeed);

  const selectedLocation = routeLocations.find((location) => location.id === selectedLocationId);
  const growthDoctrines = GameEngine.getGrowthDoctrines();
  const selectedDoctrine = growthDoctrines.find((doctrine) => doctrine.id === gameState.growthDoctrineId);
  const activeMutator = GameEngine.getRunMutators(gameState)[0] ?? null;
  const selectedTravelPreview = selectedLocation
    ? GameEngine.getTravelPreview(gameState, selectedLocation)
    : null;
  const openExits = routeLocations.map((location) => location.name).join(" | ");
  const oracleComparisons = gameState.meta.oracleGlass
    ? routeLocations
        .map((location) => ({
          location,
          preview: GameEngine.getTravelPreview(gameState, location),
        }))
        .sort((left, right) => right.preview.positiveChance - left.preview.positiveChance)
    : [];

  const handleMapClick = (locationId: string) => {
    if (spinning || gameState.status !== "running") {
      return;
    }
    selectLocation(locationId);
  };

  const handleTravelClick = () => {
    if (travelToSelectedLocation()) {
      navigate("/run/location");
    }
  };

  return (
    <section className="run-page run-map-page">
      <header className="map-page-header">
        <div className="map-page-header-copy">
          <p className="section-kicker">Journey Map</p>
          <h1>{currentLocation?.name ?? "Awaiting a route"}</h1>
          <p className="map-page-header-subtitle">
            {currentLocation?.travelHint
              ? `${currentLocation.travelHint} Select a reachable node to inspect its live travel preview, then travel from the details panel.`
              : "Select a reachable node to inspect its live travel preview, then travel from the details panel."}
          </p>
          <p className="map-page-header-meta">
            Open exits: {openExits || "None"} | Seed {runSeed} |{" "}
            {gameState.status === "running" ? "Run active" : "Run paused"}
          </p>
          {activeMutator && (
            <p className="map-page-header-meta">
              Mutator: <strong>{activeMutator.name}</strong> - {activeMutator.summary}
            </p>
          )}
        </div>
      </header>

      <div className="map-page-body">
        <div className="map-board-shell">
          {travelMap.length === 0 ? (
            <div className="panel map-empty-panel">
              <div className="panel-header">
                <h2>Journey Map</h2>
                <p>No routes are open. Light a new pilgrimage to continue.</p>
              </div>
            </div>
          ) : (
            <TravelMapBoard
              terrainMap={terrainMap}
              terrainLoading={terrainLoading}
              locations={travelMap}
              selectedLocationId={selectedLocationId}
              columns={GameEngine.getMapColumns()}
              rows={GameEngine.getMapRows()}
              disabled={spinning || gameState.status !== "running"}
              onSelect={handleMapClick}
            />
          )}
        </div>

        <div className="map-page-footer">
          <section className="map-details-panel">
            <p className="section-kicker">Map intelligence</p>
            <h3>{selectedLocation?.name ?? "No node selected"}</h3>
            <p>{selectedLocation?.flavor ?? "Tap a reachable marker to inspect the route."}</p>
            {activeMutator && (
              <div className="selection-box">
                <p>
                  <strong>Run mutator:</strong> {activeMutator.name}
                </p>
                <p>{activeMutator.description}</p>
              </div>
            )}
            <div className="selection-box">
              <p>
                <strong>Growth doctrine:</strong> {selectedDoctrine?.name ?? "Balanced"}
              </p>
              <p>{selectedDoctrine?.description}</p>
              <div className="button-row">
                {growthDoctrines.map((doctrine) => (
                  <button
                    key={doctrine.id}
                    type="button"
                    className={`btn ghost ${
                      doctrine.id === gameState.growthDoctrineId ? "active-luck-push" : ""
                    }`}
                    disabled={spinning || gameState.status !== "running" || gameState.turn > 0}
                    onClick={() => setGrowthDoctrine(doctrine.id)}
                  >
                    {doctrine.name}
                  </button>
                ))}
              </div>
              <p className="map-details-note">
                {gameState.turn > 0
                  ? "Doctrine is locked after the first resolved beat."
                  : "Choose how level growth leans before the run hardens."}
              </p>
            </div>
            {selectedLocation && (
              <>
                <p>
                  <strong>Distance:</strong> {selectedLocation.distance} tile
                  {selectedLocation.distance === 1 ? "" : "s"}
                </p>
                <p>
                  <strong>Travel preview:</strong>{" "}
                  {selectedTravelPreview?.summary ?? "Live odds unavailable."}
                </p>
                <p className="map-details-note">
                  {selectedTravelPreview
                    ? `Most likely: ${selectedTravelPreview.mostLikelyOutcome.label} (${Math.round(selectedTravelPreview.mostLikelyOutcome.chance * 100)}%).`
                    : selectedLocation.travelHint}
                </p>
                <div className="map-travel-odds">
                  {selectedTravelPreview?.outcomes.map((outcome) => (
                    <span key={outcome.id} className={`scene-chip tone-${outcome.tone}`}>
                      {outcome.label} {Math.round(outcome.chance * 100)}%
                    </span>
                  ))}
                </div>
                <p className="map-details-note">These are the live weighted travel odds for this route.</p>
              </>
            )}
            {gameState.meta.oracleGlass && oracleComparisons.length > 0 && (
              <div className="selection-box">
                <p>
                  <strong>Oracle Glass:</strong> route comparison online
                </p>
                {oracleComparisons.map(({ location, preview }) => (
                  <p key={location.id}>
                    <strong>{location.name}</strong>: {Math.round(preview.positiveChance * 100)}%
                    up / {Math.round(preview.riskyChance * 100)}% rough
                  </p>
                ))}
              </div>
            )}
            {terrainError && (
              <p className="map-error">
                Terrain map preview is offline; the board is using the local fallback.
              </p>
            )}
            <div className="button-row">
              {selectedLocation && (
                <button
                  type="button"
                  className="btn primary"
                  onClick={handleTravelClick}
                  disabled={!canTravel}
                >
                  Travel to {selectedLocation.name}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
