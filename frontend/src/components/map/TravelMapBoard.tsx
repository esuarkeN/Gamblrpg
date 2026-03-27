import type { CSSProperties } from "react";
import type { RouteLocation, TravelTerrainMap } from "../../domain/game";
import {
  buildAutotileCells,
  createFallbackTerrainMap,
  getBoardStyleMeta,
  getGroundLayerStyle,
  getPropLayerStyle,
  getWaterTransitionLayerStyle,
} from "../../lib/travelMapAtlas";

interface TravelMapBoardProps {
  terrainMap: TravelTerrainMap | null;
  terrainLoading?: boolean;
  locations: RouteLocation[];
  selectedLocationId: string | null;
  columns: number;
  rows: number;
  disabled?: boolean;
  onSelect: (locationId: string) => void;
}

function buildClassName(location: RouteLocation, selectedLocationId: string | null): string {
  const classes = ["travel-map-node"];
  if (location.current) {
    classes.push("current");
  }
  if (location.reachable) {
    classes.push("reachable");
  } else {
    classes.push("locked");
  }
  if (location.visited) {
    classes.push("visited");
  }
  if (location.id === selectedLocationId) {
    classes.push("selected");
  }
  classes.push(`travel-map-node-${location.biome}`);
  return classes.join(" ");
}

function getBoardPosition(
  location: RouteLocation,
  boardWidth: number,
  boardHeight: number,
  logicalColumns: number,
  logicalRows: number,
) {
  const normalizedX = logicalColumns > 1 ? location.x / (logicalColumns - 1) : 0;
  const normalizedY = logicalRows > 1 ? location.y / (logicalRows - 1) : 0;
  return {
    x: 1 + Math.round(normalizedX * Math.max(1, boardWidth - 3)),
    y: 1 + Math.round(normalizedY * Math.max(1, boardHeight - 3)),
  };
}

export function TravelMapBoard({
  terrainMap,
  terrainLoading = false,
  locations,
  selectedLocationId,
  columns,
  rows,
  disabled = false,
  onSelect,
}: TravelMapBoardProps) {
  const boardMap =
    terrainMap ?? createFallbackTerrainMap(1, Math.max(columns * 3, 12), Math.max(rows * 2 + 2, 8));
  const cells = buildAutotileCells(boardMap);

  return (
    <div className="travel-map-shell">
      <div
        className="travel-map-board"
        style={
          {
            "--map-columns": boardMap.width,
            "--map-rows": boardMap.height,
            ...getBoardStyleMeta(),
          } as CSSProperties
        }
      >
        {cells.map((cell, index) => (
          <div
            key={`terrain-${index}`}
            className="travel-map-cell"
            style={{
              gridColumn: (index % boardMap.width) + 1,
              gridRow: Math.floor(index / boardMap.width) + 1,
            }}
            aria-hidden="true"
          >
            <div className="travel-map-layer travel-map-ground" style={getGroundLayerStyle(cell)} />
            {cell.waterTransitionTileUrls.length > 0 && (
              <div
                className="travel-map-layer travel-map-water-transition"
                style={getWaterTransitionLayerStyle(cell.waterTransitionTileUrls)}
              />
            )}
            {cell.propId > 0 && (
              <div className="travel-map-layer travel-map-prop" style={getPropLayerStyle(cell.propId)} />
            )}
          </div>
        ))}

        {locations.map((location) => {
          const position = getBoardPosition(
            location,
            boardMap.width,
            boardMap.height,
            columns,
            rows,
          );

          return (
            <button
              key={location.id}
              type="button"
              className={buildClassName(location, selectedLocationId)}
              style={{
                gridColumn: position.x,
                gridRow: position.y,
              }}
              aria-pressed={location.id === selectedLocationId}
              disabled={disabled || !location.reachable}
              title={`${location.name} | ${location.distance} tile${location.distance === 1 ? "" : "s"} away | select to preview travel odds`}
              aria-label={`${location.name}. ${location.distance} tile${location.distance === 1 ? "" : "s"} away. ${
                location.reachable ? "Select to preview travel odds." : "Unavailable."
              }`}
              onClick={() => {
                onSelect(location.id);
              }}
            >
              <span className="travel-map-node-badge">
                {location.current ? "You" : location.distance === 0 ? "Here" : `${location.distance}t`}
              </span>
              <img
                src={location.spriteSrc}
                alt=""
                aria-hidden="true"
                className="travel-map-node-icon"
              />
              <span className="travel-map-node-name">{location.name}</span>
              <span className="travel-map-node-meta">Route {location.distance}t</span>
            </button>
          );
        })}
      </div>

      {terrainLoading && (
        <p className="travel-map-footnote">Generating seeded terrain from the backend...</p>
      )}
    </div>
  );
}
